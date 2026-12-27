import { eventsFor } from "../realtime/contracts/surfaces.js";
// An execution owns its subscriptions. Only portable handle IDs cross ports.
// Restoring an unfinished step recreates subscriptions with the owning kit.
import { operationsFor } from "../../../foundation/nexus.js";

const copy = structuredClone;
const counters = new WeakMap(), standalone = {};

export function createOperationScope(engine, signal, context, saved, trace) {
  const serial = (counters.get(engine ?? standalone) ?? 0) + 1;
  counters.set(engine ?? standalone, serial);
  const instance = "composition-" + serial;
  const handles = new Map(), outputs = new Map(saved?.outputs);
  const previous = new Map(saved?.handles);
  let order = saved?.order ?? 0;

  function release(reason) {
    for (const resource of handles.values()) resource.cancel(reason);
  }
  const abort = () => release(signal.reason);
  signal.addEventListener("abort", abort, { once: true });

  function get(token) {
    const resource = handles.get(token?.id);
    if (!resource) throw TypeError("Unknown operation handle");
    return resource;
  }

  async function first(tokens, successOnly = false) {
    const list = tokens.map(get);
    if (new Set(list).size !== list.length || !list.length)
      throw TypeError("Expected distinct active operations");
    const settled = list.filter(item => item.terminal).sort((a,b) => a.terminal.order - b.terminal.order);
    // Unsubscribe losers synchronously, before another event in this tick.
    const winner = await new Promise(resolve => {
      function choose(item) {
        if (successOnly && item.terminal.status !== "completed" &&
            list.some(peer => !peer.terminal || peer.terminal.status === "completed")) return;
        for (const peer of list) peer.listeners.delete(choose);
        for (const peer of list) if (peer !== item) peer.cancel();
        resolve(item);
      }
      const ready = successOnly ? settled.find(item => item.terminal.status === "completed") : settled[0];
      if (ready || settled.length === list.length) choose(ready ?? settled.at(-1));
      else for (const item of list) item.listeners.add(choose);
    });
    if (winner.terminal.status !== "completed") throw winner.error ?? Error("Operation failed");
    return { index: list.indexOf(winner), value: copy(winner.terminal.value) };
  }

  function start(id, subscribe, status, branch) {
    branch.throwIfAborted();
    if (handles.has(id)) throw Error("An operation can own only one pending handle");
    let subscription;
    function cleanup() {
      const resource = subscription;
      subscription = undefined;
      resource?.cancel?.();
    }
    const item = { listeners: new Set() };
    function finish(state, value, error) {
      if (item.terminal) return;
      item.terminal = { order: ++order, status: state, value };
      branch.removeEventListener("abort", stop);
      item.error = error;
      try { cleanup(); }
      catch (e) { item.error = e; item.terminal.status = "failed"; }
      status(item.terminal.status);
      for (const listener of [...item.listeners]) listener(item);
    }
    item.cancel = reason => finish("cancelled", null, reason);
    const stop = () => item.cancel(branch.reason);
    item.snapshot = () => item.terminal ? { terminal: item.terminal } :
      { state: subscription?.snapshot?.() ?? null };
    handles.set(id, item);
    const prior = previous.get(id);
    if (prior?.terminal) {
      item.terminal = prior.terminal;
      status(item.terminal.status);
    } else {
      try {
        if (branch !== signal) branch.addEventListener("abort", stop, { once: true });
        subscription = subscribe(value => finish("completed", value),
          error => finish("failed", null, error), prior?.state);
        if (item.terminal) cleanup();
      } catch (error) {
        finish("failed", null, error);
        throw error;
      }
    }
    return { id };
  }

  // Kit resources belong to one execution path. Only the executor calls the kit.
  function resources(base, status, settings=context) {
    const { path, signal: branch } = base;
    let local;
    const execution = {
      ...base, engine, get context() { return local ??= copy(settings); }, operationId: instance + "/" + path,
      watch: subscribe => start(path, subscribe, status, branch),
      watchEvent(type, accept, route) {
        return execution.watch((complete, fail) => {
          const cancel = eventsFor(engine).subscribe(type, ({payload}) => {
            if (branch.aborted) return;
            try { if (accept(payload)) complete(copy(payload)); }
            catch (error) { fail(error); }
          }, { ...route, operationId: execution.operationId });
          return { cancel };
        });
      },
      wait: token => first([token]).then(winner => winner.value),
      first,
      play: (effect, target) => operationsFor(engine).play(effect, target, execution),
    };
    return execution;
  }

  return {
    resources, outputs,
    owns: path => handles.has(path),
    operationId: path => handles.has(path) && !handles.get(path).terminal ? instance + "/" + path : undefined,
    progress(path) {
      const item = handles.get(path);
      return item && !item.terminal ? copy(item.snapshot().state) : undefined;
    },
    snapshot() {
      const resources = [...handles].map(([id, item]) => [id, item.snapshot()]);
      return copy({ order, handles: resources, outputs: [...outputs] });
    },
    close() {
      signal.removeEventListener("abort", abort);
      release();
    },
  };
}
