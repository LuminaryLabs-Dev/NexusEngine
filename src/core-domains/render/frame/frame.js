import { normalizeRenderFrame, RENDER_FRAME_SCHEMA } from "../contracts/kits/render-frame-schema-kit/contracts.js";
import { canonicalizePortableValue } from "../contracts/portable-value.js";

function count(x) {
  if (!Number.isSafeInteger(x) || x<0) throw new RangeError("Invalid frame counter");
  return x;
}
function ms(x) {
  if (!Number.isFinite(x) || x<0) throw new RangeError("Invalid frame time");
  return x;
}
export function frameTiming(start,end) { return ms(ms(end)-ms(start)); }
export function framePacing(start,hz) {
  if (!ms(hz)) throw new RangeError("Invalid refresh rate");
  return ms(ms(start)+1000/hz);
}
export function frameBudget(elapsed,hz) {
  const budget = framePacing(0,hz);
  return {budget,overrun:Math.max(0,ms(elapsed)-budget),missed:Math.max(0,Math.ceil(elapsed/budget)-1)};
}
export function frameRequest(request) {
  const frame = normalizeRenderFrame({schema:RENDER_FRAME_SCHEMA,...request});
  if (new Set(frame.passIds).size!==frame.passIds.length) throw new Error("Duplicate pass");
  if (new Set(frame.viewIds).size!==frame.viewIds.length) throw new Error("Duplicate view");
  return frame;
}
export function frameContext(request,previous) {
  if (previous && !["presented","ready"].includes(previous.phase)) throw new Error("Frame still active");
  const frame = frameRequest(request);
  if (previous && frame.sequence<=count(previous.sequence)) throw new Error("Stale frame sequence");
  return {frame,sequence:frame.sequence,generation:count(previous?.generation ?? 0),phase:"acquired",commands:[]};
}
function expect(state,phase) {
  if (state.phase!==phase) throw new Error("Expected " + phase);
}
export function frameCommand(state,command) {
  expect(state,"acquired");
  if (!command?.passId || command.passId!==state.frame.passIds[state.commands.length]) throw new Error("Unexpected pass");
  return {...state,commands:[...state.commands,canonicalizePortableValue(command)]};
}
export function frameSubmit(state) {
  expect(state,"acquired");
  if (state.commands.length!==state.frame.passIds.length) throw new Error("Incomplete frame");
  return {...state,phase:"submitted",fence:{generation:state.generation,sequence:state.sequence,frameId:state.frame.frameId}};
}
export function frameFence(state,signal) {
  expect(state,"submitted");
  if (signal.generation!==state.generation || signal.sequence!==state.sequence || signal.frameId!==state.frame.frameId)
    throw new Error("Stale frame fence");
  return {...state,phase:"complete"};
}
export function framePresent(state) {
  expect(state,"complete");
  return {phase:"presented",frameId:state.frame.frameId,sequence:state.sequence,generation:state.generation};
}
export function contextLoss(state) {
  if (!["ready","acquired","submitted","complete","presented"].includes(state.phase)) throw new Error("Invalid context");
  return {phase:"lost",sequence:count(state.sequence),generation:count(state.generation+1)};
}
export function frameRecovery(state) {
  expect(state,"lost");
  return {...state,phase:"ready"};
}
export function frameLifecycle(state,event) {
  switch (event.type) {
    case "acquire": return frameContext(event.request,state);
    case "record": return frameCommand(state,event.command);
    case "submit": return frameSubmit(state);
    case "signal": return frameFence(state,event.fence);
    case "present": return framePresent(state);
    case "loss": return contextLoss(state);
    case "recover": return frameRecovery(state);
    default: throw new TypeError("Unknown frame event");
  }
}

// One in-flight request per surface. A backend must settle submit with its
// actual completion fence and release its own handles on rejection.
export function createFrameSession(backend) {
  for (const key of ["submit","present","recover"]) {
    if (typeof backend[key]!=="function") throw new TypeError("Missing frame backend " + key);
  }
  let state = null;
  let pending = false;
  function lose() {
    if (state && state.phase!=="lost") state = contextLoss(state);
  }
  async function run(request,commands) {
    if (pending) throw new Error("Frame in flight");
    let next = frameContext(request,state);
    for (const command of commands) next = frameCommand(next,command);
    const submission = frameSubmit(next);
    state = submission;
    pending = true;
    try {
      const signal = await backend.submit(structuredClone(submission));
      state = frameFence(state,signal);
      await backend.present(structuredClone(state.frame));
      state = framePresent(state);
      return {...state};
    } catch (error) {
      lose();
      throw error;
    } finally {
      pending = false;
    }
  }
  async function recover() {
    if (pending) throw new Error("Frame in flight");
    const ready = frameRecovery(state);
    pending = true;
    try {
      await backend.recover(ready.generation);
      state = ready;
      return {...state};
    } finally {
      pending = false;
    }
  }
  return {run,lose,recover,getState:()=>structuredClone(state)};
}

// Reduce resolution only after sustained missed frames. Require a longer
// recovery window so oscillating samples cannot continually resize buffers.
export function createResolutionControl(profile) {
  const initial=profile.renderScale, minimum=Math.min(initial,0.6);
  let scale=initial, slow=0, fast=0;
  return {
    get scale(){return scale;},
    sample(milliseconds) {
      if(!profile.adaptive || milliseconds<=0 || milliseconds>500)return scale;
      const {budget}=frameBudget(milliseconds,profile.targetFps);
      slow=milliseconds>1.22*budget ? slow+1 : 0;
      fast=milliseconds<=1.05*budget ? fast+1 : 0;
      if(slow>=12 || fast>=90){
        scale=Math.max(minimum,Math.min(initial,scale+(slow>=12 ? -0.1 : 0.05)));
        slow=fast=0;
      }
      return scale;
    }
  };
}
