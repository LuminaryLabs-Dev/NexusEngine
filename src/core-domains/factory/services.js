import { createComposition } from "../runtime/sequence/runtime/composition.js";
import { createStateDigestService } from "../runtime/data/index.js";
export function defineProducer(definition) {
  return structuredClone({ ...definition, kind: "producer" });
}
export function createFactoryService(resolve) {
  const digest = createStateDigestService();
  function open(source) {
    const def = structuredClone(
      typeof source === "string" ? resolve(source) : source,
    );
    if (!def?.steps) throw Error("Producer sequence required");
    const session = createComposition(def, resolve);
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
    return Object.freeze({
      ...session,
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
    open,
    validateProducer: (source) => open(source).identity,
    produce: (source, input) => open(source).produce(input),
    reproduce: (receipt) => open(receipt.id).reproduce(receipt),
  });
}
