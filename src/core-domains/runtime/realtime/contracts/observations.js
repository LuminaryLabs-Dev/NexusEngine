import { eventsFor } from "./surfaces.js";

// Paths only address the observation's own data, the current event, or a
// resource explicitly exposed by the host. No access to the engine object.
function segments(path) {
  if (typeof path !== "string" || path.split(".").some(key => !key ||
      ["__proto__", "prototype", "constructor"].includes(key)))
    throw TypeError("Invalid observation path " + path);
  return path.split(".");
}

function read(row, path) {
  return segments(path).reduce((value, key) =>
    value != null && Object.hasOwn(value, key) ? value[key] : undefined, row);
}

function assign(row, changes) {
  for (const [path, value] of Object.entries(changes ?? {})) {
    const parts = segments(path);
    const key = parts.pop();
    let target = row.state;
    for (const part of parts) {
      if (!Object.hasOwn(target, part)) target[part] = {};
      target = target[part];
    }
    const old = Object.hasOwn(target, key) ? target[key] : 0;
    target[key] = typeof value !== "string" ? structuredClone(value) :
      /^[+-]\d+(\.\d+)?$/.test(value) ? Number(old) + Number(value) :
      value.startsWith("$") ? structuredClone(read(row, value.slice(1))) : value;
  }
}

const comparisons = {
  equals: (a,b) => a === b, notEquals: (a,b) => a !== b,
  gt: (a,b) => a > b, gte: (a,b) => a >= b, lt: (a,b) => a < b, lte: (a,b) => a <= b,
  includes: (a,b) => (Array.isArray(a) || typeof a === "string") && a.includes(b),
  exists: (a,b) => (a != null) === b,
};

function match(rule, row) {
  if (!rule) return true;
  if (rule.all) return rule.all.every(child => match(child, row));
  if (rule.any) return rule.any.some(child => match(child, row));
  if (rule.not) return !match(rule.not, row);
  const value = read(row, rule.path);
  return Object.keys(rule).every(key => key === "path" || comparisons[key](value, rule[key]));
}

function validateRule(rule) {
  if (!rule || typeof rule !== "object") throw TypeError("Expected observation condition");
  if (rule.all || rule.any) {
    const children = rule.all ?? rule.any;
    if (!Array.isArray(children) || !children.length) throw TypeError("Expected condition list");
    children.forEach(validateRule);
  } else if (rule.not) validateRule(rule.not);
  else {
    segments(rule.path);
    if (Object.keys(rule).length < 2 ||
        Object.keys(rule).some(k => k !== "path" && !Object.hasOwn(comparisons, k)))
      throw TypeError("Unknown observation comparison");
  }
}

function validateWrite({ write }) {
  if (write !== undefined && (!write || typeof write !== "object" || Array.isArray(write)))
    throw TypeError("Expected named writes");
  for (const [path, value] of Object.entries(write ?? {})) {
    segments(path);
    if (typeof value === "string" && value.startsWith("$")) segments(value.slice(1));
  }
}

function validateWatch(config) {
  const { event, surface, where, until } = config;
  if ((event !== undefined) === (surface !== undefined))
    throw TypeError("Specify one event or surface");
  if (event !== undefined && !(Array.isArray(event) ? event.length &&
      event.every(name => typeof name === "string" && name) : typeof event === "string" && event))
    throw TypeError("Expected event names");
  if (surface !== undefined && (typeof surface !== "string" || !surface))
    throw TypeError("Expected a named surface");
  if (where !== undefined) validateRule(where);
  if (until !== undefined) validateRule(until);
  validateWrite(config);
}

function observe({ state = {} }, run) {
  const { engine, config, operationId } = run;
  const { event, surface, where, until, write } = config;
  const handle = run.watch((done, fail, saved) => {
    const row = { state: saved?.state ?? state };
    let ended = false;
    function accept(record) {
      if (ended) return;
      try {
        row.event = record;
        if (!match(where, row)) return;
        assign(row, write);
        if (match(until, row)) {
          ended = true;
          done(structuredClone(row));
        }
      } catch (error) { ended = true; fail(error); }
    }
    const releases = [];
    if (surface !== undefined) {
      const own = surface === "tick";
      const source = own ? engine.lifecycleSurface({ topics: ["tick"] }) :
        Object.values(engine.__nexusSurfaceRegistry).flat().find(item => item.label === surface);
      if (!source) throw Error("Unavailable surface " + surface);
      releases.push(source.subscribe(batch => {
        for (const record of Array.isArray(batch) ? batch : [batch]) {
          if (own && record.stage !== "end") continue;
          accept({ type: surface, payload: record.payload ?? record });
        }
      }));
      if (own) releases.push(() => engine.unregisterSurface(source));
    } else {
      for (const type of new Set([event].flat())) {
        releases.push(eventsFor(engine).subscribe(type, accept, { operationId }));
      }
    }
    return {
      cancel() { for (const off of releases) off(); },
      snapshot: () => ({ state: structuredClone(row.state) }),
    };
  });
  return run.wait(handle);
}

export function realtimeOperations(resources = {}) {
  return [
    {
      id: "realtime.watch", version: "1", inputs: {}, optionalInputs: { state: "object" },
      outputs: { state: "object", event: "object" }, validateConfig: validateWatch, execute: observe,
    },
    {
      id: "realtime.emit", version: "1", inputs: { type: "string", payload: "object" }, outputs: {},
      execute({ type, payload }, { engine }) {
        eventsFor(engine).dispatch(type, payload);
        return {};
      },
    },
    {
      id: "realtime.write", version: "1", inputs: {}, optionalInputs: { state: "object", event: "object" },
      outputs: { state: "object" },
      validateConfig(config) {
        validateWrite(config);
        if (config.resource !== undefined && !Object.hasOwn(resources, config.resource))
          throw TypeError("Resource is not writable " + config.resource);
      },
      execute({ state = {}, event }, { engine, config }) {
        const resource = config.resource === undefined ? null : resources[config.resource];
        if (resource) state = structuredClone(engine.world.getResource(resource) ?? state);
        assign({ state, event }, config.write);
        if (resource) engine.world.setResource(resource, structuredClone(state));
        return { state };
      },
    },
  ];
}
