import assert from "node:assert/strict";
import test from "node:test";
import { createEngine } from "nexusengine";
import {
  createXRRigKit, createHandInputAdapterKit, createWebxrHandAdapterDsk, createOpenxrHandAdapterDsk,
  createXRRig, composePose, fingerCurls, focusTarget, sampleDesktop, sampleTouch,
  sampleGamepad, sampleOpenXR, sampleWebXR, pulse, createSimulatedXR
} from "nexusengine/domains/xr";

const grab = {intent:"grab",targetId:"fixture",pressed:true};
const right = hand => ({hands:{right:hand}});
const type = (r,t) => r.events.filter(e=>e.type===t).length;

test("explicit XR installation keeps the default engine unchanged", () => {
  assert.equal(createEngine().n.xrRig, undefined);
  const kits = [createXRRigKit(), createHandInputAdapterKit(), createWebxrHandAdapterDsk(), createOpenxrHandAdapterDsk()];
  const engine=createEngine({kits});
  const {xrRig,handInputAdapter,webxrHandAdapterDsk,openxrHandAdapterDsk}=engine.n;
  assert.equal(xrRig.head.position[1],1.7);
  assert.equal(handInputAdapter.sampleTouch,sampleTouch);
  assert.equal(webxrHandAdapterDsk.sampleWebXR,sampleWebXR);
  assert.equal(openxrHandAdapterDsk.sampleOpenXR,sampleOpenXR);
  assert.equal(xrRig.update(handInputAdapter.sampleDesktop({keys:["KeyF"],targetId:"button"})).events.at(-1).type,"select");
});

test("independent rigs, handedness, no-hands and head-only profiles", () => {
  const a=createXRRig({hands:{right:false}}), b=createXRRig({body:false,hands:false});
  assert.deepEqual(Object.keys(a.hands),["left"]);
  assert.deepEqual(b.update(right(grab)).events,[]);
  assert.equal(b.body.enabled,false);
  a.update({dt:.5,move:[2,1,0]});
  assert.deepEqual(a.body.position,[1,0,0]);
  assert.deepEqual(b.body.position,[0,0,0]);
  const saved=a.snapshot();
  saved.body.position[0]=100;
  assert.equal(a.body.position[0],1);
});

test("one activation on release, duplicate suppression and atomic validation", () => {
  const r=createXRRig();
  const frame={frame:3,...right({...grab,intent:"select"})};
  assert.equal(type(r.update(frame),"select"),1);
  assert.deepEqual(r.update(frame).events,[]);
  assert.throws(()=>r.update({...frame,dt:3}));
  assert.throws(()=>r.update({frame:2}));
  const saved=r.snapshot();
  for(const input of [{dt:NaN},{move:[1,2]},{head:{rotation:[0,0,0,0]}},
    right({position:[1,NaN,0]}),right({pose:"unknown",pressed:true}),
    {targets:[{id:"a"},{id:"a"}]},{targets:[{id:"a",maxHolders:4}]}]) {
    assert.throws(()=>r.update(input));
    assert.deepEqual(r.snapshot(),saved);
  }
  assert.equal(type(r.update(right({targetId:"fixture"})),"activate"),1);
  assert.equal(type(r.update(right({targetId:"fixture"})),"activate"),0);
});

test("exclusive, shared, disabled, missing and conflicting targets", () => {
  for(const maxHolders of [1,2]){
    const rig=createXRRig();
    const both = {hands:{left:grab,right:grab},targets:[{id:"fixture",maxHolders}]};
    const result=rig.update(both);
    assert.equal(type(result,"grab"),maxHolders);
    assert.equal(type(result,"denied"),2-maxHolders);
    assert.equal(type(rig.update({...both,targets:[{id:"fixture"}]}),"cancel"),maxHolders-1);
    assert.equal(type(rig.update({...both,targets:[]}),"cancel"),1);
  }
  for(const policy of [{enabled:false},{intents:["select"]}]){
    assert.equal(type(createXRRig().update({...right(grab),targets:[{id:"fixture",...policy}]}),"denied"),1);
  }
});

test("tracking loss and session lifecycle require fresh input",()=>{
  const r=createXRRig();
  r.update(right(grab));
  assert.equal(type(r.update({}),"cancel"),1);
  assert.equal(type(r.update(right(grab)),"grab"),0);
  r.update(right({pressed:false}));
  assert.equal(type(r.update(right(grab)),"grab"),1);
  assert.equal(type(r.suspend(),"cancel"),1);
  assert.throws(()=>r.update({}));
  r.resume();
  assert.equal(type(r.update(right(grab)),"grab"),0);
  r.update(right({}));
  r.update(right(grab));
  assert.equal(r.dispose().filter(e=>e.type==="cancel").length,1);
  assert.deepEqual(r.dispose(),[]);
  assert.throws(()=>r.update({}));
});

test("release preserves sampled linear velocity without a synthetic throw after tracking loss",()=>{
  const r=createXRRig();
  r.update(right({...grab,position:[1,0,0]}));
  const event=r.update({dt:.25,...right({position:[1,1,0]})});
  assert.equal(type(event,"release"),1);
  assert.deepEqual(r.hands.right.velocity,[0,4,0]);
  r.update({});
  assert.deepEqual(r.hands.right.velocity,[0,0,0]);
});

test("zero gravity momentum, push-off, braking and safe snapshot restore",()=>{
  const r=createXRRig({locomotion:{mode:"zero-gravity"}});
  r.update({dt:.25,impulse:[1,0,0]});
  const save=r.update({...right(grab),dt:.25}).state;
  assert.deepEqual(save.body.position,[.5,0,0]);
  r.update({dt:1,brake:true});
  assert.deepEqual(r.body.position,[.5,0,0]);
  r.restore(save);
  assert.equal(r.hands.right.heldTargetId,null);
  r.update({dt:.5});
  assert.deepEqual(r.body.position,[1,0,0]);
  assert.throws(()=>r.restore({...save,body:{position:[NaN,0,1]}}));
  assert.deepEqual(r.body.position,[1,0,0]);
});

test("seat, comfort teleport, reference frame, anchored climb, constrained grip",()=>{
  const r=createXRRig({locomotion:{mode:"seated"}});
  r.update({dt:1,move:[3,2,1]});
  assert.deepEqual(r.body.position,[0,0,0]);
  r.update({mode:"comfort",teleport:[3,1,2]});
  r.recenter({position:[10,0,0],rotation:[0,1,0,0]});
  assert.deepEqual(r.worldPose(r.body).position,[7,1,-2]);
  assert.deepEqual(composePose({position:[0,1,0]},r.body).position,[3,2,2]);
  r.update({mode:"climbing",...right({...grab,position:[0,1,0]})});
  r.update({anchor:"right",...right({...grab,position:[0,.5,0]})});
  assert.deepEqual(r.body.position,[3,1.5,2]);
  assert(fingerCurls("point")[1]===0);
  assert.equal(r.hands.right.curls.length,5);
});

test("occlusion and optional ray selection",()=>{
  const hits=[{distance:1,targetId:"panel"},{distance:.5}];
  assert.equal(focusTarget(hits),null);
  hits[1].transparent=true;
  assert.equal(focusTarget(hits,.7),null);
  const input=right({method:"ray",hits,pressed:true});
  assert.equal(createXRRig().update(input).state.hands.right.heldTargetId,"panel");
  assert.equal(createXRRig({interaction:{ray:false}}).update(input).state.hands.right.heldTargetId,null);
});

test("desktop, controller, touch, native normalized poses and deterministic replay",()=>{
  const pad={buttons:[],axes:[.01,.8]};
  pad.buttons[7]={pressed:true};
  const samples=[
    sampleDesktop({keys:["KeyW"],grab:true,targetId:"fixture"}),
    sampleGamepad(pad,{targetId:"fixture"}),
    sampleTouch({contact:true,grip:true,targetId:"fixture"}),
    sampleOpenXR({head:{},hands:{right:{squeeze:1,targetId:"fixture"}}})
  ];
  for(const sample of samples) assert.equal(type(createXRRig().update(sample),"grab"),1);
  assert.deepEqual(samples[0].move,[0,0,-1]);
  assert.deepEqual(samples[1].move,[0,0,.8]);
  assert.equal(type(createXRRig().update(sampleGamepad(null)),"grab"),0);
  const source=createSimulatedXR(samples);
  const run=()=>{
    const rig=createXRRig();
    source.reset();
    return samples.map(()=>rig.update(source.next()));
  };
  assert.deepEqual(run(),run());
});

test("WebXR grip, ray, pinch and session loss with opt-in haptic feedback",async ()=>{
  const grip={position:{x:1,y:2,z:3},orientation:{x:0,y:0,z:0,w:1}};
  const source={handedness:"left",gripSpace:{},targetRaySpace:{},gamepad:{buttons:[{}, {pressed:true}],axes:[0,0,1,0]}};
  const xr={session:{inputSources:[source]},getViewerPose:()=>({transform:grip}),getPose:()=>({transform:grip}),getJointPose:()=>({transform:grip})};
  const sample=()=>sampleWebXR(xr, {}, {resolve:()=>"fixture"});
  const r=createXRRig();
  assert.equal(type(r.update(sample()),"grab"),1);
  assert.deepEqual(r.hands.left.ray.position,[1,2,3]);
  assert.equal(await pulse(source),false);
  source.gamepad.hapticActuators=[{pulse:async n=>n===1}];
  assert.equal(await pulse(source,2),true);
  source.gamepad=null;
  source.hand=new Map(["wrist","index-finger-tip","thumb-tip"].map(k=>[k,{}]));
  assert.equal(sample().hands.left.pressed,true);
  xr.getViewerPose=()=>null;
  assert.equal(type(r.update(sample()),"cancel"),1);
});

test("independent 100-seed input trajectories remain replayable",()=>{
  for(let seed=1;seed<=200;seed++){
    function attempt(){
      const r=createXRRig({body:{height:1.3+(seed%75)*.01}});
      return Array.from({length:12},(_,frame)=>r.update({
        frame, dt:1/90, ...right({...grab,position:[seed*.01,frame*.04,0],pressed:frame%3!==0})
      }));
    }
    const first=attempt();
    assert.deepEqual(attempt(),first);
    assert.equal(first.flatMap(f=>f.events).filter(e=>e.type==="grab").length,4);
  }
});

test("explicit frame IDs resume directly after suspension and restore never resurrects holds",()=>{
  const r=createXRRig();
  const before=r.update({frame:10,...right(grab)}).state;
  assert.equal(type(r.suspend(),"cancel"),1);
  r.resume();
  assert.equal(type(r.update({frame:11,...right(grab)}),"grab"),0);
  const fresh=createXRRig();
  fresh.restore(before);
  assert.equal(type(fresh.update({frame:11,...right(grab)}),"grab"),0);
  fresh.update(right({pressed:false}));
  assert.equal(type(fresh.update(right(grab)),"grab"),1);
});

test("a held input remains blocked across tracking loss, reconnect and a restored checkpoint", () => {
  const {n} = createEngine({sequence:false,kits:[createXRRigKit()]});
  const rig = n.xrRig, log = [];
  const off = ["cancel","activate"].map(t=>n.realtime.events.subscribe("interaction."+t,
    ({payload})=>log.push([t,payload.playerId,payload.interactorId,payload.targetId])));
  const press = down => sampleGamepad({buttons:[{},{},{pressed:down}]},{targetId:"door",playerId:"pilot"});
  rig.update(press(true));
  rig.update(sampleGamepad(null));
  rig.suspend();
  const saved = rig.snapshot();
  rig.restore(saved);
  rig.update(press(true));
  rig.update(press(false));
  rig.update(press(true));
  rig.update(press(false));
  assert.deepEqual(log,[["cancel","pilot","right","door"],["activate","pilot","right","door"]]);
  off.forEach(cancel=>cancel());
});

test("XR placement releases stale handles, relocalizes and cleans up once",async()=>{
  const {createXRPlacement,environmentOccludes}=await import("nexusengine/domains/xr");
  const removed=[],a=createXRPlacement({release:h=>removed.push(h)});
  let resolve;
  const old=a.place("item",()=>new Promise(r=>resolve=r));
  await a.place("item",async()=>"current");
  resolve("stale");
  assert.equal(await old,false);
  assert.deepEqual(a.locate(()=>null),[{id:"item",pose:{tracked:false}}]);
  assert.equal(a.locate(h=>({tracked:h==="current"}))[0].pose.tracked,true);
  assert.equal(environmentOccludes({getDepthInMeters:()=>1},.5,.5,1.5),true);
  assert.equal(environmentOccludes(null,.5,.5,2),false);
  a.dispose();a.dispose();
  assert.deepEqual(removed,["stale","current"]);
});

test("WebXR stereo frames and loss of focus use one rig update",async()=>{
  const {startWebXR}=await import("nexusengine/domains/xr");
  const rig=createXRRig(),session=new EventTarget(),eyes=[];
  let draw,cancelled=0,ended=0;
  Object.assign(session,{visibilityState:"visible",inputSources:[],requestReferenceSpace:async()=>({}),
    updateRenderState(){},requestAnimationFrame(fn){draw=fn;return 1;},cancelAnimationFrame(){cancelled++;},
    end:async()=>{ended++;}});
  const app=await startWebXR({rig,gl:{bindFramebuffer(){}},xr:{requestSession:async()=>session},
    layerFactory:()=>({getViewport:()=>({})}),render:(view,r)=>eyes.push([view.eye,r.state.frame])});
  const transform={position:{x:0,y:1,z:0},orientation:{x:0,y:0,z:0,w:1},inverse:{matrix:[]}};
  const frame={session,getViewerPose:()=>({transform,views:["left","right"].map(eye=>({eye,transform}))})};
  draw(1,frame);session.visibilityState="hidden";session.dispatchEvent(new Event("visibilitychange"));draw(5,frame);
  session.visibilityState="visible";session.dispatchEvent(new Event("visibilitychange"));draw(20,frame);
  assert.equal(eyes.length,4);
  assert.equal(eyes[0][1],eyes[1][1]);assert.equal(eyes[2][1],eyes[0][1]+1);
  await app.end();await app.end();
  assert.equal(ended,1);assert.equal(cancelled,1);
});

test("XR session, input action sets and stereo submission work without Build", async () => {
  const {createXRSession} = await import("nexusengine/domains/xr");
  const {createInputKit} = await import("nexusengine/domains/interaction/input");
  const {createRenderContractsDomain, createXrCompositorKit} = await import("nexusengine/domains/render");
  const {n} = createEngine({kits:[createInputKit(), ...createRenderContractsDomain(), createXrCompositorKit()]});
  assert.equal(n.openxrRuntime, undefined);
  const session = createXRSession();
  assert.throws(() => session.beginFrame(10), /running/);
  assert.throws(() => session.transition("running"), /transition/);
  for (const state of ["instance-created","session-created","running"]) session.transition(state);
  assert.throws(() => session.beginFrame(NaN), /timing/);
  assert.deepEqual(session.beginFrame(10,false), {frame:1,predictedDisplayTime:10,shouldRender:false});

  const set = {id:"hands", actions:[{id:"grab",type:"boolean",subactionPaths:["right","left"]}]};
  const registered = n.input.registerActionSet(set);
  const saved = n.input.getSnapshot();
  registered.actions[0].subactionPaths.pop();
  n.input.registerActionSet(set);
  assert.throws(() => n.input.registerActionSet({...set,priority:1}), /conflict/);
  assert.throws(() => n.input.registerActionSet({...set,actions:[...set.actions,...set.actions]}), /duplicate/);
  assert.deepEqual(n.input.getSnapshot(), saved);
  n.input.reset();
  assert.equal(n.input.getDescriptors("actionSets")?.hands, undefined);
  n.input.loadSnapshot(saved);
  assert.deepEqual(n.input.getDescriptors("actionSets").hands.actions[0].subactionPaths, ["left","right"]);

  const {frame,predictedDisplayTime} = session.beginFrame(20);
  const views = [-.03,.03].map(x => ({pose:{position:[x,0,0],rotation:[0,0,0,1]},fov:[-.7,.7,.7,-.7],swapchainImage:0}));
  const input = {frame,displayTime:predictedDisplayTime,views};
  const submission = n.renderXrCompositor.createFrameSubmission(input);
  assert.equal(submission.frame, 2);
  assert.deepEqual(submission.views.map(v => v.index), [0,1]);
  views[0].pose.position[0] = 1;
  assert.equal(submission.views[0].pose.position[0], -.03);
  assert.throws(() => n.renderXrCompositor.createFrameSubmission({...input,views:views.slice(1)}), /two views/);
  views[1].swapchainImage = -1;
  assert.throws(() => n.renderXrCompositor.createFrameSubmission(input), /count/);
  for (const state of ["stopping","stopped","idle"]) session.transition(state);
  assert.deepEqual(session.snapshot(), createXRSession().snapshot());
});
