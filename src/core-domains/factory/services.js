import { createComposition } from "../runtime/sequence/runtime/composition.js";
import { createStateDigestService } from "../runtime/data/index.js";
export function defineProducer(definition) {
  return structuredClone({ ...definition, kind: "producer" });
}

// Portable .nexus files hold the same declarative composition used by open.
// All operations are still supplied by the host's resolver.
export function parseProducerDocument(text) {
  if (typeof text !== "string" || text.length > 2_000_000)
    throw TypeError("Expected a bounded Nexus producer document");
  const def = JSON.parse(text, (key, value) => {
    if (["__proto__", "prototype", "constructor", "execute"].includes(key))
      throw TypeError("Unsupported document field " + key);
    return value;
  });
  if (def?.kind !== "producer" || !Array.isArray(def.steps))
    throw TypeError("Nexus producer required");
  return def;
}
export function createFactoryService(resolve, { resolveStep } = {}) {
  const digest = createStateDigestService();
  function openDocument(text) {
    return open(parseProducerDocument(text));
  }
  function open(source) {
    const def = structuredClone(
      typeof source === "string" ? resolve(source) : source,
    );
    if (!def?.steps) throw Error("Producer sequence required");
    const session = createComposition(def, resolve, { resolveStep });
    const lock = digest.digest(session.identity).digest;
    async function produce(values, options) {
      const inputs = structuredClone(values);
      const outputs = await session.run(inputs, options);
      const receipt = {
        schema: "nexusengine.production/1",
        id: def.id,
        version: def.version,
        lock,
        inputs,
        output: digest.digest(outputs).digest,
      };
      return {
        outputs,
        receipt: { ...receipt, digest: digest.digest(receipt).digest },
        trace: session.inspect().trace,
      };
    }
    // Feed a declared output back into the next input. Commit only complete runs.
    function evolving(initial, port = "state") {
      if (
        !Object.hasOwn(def.inputs, port) ||
        !Object.hasOwn(def.outputs, port) ||
        def.inputs[port] !== def.outputs[port]
      )
        throw TypeError("Incompatible state ports");
      let value = structuredClone(initial),
        busy = false;
      const read = () => structuredClone(value);
      return Object.freeze({
        read,
        async step(inputs = {}) {
          if (busy || Object.hasOwn(inputs, port))
            throw Error("Busy or overridden state");
          busy = true;
          try {
            const result = await produce({ ...inputs, [port]: read() });
            value = structuredClone(result.outputs[port]);
            return result;
          } finally {
            busy = false;
          }
        },
      });
    }
    return Object.freeze({
      ...session,
      // A separate execution per consumer. Keep the original definition and
      // verify resolution before admitting another independent session.
      fork() {
        const child = open(def);
        if (digest.digest(child.identity).digest !== lock)
          throw Error("Producer identity changed during fork");
        return child;
      },
      evolving,
      produce,
      async reproduce(record) {
        const { digest: expected, ...body } = record;
        if (
          body.schema !== "nexusengine.production/1" ||
          !digest.verify(body, expected).ok ||
          body.lock !== lock ||
          body.id !== def.id ||
          body.version !== def.version
        )
          throw Error("Incompatible production receipt");
        const result = await produce(body.inputs, { force: true });
        if (result.receipt.digest !== expected) throw Error("Production drift");
        return result;
      },
    });
  }
  return Object.freeze({
    defineProducer,
    resolveProducer: resolve,
    openDocument,
    open,
    validateProducer: (source) => open(source).identity,
    produce: (source, input) => open(source).produce(input),
    reproduce: (receipt) => open(receipt.id).reproduce(receipt),
  });
}
