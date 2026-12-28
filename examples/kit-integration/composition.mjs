import { createEngine } from "nexusengine";
import { sceneInputBindings } from "nexusengine/domains/interaction/input";
import { createSceneView } from "../../kits/simulation/configured-scene-runtime-kit/browser/scene.js";
import { createParticleComputeProvider } from "../../kits/simulation/configured-scene-runtime-kit/browser/particle-compute.js";

const select=document.querySelector("select"), slider=document.querySelector("input");
const output=document.querySelector("output"),play=document.querySelector("button"),status=document.querySelector("aside");
const query=new URLSearchParams(location.search), custom=document.querySelector("[data-source]").dataset.source;
if([...select.options].some(o=>o.value===query.get("file")))select.value=query.get("file");
select.onchange=()=>location.assign("?file="+select.value);
function error(e){output.value="Unavailable";status.textContent=e.message;console.error(e);}
async function main(){
  const source=new URL(custom||"./"+select.value+".nexus",location.href);
  const computeProvider=query.get("compute")==="gpu"?createParticleComputeProvider():null;
  if (query.get("compute")==="gpu" && !computeProvider) throw Error("Requested GPU particle provider unavailable");
  let session,view;
  try {
    session=await createEngine().open(source,{computeProvider,onError:error});
    if(session.scene||session.graphics)view=createSceneView(session);
  } catch(e) {
    session?.dispose();
    computeProvider?.dispose();
    throw e;
  }
  const {document:doc,engine:{n},scene}=session;
  if(custom)select.replaceWith(Object.assign(document.createElement("b"),{textContent:doc.id}));
  if(!scene){
    status.textContent=doc.id+" · "+Object.keys(session.outputs).join(", ");
    output.value="Ready";play.disabled=slider.disabled=true;
    if(view)window.addEventListener("pagehide",()=>{view.dispose();session.dispose();},{once:true});
    else session.dispose();
    return;
  }
  const dt=Math.min(.05,n.particleSystem?.tickSeconds??1/60);
  const size=doc.playback?.ticks??session.outputs.frames?.length??Math.round((Object.values(scene.animations??{})[0]?.duration??2)/dt);
  const interactive=!!(n.sceneRuntime.playerId||doc.display||doc.playback?.background),keys=new Set();
  const {keyboard,gamepad,targets}=sceneInputBindings(doc.playback?.bindings);
  const has=(action,code)=>[keyboard[action]].flat().includes(code);
  const held=action=>[...keys].some(key=>has(action,key));
  const buttons=document.querySelector("nav");
  status.textContent=session.message;
  const keysDown=e=>{
    if(e.repeat || e.target===select || e.target===slider)return;
    if(has("restart",e.code)){restart().catch(error);return;}
    if(has("cancel",e.code)){session.cancel();stop();draw();return;}
    if(Object.hasOwn(targets,e.code)){trigger(targets[e.code]);return;}
    keys.add(e.code);
    if(e.code.startsWith("Arrow")||e.code==="Space")e.preventDefault();
  };
  window.addEventListener("keydown",keysDown);
  window.addEventListener("keyup",e=>keys.delete(e.code));
  window.addEventListener("blur",()=>keys.clear());
  let stick=null,movement={},down=false,last=0,accumulator=0,running=false,request;
  function trigger(id){
    if(!running)start();
    session.activate(id);
  }
  for(const node of scene.instances) {
    const text=scene.components?.[node.id]?.label;
    if(!text)continue;
    const button=document.createElement("button");
    button.textContent=text;button.onclick=()=>trigger(node.id);
    buttons.append(button);
  }
  view.canvas.onpointerdown=e=>{
    const id=view.pick?.(e.clientX,e.clientY);
    if(id)trigger(id);
    else if(interactive){
      stick=[e.clientX,e.clientY];view.canvas.setPointerCapture(e.pointerId);
    }
  };
  view.canvas.onpointermove=e=>{
    if(stick)movement={x:Math.max(-1,Math.min(1,(e.clientX-stick[0])/60)),y:Math.max(-1,Math.min(1,(e.clientY-stick[1])/60))};
  };
  view.canvas.onlostpointercapture=view.canvas.onpointercancel=()=>{movement={};stick=null;};
  function intent(){
    const pad=navigator.getGamepads?.()[0];
    const axis=i=>Math.abs(pad?.axes[i]??0)>gamepad.deadZone?pad.axes[i]:0;
    const pressed=held("activate")||!!pad?.buttons[gamepad.activate]?.pressed;
    const activate=pressed&&!down;
    down=pressed;
    return {x:movement.x||axis(gamepad.x)||Number(held("right"))-Number(held("left")),
      y:movement.y||axis(gamepad.y)||Number(held("back"))-Number(held("forward")),
      activate,jump:held("jump")||pad?.buttons[gamepad.jump]?.pressed};
  }
  slider.max=size;
  slider.hidden=interactive;
  function draw() {
    if(status.textContent!==session.message)status.textContent=session.message;
    view.draw();
    const tick=session.frame.tick;
    output.value=interactive?tick+" ticks":tick+" / "+size;
    slider.value=Math.min(size,tick);
    output.dataset.particles=session.frame.particles?.particles.length??0;
    output.dataset.provider=computeProvider?.renderer??"CPU";
    output.dataset.dispatches=computeProvider?.executions??0;
  }
  function stop(){
    cancelAnimationFrame(request);running=false;last=accumulator=0;play.textContent="Play";
    session.pause();
  }
  async function restart(){
    stop();keys.clear();movement={};down=false;
    await session.reset();draw();start();
  }
  document.querySelector("#restart").onclick=()=>restart().catch(error);
  async function seek(tick){
    stop();
    await session.reset();
    session.resume();
    for(let i=0;i<tick;i++)session.step(dt);
    draw();
  }
  async function animate(now){
    if(!running)return;
    if(last)accumulator+=Math.min(.12,(now-last)/1000);
    last=now;
    while(accumulator>=dt) {
      if(!interactive && session.frame.tick>=size)await session.reset();
      session.step(dt,intent());
      accumulator-=dt;
    }
    draw();
    request=requestAnimationFrame(next);
  }
  function next(now){animate(now).catch(e=>{stop();error(e);});}
  function start(){if(running)return;session.resume();running=true;last=0;play.textContent="Pause";request=requestAnimationFrame(next);}
  play.onclick=()=>running?stop():start();
  slider.oninput=()=>seek(+slider.value).catch(error);
  window.addEventListener("pagehide",()=>{stop();session.dispose();view.dispose();},{once:true});
  if(interactive||custom){draw();start();}
  else await seek(Math.max(1,Math.min(size,Number(query.get("tick"))||Math.round(size*.39))));
}
main().catch(error);
