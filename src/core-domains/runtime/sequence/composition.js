import { eventsFor } from "../realtime/contracts/surfaces.js";
import { accepts, operationsFor, linkNexusDocument, parseNexusDocument, operationFingerprint, check, portName as name, ports, isOperationId, isPortType, isTypeParameter } from "../../../foundation/nexus.js";
import { createOperationScope } from "./operation-scope.js";
import {
  createScheduleState,
  advanceSchedule,
} from "../schedule/kits/schedule-kit/contracts.js";
import { createSeededRandom } from "../../../foundation/seeded-random.js";

import {
  canonical, fingerprint, requireRecordable, priorIdentity,
  recordExecution, readReceipt, matchesLock, replay, evolving,
} from "./recording.js";

const entries = Object.entries;
// Compile data dependencies into concurrent waves with deterministic joins.
function compile(def, resolve, stack, budget) {
  const location = { sequence: def?.id, path: [...stack, def?.id] };
  try {
    return compilePlan(def, resolve, stack, budget, location);
  } catch (error) {
    if (error instanceof Error && !error.location) error.location = location;
    throw error;
  }
}

function compilePlan(def, resolve, stack, budget, location) {
  check(
    def &&
      --budget.remaining >= 0 &&
      stack.length < 32 &&
      !stack.includes(def.id),
    "Missing capability or recursive definition " + def?.id,
  );
  check(isOperationId(def.id), "Invalid identifier " + def.id);
  check(
    typeof def.version === "string" && def.version,
    "Version required for " + def.id,
  );
  check(def.inputs && typeof def.inputs === "object" && !Array.isArray(def.inputs) &&
    def.outputs && typeof def.outputs === "object" && !Array.isArray(def.outputs), "Expected input and output schemas");
  const infer = Array.isArray(def.steps) && def.publish === undefined;
  for (const schema of infer ? [def.inputs] : [def.inputs, def.outputs])
    for (const [key, type] of entries(schema)) {
      name(key);
      check(
        isPortType(type,budget.registry) || (typeof def.execute === "function" && isTypeParameter(type)),
        "Unsupported port " + type,
      );
    }
  const identity = {
    id: def.id,
    version: def.version,
    ...(def.fingerprint != null && { declaredFingerprint: structuredClone(def.fingerprint) }),
    ...(def.owner && {owner: def.owner}),
  };
  const typeLocks = {};
  for (const type of [...Object.values(def.inputs),...Object.values(def.outputs)]) {
    const stamp = budget.registry?.type(type)?.lock;
    if (stamp) typeLocks[type] = stamp;
  }
  if(Object.keys(typeLocks).length) identity.types=typeLocks;
  if(def.defaults!==undefined) {
    check(def.defaults && typeof def.defaults==="object"&&!Array.isArray(def.defaults),"Expected input defaults");
    for(const [key,value] of entries(def.defaults)) {
      check(Object.hasOwn(def.inputs,key),"Unknown default "+key);
      ports({[key]:def.inputs[key]},{[key]:value},budget.registry);
    }
  }
  if (typeof def.execute === "function") {
    identity.fingerprint = operationFingerprint(def);
    return { def, identity, cost: 1 + (def.internalInvocations ?? 0) };
  }
  if (def.interval !== undefined)
    check(Number.isFinite(def.interval) && def.interval >= 0.001, "Invalid interval");
  if (def.events !== undefined)
    check(Array.isArray(def.events) && def.events.every(type => typeof type === "string" && type), "Invalid events");
  check(
    Array.isArray(def.steps) && def.steps.length > 0 && def.steps.length <= 256,
    "Expected 1–256 steps",
  );
  const flow = def.flow ?? "All";
  const branching = ["Choice", "FirstSuccess", "FirstFinished"].includes(flow);
  check((branching || flow === "All" || flow === "Linear") && def.loop === undefined, "Unsupported flow");
  const local = new Map();
  for (const child of def.definitions ?? []) {
    check(Array.isArray(child.steps) && !local.has(child.id) && !resolve?.(child.id), "Duplicate or invalid definition");
    local.set(child.id, child);
  }
  const lookup = local.size ? id => local.get(id) ?? resolve?.(id) : resolve;
  const types = new Map([["input", def.inputs]]),
    pending = new Map();
  function at(step, binding) {
    location.step = step?.id;
    location.operation = step?.use;
    location.binding = binding;
  }
  for (const step of def.steps) {
    at(step);
    check(step && typeof step === "object" && !Array.isArray(step), "Expected a sequence step");
    name(step.id);
    check(isOperationId(step.use), "Invalid identifier " + step.use);
    check(!types.has(step.id), "Duplicate instance " + step.id);
    const phase = step.phase ?? "during";
    check(["before", "during", "after"].includes(phase) &&
      (step.after === undefined || Array.isArray(step.after)) && step.loop === undefined,
      "Invalid phase or ordering " + step.id);
    check(!branching || !["result", "winner"].includes(step.id), "Reserved branch result");
    const resolved = budget.resolveStep?.(structuredClone(step), { id: def.id, version: def.version });
    if (step.agent !== undefined || step.profile !== undefined) check(resolved, "Agent resolver required");
    const provider = resolved ?? lookup?.(step.use);
    if (resolved) {
      budget.remaining -= provider.internalSteps ?? 0;
      check(stack.length + 3 < 32, "Operation nesting limit reached");
    }
    const op = provider?.execute
      ? {
          ...provider,
          inputs: { ...provider.inputs, ...Object.fromEntries(entries(provider.optionalInputs ?? {})
            .filter(([key]) => Object.hasOwn(step.bind ?? {}, key))) },
          outputs: { ...provider.outputs },
        }
      : structuredClone(provider);
    check(
      op && op.id === step.use && (step.version === op.version || (step.version === undefined && infer)),
      "Unavailable or incompatible " + step.use,
    );
    if (op.validateConfig) op.validateConfig(structuredClone(step.config ?? {}));
    else check(step.config === undefined, "Operation does not declare configuration " + step.use);
    if(op.defaults) step.bind = {
      ...Object.fromEntries(entries(op.defaults).map(([key,value])=>[key,{value}])),
      ...step.bind,
    };
    const plan = compile(op, lookup, [...stack, def.id], budget);
    types.set(step.id, plan.def.outputs);
    const repeat = step.repeat ?? 1;
    check(
      Number.isInteger(repeat) && repeat >= 1 && repeat <= 256,
      "Invalid repeat",
    );
    pending.set(step.id, {
      step, phase,
      plan,
      repeat,
      deps: new Set(step.after ?? []),
    });
  }
  at();
  // Specialize each installed provider independently, including forward references.
  // The normal binding check below then enforces the same type at every use.
  const resolving = new Set();
  function specialize(id) {
    const row = pending.get(id);
    if (!row || !row.plan.def.execute) return;
    const op = row.plan.def;
    for (const [key, parameter] of entries(op.inputs)) {
      if (!isTypeParameter(parameter) || op.inputs[key] !== parameter) continue;
      at(row.step, key);
      check(!resolving.has(id), "Cyclic type bindings " + id);
      resolving.add(id);
      const bound = row.step.bind?.[key];
      const [source, port] = String(bound).split(".");
      specialize(source);
      at(row.step, key);
      const type = bound && typeof bound==="object" ?
        bound.items || Array.isArray(bound.value) ? "array" : bound.fields ? "object" : typeof bound.value :
        types.get(source)?.[port];
      check(isPortType(type,budget.registry), "Unresolved type for " + id + "." + key);
      for (const schema of [op.inputs, op.outputs])
        for (const name of Object.keys(schema)) if (schema[name] === parameter) schema[name] = type;
      resolving.delete(id);
    }
  }
  const phases = ["before", "during", "after"].map(phase =>
    [...pending.values()].filter(row => row.phase === phase));
  const branches = phases[1];
  if (branching) {
    check(branches.length > 0, "Expected at least one branch");
    for (const row of branches) specialize(row.step.id);
    const schema = branches[0].plan.def.outputs;
    for (const row of branches) {
      at(row.step);
      check(canonical(row.plan.def.outputs) === canonical(schema), "Incompatible branch outputs");
    }
    types.set("winner", { id: "string" });
    types.set("result", schema);
  }
  for (const id of pending.keys()) specialize(id);

  at();
  function connect(schema, bindings = {}, deps) {
    const different = Object.keys(schema).find(key => !Object.hasOwn(bindings ?? {}, key)) ??
      Object.keys(bindings ?? {}).find(key => !Object.hasOwn(schema, key));
    location.binding = different;
    check(
      bindings && typeof bindings === "object" && !Array.isArray(bindings) && different === undefined,
      "Wrong port count or unknown binding " + different,
    );
    for (const [key,type] of entries(schema)) bind(bindings[key],type,key);
    function bind(ref,type,key,depth=0) {
      location.binding=key;
      check(depth<=32,"Binding nesting limit");
      if(ref && typeof ref==="object" && !Array.isArray(ref) && Object.keys(ref).length===1) {
        if(Object.hasOwn(ref,"value")) {
          if(type!=="data")ports({[key]:type},{[key]:ref.value},budget.registry);
          return;
        }
        if(Array.isArray(ref.items)&&["array","data","vector3","vector4","vector2","rotation","color","curve"].includes(type)) {
          for(const item of ref.items) bind(item,"data",key,depth+1);
          return;
        }
        if(ref.fields && typeof ref.fields==="object"&&!Array.isArray(ref.fields) &&
          !["string","boolean","number","integer","array","handle"].includes(type)) {
          for(const item of Object.values(ref.fields))bind(item,"data",key,depth+1);
          return;
        }
        check(false,"Invalid binding "+key);
      }
      check(
        typeof ref === "string" && ref.split(".").length === 2,
        "Invalid binding " + key,
      );
      const [source, port] = ref.split(".");
      check(
        types.has(source) &&
          Object.hasOwn(types.get(source), port) &&
          accepts(types.get(source)[port],type),
        "Incompatible binding " + ref + " to " + key,
      );
      if (branching) {
        check(pending.get(source)?.phase !== "during", "Bind the selected result instead of a branch");
        if (["result", "winner"].includes(source)) {
          for (const row of branches) deps.add(row.step.id);
          return;
        }
      }
      if (source !== "input") deps.add(source);
    }
  }
  if (flow === "Choice") {
    const deps = new Set();
    connect({ choose: "string" }, { choose: def.choose }, deps);
    check([...deps].every(id => pending.get(id)?.phase === "before"), "Choice requires an input or before step");
  }
  let earlier = [];
  for (const group of phases) {
    for (const [i, row] of group.entries()) {
      at(row.step, "after");
      for (const prior of earlier) row.deps.add(prior.step.id);
      if (flow === "Linear" && i) row.deps.add(group[i - 1].step.id);
      if (branching && row.phase === "during")
        check([...row.deps].every(id => pending.get(id)?.phase === "before"), "Branches must be independent");
    }
    if (group.length) earlier = group;
  }
  for (const { step, plan, deps } of pending.values()) {
    connect(plan.def.inputs, step.bind ?? {}, deps);
    if (step.when !== undefined) {
      connect({ when: "boolean" }, { when: step.when }, deps);
      connect(plan.def.outputs, step.otherwise, deps);
    }
  }
  at();
  if (infer) {
    const publish = def.outputs;
    const outputs = Object.fromEntries(entries(publish).map(([key, ref]) => {
      location.binding = key;
      name(key);
      check(typeof ref === "string", "Invalid output " + key);
      const [source, port] = ref.split(".");
      return [key, types.get(source)?.[port]];
    }));
    def = { ...def, outputs, publish };
  }
  connect(def.outputs, def.publish, new Set());
  const waves = [],
    done = new Set();
  while (pending.size) {
    const wave = [...pending.values()].filter((row) =>
      [...row.deps].every((d) => done.has(d)),
    );
    if (!wave.length) at(pending.values().next().value.step, "after");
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
  const cost = 1 + waves.reduce((sum, wave) => {
    const calls = wave.map(row => row.repeat * row.plan.cost);
    return sum + (flow === "Choice" && wave[0].phase === "during" ?
      Math.max(...calls) : calls.reduce((total, n) => total + n, 0));
  }, 0);
  check(cost <= 4096, "Execution limit reached");
  const children = waves.flat().map(row => row.plan.identity);
  return {
    def, cost, waves, flow, branching,
    identity: {
      ...identity, definition: def, children,
      fingerprint: fingerprint({ definition: def, dependencies: children.map(child => child.fingerprint) }),
    },
  };
}
// Both detached hosts and the installed kit use this API. Only the host
// supplies executable providers. Documents never supply a resolver.
export function createSequence({ resolve = () => undefined, resolveStep, engine } = {}) {
  const registry=engine ? operationsFor(engine) : undefined;
  function plan(source, options = {}) {
    let context=options.context;
    const raw = isOperationId(source) ? resolve(source) : source;
    if (!raw) throw TypeError("Unavailable sequence " + source);
    const definition = parseNexusDocument(raw);
    const linked=linkNexusDocument(definition,options,engine);
    const root = compile(linked, resolve, [], { remaining: 1024, resolveStep, registry });
    // A host may override just one domain parameter. Lists are values, never
    // merged by index. Explicit operation inputs still have final precedence.
    const scoped={...linked.context};
    for(const [key,value] of entries(context??{})){
      const base=scoped[key], record=v=>v!==null&&typeof v==="object"&&!Array.isArray(v);
      Object.defineProperty(scoped,key,{enumerable:true,configurable:true,writable:true,
        value:record(base)&&record(value)?{...base,...value}:value});
    }
    context=structuredClone(scoped);
    if (Object.keys(context).length) root.identity.context = context;
    return { root, source: definition, identity: root.identity, context, registry,
      migrations:options.migrations??[] };
  }
  function prepare(source, options) {
    const compiled = plan(source, options);
    const pinned = isOperationId(source) ? source : compiled.source;
    if (options?.lock !== undefined) {
      const expected = options.lockVersion === 1 ? priorIdentity(compiled.identity) : compiled.identity;
      check(options.lock === fingerprint(expected), "Resolved sequence changed. Use a new runId.");
    }
    const resolveCurrent = () => {
      const next = plan(pinned, { ...options,context: compiled.context });
      check(canonical(next.identity) === canonical(compiled.identity), "Sequence identity changed");
      return next;
    };
    return createInstance(compiled, engine, resolveCurrent);
  }
  return Object.freeze({
    prepare,
    lint(source, options) {
      try {
        const { root, identity } = plan(source, options);
        if (options?.inputs !== undefined) ports(root.def.inputs, {...root.def.defaults,...options.inputs},registry);
        return { ok: true, diagnostics: [], identity: structuredClone(identity), invocations: root.cost };
      } catch (error) {
        return { ok: false, diagnostics: [{ ...error.location, message: error.message ?? String(error) }] };
      }
    },
    async run(source, inputs = {}, options = {}) {
      return prepare(source, options).run(inputs, options);
    },
    async reproduce(record, options = {}) {
      const body = readReceipt(record);
      const session = prepare(options.definition ?? body.definition ?? body.id,
        { ...options, context: options.context ?? body.context });
      return replay(session, record, body,options.migrations);
    },
  });
}

function createInstance(compiled, engine, resolveCurrent) {
  const { root, source: definition, context,registry } = compiled;
  let scope, runningInput, manualCancel;
  const listeners = new Set();
  function notify(status, path) {
    for (const listener of [...listeners]) {
      try { listener({ id: definition.id, serial, status, path }); }
      catch (error) { trace.push({ path, action: "observer-error", message: String(error) }); }
    }
  }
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
    if (manualCancel) return manualCancel();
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
  // Synchronous Project commits and asynchronous kit work enter through this same call.
  function invoke(operation, values, path, signal, tick, config, settings=context) {
    signal.throwIfAborted();
    ports(operation.inputs, values,registry);
    const owner = scope, history = trace;
    const status = action => {
      history.push({path, operation: operation.id, action});
      notify(action, path);
    };
    const restore = owner.outputs.has(path);
    const finish = output => {
      signal.throwIfAborted();
      const value = structuredClone(ports(operation.outputs, output,registry));
      if (operation.owner && !restore) {
        if (!Object.values(operation.outputs).includes("handle")) owner.outputs.set(path, value);
        if (!owner.owns(path)) status("completed");
      }
      return value;
    };
    const fail = error => {
      if (operation.owner && !owner.owns(path)) status(signal.aborted ? "cancelled" : "failed");
      throw error;
    };
    if (restore) {
      status("restored");
      return finish(owner.outputs.get(path));
    }
    const run = owner.resources({
      signal, path, tick, config: structuredClone(config ?? {}),
      random: createSeededRandom(path + ":" + (values.seed ?? "")),
      call: (child, inputs, key) => invoke(child, inputs, key, signal, tick, undefined, settings),
    }, status, settings);
    if (operation.owner) { status("started"); status("running"); }
    try {
      const work = () => {
        signal.throwIfAborted();
        return operation.execute(structuredClone(values), run);
      };
      const output = operation.schedule ? operation.schedule(work, run) : work();
      if (!output?.then) return finish(output);
      // Release the caller even if a provider ignores cancellation.
      let abort;
      return new Promise((resolve, reject) => {
        abort = () => reject(signal.reason);
        if (signal.aborted) abort();
        else signal.addEventListener("abort", abort, {once: true});
        Promise.resolve(output).then(resolve, reject);
      }).finally(() => signal.removeEventListener("abort", abort)).then(finish).catch(fail);
    } catch (error) { return fail(error); }
  }

  function begin(recovery) {
    check(!active, "Execution already active");
    active = new AbortController();
    state = "running";
    trace = [];
    ++serial;
    scope = createOperationScope(engine, active.signal, context, recovery, trace);
    notify("running", root.def.id);
    return active;
  }
  function close() {
    scope.close();
    manualCancel = scope = runningInput = active = null;
    paused = false;
    wake();
    notify(state, root.def.id);
  }

  // A manual host can acknowledge a committed synchronous step externally.
  // Compilation owns ordering, including the phase boundaries.
  function manual() {
    check(root.flow === "Linear" && !Object.keys(root.def.inputs).length &&
      !Object.keys(root.def.outputs).length && root.waves.every(([row]) =>
        row.plan.def.execute && !Object.keys(row.plan.def.inputs).length &&
        row.repeat === 1 && row.step.when === undefined), "Expected linear manual operations");
    const controller = begin();
    let index = 0;
    let receipt;
    manualCancel = () => end("cancelled");
    const current = () => controller === active && !controller.signal.aborted ? root.waves[index]?.[0] : undefined;
    function end(result, cause) {
      if (!current()) return;
      state = result;
      if (cause || result !== "finished") controller.abort(cause);
      close();
    }
    return Object.freeze({
      get id() { return current()?.step.id; },
      get state() { return state; },
      execute() {
        const row = current();
        check(row, "No active operation");
        if (receipt) return structuredClone(receipt);
        const result = invoke(row.plan.def, {}, root.def.id + "/" + row.step.id + "#0", controller.signal, serial, row.step.config);
        check(!result?.then, "Manual operations must be synchronous");
        receipt = structuredClone(result);
        return result;
      },
      acknowledge() {
        check(current(), "No active operation");
        receipt = undefined;
        if (index + 1 === root.waves.length) end("finished");
        else ++index;
      },
      fail: cause => end("failed", cause),
      cancel: () => end("cancelled"),
    });
  }

  async function run(values = {}, { record = false, force = false, step = false, recovery, signal: parent } = {}) {
    if (record) requireRecordable(root.identity);
    const controller = begin(recovery), { signal } = controller;
    const stop = () => { if (active === controller) cancel(); };
    if (parent?.aborted) stop();
    else parent?.addEventListener("abort", stop, { once: true });
    const staged = new Map(), tick = serial;
    let remaining = 4096;
    async function gate(branch) {
      while (paused && !branch.aborted) await new Promise(resolve => waiters.push(resolve));
      branch.throwIfAborted();
    }
    async function execute(plan, input, path, branch, config, settings=context) {
      const { def, waves } = plan;
      remaining -= 1 + (def.internalInvocations ?? 0);
      check(remaining >= 0, "Execution limit reached");
      await gate(branch);
      if (!waves) {
        const key = def.pure && canonical(input), prior = cache.get(path);
        const reuse = !force && def.pure === true && prior?.key === key;
        trace.push({ path, action: reuse ? "reuse" : "execute" });
        const value = reuse ? prior.value : await invoke(def, input, path, branch, tick, config, settings);
        await gate(branch);
        if (def.pure === true) staged.set(path, { key, value });
        return value;
      }
      if (plan!==root && def.context) settings={...settings,...def.context};
      const data = new Map([["input", ports(def.inputs, def.defaults ? {...def.defaults,...input} : input,registry)]]);
      function read(ref) {
        if (typeof ref!=="string") {
          if (ref.items) return ref.items.map(read);
          if (ref.fields) return map(ref.fields);
          return structuredClone(ref.value);
        }
        const [source, port] = ref.split(".");
        return data.get(source)[port];
      }
      const map = bindings => Object.fromEntries(entries(bindings ?? {}).map(([k, v]) => [k, read(v)]));
      async function perform({ plan, step, repeat }, child) {
        const id = path + "/" + step.id;
        let output;
        if (step.when !== undefined && !read(step.when)) {
          output = map(step.otherwise);
          trace.push({ path: id, action: "skip" });
        } else {
          for (let i = 0; i < repeat; i++)
            output = await execute(plan, map(step.bind), id + "#" + i, child, step.config, settings);
        }
        await gate(child);
        return [step.id, output];
      }
      async function select(wave) {
        const key = path + "/@winner";
        const choice = plan.flow === "Choice" ? read(def.choose) : scope.outputs.get(key);
        if (choice !== undefined) {
          const row = wave.find(row => row.step.id === choice);
          check(row, "Unknown branch " + choice);
          return perform(row, branch);
        }
        const controllers = wave.map(() => new AbortController());
        const abortChildren = () => controllers.forEach(child => child.abort(branch.reason));
        if (branch.aborted) abortChildren();
        else branch.addEventListener("abort", abortChildren, { once: true });
        const jobs = wave.map((row, i) => perform(row, controllers[i].signal).catch(error => {
          controllers[i].abort(error);
          throw error;
        }));
        let winner;
        try {
          const result = await (plan.flow === "FirstSuccess" ? Promise.any(jobs) : Promise.race(jobs));
          winner = result[0];
          branch.throwIfAborted();
          scope.outputs.set(key, winner);
          return result;
        } finally {
          for (const [i, controller] of controllers.entries()) {
            if (wave[i].step.id !== winner) controller.abort();
          }
          // The winning branch can pass a live handle to its parent.
          if (!winner || !Object.values(wave[0].plan.def.outputs).includes("handle"))
            branch.removeEventListener("abort", abortChildren);
        }
      }
      for (const wave of waves) {
        await gate(branch);
        if (plan.branching && wave[0].phase === "during") {
          const [id, value] = await select(wave);
          data.set("winner", { id });
          data.set("result", value);
        } else {
          const results = await Promise.all(wave.map(row => perform(row, branch)));
          for (const [id, out] of results) data.set(id, out);
        }
        if (step && path === root.def.id && wave !== waves.at(-1)) paused = true;
      }
      return ports(def.outputs, map(def.publish),registry);
    }
    try {
      const input = runningInput = structuredClone(values);
      const output = await execute(root, input, root.def.id, signal);
      await gate(signal);
      const result = record ? recordExecution(compiled, input, output, trace) : structuredClone(output);
      last = structuredClone({ input, output });
      cache = staged;
      state = "finished";
      return result;
    } catch (e) {
      if (!signal.aborted) {
        state = "failed";
        controller.abort(e);
      }
      throw e;
    } finally {
      parent?.removeEventListener("abort", stop);
      close();
    }
  }
  const api = Object.freeze({
    bindEvents,
    subscribe(listener) {
      check(typeof listener === "function", "Expected lifecycle listener");
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    bindTrigger(type, inputs, report) {
      check(engine && typeof type === "string" && typeof inputs === "function" &&
        typeof report === "function", "Expected an installed event binding");
      return eventsFor(engine).subscribe(type, event => {
        if (paused || active) return;
        try {
          const value = inputs(event.payload);
          if (value !== undefined) run(value).then(out => report(null, out), report);
        } catch (error) { report(error); }
      });
    },
    run,
    cancel,
    manual,
    fork: () => createInstance(resolveCurrent(), engine, resolveCurrent),
    evolving: (initial, port) => evolving(api, initial, port),
    async reproduce(receipt) {
      const body = readReceipt(receipt);
      resolveCurrent();
      return replay(api, receipt, body,compiled.migrations);
    },
    get lock() { return fingerprint(root.identity); },
    operationId(step, iteration = 0) {
      return scope?.operationId(root.def.id + "/" + step + "#" + iteration);
    },
    progress(step, iteration = 0) {
      return scope?.progress(root.def.id + "/" + step + "#" + iteration);
    },
    get identity() { return structuredClone(root.identity); },
    snapshot() {
      check(scope && active && !active.signal.aborted, "Expected active installed composition");
      requireRecordable(root.identity);
      return structuredClone({ schema: "nexus.operation-run/2", lock: api.lock,
        inputs: runningInput, serial, operations: scope.snapshot() });
    },
    restore(record) {
      const legacy = record?.schema === "nexus.operation-run/1";
      check(engine && !active && (legacy || record?.schema === "nexus.operation-run/2") &&
        matchesLock(root.identity, record.lock, legacy,compiled.migrations) &&
        Number.isSafeInteger(record.serial) && record.serial > 0, "Incompatible operation snapshot");
      resolveCurrent();
      const { inputs, operations } = structuredClone(record);
      serial = record.serial - 1;
      return run(inputs, { recovery: operations, force: true });
    },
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
