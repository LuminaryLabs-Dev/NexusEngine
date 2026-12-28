import { advanceInteractors as reduceHands, publishInteractionEvents } from "nexusengine/domains/interaction/runtime";
import { defineDomainServiceKit } from "../../../manifest-domain-service-kit.js";
import { quatRotateVector, quatMultiply } from "nexusengine/domains/spatial/quaternion-math";
export * from "./adapters.js";
export * from "./session.js";

const sides = ["left", "right"];
const modes = ["grounded", "comfort", "seated", "zero-gravity", "climbing", "vehicle", "free"];
const clone = structuredClone;
const zero = () => [0,0,0];
const scale = (v,n) => v.map(x => x*n);
const sum = (a,b) => a.map((x,i) => x+b[i]);
const vector = (v,n=3) => {
  if (!Array.isArray(v) || v.length !== n || !Array.from(v).every(Number.isFinite)) throw new TypeError("Invalid XR vector");
  return [...v];
};
function pose(source={}, fallback=zero()) {
  const q = vector(source.rotation ?? [0,0,0,1],4);
  const length = Math.hypot(...q);
  if (length < 1e-8 || !Number.isFinite(length)) throw new TypeError("Invalid XR rotation");
  const tracked = source.tracked ?? true;
  if (typeof tracked !== "boolean") throw new TypeError("Invalid tracking state");
  return {position:vector(source.position ?? fallback),rotation:scale(q,1/length),tracked};
}

// Optional ship-relative or tracking-space transform. Host rays and physics
// hits are always supplied in one common frame.
export function composePose(origin, local) {
  const a = pose(origin), b = pose(local);
  const quat = ([x,y,z,w]) => ({x,y,z,w});
  const [x,y,z] = b.position;
  const offset = quatRotateVector(quat(a.rotation), {x,y,z});
  const q = quatMultiply(quat(a.rotation),quat(b.rotation));
  return {position: sum(a.position,[offset.x,offset.y,offset.z]),
    rotation:[q.x,q.y,q.z,q.w],tracked:a.tracked && b.tracked};
}

const grips = {
  relaxed:[.15,.12,.24,.33,.38], open:[0,0,0,0,0], closed:[1,1,1,1,1],
  point:[.7,0,1,1,1], pinch:[.8,.65,.28,.25,.2], cylindrical:[.78,.82,.87,.91,.94],
  spherical:[.52,.48,.52,.54,.6], grip:[.82,.78,.84,.9,.9], support:[.5,.5,.55,.6,.65],
  instrument:[.52,.2,.65,.7,.7]
};
export function fingerCurls(name,amount=1) {
  if (!Object.hasOwn(grips,name) || !Number.isFinite(amount)) throw new TypeError("Invalid hand pose");
  return scale(grips[name], Math.max(0,Math.min(1,amount)));
}

// Resolve a sorted or unsorted host hit list. A nearer opaque surface
// prevents interaction through walls, even when it has no target of its own.
export function focusTarget(hits,reach=2) {
  if (!Number.isFinite(reach) || reach<0) throw new TypeError("Invalid reach");
  let best=null;
  for (const hit of hits) {
    if (!Number.isFinite(hit.distance) || hit.distance<0) throw new TypeError("Invalid hit");
    if (hit.transparent || hit.distance>reach) continue;
    if (!best || hit.distance<best.distance) best=hit;
  }
  return best?.targetId ?? null;
}

export function createXRRig(options={}, publish) {
  const height = options.body?.height ?? 1.7;
  if (!Number.isFinite(height) || height <= 0) throw new RangeError("Invalid rig height");
  const mode = options.locomotion?.mode ?? "grounded";
  if (!modes.includes(mode)) throw new TypeError("Invalid locomotion mode");
  const enabled = options.interaction ?? {};
  const active = sides.filter(s=>options.hands !== false && options.hands?.[s] !== false);
  const defaults = () => ({
    frame:-1, origin:pose(options.origin), head:pose({},[0,height,0]),
    body:{enabled:options.body !== false && options.body?.enabled !== false,height,position:zero()},
    hands:Object.fromEntries(active.map(side => [side,{...pose({tracked:false}),velocity:zero(),heldTargetId:null,pose:"open",curls:fingerCurls("open")}])), locomotion:{mode,velocity:zero()}, tracking:options.tracking ?? "auto"
  });
  let state=defaults(), prior=null, last=null, suspended=false, disposed=false;
  // Keep only Interaction's release latch across a device boundary. Rebuild
  // the frame without hits, hover or ownership from the previous session.
  function reconnect() {
    prior = { frame: state.frame, interactors: active.map(id => ({
      id, frame: state.frame, blockedUntilRelease: state.hands[id].blockedUntilRelease === true,
    })) };
    last = null;
  }
  const live = () => { if (disposed) throw new Error("XR rig disposed"); };
  const snapshot = () => clone(state);

  function update(input={}) {
    live();
    if (suspended) throw new Error("XR rig suspended");
    const frame = input.frame ?? state.frame+1;
    const dt = input.dt ?? 0;
    if (!Number.isSafeInteger(frame) || frame < 0 || frame < state.frame) throw new RangeError("Invalid or stale frame");
    if (!Number.isFinite(dt) || dt < 0) throw new RangeError("Invalid timestep");
    const serial = JSON.stringify(input);
    if (state.frame === frame) {
      if (last === serial) return {events:[],state:snapshot(),duplicate:true};
      throw new Error("Conflicting frame");
    }
    const next = snapshot();
    const playerId = input.playerId ?? state.playerId ?? options.playerId;
    if (playerId != null) next.playerId = playerId;
    next.frame=frame;
    if (input.origin) next.origin=pose(input.origin);
    const locomotion = input.mode ?? state.locomotion.mode;
    if (!modes.includes(locomotion)) throw new TypeError("Invalid locomotion mode");
    let v = vector(input.move ?? zero());
    if (locomotion === "grounded") v[1] = 0;
    if (["seated","vehicle","comfort"].includes(locomotion)) v=zero();
    if (locomotion === "zero-gravity") {
      v = input.brake ? zero() : sum(state.locomotion.velocity, sum(scale(v,dt),vector(input.impulse ?? zero())));
    }
    next.locomotion={mode:locomotion,velocity:vector(v)};
    next.body.position=vector(input.teleport ?? sum(state.body.position,scale(v,dt)));
    if (locomotion === "climbing" && input.anchor) {
      const hand = state.hands[input.anchor], now=input.hands?.[input.anchor];
      if (hand?.heldTargetId && hand.tracked && now?.tracked !== false && now?.pressed && input.head?.tracked !== false) {
        next.body.position=vector(sum(state.body.position,sum(hand.position,scale(vector(now.position),-1))));
      }
    }
    const eye = sum(next.body.position,[0,height*(["seated","vehicle"].includes(locomotion) ? .7 : 1),0]);
    next.head = pose(input.head,eye);
    const interactors = active.map(id=>{
      const h = input.hands?.[id] ?? {tracked:false};
      const previous = state.hands[id];
      const fallback = sum(next.head.position,[id==="left" ? -.25 : .25,-.31,-.4]);
      const hand = pose(h,fallback);
      hand.tracked &&= next.head.tracked;
      hand.velocity = vector(h.velocity ?? (dt>0 && previous?.tracked && hand.tracked ?
        scale(sum(hand.position,scale(previous.position,-1)),1/dt) : zero()));
      if (!hand.tracked) hand.velocity=zero();
      hand.joints = Object.fromEntries(Object.entries(h.joints ?? {}).map(([k,p])=>[k,pose(p)]));
      hand.ray = h.ray ? pose(h.ray) : null;
      next.hands[id] = hand;
      const method=h.method ?? "direct";
      if (!["direct","ray","gaze","proximity","attached"].includes(method)) throw new TypeError("Invalid focus method");
      const targetId=enabled === false || enabled[method] === false ? null :
        (h.hits ? focusTarget(h.hits,h.reach) : h.targetId ?? null);
      const intent=previous?.heldTargetId ? previous.intent : h.intent ?? "select";
      return {id,frame,tracked:hand.tracked,pressed:h.pressed ?? false,targetId,intent};
    });
    const ids = new Set([...interactors.map(h=>h.targetId), ...Object.values(state.hands).map(h=>h.heldTargetId)]);
    ids.delete(null);
    const targets = input.targets ?? [...ids].map(id=>({id}));
    const group = reduceHands(prior,{frame,interactors,targets});
    for (const h of group.state.interactors) {
      const sample = input.hands?.[h.id];
      const name = h.pressed ? (sample?.pose ?? (h.intent==="grab"?"grip":"pinch")) : "open";
      const goal = fingerCurls(name,sample?.strength);
      const before = state.hands[h.id].curls;
      const alpha = dt>0 && next.hands[h.id].tracked ? 1-Math.exp(-35*dt) : 1;
      const curls=goal.map((n,i)=>before[i]+(n-before[i])*alpha);
      Object.assign(next.hands[h.id],{intent:h.intent,hoverTargetId:h.hoverTargetId,heldTargetId:h.heldTargetId,
        pressed:h.pressed,blockedUntilRelease:h.blockedUntilRelease,pose:name,curls});
    }
    prior=group.state;
    last=serial;
    state=next;
    publish?.(group.events, playerId);
    return {events:group.events,state:snapshot(),duplicate:false};
  }

  function suspend() {
    live();
    if (suspended) return {events:[],state:snapshot()};
    const frame=state.frame;
    const {events}=update({head:{...state.head,tracked:false},hands:{},move:state.locomotion.velocity});
    // Synthetic session loss does not consume the host's next frame number.
    state.frame=frame; reconnect();
    suspended=true;
    return {events,state:snapshot()};
  }
  function restore(saved) {
    live();
    const next = defaults();
    if (!modes.includes(saved?.locomotion?.mode) || !Number.isSafeInteger(saved.frame) || saved.frame < -1) throw new TypeError("Invalid rig checkpoint");
    next.frame=saved.frame;
    next.origin=pose(saved.origin);
    next.body.position=vector(saved.body.position);
    next.locomotion={mode:saved.locomotion.mode,velocity:vector(saved.locomotion.velocity)};
    // Only simulation-space data survives device reconnection.
    const result=suspend();
    if (saved.playerId != null) next.playerId = saved.playerId;
    for (const id of active) {
      const hand = saved.hands?.[id];
      next.hands[id].blockedUntilRelease = Boolean(hand?.pressed || hand?.blockedUntilRelease ||
        state.hands[id].blockedUntilRelease);
    }
    state=next; suspended=false;
    reconnect();
    return {events:result.events,state:snapshot()};
  }
  return {
    update,snapshot,restore,suspend,
    getSnapshot:snapshot, loadSnapshot:restore,
    worldPose(local){ return composePose(state.origin,local); },
    recenter(origin){ live(); state.origin=pose(origin); return snapshot(); },
    resume(){live(); suspended=false;},
    reset(){return restore(defaults());},
    dispose(){if (disposed) return []; const {events}=suspend();disposed=true;return events;},
    get head(){return clone(state.head);}, get hands(){return clone(state.hands);},
    get origin(){return clone(state.origin);}, get body(){return clone(state.body);},
    get locomotion(){return clone(state.locomotion);}, get tracking(){return state.tracking;}
  };
}

export function createXRRigKit(options={}) {
  return defineDomainServiceKit({
    id:"xr-rig-kit",domain:"xr-rig",domainPath:"n:xr:rig",parentDomainPath:"n:xr",
    apiName:"xrRig",version:"0.1.0",stability:"candidate",
    requires:[],provides:["xr:rig"],services:["rig"],
    createApi:({engine, realtimeEvents})=>createXRRig(options, (events, playerId) => {
      const interaction = engine.n.interaction;
      if (interaction?.publishEvents) interaction.publishEvents(events, playerId);
      else publishInteractionEvents(realtimeEvents, events, playerId);
    })
  });
}
