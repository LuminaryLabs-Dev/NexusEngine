function assertFunction(value, message) {
  if (typeof value !== "function") {
    throw new TypeError(message);
  }
}

function createSurfaceBase(kind, label, metadata = {}) {
  const listeners = new Set();
  let current = kind === "query" ? { kind, current: [], entered: [], exited: [] } : [];
  let disposed = false;

  return {
    kind,
    label: label ?? kind,
    metadata: Object.freeze({ kind, label: label ?? kind, ...metadata }),

    subscribe(listener) {
      if (disposed) {
        throw new Error(`Cannot subscribe to a disposed ${kind} surface.`);
      }

      assertFunction(listener, `${kind} surface subscribers must be functions.`);
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },

    publish(batch, context = {}) {
      if (disposed) {
        return batch;
      }

      current = batch;

      for (const listener of Array.from(listeners)) {
        listener(batch, context);
      }

      return batch;
    },

    snapshot() {
      return current;
    },

    dispose() {
      disposed = true;
      listeners.clear();
    }
  };
}

export function createEventSurface(eventDefinition, options = {}) {
  if (!eventDefinition || eventDefinition.kind !== "event") {
    throw new TypeError("createEventSurface expects an event definition.");
  }

  return Object.freeze({
    ...createSurfaceBase("event", options.label ?? eventDefinition.name, {
      event: eventDefinition
    }),
    event: eventDefinition
  });
}

export function createResourceSurface(resourceDefinition, options = {}) {
  if (!resourceDefinition || resourceDefinition.kind !== "resource") {
    throw new TypeError("createResourceSurface expects a resource definition.");
  }

  return Object.freeze({
    ...createSurfaceBase("resource", options.label ?? resourceDefinition.name, {
      resource: resourceDefinition
    }),
    resource: resourceDefinition
  });
}

export function createQuerySurface(components, options = {}) {
  if (!Array.isArray(components) || components.length === 0) {
    throw new TypeError("createQuerySurface expects a non-empty component array.");
  }

  return {
    ...createSurfaceBase("query", options.label ?? components.map((component) => component.name).join("+"), {
      components: components.slice()
    }),
    components: components.slice(),
    initialized: false,
    members: new Set()
  };
}

export function createLifecycleSurface(options = {}) {
  const topics = Array.isArray(options) ? options : options.topics;
  const normalizedTopics = Array.isArray(topics) && topics.length > 0
    ? topics.slice()
    : ["tick", "phase", "entity", "component"];

  return Object.freeze({
    ...createSurfaceBase("lifecycle", (options && options.label) ?? "lifecycle", {
      topics: normalizedTopics
    }),
    topics: normalizedTopics,
    includesTopic(topic) {
      return normalizedTopics.includes(topic);
    }
  });
}

// Native events and ECS batches share a per-host queue. Only matching fields
// and explicitly addressed operation handles are looked up at delivery time.
const routers = new WeakMap();
export function eventsFor(engine) {
  if (routers.has(engine)) return routers.get(engine);
  const routes = new Map(), handles = new Map(), queue = [];
  let number = 0, dispatching = false, listeners = 0;

  function subscribe(type, listener, { field = null, value = null, operationId } = {}) {
    if (typeof type !== "string" || !type || typeof listener !== "function" ||
        (field !== null && typeof field !== "string")) throw TypeError("Invalid event subscription");
    const fields = routes.get(type) ?? new Map(), index = fields.get(field) ?? new Map();
    const bucket = index.get(value) ?? new Set();
    const entry = { type, field, value, listener, operationId, active: true };
    if (operationId) {
      const target = handles.get(operationId) ?? new Set();
      target.add(entry);
      handles.set(operationId, target);
    }
    bucket.add(entry);
    index.set(value, bucket);
    fields.set(field, index);
    routes.set(type, fields);
    listeners++;
    return () => {
      if (!bucket.delete(entry)) return;
      entry.active = false;
      listeners--;
      if (operationId) {
        const target = handles.get(operationId);
        target.delete(entry);
        if (!target.size) handles.delete(operationId);
      }
      if (!bucket.size) index.delete(value);
      if (!index.size) fields.delete(field);
      if (!fields.size) routes.delete(type);
    };
  }

  function dispatch(input, payload = {}, meta = {}) {
    const record = typeof input === "string" ? { type: input } : input;
    if (!record?.type || typeof record.type !== "string") throw TypeError("Expected an event type");
    const event = structuredClone({
      id: record.id ?? "event-" + ++number, type: record.type,
      payload: record.payload ?? payload, source: record.source ?? meta.source ?? "runtime",
      target: record.target ?? null, frame: record.frame ?? meta.frame ?? null,
      delta: record.delta ?? meta.delta ?? null, elapsed: record.elapsed ?? meta.elapsed ?? null,
      time: record.time ?? engine.clock?.elapsed ?? null, meta: { ...record.meta, ...meta },
    });
    queue.push(event);
    if (dispatching) return event;
    dispatching = true;
    try {
      for (let i = 0; i < queue.length; i++) {
        const next = queue[i], target = next.meta.operationId;
        const recipients = [];
        if (target) {
          for (const entry of handles.get(target) ?? []) {
            if (entry.type === next.type && (entry.field === null ||
                next.payload?.[entry.field] === entry.value)) recipients.push(entry);
          }
        } else {
          for (const [field, index] of routes.get(next.type) ?? []) {
            const bucket = index.get(field === null ? null : next.payload?.[field]);
            if (bucket) recipients.push(...bucket);
          }
        }
        for (const entry of recipients) if (entry.active) entry.listener(next);
      }
    } finally {
      queue.length = 0;
      dispatching = false;
    }
    return event;
  }

  function bind(surface, type, project = record => record?.payload ?? record) {
    return surface.subscribe((batch, context) => {
      const records = Array.isArray(batch) && surface.kind ? batch : [batch];
      for (const record of records) {
        const data = project(record, context);
        if (data != null) dispatch(type, data);
      }
    });
  }
  const router = Object.freeze({ subscribe, dispatch, bind, listenerCount: () => listeners });
  routers.set(engine, router);
  return router;
}
