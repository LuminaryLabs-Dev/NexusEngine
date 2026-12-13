import {createEngine} from 'nexusengine';
import * as p from 'nexusengine/domains/physics';
const root=()=>createEngine({kits:['Contracts','Body','Shape','Material','Collider','Detection','Queries'].flatMap(k=>p['createPhysics'+k+'Domain']())});
const {n}=root();
const state=window.queryProof={ticks:0,frames:0,blocked:false,occlusions:0,restores:0};
const check=(ok,label)=>{if(!ok)throw Error(label)};
const ball={id:'probe',type:'sphere',radius:1};
const near=(a,b)=>Math.abs(a-b)<1e-6;
export function clearance(f,h){
 const origin=[f.x,f.y,f.z], diff=f.y-h;
 const ground={id:'hill',shape:{type:'box',id:'sample',halfExtents:[4,2,4]},pose:{position:[f.x,h-2,f.z]}};
 const scene=[ground], maxDistance=10000;
 const hit=n.physicsGroundQuery.query(scene,{origin,maxDistance});
 check(near(hit.distance,diff),'ground');
 check(near(n.physicsDistanceQuery.query(scene,{point:origin}),diff),'distance');
 check(near(n.physicsClosestPointQuery.query(scene,{point:origin}).point[1],h),'nearest');
 check(n.physicsPointQuery.query(scene,{point:[f.x,h-1,f.z]}).length===1,'point');
 check(n.physicsOverlapQuery.query(scene,{shape:ball,pose:{position:[f.x,h,f.z]}}).length===1,'overlap');
 check(near(n.physicsShapecast.query(scene,{origin,direction:[0,-1,0],shape:ball,maxDistance}).distance,diff-1),'shapecast');
 state.ticks++;state.clearance=hit.distance;
 return hit.distance;
}
export function cameraCheck(camera,f){
 const origin=camera.position.toArray(),end=[f.x,f.y,f.z];
 const mid=end.map((v,i)=>(v+origin[i])/2);
 const scene=state.blocked?[{id:'obstacle',shape:{...ball,radius:3},pose:{position:mid}}]:[];
 const req={origin,end}, ray={origin,direction:end.map((v,i)=>v-origin[i]),maxDistance:Math.hypot(...end.map((v,i)=>v-origin[i]))};
 const hit=n.physicsRaycast.query(scene,ray);
 check(n.physicsMultiRaycast.query(scene,ray).length===scene.length,'all');
 check(n.physicsVisibilityQuery.query(scene,req)===!state.blocked,'visibility');
 check(n.physicsQueryFilter.query(scene,{exclude:['obstacle']}).length===0,'filter');
 const sweep=n.physicsSweepQuery.query(scene,{...req,shape:ball});
 if(state.blocked){
  check(near(hit.distance,ray.maxDistance/2-3)&&near(sweep.distance,hit.distance-1),'sweep');
  camera.position.set(...end.map((v,i)=>v+(origin[i]-v)*.35));
  state.occlusions++;
 } else check(hit===null&&sweep===null,'clear');
 state.frames++;
}
state.restore=()=>{
 for(const {apiName} of p.PHYSICS_QUERIES_KIT_MANIFESTS){
  const api=n[apiName],saved=api.getSnapshot();api.reset();api.loadSnapshot(structuredClone(saved));
 }
 state.restores++;
};
