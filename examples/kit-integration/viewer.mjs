import * as THREE from "three";
import { createReferenceEngine, impactSettings, impactInputs, eruptionInputs, enterCrater, activateValve } from "./scenario.mjs";

const action = document.querySelector("#action"), preview = document.querySelector("#impact");
const message = document.querySelector("#message"), title = document.querySelector("h1");
const time = document.querySelector("#time");
const read = name => fetch(new URL(name + ".nexus", import.meta.url)).then(r => r.text());
const [asset, gameplay] = await Promise.all([read("LavaImpact"), read("VolcanicEruption")]);
const { n } = createReferenceEngine();
const production = n.sequence.prepare(asset, { context: impactSettings() });
const { outputs: { scene } } = await production.run(impactInputs, { record: true });
const session = n.sequence.prepare(gameplay);
const inputs = eruptionInputs();

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.17;
document.body.prepend(renderer.domElement);
const world = new THREE.Scene();
world.fog = new THREE.Fog(0xb96054, 12, 36);
const camera = new THREE.PerspectiveCamera(46,1,0.1,140);
const view = new THREE.Vector3();
function resize() {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  view.set(0,5.7,9.5).multiplyScalar(Math.max(1, 0.93 / camera.aspect));
  camera.position.copy(view);
  camera.lookAt(0,-0.35,0);
}
resize();
addEventListener("resize", resize);
const rock = (color, props) => new THREE.MeshStandardMaterial({ flatShading:true, color, ...props });
function place(geometry, material, x=0, y=0, z=0) {
  const item = new THREE.Mesh(geometry, material);
  item.position.set(x,y,z);
  world.add(item);
  return item;
}
const sky = document.createElement("canvas");
sky.width = 2; sky.height = 512;
const ctx = sky.getContext("2d"), gradient = ctx.createLinearGradient(0,0,0,512);
for (const [offset,color] of [[0,"#352745"],[0.19,"#c25358"],[0.38,"#ffbb6c"],[1,"#482833"]])
  gradient.addColorStop(offset,color);
ctx.fillStyle = gradient; ctx.fillRect(0,0,2,512);
world.background = new THREE.CanvasTexture(sky);
world.background.colorSpace = THREE.SRGBColorSpace;
world.add(new THREE.HemisphereLight(0xbcbff9,0xb84128,1.6));
const sun = new THREE.DirectionalLight(0xffa16a, 3.8);
sun.position.set(-4,3,-7);world.add(sun);
const heat = new THREE.PointLight(0xff5208,16,10);
heat.position.set(0,1.2,0);world.add(heat);
const random = () => THREE.MathUtils.seededRandom();
THREE.MathUtils.seededRandom(3107);
const basalt = [0x211e2e,0x393143,0x483239,0x292338].map(c => rock(c));
const stone = new THREE.DodecahedronGeometry(1);
const dark = rock(0x191823);
place(new THREE.CylinderGeometry(40,40,2,50), dark,0,-2.2);
for(let i=0;i<150;i++){
  const r = 6 + random()*28, a = random()*Math.PI*2;
  const height = (0.14+random()*0.29)*r;
  const m = place(stone,basalt[i%4],Math.cos(a)*r,-2,Math.sin(a)*r);
  m.scale.set(r*0.24,height,r*0.2);
  if(m.position.z>0) m.scale.y *= 0.36;
  m.rotation.y = random()*6;
}
for(let i=0;i<230;i++){
  const a = random()*Math.PI*2, radius = 3.4 + random()*3.5;
  const size = 0.3 + random()*0.43;
  const m=place(stone,basalt[i%4],Math.cos(a)*radius,-0.77 + random()*0.32,Math.sin(a)*radius);
  m.scale.set(size,size*(1.08-0.5*Math.sin(a)),size);
  m.rotation.set(random(),random()*6,0);
}
// A separate molten surface shows through the seams of the actual assembly.
const surface = new Uint8Array(256 * 256 * 4);
for (let i=0;i<surface.length;i+=4) {
  const x=((i>>2)%256-128)/128, y=((i>>10)-128)/128;
  const vein = Math.sin(34*x+3*Math.sin(16*y))+Math.cos(23*y+4*Math.sin(13*x));
  const edge = THREE.MathUtils.smoothstep(Math.hypot(x,y)+vein*0.036,0.82,1);
  const hot = (1-edge)*(0.73+0.16*vein+random()*0.1);
  surface.set([255*Math.min(1,hot*2),255*Math.min(1,hot**2),100*hot**3,255],i);
}
const crust = new THREE.DataTexture(surface,256,256);
crust.magFilter=THREE.LinearFilter;
crust.needsUpdate=true;
const melt = rock(0x380f08,{ emissiveMap:crust, emissive:0xff4002, emissiveIntensity:2 });
place(new THREE.CylinderGeometry(3.17,3,0.52,64),melt,0,-0.30);
for(let i=0;i<120;i++){
  const a=i*0.05236, radius=3.1+random()*0.22;
  const block=place(stone,basalt[i%4],Math.cos(a)*radius,-0.24+0.16*random(),Math.sin(a)*radius);
  const size=0.23+random()*0.27;
  block.scale.set(size,size*(0.65-0.23*Math.sin(a)),size*0.72);
  block.rotation.set(random(),a,0);
}
for(const node of scene.instances) {
  const {vertices, faces} = scene.meshes[node.meshId];
  const points = new Map(vertices.map(v => [v.id,v.position]));
  const buffer=[];
  for(const {vertices:v} of faces)
    for(let i=1;i+1<v.length;i++) buffer.push(...points.get(v[0]),...points.get(v[i]),...points.get(v[i+1]));
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(buffer,3));
  geometry.computeVertexNormals();
  const piece=place(geometry,basalt[Math.floor(random()*basalt.length)]);
  piece.applyMatrix4(new THREE.Matrix4().fromArray(node.worldMatrix));
}

// The hand wheel is the visible control for the same activation as the button.
const bronze = rock(0xa56841, {metalness:0.55, roughness:0.33});
const enamel = rock(0xd94b27, {metalness:0.3});
const valve = new THREE.Group();
valve.position.set(2.94,0.81,1.61);
valve.rotation.x = -0.48;
world.add(valve);
function wheel(geometry,material,rotation=0) {
  const m=new THREE.Mesh(geometry,material);
  m.rotation.z=rotation; valve.add(m);
}
wheel(new THREE.TorusGeometry(0.38,0.06,10,32),enamel);
for(let i=0;i<3;i++)wheel(new THREE.BoxGeometry(0.76,0.056,0.07),enamel,i*Math.PI/3);
wheel(new THREE.DodecahedronGeometry(0.12),bronze);
place(new THREE.CylinderGeometry(0.14,0.18,1.35,10),bronze,2.94,0.04,1.53);
for(const y of [-0.3,0.43,0.54])place(new THREE.CylinderGeometry(0.24,0.24,0.085,12),bronze,2.94,y,1.53);

const veil = document.createElement("canvas");
veil.width=veil.height=64;
const vapor=veil.getContext("2d"), fade=vapor.createRadialGradient(32,32,0,32,32,32);
fade.addColorStop(0,"#ffffff");fade.addColorStop(0.46,"#ecf5ff90");fade.addColorStop(1,"#c3d8ff00");
vapor.fillStyle=fade;vapor.fillRect(0,0,64,64);
const mist = new THREE.InstancedMesh(new THREE.PlaneGeometry(2,2), new THREE.MeshBasicMaterial({
  map:new THREE.CanvasTexture(veil), transparent:true, opacity:0.34, depthWrite:false }),1200);
const fire = new THREE.InstancedMesh(stone,new THREE.MeshBasicMaterial({toneMapped:false}),1200);
const hot = new THREE.Color(0xfff4ac), cooling = new THREE.Color(0xf33104);
const velocity=new THREE.Vector3(), up=new THREE.Vector3(0,1,0);
for(const layer of [mist,fire]) { layer.count=0;layer.frustumCulled=false;world.add(layer); }
const local = new THREE.Object3D();
let state="idle", clock=0, particleTick=0, pending=0, playing=false, sample=0;
function frameParticles(dt) {
  if (playing) {
    const step=n.particleSystem.tickSeconds;
    pending+=dt;
    while (pending>=step && playing) {
      n.particleSystem.advance({operationId:"particle-"+(++particleTick)});
      pending-=step; playing=n.particleSystem.hasWork();
    }
    fire.count=mist.count=0;
    for (const p of n.particleSystem.frame().particles) {
      if(p.position[1]<-0.1) continue;
      const steam = p.layer===1;
      const layer = steam?mist:fire;
      const age=p.ageTicks/p.lifetimeTicks;
      local.position.fromArray(p.position);
      if (steam) {
        local.scale.setScalar((0.27+age*0.82)*Math.sin(Math.PI*age));
        local.quaternion.copy(camera.quaternion);
      } else {
        const weight=0.52+0.48*Math.sin(11*p.velocity[0]+p.velocity[2]);
        const size=(p.layer===2?0.033:0.104)*(0.3+weight)*(1-age);
        velocity.fromArray(p.velocity);
        local.scale.set(size,size*(1+0.14*velocity.length()),size);
        local.quaternion.setFromUnitVectors(up,velocity.normalize());
        fire.setColorAt(fire.count,cooling.clone().lerp(hot,Math.max(0,1-age*1.6-weight*0.55)**2));
      }
      local.updateMatrix();
      layer.setMatrixAt(layer.count++,local.matrix);
    }
    for(const layer of [mist,fire]) { layer.instanceMatrix.needsUpdate=true; if(layer.instanceColor)layer.instanceColor.needsUpdate=true; }
  }
}
function ready() {
  state="idle"; title.textContent="Caldera";
  message.textContent="Enter the crater and vent the pressure before it erupts.";
  action.textContent="Enter crater";action.disabled=preview.disabled=false;
  time.textContent="";valve.rotation.z=0;
}
function settled({prevented}) {
  state=prevented?"vented":"erupted";
  title.textContent=prevented?"Pressure released":"Eruption";
  message.textContent=prevented?"The valve opened in time. Steam escapes.":"The valve stayed closed. Lava breaks through.";
  time.textContent=""; action.textContent="Reset"; action.disabled=false;
  playing=true;
}
function fail(error) {
  state="error";message.textContent=error.message;console.error(error);
}
action.onclick=()=>{
  if(state==="idle") {
    state="enter";preview.disabled=action.disabled=true;
    action.textContent="Stand by"; message.textContent="Ground movement detected. Watch the valve.";
    session.run(inputs).then(settled,fail);
    // Enter once the composition has subscribed, on the next simulation frame.
  } else if(state==="open"){
    action.disabled=true; valve.rotation.z+=Math.PI/2;
    activateValve(n,inputs,clock*2);
  } else if(state==="erupted"||state==="vented"){
    n.particleSystem.reset();playing=false;pending=0;particleTick=0;fire.count=mist.count=0;
    n.renderMaterialContract.removeDescriptor("appearance",inputs.crater.id);
    ready();
  }
};
preview.onclick=()=>{
  const { origin,definition }=scene.effects[0];
  n.particleSystem.launch({operationId:"preview-"+(++sample),origin,definition});
  playing=true;preview.disabled=true;
};
renderer.domElement.onclick=event=>{
  if(state!=="open")return;
  const ray=new THREE.Raycaster();
  ray.setFromCamera({x:event.clientX/innerWidth*2-1,y:1-event.clientY/innerHeight*2},camera);
  if(ray.intersectObject(valve,true).length)action.click();
};
ready();
let last=performance.now();
renderer.setAnimationLoop(now=>{
  const dt=Math.min(0.1, Math.max(0,(now-last)/1000));last=now;
  if(state==="enter"){state="shake";enterCrater(n,inputs);}
  const light=n.renderMaterialContract.getDescriptors("appearance")[inputs.crater.id];
  if(state==="shake" && session.progress("deadline")) {
    state="open";
    action.disabled=false;action.textContent="Open valve";message.textContent="Release the steam before the pressure peaks.";
  }
  if(n.schedule.pendingTimers() && dt>0) {
    n.schedule.advance({operationId:"clock-"+(++clock),delta:dt});
    if(state==="open")time.textContent=(session.progress("deadline")?.remaining ?? 0).toFixed(1)+" s";
  }
  if(state==="idle" && !playing) preview.disabled=false;
  const power=state==="vented"?0.32:state==="erupted"?4.5:light?2.7:1.38;
  melt.emissive.fromArray(light?.emissive??[1,0.06,0.003]);
  melt.emissiveIntensity=power*(1+0.09*Math.sin(now*0.006));
  heat.intensity=power*8;
  camera.position.copy(view).add(new THREE.Vector3().fromArray(n.camera.smoothing.getDescriptor("main").position));
  frameParticles(dt);
  renderer.render(world,camera);
});
