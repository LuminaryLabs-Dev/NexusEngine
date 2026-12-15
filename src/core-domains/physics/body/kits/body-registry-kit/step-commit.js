import { canonicalBodyValue, normalizeBodyQuaternion, normalizeBodyState, normalizeBodyRecord, requireBodyNonnegativeInteger,
  requireBodyObject, rejectBodyFields, sameBodyValue } from "../../body-contracts.js";

const fields = ["bodyId","expectedRevision","pose","velocity","sleeping","idleSeconds","consumeImpulses"];
function exactKeys(value,keys) {
  if (!value || Object.getPrototypeOf(value)!==Object.prototype) return false;
  let count = 0;
  for (const key in value) {
    if (!Object.hasOwn(value,key) || !keys.includes(key)) return false;
    count++;
  }
  return count===keys.length;
}

function vector(value,length) {
  if (!Array.isArray(value) || value.length!==length) return null;
  const x = value[0], y = value[1], z = value[2];
  if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) return null;
  if (length===3) return [x || 0,y || 0,z || 0];
  const w = value[3];
  return Number.isFinite(w) ? [x || 0,y || 0,z || 0,w || 0] : null;
}

// Common streaming shape. Copy exactly the finite fields that will be
// retained. Partial or schema-tagged updates use the full contract below.
function copyMotion(input) {
  if (!exactKeys(input,["stepId","updates"])) return null;
  const {stepId,updates} = input;
  if (!Number.isSafeInteger(stepId) || !Array.isArray(updates)) return null;
  const request = {stepId:stepId || 0,updates:[]};
  for (const u of updates) {
    if (!exactKeys(u,fields)) return null;
    const {bodyId,expectedRevision,pose,velocity,sleeping,idleSeconds,consumeImpulses} = u;
    if (typeof bodyId!=="string" || !Number.isSafeInteger(expectedRevision) ||
        typeof sleeping!=="boolean" || typeof consumeImpulses!=="boolean" || !Number.isFinite(idleSeconds) ||
        !exactKeys(pose,["position","rotation"]) || !exactKeys(velocity,["linear","angular"])) return null;
    const position = vector(pose.position,3), rotation = vector(pose.rotation,4);
    const linear = vector(velocity.linear,3), angular = vector(velocity.angular,3);
    if (!position || !rotation || !linear || !angular) return null;
    request.updates.push({bodyId,consumeImpulses,expectedRevision:expectedRevision || 0,idleSeconds:idleSeconds || 0,
      pose:{position,rotation},sleeping,velocity:{angular,linear}});
  }
  return request;
}

const equal = (a,b) => a[0]===b[0] && a[1]===b[1] && a[2]===b[2] && a[3]===b[3];
const zero = v => v[0]===0 && v[1]===0 && v[2]===0;
function applyMotion(body,u) {
  const {pose,velocity,sleep,force} = body;
  const {position,rotation} = u.pose;
  const orientation = equal(rotation,pose.rotation) ? pose.rotation : normalizeBodyQuaternion(rotation,"Physics body pose.rotation");
  const consume = u.consumeImpulses && !(zero(force.linearImpulse) && zero(force.angularImpulse));
  if (u.sleeping!==sleep.sleeping && (body.type.kind!=="dynamic" || !sleep.allowSleep))
    throw new TypeError("Invalid Physics body sleep transition.");
  if (!consume && u.sleeping===sleep.sleeping && u.idleSeconds===sleep.idleSeconds &&
      equal(position,pose.position) && equal(orientation,pose.rotation) &&
      equal(u.velocity.linear,velocity.linear) && equal(u.velocity.angular,velocity.angular)) return body;
  return {...body,pose:{...pose,position,rotation:orientation},velocity:{...velocity,...u.velocity},
    sleep:{...sleep,sleeping:u.sleeping,idleSeconds:u.idleSeconds},
    force:consume ? {...force,linearImpulse:[0,0,0],angularImpulse:[0,0,0]} : force};
}

// Provider outputs update this registry, never a second physics-body store.
export function commitBodyStep(readState, commitStream, input) {
  requireBodyObject(input, "Physics body step");
  rejectBodyFields(input, ["stepId", "updates"], "Physics body step");
  const motion = copyMotion(input);
  const request = motion ?? canonicalBodyValue(input, "Physics body step");
  requireBodyNonnegativeInteger(request.stepId, "Physics body step.stepId");
  if (!Array.isArray(request.updates)) throw new TypeError("Physics body step.updates must be an array.");
  const state = readState();
  if (state.lastStep?.stepId === request.stepId) {
    if (!sameBodyValue(state.lastStep.request, request)) throw new TypeError("Conflicting Physics body step retry.");
    return structuredClone(state.lastStep.receipt);
  }
  if (request.stepId !== (state.lastStep ? state.lastStep.stepId + 1 : 0)) throw new TypeError("Out-of-order Physics body step.");
  const bodies = { ...state.bodies }, seen = new Set(), changedIds = [];
  for (const update of request.updates) {
    if (!motion) requireBodyObject(update, "Physics body update");
    if (!motion) rejectBodyFields(update, fields, "Physics body update");
    const { bodyId } = update;
    if (typeof bodyId !== "string" || !Object.hasOwn(bodies, bodyId)) throw new TypeError(`Unknown Physics body ${bodyId}.`);
    if (seen.has(bodyId)) throw new TypeError(`Duplicate Physics body ${bodyId}.`);
    seen.add(bodyId);
    const record = bodies[bodyId];
    if (!Number.isSafeInteger(update.expectedRevision) || record.revision !== update.expectedRevision) throw new TypeError(`Stale Physics body ${bodyId} revision.`);
    if (typeof update.consumeImpulses !== "boolean" || typeof update.sleeping !== "boolean") throw new TypeError("Body step flags must be boolean.");
    if (!update.pose || !update.velocity || !Number.isFinite(update.idleSeconds) || update.idleSeconds < 0) throw new TypeError("Incomplete Physics body output.");
    if (motion) {
      const body = applyMotion(record.body,update);
      if (body !== record.body) {
        bodies[bodyId] = {...record,body,revision:record.revision+1};
        changedIds.push(bodyId);
      }
      continue;
    }
    const body = normalizeBodyState({ ...record.body, pose: update.pose, velocity: update.velocity,
      sleep: { ...record.body.sleep, sleeping: update.sleeping, idleSeconds: update.idleSeconds },
      force: update.consumeImpulses ? { ...record.body.force, linearImpulse: [0,0,0], angularImpulse: [0,0,0] } : record.body.force });
    if (!sameBodyValue(body, record.body)) {
      bodies[bodyId] = normalizeBodyRecord({ body, revision: record.revision + 1 });
      changedIds.push(bodyId);
    }
  }
  const receipt = { stepId: request.stepId, changedBodyIds: changedIds.sort(), bodyRevision: state.bodyRevision + (changedIds.length ? 1 : 0) };
  // All records were validated before the single write. Old streaming steps are
  // rejected, while an exact retry of the latest step returns its original receipt.
  commitStream(state, { bodies, bodyRevision: receipt.bodyRevision, lastStep: { stepId: request.stepId, request, receipt } }, receipt);
  return structuredClone(receipt);
}
