import { mountGraphicsView } from "../../../render/graphics-language-kit/webgl.js";
import * as T from "three";
import { evaluateAuthoringMesh } from "nexusengine/domains/authoring/mesh";
import { applyAssemblyCamera,attachAssemblyLights,configureView,fitSceneCamera,meshGeometry,releaseSceneResources,surfaceLibrary } from "./presentation.js";

// Render live domain state. The viewer never resimulates an effect or clip.
export function createSceneView(session,mount=document.body) {
if(session.graphics)return mountGraphicsView(session,mount);
const {scene,engine:{n}}=session;
const {camera:settings,shapes:profiles,quality,textures}=session.presentation,dt=n.particleSystem?.tickSeconds??1/60;
const renderer=new T.WebGLRenderer({antialias:quality.antialias});
mount.append(renderer.domElement);
const world=new T.Scene(),camera=new T.PerspectiveCamera(settings.fov,1,settings.near,settings.far);
const viewSettings=configureView(renderer,world,session.presentation);
const library=surfaceLibrary(session.presentation,textures);
const nodes=new Map(),geometry=new Map(),materials=new Map();
for(const [id,mesh] of Object.entries(scene?.meshes??{})){
  const geo=meshGeometry(evaluateAuthoringMesh(mesh,{smooth:quality.smooth}));
  if(!mesh.attributes?.some(attr=>attr.id==="color"))geo.deleteAttribute("color");
  geometry.set(id,geo);
}
for(const [id,m] of Object.entries(scene?.materials??{}))materials.set(id,library.surface(m,{},false,id));
for(const node of scene?.assembly.nodes??[]){
  const options=scene.components?.[node.id]?.render??{}, geo=geometry.get(node.meshId);
  const slots=node.materials.length?node.materials:[null];
  const surfaces=geo?slots.map(id=>library.surface(id?scene.materials[id]:{},options.material,geo.hasAttribute("color"),id,node.id)):[];
  const item=geo?new T.Mesh(geo,surfaces.length===1?surfaces[0]:surfaces):new T.Group();
  item.castShadow=options.castShadow??!!geo;
  item.receiveShadow=options.receiveShadow??!!geo;
  const {translation,scale,rotation}=node.transform;
  item.position.fromArray(translation);item.scale.fromArray(scale);item.quaternion.fromArray(rotation);
  if(geo)Object.assign(item.userData,{lightingId:node.id,meshId:node.meshId});
  item.name=node.id;item.visible=node.visible;nodes.set(node.id,item);
}
for(const node of scene?.assembly.nodes??[])(nodes.get(node.parent)??world).add(nodes.get(node.id));
attachAssemblyLights(scene?.assembly,nodes);
const lens=scene?.assembly.cameras?.[0],cameraNode=nodes.get(lens?.nodeId);
const bounds=new T.Box3().setFromObject(world),center=bounds.getCenter(new T.Vector3());
const radius=bounds.getSize(new T.Vector3()).length()*0.5;
viewSettings.fit(center,Math.max(0.4,radius)*1.08);
const view=new T.Vector3(),eye=new T.Vector3();
const playback=session.document?.playback??{};
function resize(){
  const w=mount.clientWidth||innerWidth, h=mount===document.body?innerHeight:mount.clientHeight||innerHeight;
  camera.aspect=w/Math.max(1,h);
  fitSceneCamera(camera,settings,playback,center,radius);
  view.copy(camera.position);
  applyAssemblyCamera(camera,lens,cameraNode);
  renderer.setSize(w,h);
  viewSettings.draw(camera);
}
resize();window.addEventListener("resize",resize);
const observer=mount!==document.body && typeof ResizeObserver!=="undefined" ? new ResizeObserver(resize) : null;
observer?.observe(mount);
const shape=new T.SphereGeometry(1,12,8),up=new T.Vector3(0,1,0),velocity=new T.Vector3();
const shapes=new Map();
for(const [name,d] of Object.entries(profiles)){
  if(geometry.has(name))continue;
  const mesh=d.kind==="lathe"?new T.LatheGeometry(d.points.map(([r,y])=>new T.Vector2(r,y)),d.segments??12):
    d.kind==="torus"?new T.TorusGeometry(1,d.minorRadius??.01,5,d.segments??48).rotateX(Math.PI/2):
    d.kind==="octahedron"?new T.OctahedronGeometry(1):shape;
  shapes.set(name,mesh);
}
const layer=new T.Group();world.add(layer);
const clouds=new Map();
function texture(name,sheet){
  const {columns=1,rows=1}=sheet??{},key=JSON.stringify([name,columns,rows]);
  if(!clouds.has(key)){
    const c=document.createElement("canvas"), tile=Math.min(64,Math.floor(1024/Math.max(columns,rows)));
    c.width=tile*columns;c.height=tile*rows;
    const ctx=c.getContext("2d"), spec=textures[name]??{}, count=columns*rows;
    for(let i=0;i<count;i++){
      const x=(.5+i%columns)*tile,y=(.5+Math.floor(i/columns))*tile;
      const g=ctx.createRadialGradient(x,y,0,x,y,tile*.48);
      g.addColorStop(0,spec.center??"#ebfaff");g.addColorStop(1,spec.edge??"transparent");
      ctx.globalAlpha=1-(spec.fade??.67)*i/count;
      ctx.fillStyle=g;ctx.fillRect(x-tile/2,y-tile/2,tile,tile);
    }
    clouds.set(key,new T.CanvasTexture(c));
  }
  return clouds.get(key);
}

// Keep the unchanged prefix. A trail can appear between two particles, so
// reuse the displaced suffix by kind in its original order for this draw.
const displaced={mesh:[],sprite:[],trail:[]};
function detachAfter(count){
  while(layer.children.length>count){
    const item=layer.children.at(-1);
    layer.remove(item);
    displaced[item.userData.kind].push(item);
  }
}
function releaseUnused(){
  for(const items of Object.values(displaced)){
    for(const item of items){
      item.material.map?.dispose();
      item.material.dispose();
      if(item.userData.kind==="trail")item.geometry.dispose();
    }
    items.length=0;
  }
}
function particleView(index,kind) {
  const current=layer.children[index];
  if(current?.userData.kind===kind)return current;
  if(current)detachAfter(index);
  const item=displaced[kind].pop()??(kind==="sprite"?new T.Sprite(new T.SpriteMaterial({transparent:true,depthWrite:false})):
    kind==="trail"?new T.Mesh(new T.BufferGeometry(),new T.MeshBasicMaterial({side:T.DoubleSide,transparent:true,depthWrite:false})):
    new T.Mesh(shape,new T.MeshStandardMaterial({transparent:true})));
  item.userData.kind=kind;
  layer.add(item);
  return item;
}
const eachMaterial=(item,fn)=>Array.isArray(item)?item.map(fn):fn(item);
function draw(){
  const current=session.frame;
  for(const [id,t] of Object.entries(current.transforms)){
    const item=nodes.get(id);
    if(!item)continue;
    if(t.rotation)item.quaternion.fromArray(t.rotation);
    if(t.translation)item.position.fromArray(t.translation);
    if(t.scale)item.scale.fromArray(t.scale);
  }
  const overrides=n.renderMaterialContract?.getDescriptors("appearance");
  for (const [id,item] of nodes) {
    const appearance=overrides?.[id]??overrides?.[scene.components?.[id]?.material];
    if(item.userData.local && !appearance?.emissive){
      eachMaterial(item.material,m=>m.dispose()); item.material=item.userData.local; delete item.userData.local;
    }
    if(appearance?.emissive && item.material) {
      if(!item.userData.local){item.userData.local=item.material;item.material=eachMaterial(item.material,m=>m.clone());}
      eachMaterial(item.material,m=>{
        m.emissive.fromArray(appearance.emissive);
        m.emissiveIntensity=appearance.intensity??1;
      });
    }
  }
  camera.position.copy(view);
  applyAssemblyCamera(camera,lens,cameraNode);
  const shake=n.camera.smoothing.hasController(settings.controller) && n.camera.smoothing.getDescriptor(settings.controller);
  if(shake?.position)camera.position.add(eye.fromArray(shake.position));
  world.updateMatrixWorld();
  let index=0;
  for(const p of current.particles?.particles??[]){
    const a=n.renderParticleRender.appearance(p,dt),authored=materials.get(a.material);
    const m=particleView(index++,a.billboard?"sprite":"mesh"),mat=m.material;
    mat.color.fromArray(a.color);
    if(authored)mat.color.multiply(authored.color);
    mat.opacity=a.opacity;
    mat.blending=a.blend==="add"?T.AdditiveBlending:a.blend==="multiply"?T.MultiplyBlending:T.NormalBlending;
    m.position.fromArray(a.position).applyMatrix4(world.matrixWorld);
    m.scale.set(a.size,a.length,a.size);
    if(a.billboard){
      const source=a.texture?texture(a.texture,p.style?.sheet):null;
      if((m.userData.source??null)!==source){
        mat.map?.dispose();
        mat.map=source?.clone()??null;
        m.userData.source=source;
        mat.needsUpdate=true;
      }
      if(mat.map){mat.map.offset.fromArray(a.uv);mat.map.repeat.fromArray(a.uv,2);}
      mat.rotation=a.rotation;
    }else{
      m.geometry=geometry.get(a.mesh)??shapes.get(a.mesh)??shape;
      mat.roughness=a.parameters.roughness??authored?.roughness??.25;
      mat.metalness=a.parameters.metallic??authored?.metalness??0;
      mat.emissive.copy(authored?.emissive??mat.color);
      mat.emissiveIntensity=a.parameters.emissiveIntensity??.16;
      m.quaternion.identity();
      velocity.fromArray(a.velocity);
      if(velocity.lengthSq()>0)m.quaternion.setFromUnitVectors(up,velocity.transformDirection(world.matrixWorld));
      m.rotateY(a.rotation);
    }
    if(a.trail){
      const ribbon=particleView(index++,"trail"),{positions,indices}=a.trail;
      const buffer=ribbon.geometry.getAttribute("position");
      if(buffer?.array.length===positions.length){
        buffer.array.set(positions);
        buffer.needsUpdate=true;
        ribbon.geometry.boundingSphere=null;
      }else{
        if(buffer){ribbon.geometry.dispose();ribbon.geometry=new T.BufferGeometry();}
        ribbon.geometry.setAttribute("position",new T.Float32BufferAttribute(positions,3));
        ribbon.geometry.setIndex(indices);
      }
      ribbon.material.color.copy(mat.color);
      ribbon.material.opacity=a.opacity*.56;
      ribbon.material.blending=mat.blending;
      world.matrixWorld.decompose(ribbon.position,ribbon.quaternion,ribbon.scale);
    }
  }
  detachAfter(index);
  releaseUnused();
  viewSettings.draw(camera,current.tick);

}
const ray=new T.Raycaster();
function pick(x,y){
  const rect=renderer.domElement.getBoundingClientRect();
  ray.setFromCamera({x:(x-rect.left)/rect.width*2-1,y:1-(y-rect.top)/rect.height*2},camera);
  for(const hit of ray.intersectObjects([...nodes.values()],false)){
    for(let item=hit.object;item && item!==world;item=item.parent) {
      const binding=scene?.components?.[item.name];
      if(binding?.target||binding?.onActivate||binding?.interactive||binding?.collectible)return item.name;
    }
  }
}
// Release the old renderer's disposal listeners before Three.js creates
// fresh WebGL state. The CPU scene and simulation stay live across loss.
function releaseResources(){
  releaseUnused();
  const resources=new Set([...geometry.values(),...materials.values(),...clouds.values(),...shapes.values(),shape]);
  releaseSceneResources(world,resources);
}
const canvas=renderer.domElement;
canvas.addEventListener("webglcontextlost",releaseResources);
canvas.addEventListener("webglcontextrestored",draw);
return {draw,pick,canvas,lighting:viewSettings.hybrid,
  project(position){return new T.Vector3().fromArray(position).project(camera).toArray();},
  reflections:viewSettings.reflections,setReflections:viewSettings.setReflections,dispose(){
  observer?.disconnect();
  removeEventListener("resize",resize);
  canvas.removeEventListener("webglcontextlost",releaseResources);
  canvas.removeEventListener("webglcontextrestored",draw);
  releaseResources();
  library.dispose();viewSettings.dispose();
  layer.clear();
  renderer.dispose();canvas.remove();
}};
}
