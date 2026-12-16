import { hashText, stableStringify } from "../../../../../foundation/stable-values.js";
import { validatePhysicsProvider } from "./contracts.js";
import { canonicalizePortableValue as portable } from "../../portable-value.js";

// This is the synchronous, checkpointable runtime profile. Inspection of an
// older descriptor-only provider remains available through validateProvider.
const schema = "nexusengine.physics-runtime-provider/1";
const clone = structuredClone;
function sync(value) {
  check(!value || typeof value.then!=="function","asynchronous provider operation");
  return value;
}
// Detect accidentally spliced checkpoints, including opaque native bytes.
// This is not authentication. Only restore snapshots from a trusted source.
const checksum = value => hashText(stableStringify(value));
const same = (a,b) => JSON.stringify(portable(a)) === JSON.stringify(portable(b));
function check(ok, message) {
  if (!ok) throw new TypeError("Physics runtime: " + message);
}
function list(input, key, label) {
  check(Array.isArray(input), "expected " + label);
  const result = new Map();
  for (const item of input) {
    const id = key(item);
    check(typeof id === "string" && id.trim() && !result.has(id), "invalid or duplicate " + label);
    result.set(id,item);
  }
  return result;
}
const bodyId = r => r.body.identity.id;
const colliderId = r => r.collider.identity.id;
const jointId = r => r.constraint.id;
const byId = r => r.id;
function triple(v) {
  check(Array.isArray(v) && v.length === 3 && Array.from(v).every(Number.isFinite), "invalid vector");
}

export function negotiateRuntime(provider, { fixedDelta, fallback = "reject", constraints = [], queries = [] } = {}) {
  const report = validatePhysicsProvider(provider);
  for (const name of [...report.requiredMethods,...report.implementedOptionalMethods])
    check(provider[name]?.constructor?.name!=="AsyncFunction","async method "+name);
  check(Number.isFinite(fixedDelta) && fixedDelta > 0 && fixedDelta <= 1/15, "invalid fixed delta");
  check(fallback === "reject" || fallback === "projected", "invalid fallback policy");
  check(Array.isArray(constraints) && Array.isArray(queries), "invalid capability request");
  for (const name of ["getSnapshot","loadSnapshot","syncConstraints","query"])
    check(report.implementedOptionalMethods.includes(name), "missing " + name);
  check(provider.id === report.id && report.id.length && report.version === (provider.version ?? null),
    "noncanonical provider identity");
  const caps = report.capabilities;
  check(caps && typeof caps === "object" && !Array.isArray(caps),"invalid runtime capabilities");
  for (const key of ["constraints","projectedConstraints","queries","shapes"]) {
    if (caps[key] === undefined) continue;
    list(caps[key], x => x, key);
  }
  const native = caps.constraints ?? [];
  const projected = fallback === "projected" ? caps.projectedConstraints ?? [] : [];
  for (const kind of constraints)
    check(native.includes(kind) || projected.includes(kind), "unsupported constraint " + kind);
  for (const query of queries) check(caps.queries?.includes(query), "unsupported query " + query);
  return {schema,providerId:report.id,version:report.version,deterministic:report.deterministic,
    fixedDelta,fallback,native,projected,queries:caps.queries ?? [],shapes:caps.shapes ?? [],
    breakMeasurement:caps.breakMeasurement ?? null};
}

function scene(profile, bodies, colliders, joints) {
  const records = list(bodies,bodyId,"bodies");
  const shapes = list(colliders,colliderId,"colliders");
  for (const {collider:c,shape,material} of shapes.values()) {
    check(records.has(c.attachment.bodyId) && c.attachment.shapeId === shape.id &&
      c.material.materialId === material.id, "invalid collider binding");
    check(profile.shapes.includes(shape.type), "unsupported shape " + shape.type);
  }
  const links = list(joints,jointId,"joints");
  for (const [id,{constraint:c,status}] of links) {
    check(["enabled","disabled","broken"].includes(status) && records.has(c.bodyA) &&
      records.has(c.bodyB) && c.bodyA !== c.bodyB, "invalid joint binding");
    if (status !== "enabled") { links.delete(id); continue; }
    const kind = c.type === "distance" && c.parameters.minimumDistance === 0 ? "distance-rope" : c.type;
    check(profile.native.includes(kind) || profile.projected.includes(kind), "unsupported constraint " + kind);
    if (c.breakPolicy.enabled) check(profile.breakMeasurement === "native-joint-impulse" ||
      profile.breakMeasurement === "core-coupled-joint-impulse" ||
      (profile.fallback === "projected" && profile.breakMeasurement === "core-projected-joint-impulse"),
      "missing joint reaction capability");
  }
  return {records,shapes,links};
}

function validateFrame(frame, stepId, profile, bindings, previous) {
  const { records, shapes, links } = bindings;
  check(frame.stepId === stepId && frame.deltaSeconds === profile.fixedDelta, "wrong frame clock");
  const bodies = list(frame.bodies, b => b.identity.id, "frame bodies");
  check(bodies.size === records.size, "incomplete body frame");
  for (const [id,b] of bodies) {
    check(records.has(id) && records.get(id).body.type.kind === b.type.kind, "wrong body identity or type");
    const prior = records.get(id).body;
    for (const field of ["identity","type","mass","inertia","damping","lifecycle"]) {
      check(same(prior[field],b[field]), "provider changed body " + field);
    }
    const expectedForce = prior.type.kind === "dynamic" && prior.lifecycle.status === "active"
      ? {...prior.force,linearImpulse:[0,0,0],angularImpulse:[0,0,0]} : prior.force;
    check(same(expectedForce,b.force),"invalid force consumption");
    const {sleeping,idleSeconds,...policy} = b.sleep;
    check(typeof sleeping === "boolean" && Number.isFinite(idleSeconds) && idleSeconds >= 0 &&
      same({...policy,sleeping,idleSeconds},{...prior.sleep,sleeping,idleSeconds}) &&
      (b.type.kind === "dynamic" ? !sleeping || policy.allowSleep : sleeping === (b.type.kind === "static")),
      "invalid sleep state");
    triple(b.pose.position);
    triple(b.velocity.linear);
    triple(b.velocity.angular);
    const q = b.pose.rotation;
    check(Array.isArray(q) && q.length === 4 && q.every(Number.isFinite) &&
      Math.abs(Math.hypot(...q)-1) <= 1e-5, "invalid body orientation");
  }
  const measured = list(frame.measurements ?? [],byId,"joint measurements");
  for (const [id,m] of measured) {
    check(links.has(id) && m.tickId === stepId && Number.isFinite(m.force) && m.force >= 0 &&
      Number.isFinite(m.torque) && m.torque >= 0, "invalid joint reaction");
  }
  for (const [id,r] of links) check(!r.constraint.breakPolicy.enabled || measured.has(id), "missing joint reaction");
  const pairs = list(frame.contacts,byId,"contact pairs");
  const keys = new Set();
  for (const [id,p] of pairs) {
    const a = shapes.get(p.colliderA)?.collider, b = shapes.get(p.colliderB)?.collider;
    const key = JSON.stringify([p.colliderA,p.colliderB].sort());
    check(a && b && a !== b && !keys.has(key) && a.attachment.bodyId === p.bodyA &&
      b.attachment.bodyId === p.bodyB && (a.sensor.enabled || b.sensor.enabled) === p.sensor, "invalid contact binding");
    keys.add(key);
    const prior = previous.get(id);
    check(!prior || (prior.colliderA === p.colliderA && prior.colliderB === p.colliderB &&
      prior.sensor === p.sensor && prior.bodyA === p.bodyA && prior.bodyB === p.bodyB), "pair identity changed");
    check(Array.isArray(p.points) && (p.sensor || p.points.length), "missing contact points");
    for (const point of p.points) {
      triple(point.point);
      triple(point.normal);
      check(Math.abs(Math.hypot(...point.normal)-1) <= 1e-5, "invalid contact normal");
    }
  }
  const events = list(frame.events,byId,"events");
  for (const id of new Set([...previous.keys(),...pairs.keys()])) {
    const p = pairs.get(id) ?? previous.get(id);
    const phase = !pairs.has(id) ? "exit" : previous.has(id) ? "stay" : "enter";
    const enabled = !p.sensor || [p.colliderA,p.colliderB].some(k => {
      const c = shapes.get(k)?.collider;
      return c?.sensor.enabled && c.trigger.enabled && c.trigger.events.includes(phase);
    });
    if (!enabled) continue;
    const event = events.get(id);
    check(event && same(event,{...p,type:(p.sensor ? "sensor." : "contact.")+phase,
      points:phase === "exit" ? [] : p.points}), "missing or inconsistent contact event");
    events.delete(id);
  }
  check(!events.size,"unexpected contact event");
  return {bodies,pairs};
}

// The host still owns registration, checkpoints and commits. Stage complete
// scene replacements and motion submissions so each provider call sequence
// either produces a validated result or restores the preceding native state.
export function createRuntimeProvider(provider, options) {
  const profile = negotiateRuntime(provider, options);
  const capabilities = clone(provider.capabilities ?? {});
  let phase = "new", next = 0, bindings = scene(profile,[],[],[]), previous = new Map();
  let pending = null, motions = null;
  const ready = () => check(phase === "ready","provider is " + phase);
  const idle = () => { ready(); check(!pending && !motions,"incomplete submission"); };
  function atomic(operation) {
    const checkpoint = clone(provider.getSnapshot());
    phase = "busy";
    try {
      const result = operation();
      phase = "ready";
      return result;
    } catch (error) {
      // A provider may reject in preflight. Restoring an untouched world
      // can itself invalidate host handles and injected world subclasses.
      let unchanged = false;
      try { unchanged = stableStringify(provider.getSnapshot()) === stableStringify(checkpoint); }
      catch { /* A failed capture also needs rollback. */ }
      try {
        if (!unchanged) sync(provider.loadSnapshot(checkpoint));
        phase = "ready";
      }
      catch (rollback) {
        phase = "faulted";
        throw new AggregateError([error,rollback],"Physics provider rollback failed");
      }
      throw error;
    }
  }
  function syncConstraints(rows) {
    ready();
    const staged = pending;
    pending = null;
    check(!motions && (!staged || staged.colliders),"incomplete scene");
    const bodies = staged?.bodies ?? [...bindings.records.values()];
    const colliders = staged?.colliders ?? [...bindings.shapes.values()];
    const joints = clone(rows);
    const target = scene(profile,bodies,colliders,joints);
    for (const pair of previous.values()) {
      for (const id of [pair.colliderA,pair.colliderB]) {
        const old = bindings.shapes.get(id)?.collider, current = target.shapes.get(id)?.collider;
        if (old && current) check(old.sensor.enabled === current.sensor.enabled &&
          old.attachment.bodyId === current.attachment.bodyId,"separate collider replacement by one step");
      }
    }
    atomic(() => {
      if (staged) {
        sync(provider.syncBodies(clone(bodies)));
        sync(provider.syncColliders(clone(colliders)));
      }
      sync(provider.syncConstraints(clone(joints)));
    });
    bindings = target;
  }
  return Object.freeze({
    id:profile.providerId,version:provider.version,deterministic:profile.deterministic,
    get capabilities() { return clone(capabilities); },
    getProfile() { return clone(profile); },
    initialize() {
      if (phase === "ready") return {providerId:profile.providerId,ready:true};
      check(phase === "new","invalid initialization");
      const receipt = provider.initialize();
      check(receipt?.ready === true && receipt.providerId === profile.providerId,"invalid initialization receipt");
      phase = "ready";
      return clone(receipt);
    },
    syncBodies(rows) { idle(); pending = {bodies:clone(rows)}; },
    syncColliders(rows) {
      ready();
      check(pending && !pending.colliders,"expected body synchronization");
      pending.colliders = clone(rows);
    },
    syncConstraints,
    submitMotionRequests(rows) {
      idle();
      for (const [id,m] of list(rows,m=>m.bodyId,"motions")) {
        check(bindings.records.has(id),"unknown motion body");
        triple(m.acceleration); triple(m.force);
      }
      motions = clone(rows);
    },
    step({stepId,deltaSeconds}) {
      ready();
      check(!pending && motions && stepId === next && Number.isSafeInteger(next+1) &&
        deltaSeconds === profile.fixedDelta,"invalid step or missing submission");
      const batch = motions;
      motions = null;
      return atomic(() => {
        sync(provider.submitMotionRequests(batch));
        const frame = portable(provider.step({stepId,deltaSeconds}));
        const {bodies,pairs} = validateFrame(frame,stepId,profile,bindings,previous);
        check(same(frame,provider.getFrame()),"provider frame readback mismatch");
        for (const [id,b] of bodies) bindings.records.get(id).body = b;
        previous = pairs;
        next++;
        return clone(frame);
      });
    },
    getFrame() { idle(); return clone(provider.getFrame()); },
    query(request) {
      idle(); check(profile.queries.includes(request?.type),"unsupported query");
      return clone(provider.query(clone(request)));
    },
    getSnapshot() {
      idle();
      const snapshot = clone({schema,profile,nextStepId:next,bodies:[...bindings.records],colliders:[...bindings.shapes],
        joints:[...bindings.links],contacts:[...previous.values()],frameHash:checksum(provider.getFrame()),payload:provider.getSnapshot()});
      return {...snapshot,checksum:checksum(snapshot)};
    },
    loadSnapshot(snapshot) {
      // A poisoned intermediate world (e.g. removed collider awaiting
      // exit dispatch) must still accept the host's full tick checkpoint.
      const recovering = phase === "faulted";
      if (!recovering) ready();
      const {checksum:digest,...s} = clone(snapshot);
      check(digest === checksum(s),"damaged runtime snapshot");
      check(s?.schema === schema && same(s.profile,profile) && Number.isSafeInteger(s.nextStepId) &&
        s.nextStepId >= 0,"invalid runtime snapshot");
      function values(rows,key) {
        return rows.map(([id,r]) => { check(key(r) === id,"snapshot key mismatch"); return r; });
      }
      const target = scene(profile,values(s.bodies,bodyId),values(s.colliders,colliderId),values(s.joints,jointId));
      check(target.links.size === s.joints.length,"inactive snapshot joint");
      const contacts = list(s.contacts,byId,"snapshot contacts");
      function restore() {
        sync(provider.loadSnapshot(s.payload));
        const frame = provider.getFrame();
        check(frame.stepId === s.nextStepId - 1 && same(frame.contacts,s.contacts) &&
          checksum(frame) === s.frameHash,"inconsistent restored frame");
      }
      if (recovering) {
        restore();
        phase = "ready";
      } else atomic(restore);
      bindings = target; previous = contacts; next = s.nextStepId; pending = motions = null;
      return true;
    },
    reset() {
      ready();
      atomic(() => {
        sync(provider.reset());
        const frame = provider.getFrame();
        check(frame.stepId === -1 && !frame.bodies.length && !frame.contacts.length &&
          !frame.events.length, "incomplete provider reset");
      });
      next = 0; bindings = scene(profile,[],[],[]); previous = new Map(); pending = motions = null;
      return true;
    },
    dispose() {
      if (phase === "disposed") return false;
      check(phase !== "busy","busy provider");
      phase = "disposed"; pending = motions = null; previous.clear();
      bindings = scene(profile,[],[],[]);
      sync(provider.dispose());
      return true;
    }
  });
}
