import {sampleWebXR,sampleOpenXR,pulse} from "./adapters.js";

const position=t=>({position:[t.position.x,t.position.y,t.position.z],
  rotation:[t.orientation.x,t.orientation.y,t.orientation.z,t.orientation.w],tracked:true});

// Spatial handles are owned by a session, never serialized into rig snapshots.
// During loss keep the handle but do not expose the last pose as tracked.
export function createXRPlacement({release=a=>a.delete?.()}={}) {
  const anchors=new Map(),versions=new Map();
  let closed=false;
  function remove(id) {
    versions.set(id,(versions.get(id)??0)+1);
    const item=anchors.get(id);
    anchors.delete(id);
    if(item)release(item);
  }
  return Object.freeze({
    async place(id,create) {
      if(closed || typeof id!=="string"||!id)throw Error("Invalid anchor or closed session");
      const version=(versions.get(id)??0)+1;
      versions.set(id,version);
      const anchor=await create();
      if(!anchor)throw Error("Anchor provider unavailable");
      if(closed||versions.get(id)!==version){release(anchor);return false;}
      const old=anchors.get(id);
      anchors.set(id,anchor);
      if(old && old!==anchor)release(old);
      return true;
    },
    locate(read) {
      return Array.from(anchors,([id,a])=>({id,pose:read(a)??{tracked:false}}));
    },
    remove,
    dispose(){
      if(closed)return;
      closed=true;
      for(const id of [...anchors.keys()])remove(id);
      versions.clear();
    }
  });
}

export function environmentOccludes(depth,u,v,metres,tolerance=.01) {
  if(!depth?.getDepthInMeters || !(u>=0&&u<=1&&v>=0&&v<=1&&metres>0))return false;
  const surface=depth.getDepthInMeters(u,v);
  return Number.isFinite(surface)&&surface>0&&surface+Math.max(0,tolerance)<metres;
}

// Both hosts advance the same rig exactly once per frame, then render both eyes.
export function createXRSession(options = {}) {
  if (!options.rig) return createXRSessionState(options);
  const {rig,render,renderViews,resolve,targets,playerId,onInput,onDiagnostic=()=>{}} = options;
  let frame=rig.snapshot().frame,paused=false,closed=false;
  const placement=createXRPlacement();
  function suspend(){
    if(!closed&&!paused){paused=true;const result=rig.suspend();onInput?.(result);return result;}
  }
  function resume(){if(!closed&&paused){rig.resume();paused=false;}}
  function submit(sample,views,environment={}) {
    if(closed||paused)return;
    const result=rig.update(sample);
    onInput?.(result,environment);
    if(sample.head?.tracked!==false && views.length){
      if(renderViews)renderViews(views,result,environment);
      else for(const view of views)render?.(view,result,environment);
    }
    return result;
  }
  function sampleOptions(dt){return {frame:++frame,dt,playerId,resolve,targets:typeof targets==="function"?targets():targets};}
  return Object.freeze({
    placement,suspend,resume,recenter:origin=>rig.recenter(origin),
    web(frame,space,dt,views,env){return submit(sampleWebXR(frame,space,sampleOptions(dt)),views,env);},
    native(input,provider={}) {
      if(closed)return;
      if(input.focused===false)return suspend();
      resume();
      const sample=sampleOpenXR({...sampleOptions(input.dt),...input,resolve:resolve??input.resolve});
      frame=Math.max(frame,sample.frame);
      const env={blend:input.blend,depth:input.depth,hits:input.hits??[],
        anchors:placement.locate(a=>provider.locate?.(a,input.time)),
        place:(id,hit)=>placement.place(id,()=>provider.createAnchor?.(hit,input.time)),
        pulse:(side,power,ms)=>provider.pulse?.(side,power,ms)??false};
      if(input.ar && input.blend==="opaque"&&!provider.passthrough)onDiagnostic("passthrough-unavailable");
      return submit(sample,input.views??[],env);
    },
    dispose(){if(!closed){suspend();closed=true;placement.dispose();}}
  });
}

export async function startWebXR(options) {
  const {xr,mode="immersive-vr",gl,layerFactory,
    referenceSpace="local-floor",onDiagnostic=()=>{},onEnd}=options;
  if(!xr?.requestSession)throw Error("WebXR session provider unavailable");
  const ar=mode==="immersive-ar";
  const features=["local-floor","hand-tracking",...(ar?["hit-test","anchors","depth-sensing"]:[])];
  const session=await xr.requestSession(mode,{optionalFeatures:features,
    ...(ar&&{depthSensing:{usagePreference:["cpu-optimized"],dataFormatPreference:["float32","luminance-alpha"]}})});
  let runtime,space,hitSource,last,request,ended=false,layer;
  const reported=new Set();
  function warn(code,error){if(!reported.has(code)){reported.add(code);onDiagnostic(code,error);}}
  function visibility(){
    last=undefined;
    if(session.visibilityState==="hidden"||session.visibilityState==="visible-blurred")runtime.suspend();
    else runtime.resume();
  }
  function cleanup(){
    if(ended)return;
    ended=true;
    session.removeEventListener("end",cleanup);
    session.removeEventListener("visibilitychange",visibility);
    if(request!=null)session.cancelAnimationFrame(request);
    hitSource?.cancel();
    runtime?.dispose();
    onEnd?.();
  }
  async function end(){if(!ended){cleanup();await session.end();}}
  session.addEventListener("end",cleanup);
  try {
    runtime=createXRSession(options);
    runtime.resume();
    options.rig.resume();
    await gl.makeXRCompatible?.();
    if(typeof layerFactory!=="function")throw Error("XR layer provider unavailable");
    layer=layerFactory(session,gl,{alpha:ar});
    session.updateRenderState({baseLayer:layer});
    try{space=await session.requestReferenceSpace(referenceSpace);}
    catch(error){warn("reference-space-fallback",error);space=await session.requestReferenceSpace("local");}
    if(ar) {
      if(session.environmentBlendMode==="opaque")warn("passthrough-unavailable");
      try{hitSource=await session.requestHitTestSource({space:await session.requestReferenceSpace("viewer")});}
      catch(error){warn("hit-test-unavailable",error);}
      for(const f of ["anchors","depth-sensing"])if(!session.enabledFeatures?.includes(f))warn(f+"-unavailable");
    }
    if(ended){hitSource?.cancel();throw Error("Session ended during initialization");}
    session.addEventListener("visibilitychange",visibility);
    visibility();
    const draw=(time,frame)=>{
      if(ended)return;
      try {
        if(!session.visibilityState||session.visibilityState==="visible"){
          const dt=last==null?0:Math.min(.1,Math.max(0,(time-last)/1000));
          last=time;
          const pose=frame.getViewerPose(space);
          const hits=pose && hitSource ? frame.getHitTestResults(hitSource) : [];
          const env={time,space,blend:session.environmentBlendMode,
            hits:hits.map(hit=>hit.getPose(space)).map(p=>p?position(p.transform):null),
            anchors:runtime.placement.locate(a=>{
              const p=pose&&frame.getPose(a.anchorSpace,space);return p?position(p.transform):null;
            }),
            place:(id,i=0)=>runtime.placement.place(id,()=>hits[i]?.createAnchor?.()),
            pulse:(side,power,ms)=>pulse([...session.inputSources].find(s=>s.handedness===side),power,ms)};
          gl.bindFramebuffer(gl.FRAMEBUFFER,layer.framebuffer);
          const views=Array.from(pose?.views??[],view=>{
            let depth;
            if(ar&&session.enabledFeatures?.includes("depth-sensing")){
              try{depth=frame.getDepthInformation(view);}catch(error){warn("depth-sensing-unavailable",error);}
            }
            return {eye:view.eye,viewport:layer.getViewport(view),projection:view.projectionMatrix,
              viewMatrix:view.transform.inverse.matrix,depth};
          });
          runtime.web(frame,space,dt,views,env);
        }
        if(!ended)request=session.requestAnimationFrame(draw);
      }catch(error){warn("frame-failed",error);void end().catch(e=>warn("session-end-failed",e));}
    };
    request=session.requestAnimationFrame(draw);
    return Object.freeze({session,space,end,placement:runtime.placement,recenter:runtime.recenter});
  } catch(error){await end().catch(e=>warn("session-end-failed",e));throw error;}
}

// The native host owns device handles. Only portable session state lives here.
const SESSION_STATES = Object.freeze([
  "idle",
  "instance-created",
  "session-created",
  "running",
  "stopping",
  "stopped"
]);

export function createXRSessionState(config = {}) {
  let state = "idle";
  let frame = 0;

  function transition(next) {
    if (!SESSION_STATES.includes(next)) throw new RangeError(`Unknown OpenXR session state: ${next}.`);
    const allowed = {
      idle: ["instance-created"],
      "instance-created": ["session-created", "stopped"],
      "session-created": ["running", "stopped"],
      running: ["stopping"],
      stopping: ["stopped"],
      stopped: ["idle"]
    }[state];
    if (!allowed.includes(next)) throw new Error(`Invalid OpenXR transition: ${state} -> ${next}.`);
    if (next === "idle") frame = 0;
    state = next;
    return snapshot();
  }

  function snapshot() {
    return Object.freeze({
      schema: "nexusengine.openxr-runtime-state/1",
      state,
      frame,
      viewConfiguration: config.viewConfiguration ?? "primary-stereo",
      referenceSpace: config.referenceSpace ?? "local-floor"
    });
  }

  return Object.freeze({
    transition,
    beginFrame(predictedDisplayTime, shouldRender = true) {
      if (state !== "running") throw new Error("OpenXR frame requires a running session.");
      if (!Number.isFinite(predictedDisplayTime) || predictedDisplayTime < 0 || typeof shouldRender !== "boolean")
        throw new TypeError("Invalid XR frame timing.");
      frame += 1;
      return Object.freeze({ frame, predictedDisplayTime, shouldRender });
    },
    snapshot,
    reset() { state = "idle"; frame = 0; return snapshot(); }
  });
}
