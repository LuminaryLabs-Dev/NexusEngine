import { mountGraphicsView } from "../../../render/graphics-language-kit/webgl.js";
import * as T from "three";

// Render live domain state. The viewer never resimulates an effect or clip.
export function createSceneView(session,mount=document.body) {
if(session.graphics)return mountGraphicsView(session,mount);
const {scene,engine:{n}}=session;
const {camera:settings,lights,shapes:profiles,material,background,exposure,textures}=session.presentation,dt=n.particleSystem?.tickSeconds??1/60;
const renderer=new T.WebGLRenderer({antialias:true});
mount.append(renderer.domElement);
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.setClearColor(background);
renderer.toneMapping=T.ACESFilmicToneMapping;
renderer.toneMappingExposure=exposure;
const world=new T.Scene(),camera=new T.PerspectiveCamera(settings.fov,1,settings.near,settings.far);
const rgb=v=>Array.isArray(v)?new T.Color().fromArray(v):new T.Color(v);
for(const d of lights) {
  const color=rgb(d.color), power=d.intensity;
  const lamp=d.kind==="hemisphere"?new T.HemisphereLight(color,rgb(d.metadata.ground??"#000000"),power):
    d.kind==="point"?new T.PointLight(color,power):d.kind==="ambient"?new T.AmbientLight(color,power):
    new T.DirectionalLight(color,power);
  if(d.position)lamp.position.fromArray(d.position);
  world.add(lamp);
}
const nodes=new Map(),geometry=new Map(),materials=new Map();
for(const [id,{vertices,faces}] of Object.entries(scene?.meshes??{})){
  const points=new Map(vertices.map(v=>[v.id,v.position])),buffer=[];
  for(const {vertices:v} of faces)
    for(let i=1;i<v.length-1;i++)for(const key of [v[0],v[i],v[i+1]])buffer.push(...points.get(key));
  const shape=new T.BufferGeometry();
  shape.setAttribute("position",new T.Float32BufferAttribute(buffer,3));
  shape.computeVertexNormals();
  geometry.set(id,shape);
}
function surface(m){
  return new T.MeshStandardMaterial({color:rgb(m.baseColor),metalness:m.metallic,
    roughness:m.roughness,emissive:rgb(m.emissive),side:T.DoubleSide,
    transparent:m.alphaMode==="blend",opacity:m.baseColor[3]??1,
    alphaTest:m.alphaMode==="mask"?m.alphaCutoff:0});
}
const fallback=surface(material);
for(const [id,m] of Object.entries(scene?.materials??{}))materials.set(id,surface(m));
for(const node of scene?.assembly.nodes??[]){
  const item=node.meshId?new T.Mesh(geometry.get(node.meshId),materials.get(node.materials[0])??fallback):new T.Group();
  const {translation,scale,rotation}=node.transform;
  item.position.fromArray(translation);item.scale.fromArray(scale);item.quaternion.fromArray(rotation);
  item.name=node.id;item.visible=node.visible;nodes.set(node.id,item);
}
for(const node of scene?.assembly.nodes??[])(nodes.get(node.parent)??world).add(nodes.get(node.id));
for(const l of scene?.assembly.lights??[]){
  const lamp=new T.PointLight(new T.Color().fromArray(l.color),l.intensity,4,1.5);
  lamp.position.y=.3;nodes.get(l.nodeId).add(lamp);
}

const bounds=new T.Box3().setFromObject(world),center=bounds.getCenter(new T.Vector3());
const radius=settings.radius??Math.max(.4,bounds.getSize(new T.Vector3()).length()*.44);
if(settings.center)center.fromArray(settings.center);
const view=new T.Vector3(),eye=new T.Vector3(),rotation=new T.Quaternion();
function resize(){
  camera.aspect=innerWidth/innerHeight;
  view.fromArray(settings.view).normalize()
    .multiplyScalar(settings.distance??(radius*4.16/Math.min(1,camera.aspect))).add(center);
  camera.far=Math.max(settings.far,view.distanceTo(center)+radius*8);
  camera.position.copy(view);
  camera.lookAt(center);camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);
  renderer.render(world,camera);
}
resize();window.addEventListener("resize",resize);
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
      item.material.dispose(); item.material=item.userData.local; delete item.userData.local;
    }
    if(appearance?.emissive && item.material) {
      if(!item.userData.local){item.userData.local=item.material;item.material=item.material.clone();}
      item.material.emissive.fromArray(appearance.emissive);
      item.material.emissiveIntensity=appearance.intensity??1;
    }
  }
  camera.position.copy(view);
  const lens=scene?.assembly.cameras?.[0],cameraNode=nodes.get(lens?.nodeId);
  if(cameraNode){
    cameraNode.getWorldPosition(eye);cameraNode.getWorldQuaternion(rotation);
    camera.position.copy(eye);camera.quaternion.copy(rotation);
    camera.fov=lens.fov??camera.fov;camera.updateProjectionMatrix();
  }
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
  renderer.render(world,camera);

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
  const resources=new Set([...geometry.values(),...materials.values(),...clouds.values(),...shapes.values(),shape,fallback]);
  world.traverse(o=>{if(o.geometry)resources.add(o.geometry);if(o.material)resources.add(o.material);if(o.material?.map)resources.add(o.material.map);});
  for(const resource of resources)resource.dispose();
}
const canvas=renderer.domElement;
canvas.addEventListener("webglcontextlost",releaseResources);
canvas.addEventListener("webglcontextrestored",draw);
return {draw,pick,canvas,dispose(){
  removeEventListener("resize",resize);
  canvas.removeEventListener("webglcontextlost",releaseResources);
  canvas.removeEventListener("webglcontextrestored",draw);
  releaseResources();
  layer.clear();
  renderer.dispose();canvas.remove();
}};
}
