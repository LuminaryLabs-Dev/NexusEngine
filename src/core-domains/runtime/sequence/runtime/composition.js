import { createSequenceNodeRuntime } from "./sequence-node-runtime.js";
import {
  createScheduleState,
  advanceSchedule,
} from "../schedule/kits/schedule-kit/contracts.js";
import { createStateDigestService } from "../../data/kits/data-kit/services.js";
import { createSeededRandom } from "../../../../foundation/seeded-random.js";

const canonical = createStateDigestService().canonical;
const entries = Object.entries;
const check = (ok, message) => {
  if (!ok) throw new TypeError(message);
};
const name = (id) =>
  check(
    typeof id === "string" &&
      /^[A-Za-z][\w-]*$/.test(id) &&
      !Object.hasOwn(Object.prototype, id),
    "Invalid identifier " + id,
  );
function ports(schema, values) {
  check(
    values && typeof values === "object" && !Array.isArray(values),
    "Expected port object",
  );
  for (const key of Object.keys(values))
    check(Object.hasOwn(schema, key), "Unknown port " + key);
  for (const [key, type] of entries(schema)) {
    const value = values[key];
    check(
      Object.hasOwn(values, key) &&
        (type === "array"
          ? Array.isArray(value)
          : type === "number"
            ? Number.isFinite(value)
            : type === "integer"
              ? Number.isSafeInteger(value)
              : type === "object"
                ? value !== null &&
                  typeof value === "object" &&
                  !Array.isArray(value)
                : typeof value === type),
      "Invalid " + type + " input or output " + key,
    );
  }
  return values;
}

// Compile data dependencies into concurrent waves with deterministic joins.
function compile(def, resolve, stack = [], budget = { remaining: 1024 }) {
  check(
    def &&
      --budget.remaining >= 0 &&
      stack.length < 32 &&
      !stack.includes(def.id),
    "Missing capability or recursive definition " + def?.id,
  );
  name(def.id);
  check(
    typeof def.version === "string" && def.version,
    "Version required for " + def.id,
  );
  for (const schema of [def.inputs, def.outputs])
    for (const [key, type] of entries(schema)) {
      name(key);
      check(
        ["number", "integer", "string", "boolean", "array", "object"].includes(
          type,
        ),
        "Unsupported port " + type,
      );
    }
  const identity = {
    id: def.id,
    version: def.version,
    fingerprint: def.fingerprint ?? null,
  };
  if (typeof def.execute === "function") return { def, identity };
  check(
    Array.isArray(def.steps) && def.steps.length > 0 && def.steps.length <= 256,
    "Expected 1–256 steps",
  );
  const types = new Map([["input", def.inputs]]),
    pending = new Map();
  for (const step of def.steps) {
    name(step.id);
    name(step.use);
    check(!types.has(step.id), "Duplicate instance " + step.id);
    const agentStep = Object.hasOwn(step, "agent") || Object.hasOwn(step, "profile");
    if (agentStep) check(typeof budget.resolveStep === "function", "Agent resolver required");
    const provider = agentStep
      ? budget.resolveStep(structuredClone(step), { id: def.id, version: def.version })
      : resolve(step.use);
    if (agentStep) {
      budget.remaining -= provider?.internalSteps ?? 0;
      check(stack.length + 3 < 32, "Agent nesting limit reached");
    }
    const op = provider?.execute
      ? {
          ...provider,
          inputs: { ...provider.inputs },
          outputs: { ...provider.outputs },
        }
      : structuredClone(provider);
    check(
      op && op.id === step.use && step.version === op.version,
      "Unavailable or incompatible " + step.use,
    );
    const plan = compile(op, resolve, [...stack, def.id], budget);
    types.set(step.id, op.outputs);
    const repeat = step.repeat ?? 1;
    check(
      Number.isInteger(repeat) && repeat >= 1 && repeat <= 256,
      "Invalid repeat",
    );
    pending.set(step.id, {
      step,
      plan,
      repeat,
      deps: new Set(step.after ?? []),
    });
  }
  function connect(schema, bindings, deps) {
    check(
      bindings && Object.keys(bindings).length === Object.keys(schema).length,
      "Wrong port count",
    );
    for (const [key, type] of entries(schema)) {
      const ref = bindings[key];
      check(
        typeof ref === "string" && ref.split(".").length === 2,
        "Invalid binding " + key,
      );
      const [source, port] = ref.split(".");
      check(
        types.has(source) &&
          Object.hasOwn(types.get(source), port) &&
          types.get(source)[port] === type,
        "Incompatible binding " + ref + " to " + key,
      );
      if (source !== "input") deps.add(source);
    }
  }
  for (const { step, plan, deps } of pending.values()) {
    connect(plan.def.inputs, step.bind, deps);
    if (step.when !== undefined) {
      connect({ when: "boolean" }, { when: step.when }, deps);
      connect(plan.def.outputs, step.otherwise, deps);
    }
  }
  connect(def.outputs, def.publish, new Set());
  const waves = [],
    done = new Set();
  while (pending.size) {
    const wave = [...pending.values()].filter((row) =>
      [...row.deps].every((d) => done.has(d)),
    );
    check(
      wave.length,
      "Cyclic or missing dependencies: " + [...pending.keys()],
    );
    for (const { step } of wave) {
      pending.delete(step.id);
      done.add(step.id);
    }
    waves.push(wave);
  }
  return {
    def,
    waves,
    identity: {
      ...identity,
      definition: def,
      children: waves.flat().map((x) => x.plan.identity),
    },
  };
}
export function createComposition(definition, resolve, { resolveStep } = {}) {
  definition = structuredClone(definition);
  const root = compile(definition, resolve, [], { remaining: 1024, resolveStep });
  if (definition.interval !== undefined)
    check(
      Number.isFinite(definition.interval) && definition.interval >= 0.001,
      "Invalid interval",
    );
  const schedule =
    definition.interval === undefined
      ? null
      : createScheduleState({ cycles: [{ interval: definition.interval }] });
  let paused = false,
    waiters = [],
    active = null,
    cache = new Map(),
    trace = [],
    state = "idle",
    last = null,
    clock = schedule,
    serial = 0;
  function wake() {
    for (const resolve of waiters.splice(0)) resolve();
  }
  function cancel() {
    if (active) {
      state = "cancelled";
      active.abort();
      wake();
    }
  }
  function bindEvents(surface, inputs, report) {
    return surface.subscribe((event) => {
      const result = api.react(event.type, inputs(event));
      if (result) result.then((value) => report(null, value), report);
    });
  }
  async function run(values, { force = false, step = false } = {}) {
    check(!active, "Execution already active");
    const controller = new AbortController(),
      { signal } = controller;
    active = controller;
    state = "running";
    trace = [];
    const staged = new Map(),
      tick = ++serial;
    let remaining = 4096;
    // Unblock the caller even when a provider ignores its abort signal.
    const aborted = new Promise((_, reject) =>
      signal.addEventListener("abort", () => reject(signal.reason), {
        once: true,
      }),
    );
    aborted.catch(() => {});
    async function gate() {
      while (paused && !signal.aborted)
        await new Promise((r) => waiters.push(r));
      signal.throwIfAborted();
    }
    async function execute(plan, input, path) {
      const { def, waves } = plan;
      remaining -= 1 + (plan.def.internalInvocations ?? 0);
      check(remaining >= 0, "Execution limit reached");
      ports(def.inputs, input);
      await gate();
      if (!waves) {
        const key = canonical(input),
          prior = cache.get(path);
        const reuse = !force && def.pure === true && prior?.key === key;
        trace.push({ path, action: reuse ? "reuse" : "execute" });
        const output = reuse
          ? prior.value
          : await Promise.race([
              aborted,
              def.execute(structuredClone(input), {
                signal,
                path,
                tick,
                random: createSeededRandom(path + ":" + (input.seed ?? "")),
              }),
            ]);
        await gate();
        const value = structuredClone(ports(def.outputs, output));
        if (def.pure === true) staged.set(path, { key, value });
        return value;
      }
      const runtime = createSequenceNodeRuntime();
      const tree = runtime.mount(
        {
          id: path,
          type: "flow",
          completionMode: "sequence",
          children: waves.map((wave, i) => ({
            id: path + "/@wave" + i,
            type: "group",
            completionMode: "all",
            children: wave.map(({ step }) => ({
              id: path + "/" + step.id,
              type: "flow",
              completionMode: "manual",
            })),
          })),
        },
        { autoStart: true },
      );
      const data = new Map([["input", input]]);
      function read(ref) {
        const [source, port] = ref.split(".");
        return data.get(source)[port];
      }
      const map = (bindings) =>
        Object.fromEntries(entries(bindings).map(([k, v]) => [k, read(v)]));
      try {
        for (const wave of waves) {
          await gate();
          const results = await Promise.all(
            wave.map(async ({ plan, step, repeat }) => {
              const id = path + "/" + step.id;
              let output;
              if (step.when !== undefined && !read(step.when)) {
                output = map(step.otherwise);
                trace.push({ path: id, action: "skip" });
              } else
                for (let i = 0; i < repeat; i++)
                  output = await execute(plan, map(step.bind), id + "#" + i);
              await gate();
              runtime.complete(id);
              return [step.id, output];
            }),
          );
          for (const [id, out] of results) data.set(id, out);
          if (step && path === root.def.id && wave !== waves.at(-1))
            paused = true;
        }
        check(tree.state === "finished", "Incomplete execution " + path);
        return ports(def.outputs, map(def.publish));
      } catch (e) {
        runtime.fail(path);
        throw e;
      } finally {
        runtime.dispose?.();
      }
    }
    try {
      const input = structuredClone(values);
      const output = await execute(root, input, root.def.id);
      await gate();
      last = structuredClone({ input, output });
      cache = staged;
      state = "finished";
      return structuredClone(output);
    } catch (e) {
      if (!signal.aborted) {
        state = "failed";
        controller.abort(e);
        wake();
      }
      throw e;
    } finally {
      active = null;
      paused = false;
    }
  }
  const api = Object.freeze({
    bindEvents,
    run,
    cancel,
    identity: structuredClone(root.identity),
    pause() {
      paused = true;
    },
    resume() {
      paused = false;
      wake();
    },
    inspect() {
      return structuredClone({
        state: paused ? "paused" : state,
        trace,
        last,
        serial,
      });
    },
    react(event, values) {
      if (!paused && definition.events?.includes(event))
        return run(values, { force: true });
    },
    async advance(delta, values) {
      check(
        clock &&
          !active &&
          Number.isFinite(delta) &&
          delta >= 0 &&
          delta / definition.interval <= 256,
        "Invalid schedule advance",
      );
      if (paused) return [];
      const next = advanceSchedule(clock, { delta });
      clock = {
        ...clock,
        elapsedSeconds: next.elapsedSeconds,
        cycles: next.cycles,
      };
      const outputs = [];
      for (const entry of next.occurrences)
        outputs.push(
          await run(typeof values === "function" ? values(entry) : values, {
            force: true,
          }),
        );
      return outputs;
    },
  });
  return api;
}
