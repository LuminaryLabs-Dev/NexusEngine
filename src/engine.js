import {
  createWorld,
  createScheduler
} from "./ecs.js";
import { installRuntimeKit } from "./runtime-kit.js";
import { createSequenceNodeRuntime } from "./core-domains/runtime/sequence/runtime/sequence-node-runtime.js";
import { createSequenceRuntime } from "./core-domains/runtime/sequence/runtime/sequence-runtime.js";
import {
  createEventSurface,
  createLifecycleSurface,
  createQuerySurface,
  createResourceSurface
} from "./core-domains/runtime/realtime/contracts/surfaces.js";
import { createRealtimeKit } from "./core-domains/runtime/realtime/kits/realtime-kit/index.js";
import { createSequenceKit } from "./core-domains/runtime/sequence/kits/sequence-kit/index.js";
import { createRuntimeLifecycleKit } from "./core-domains/runtime/kits/runtime-lifecycle-kit/index.js";
import { createTickContextScheduler } from "./core-domains/runtime/realtime/contracts/tick-context-scheduler.js";

function assertSurface(surface) {
  if (!surface || typeof surface.subscribe !== "function" || typeof surface.publish !== "function") {
    throw new TypeError("Expected a subscribable surface.");
  }
}

function number(value, fallback) {
  const next = Number(value);
  return Number.isFinite(next) ? next : fallback;
}

function array(value) {
  if (value === undefined || value === null) return [];
  return Array.isArray(value) ? value : [value];
}

function clone(value) {
  return value === undefined ? undefined : structuredClone(value);
}

function defaultDomainKits(options) {
  if (options.domainKits === false) return [];
  if (Array.isArray(options.domainKits)) return options.domainKits;
  return [
    createRuntimeLifecycleKit(options.runtime ?? {}),
    createRealtimeKit(options.realtime ?? {}),
    createSequenceKit(options.sequence ?? {})
  ];
}

function groupRecords(records, kind, keySelector) {
  const grouped = new Map();
  for (const record of records) {
    if (record.kind !== kind) continue;
    const key = keySelector(record);
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key).push(record);
  }
  return grouped;
}

function reconcileQuerySurface(surface, world) {
  const nextMembers = new Set(world.query(...surface.components));
  const previousMembers = surface.members ?? new Set();
  const entered = [];
  const exited = [];

  for (const entity of nextMembers) if (!previousMembers.has(entity)) entered.push(entity);
  for (const entity of previousMembers) if (!nextMembers.has(entity)) exited.push(entity);

  const initialized = surface.initialized === true;
  surface.members = nextMembers;
  surface.initialized = true;

  if (!initialized && entered.length === 0 && exited.length === 0) return null;
  if (entered.length === 0 && exited.length === 0) return null;

  return {
    kind: "query",
    label: surface.label,
    components: surface.components.slice(),
    current: Array.from(nextMembers),
    entered,
    exited
  };
}

function publishSurfaceBatch(surface, batch, context) {
  if (batch === null || batch === undefined) return;
  if (Array.isArray(batch) && batch.length === 0) return;
  if (batch.kind === "query" && batch.entered.length === 0 && batch.exited.length === 0) return;
  surface.publish(batch, context);
}

function stableUnique(values) {
  return Array.from(new Set(values)).sort((left, right) => String(left).localeCompare(String(right)));
}

function createDirtySummary(journal = []) {
  const resources = [];
  const components = [];
  const entitiesAdded = [];
  const entitiesRemoved = [];

  for (const record of journal) {
    if (record.kind === "resource") resources.push(record.resource?.name ?? String(record.resource ?? ""));
    if (record.kind === "component") {
      components.push(`${record.entity}:${record.component?.name ?? String(record.component ?? "")}`);
    }
    if (record.kind === "entity" && record.action === "add") entitiesAdded.push(record.entity);
    if (record.kind === "entity" && record.action === "remove") entitiesRemoved.push(record.entity);
  }

  return Object.freeze({
    resources: Object.freeze(stableUnique(resources)),
    components: Object.freeze(stableUnique(components)),
    entitiesAdded: Object.freeze(stableUnique(entitiesAdded)),
    entitiesRemoved: Object.freeze(stableUnique(entitiesRemoved))
  });
}

export function createEngine(options = {}) {
  const world = options.world ?? createWorld();
  const scheduler = createTickContextScheduler(options.scheduler ?? createScheduler());
  const clock = options.clock ?? { delta: 1 / 60, elapsed: 0, frame: 0 };
  const renderer = options.renderer ?? null;
  const shaderRegistry = options.shaderRegistry ?? null;
  const materialRegistry = options.materialRegistry ?? null;
  const registry = { event: [], resource: [], query: [], lifecycle: [] };
  const tickOptions = options.tick && typeof options.tick === "object" ? options.tick : {};
  const maxDelta = Math.max(0, number(tickOptions.maxDelta, 1 / 15));
  // Opt in to detached clock metadata for frame consumers that do not
  // need a recursive copy of the entire host. Node context stays live.
  const clockFrames = tickOptions.sequenceFrameMetadata === "clock";
  const rejectReentry = tickOptions.rejectReentry !== false;
  const tickState = {
    running: false,
    current: null,
    lastCommit: null,
    revision: Math.max(0, Math.floor(number(tickOptions.initialRevision, clock.frame ?? 0)))
  };

  const tickCheckpoints = new Map();
  let checkpointOrder = [];
  let operationRunning = false;
  let operationRevision = 0;
  async function commitOperation({ persist, maxRecords = 100000 } = {}) {
    if (tickState.running || operationRunning) throw new Error("Operation commit re-entry is not allowed.");
    const journal = world.peekJournal();
    if (journal.length > maxRecords) throw new Error("Operation journal budget exceeded; persist/reconcile pending mutations before continuing.");
    const context = { engine, world, scheduler, clock, operationId: `operation:${operationRevision + 1}`, frame: clock.frame, delta: 0, elapsed: clock.elapsed };
    const memberships = registry.query.map(surface => ({ surface, members: new Set(surface.members ?? []), initialized: surface.initialized }));
    operationRunning = true;
    try {
      // Persist first. Delivery is at-least-once on observer failure; acknowledgement is last.
      if (persist) await persist({ operationId: context.operationId, dirty: createDirtySummary(journal), recordCount: journal.length });
      for (const surface of registry.event) publishSurfaceBatch(surface, journal.filter(r => r.kind === "event" && r.event.name === surface.event.name), context);
      for (const surface of registry.resource) publishSurfaceBatch(surface, journal.filter(r => r.kind === "resource" && r.resource.name === surface.resource.name), context);
      for (const surface of registry.query) publishSurfaceBatch(surface, reconcileQuerySurface(surface, world), context);
      for (const surface of registry.lifecycle) {
        const batch = [{ kind: "lifecycle", topic: "operation", stage: "commit", operationId: context.operationId }];
        if (!surface.topics?.length || surface.topics.includes("operation")) publishSurfaceBatch(surface, batch, context);
      }
      world.acknowledgeJournal(journal);
      operationRevision++;
      return { operationId: context.operationId, committed: true, recordCount: journal.length, pending: world.pendingMutations() };
    } catch (error) {
      for (const {surface, members, initialized} of memberships) { surface.members = members; surface.initialized = initialized; }
      throw error;
    } finally { operationRunning = false; }
  }

  function registerSurface(surface) {
    assertSurface(surface);
    if (!registry[surface.kind]) throw new Error(`Unsupported surface kind: ${surface.kind}`);
    registry[surface.kind].push(surface);
    return surface;
  }

  function unregisterSurface(surface) {
    assertSurface(surface);
    if (!registry[surface.kind]) return false;
    const index = registry[surface.kind].indexOf(surface);
    if (index === -1) return false;
    registry[surface.kind].splice(index, 1);
    surface.dispose();
    return true;
  }

  function eventSurface(eventDefinition, surfaceOptions = {}) {
    return registerSurface(createEventSurface(eventDefinition, surfaceOptions));
  }

  function resourceSurface(resourceDefinition, surfaceOptions = {}) {
    return registerSurface(createResourceSurface(resourceDefinition, surfaceOptions));
  }

  function querySurface(components, surfaceOptions = {}) {
    return registerSurface(createQuerySurface(components, surfaceOptions));
  }

  function lifecycleSurface(surfaceOptions = {}) {
    return registerSurface(createLifecycleSurface(surfaceOptions));
  }

  function tick(delta = clock.delta) {
    if (operationRunning) throw new Error("Cannot tick during an operation commit.");
    if (tickState.running) {
      if (rejectReentry) throw new Error("NexusEngine tick re-entry is not allowed.");
      return world;
    }

    // Optional checkpoints enlist external closure/provider state alongside ECS
    // setter transactions. Observers must not assume external side effects roll back.
    const beforeClock = { delta: clock.delta, elapsed: clock.elapsed, frame: clock.frame };
    const beforeRevision = tickState.revision;
    const beforeCommit = tickState.lastCommit;
    const checkpointValues = [];
    const atomic = tickOptions.atomic === true || tickCheckpoints.size > 0;
    const queryMembership = atomic ? registry.query.map(surface => ({surface, members: new Set(surface.members ?? []), initialized: surface.initialized})) : [];
    const requestedDelta = number(delta, clock.delta ?? 1 / 60);
    const nextDelta = Math.min(maxDelta, Math.max(0, requestedDelta));
    clock.delta = nextDelta;
    clock.elapsed = number(clock.elapsed, 0) + nextDelta;
    clock.frame = number(clock.frame, 0) + 1;
    tickState.revision += 1;

    const tickContext = Object.freeze({
      tickId: `tick:${tickState.revision}`,
      frame: clock.frame,
      revision: tickState.revision,
      delta: clock.delta,
      elapsed: clock.elapsed
    });

    tickState.running = true;
    tickState.current = tickContext;
    world.__nexusClock = clock;
    world.__nexusTickContext = tickContext;
    world.__nexusRenderer = renderer;

    try {
      checkpointOrder ??= [...tickCheckpoints.values()].sort((a, b) =>
        a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
      for (const checkpoint of checkpointOrder) {
        const value = checkpoint.capture();
        if (value && typeof value.then === "function") throw new TypeError("Tick checkpoints must capture synchronously.");
        checkpointValues.push({checkpoint, value});
      }
      const execute = () => {
      const lifecycleBatch = [{
        kind: "lifecycle",
        topic: "tick",
        stage: "start",
        tickId: tickContext.tickId,
        revision: tickContext.revision,
        frame: clock.frame,
        delta: clock.delta,
        elapsed: clock.elapsed
      }];
      let journal = [];

      scheduler.run(world, {
        onPhaseStart(phaseName) {
          lifecycleBatch.push({
            kind: "lifecycle",
            topic: "phase",
            stage: "start",
            phase: phaseName,
            tickId: tickContext.tickId,
            revision: tickContext.revision,
            frame: clock.frame,
            delta: clock.delta,
            elapsed: clock.elapsed
          });
        },
        onPhaseEnd(phaseName) {
          lifecycleBatch.push({
            kind: "lifecycle",
            topic: "phase",
            stage: "end",
            phase: phaseName,
            tickId: tickContext.tickId,
            revision: tickContext.revision,
            frame: clock.frame,
            delta: clock.delta,
            elapsed: clock.elapsed
          });
        },
        onDrain({ journal: drainedJournal }) {
          journal = drainedJournal.slice();
        }
      }, tickContext);

      const journalContext = {
        engine,
        world,
        scheduler,
        clock,
        tickContext,
        tickId: tickContext.tickId,
        revision: tickContext.revision,
        frame: clock.frame,
        delta: clock.delta,
        elapsed: clock.elapsed
      };

      const eventGroups = groupRecords(journal, "event", (record) => record.event.name);
      const resourceGroups = groupRecords(journal, "resource", (record) => record.resource.name);
      const lifecycleRecords = journal
        .filter((record) => record.kind === "component" || record.kind === "entity")
        .map((record) => ({ ...record, kind: "lifecycle", topic: record.kind }));

      for (const surface of registry.event) {
        publishSurfaceBatch(surface, eventGroups.get(surface.event.name) ?? null, journalContext);
      }
      for (const surface of registry.resource) {
        publishSurfaceBatch(surface, resourceGroups.get(surface.resource.name) ?? null, journalContext);
      }
      for (const surface of registry.query) {
        publishSurfaceBatch(surface, reconcileQuerySurface(surface, world), journalContext);
      }

      lifecycleBatch.push(...lifecycleRecords);
      lifecycleBatch.push({
        kind: "lifecycle",
        topic: "tick",
        stage: "end",
        tickId: tickContext.tickId,
        revision: tickContext.revision,
        frame: clock.frame,
        delta: clock.delta,
        elapsed: clock.elapsed,
        entityCount: world.entityCount
      });

      for (const surface of registry.lifecycle) {
        const topics = surface.topics ?? [];
        const batch = topics.length > 0
          ? lifecycleBatch.filter((record) => topics.includes(record.topic))
          : lifecycleBatch.slice();
        publishSurfaceBatch(surface, batch, journalContext);
      }

      if (engine.sequenceRuntime) engine.sequenceRuntime.tick(clock.delta);
      if (engine.sequenceNodeRuntime && engine.driveSequenceNodesWithTick !== false) {
        engine.sequenceNodeRuntime.frame({
          source: "engine",
          payload: { delta: clock.delta, elapsed: clock.elapsed, frame: clock.frame },
          frame: clock.frame,
          delta: clock.delta,
          elapsed: clock.elapsed,
          meta: clockFrames ? { clock, tickContext } : { engine, world, clock, tickContext }
        });
      }

      // Let enlisted owners veto a stale draft after all systems and before
      // the atomic journal is released. Verification is synchronous and read-only.
      for (const {checkpoint, value} of checkpointValues) {
        const result = checkpoint.verify?.(value);
        if (result && typeof result.then === "function") throw new TypeError("Tick checkpoint verification must be synchronous.");
      }
      const simulationApi = engine.n?.simulation;
      const committedSimulation = simulationApi?.getCommittedFrame?.() ?? null;
      tickState.lastCommit = Object.freeze({
        tickId: tickContext.tickId,
        frame: tickContext.frame,
        revision: tickContext.revision,
        delta: tickContext.delta,
        elapsed: tickContext.elapsed,
        simulation: committedSimulation ? Object.freeze({
          stepId: committedSimulation.stepId ?? null,
          revision: committedSimulation.revision ?? null,
          outcome: committedSimulation.outcome ?? "continue"
        }) : null,
        dirty: createDirtySummary(journal),
        committed: true
      });

      return world;
      };
      return atomic ? world.atomic(execute) : execute();
    } catch (error) {
      const errors = [error];
      for (const {checkpoint, value} of checkpointValues.reverse()) {
        try {
          const result = checkpoint.restore(value);
          if (result && typeof result.then === "function") throw new TypeError("Tick checkpoints must restore synchronously.");
        } catch (restoreError) { errors.push(restoreError); }
      }
      if (atomic) {
        Object.assign(clock, beforeClock);
        tickState.revision = beforeRevision;
        tickState.lastCommit = beforeCommit;
        for (const {surface,members,initialized} of queryMembership) { surface.members = members; surface.initialized = initialized; }
      }
      if (errors.length > 1) throw new AggregateError(errors, "Tick checkpoint restoration failed; external state requires recovery.");
      throw error;
    } finally {
      tickState.current = null;
      tickState.running = false;
      world.__nexusTickContext = null;
    }
  }

  const engine = {
    world,
    scheduler,
    clock,
    renderer,
    shaderRegistry,
    materialRegistry,
    __nexusSurfaceRegistry: registry,
    kit: null,
    kits: [],
    kitBindings: {},
    sequenceRuntime: options.sequenceRuntime ?? createSequenceRuntime(),
    sequenceNodeRuntime: options.sequenceNodeRuntime ?? createSequenceNodeRuntime({
      library: options.sequenceNodeLibrary,
      kitRegistry: options.sequenceKitRegistry,
      historyLimit: options.sequenceNodeHistoryLimit
    }),
    sequenceKitRegistry: { ...(options.sequenceKitRegistry ?? {}) },
    driveSequenceNodesWithTick: options.driveSequenceNodesWithTick ?? true,
    registerSurface,
    unregisterSurface,
    eventSurface,
    resourceSurface,
    querySurface,
    lifecycleSurface,
    installKit(kit, kitOptions = options) {
      return installRuntimeKit(engine, kit, kitOptions);
    },
    dispatchSequenceEvent(eventOrType, payload = {}, meta = {}) {
      return engine.sequenceNodeRuntime.dispatch(eventOrType, payload, meta);
    },
    startSequenceNode(id, payload = {}) {
      return engine.sequenceNodeRuntime.start(id, payload);
    },
    mountSequenceNode(nodeOrNodes, mountOptions = {}) {
      return engine.sequenceNodeRuntime.mount(nodeOrNodes, mountOptions);
    },
    registerSequenceNodeType(typeDefinition) {
      return engine.sequenceNodeRuntime.registerType(typeDefinition);
    },
    bindSequenceNodeSurfaces(planOrOptions = {}) {
      return engine.sequenceNodeRuntime.bindEngineSurfaces(planOrOptions);
    },
    bindSequenceNodeFrameDriver(frameOptions = {}) {
      return engine.sequenceNodeRuntime.bindFrameDriver(frameOptions);
    },
    registerTickCheckpoint(checkpoint) {
      if (tickState.running) throw new Error("Cannot change checkpoints during a tick.");
      if (!checkpoint || typeof checkpoint.id !== "string" || !checkpoint.id.trim()) throw new TypeError("Tick checkpoint requires an id.");
      for (const key of ["capture", "restore"]) {
        if (typeof checkpoint[key] !== "function" || checkpoint[key].constructor?.name === "AsyncFunction") throw new TypeError(`Tick checkpoint requires synchronous ${key}.`);
      }
      if (checkpoint.verify !== undefined && (typeof checkpoint.verify !== "function" || checkpoint.verify.constructor?.name === "AsyncFunction"))
        throw new TypeError("Tick checkpoint requires synchronous verification.");
      const old = tickCheckpoints.get(checkpoint.id);
      if (old && (old.capture !== checkpoint.capture || old.restore !== checkpoint.restore || old.verify !== checkpoint.verify)) throw new TypeError("Conflicting tick checkpoint.");
      if (!old) {
        tickCheckpoints.set(checkpoint.id, { id: checkpoint.id, capture: checkpoint.capture, restore: checkpoint.restore, verify: checkpoint.verify });
        checkpointOrder = null;
      }
      return checkpoint.id;
    },
    unregisterTickCheckpoint(id) {
      if (tickState.running) throw new Error("Cannot change checkpoints during a tick.");
      if (!tickCheckpoints.delete(id)) return false;
      checkpointOrder = null;
      return true;
    },
    getTickSnapshot() {
      if (tickState.running) throw new Error("Cannot capture clock state during a tick.");
      return clone({ schema: "nexusengine.tick-snapshot/1",
        clock: { delta: clock.delta, elapsed: clock.elapsed, frame: clock.frame },
        revision: tickState.revision, lastCommit: tickState.lastCommit });
    },
    loadTickSnapshot(snapshot) {
      if (tickState.running) throw new Error("Cannot restore clock state during a tick.");
      if (!snapshot || snapshot.schema !== "nexusengine.tick-snapshot/1"
        || !snapshot.clock || !Number.isFinite(snapshot.clock.delta) || snapshot.clock.delta < 0
        || snapshot.clock.delta > maxDelta || !Number.isFinite(snapshot.clock.elapsed) || snapshot.clock.elapsed < 0
        || !Number.isSafeInteger(snapshot.clock.frame) || snapshot.clock.frame < 0
        || !Number.isSafeInteger(snapshot.revision) || snapshot.revision < 0
        || (snapshot.lastCommit !== null && (snapshot.lastCommit?.committed !== true
          || snapshot.lastCommit.revision !== snapshot.revision || snapshot.lastCommit.frame !== snapshot.clock.frame
          || snapshot.lastCommit.tickId !== `tick:${snapshot.revision}`
          || snapshot.lastCommit.delta !== snapshot.clock.delta || snapshot.lastCommit.elapsed !== snapshot.clock.elapsed))) {
        throw new TypeError("Invalid tick snapshot.");
      }
      const value = clone(snapshot);
      Object.assign(clock, { delta: value.clock.delta, elapsed: value.clock.elapsed, frame: value.clock.frame });
      tickState.revision = value.revision;
      tickState.lastCommit = value.lastCommit;
      return engine.getTickSnapshot();
    },
    getLastTickCommit() {
      return clone(tickState.lastCommit);
    },
    getCurrentTickContext() {
      return tickState.current;
    },
    isTicking() {
      return tickState.running;
    },
    commitOperation,
    getOperationDiagnostics: () => ({ revision: operationRevision, committing: operationRunning, ...world.pendingMutations() }),
    tick
  };

  for (const surface of options.surfaces ?? []) registerSurface(surface);

  engine.sequenceRuntime.bind(engine);
  engine.sequenceNodeRuntime.bind(engine);

  for (const kit of defaultDomainKits(options)) engine.installKit(kit, options);

  if (options.sequenceNodes) engine.sequenceNodeRuntime.mount(options.sequenceNodes);
  if (options.bindSequenceNodeSurfaces) {
    engine.sequenceNodeRuntime.bindEngineSurfaces(options.bindSequenceNodeSurfaces);
  }
  if (options.autoStartSequenceNodes) {
    for (const node of array(options.sequenceNodes)) {
      if (node?.id) engine.sequenceNodeRuntime.start(node.id);
    }
  }

  for (const kit of options.kits ?? []) engine.installKit(kit, options);
  if (options.kit) engine.installKit(options.kit, options);

  return engine;
}
