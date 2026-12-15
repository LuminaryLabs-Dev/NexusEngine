import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createEngine } from "nexusengine";
import { spatial as s, createProceduralSpatialDomain, spatialSchema } from "nexusengine/domains/spatial";
const close = (a,b,epsilon = 1e-10) => assert(Math.abs(a-b) <= epsilon, a+" vs "+b);
const kits = createProceduralSpatialDomain(), engine = createEngine({kits});
const count = engine.kits.length;
for (const kit of createProceduralSpatialDomain()) engine.installKit(kit);
assert.equal(engine.kits.length,count);
const opts = {seed:48271, dimensions:3};
const seed = s.noise.perlin(opts);
const e = engine.n.spatial.fractal.fbm({source:engine.n.spatialNoise.perlin(opts), octaves:6, frequency:0.004});
const rebuilt = engine.n.spatial.restore(e.serialize());
assert.equal(rebuilt.serialize(),e.serialize());
const {hash, ...plain} = e.descriptor;
assert.equal(hash,createHash("sha256").update(JSON.stringify(plain)).digest("hex"));
assert.equal(rebuilt.sample(-2,4,1),e.sample(-2,4,1));
const saved = engine.n.spatialNoise.getSnapshot();
engine.n.spatialNoise.reset();
engine.n.spatialNoise.loadSnapshot(saved);
assert.equal(engine.n.spatial.noise.perlin(opts).hash,seed.hash);
assert.equal(engine.n.spatialSampling.grid(e,[2,3,4])[1],e.sample(1,0,0));
const branch = e.fork({id:"ridge",version:"2.0.0",gain:0.1});
assert.equal(branch.descriptor.parent.hash,e.hash);
assert.equal(branch.descriptor.nodes.at(-1).parameters.gain,0.1);
assert.equal(e.descriptor.nodes.at(-1).parameters.gain,0.5);
assert.notEqual(e.configure({seed:30}).sample(1,2,3),e.sample(1,2,3));
assert.equal(e.copy().descriptor.parent.version,"1.0.0");
assert.throws(()=>s.restore({...e.descriptor,id:"forged"}),/hash/);
const example = {schema:spatialSchema,id:"terrain.mountain",version:"1.0.0",dimensions:3,seed:48271,output:"scalar",
  nodes:[{id:"base",operation:"noise.perlin",version:"1.0.0"},
    {id:"detail",operation:"fractal.fbm",source:"base",version:"1.0.0",parameters:{frequency:0.004,octaves:6}}],result:"detail"};
assert.equal(s.restore(example).sample(4,5,6),e.sample(4,5,6));
assert.equal(s.restore({...example,nodes:[...example.nodes].reverse()}).hash,s.restore(example).hash);
for (const patch of [{source:"detail"},{source:"gone"},{operation:"bogus"},{version:"3.0.0"},{parameters:{wrong:3}}]) {
  assert.throws(()=>s.restore({...example,nodes:[example.nodes[0],{...example.nodes[1],...patch}]}));
}
for (const invalid of [
  () => s.noise.perlin({dimensions:1}), () => e.sample(0,1), () => e.sample(NaN,0,1), () => e.sample(2**32,0,0),
  () => seed.configure({frequency:Infinity}), () => e.fork(), () => e.configure({octaves:25}),
  () => s.fractal.fbm({source:s.noise.worley({output:"position"})}), () => s.noise.simplex({period:[8,8]}),
  () => s.restore({...example,output:"vector"}), () => s.restore({...example,nodes:[...example.nodes,example.nodes[0]]})
]) assert.throws(invalid);
const vectors = {
  value:[-0.6071614550826325,-0.6588950184125485,0.07082347494672595,-0.5349103527747184],
  gradient:[-0.3800022602081299,0.18227173792797052,0.36614362939993433,0.36165002899200166],
  perlin:[0.17292293031769648,0.11337056901937236,0.14480050879905548],
  simplex:[0.6457138498531627,0.1510243541018556,-0.057177601828312996],
  openSimplex:[0.4831086925819793,-0.056092196969701025,1.1871919668510296],
  worley:[0.4494597813809027,0.7571541732837238], cellular:[0.4494597813809027,0.7571541732837238]
};
for (const [name,expected] of Object.entries(vectors)) {
  const {dimensions} = s.operations.find(x => x.operation === "noise."+name);
  assert.equal(expected.length,dimensions.length);
  dimensions.forEach((d,i) => {
    const input = s.noise[name]({...opts,dimensions:d}), p = [.3125,-.875,.25,-2.375].slice(0,d);
    close(input.sample(p),expected[i]);
    assert(Number.isFinite(input.sample(Array(d).fill(-1000000))));
    const boundary = Array(d).fill(-2), left = boundary.slice(), right = boundary.slice();
    left[0] -= 1e-8; right[0] += 1e-8;
    close(input.sample(left),input.sample(right),1e-5);
    close(input.sample(p),s.restore(input.serialize()).sample(p));
    if (!name.toLowerCase().includes("simplex")) {
      const tile = input.configure({period:Array(d).fill(7)});
      close(tile.sample(p),tile.sample(p.map(x => x-7)));
    }
  });
}
const f = output => s.noise.worley({output,seed:12}).sample(2.25,-1.125);
assert(f("f1") <= f("f2") && Number.isInteger(f("id")));
close(f("f2")-f("f1"),f("difference"));
const position = f("position");
close(Math.hypot(position[0]-2.25,position[1]+1.125),f("f1"));
for (const op of Object.values(s.fractal)) for (const source of [seed,s.noise.worley(opts),s.noise.simplex(opts)]) {
  const x = op({source, rotation:0.9,layers:[{offset:[2,3,4],weight:0.5}]});
  assert.equal(x.sample(1,2,3),s.restore(x.serialize()).sample(1,2,3));
}
assert.throws(()=>s.fractal.fbm({source:s.fractal.fbm({source:s.fractal.fbm({
  source:s.noise.openSimplex({dimensions:4}),octaves:24}),octaves:24}),octaves:24}),/budget/);
console.log("Spatial expressions, pinned noise reference vectors, fractals and installation passed");

const {distance:D,field:F,distortion:T,sampling:S} = s;
for (const [name,point,expected,options] of [
  ["circle",[0,0],-1],["rectangle",[2,2],Math.SQRT2],["roundedRectangle",[1,0],0],
  ["segment",[0,1],1],["capsule",[0.5,0],-1],["capsule",[0,0,2],1,{dimensions:3}],
  ["polygon",[0.25,0.25],-0.25,{vertices:[[0,0],[1,0],[0,1]]}],
  ["sphere",[0,2,0],1],["box",[0,0,0],-1],["roundedBox",[1,0,0],0],
  ["cylinder",[2,2,0],Math.SQRT2],["torus",[1,0,0],-0.25],["cone",[0.5,0,0],0],["plane",[1,-3,1],-3]
]) {
  const shape = D[name](options);
  close(shape.sample(point),expected);
  assert.equal(shape.metadata.distance,name==="segment"?"exact-unsigned":"exact-signed");
  close(s.restore(shape.serialize()).sample(point),expected);
}
const disk = engine.n.spatialDistance.circle(), other = D.circle({center:[1,0]});
for (const [name,want] of Object.entries({union:-1,intersection:0,subtraction:0,smoothUnion:-1,smoothIntersection:0,smoothSubtraction:0})) {
  const combined = D[name]({source:disk,other});
  close(combined.sample(0,0),want);
  assert.equal(combined.metadata.distance,name.startsWith("smooth")?"approximate":"conservative");
}
close(D.unsigned({source:disk}).sample(0,0),1);
assert.throws(()=>D.union({source:D.unsigned({source:disk}),other}));
assert.equal(T.remap({source:disk,offset:[5,0]}).metadata.distance,"exact-signed");
assert.equal(T.remap({source:disk,scale:[2,1]}).metadata.distance,"approximate");
const scalar = (x,y) => F.scalar({dimensions:2,linear:[x,y]});
const q = F.scalar({dimensions:2,quadratic:[1,2]});
const grad = F.gradient({source:q}), v = F.vector({components:[scalar(0,-1),scalar(1,0)]});
const near = (actual,expected,tol) => expected.forEach((x,i)=>close(actual[i],x,tol));
near(grad.sample(2,-3),[4,-12]);
close(F.divergence({source:grad}).sample(2,1),6,1e-7);
close(F.curl({source:v}).sample(1,2),2);
const rotation = F.vector({components:[[0,-1,0],[1,0,0],[0,0,0]].map(linear => F.scalar({linear,dimensions:3}))});
near(F.curl({source:rotation}).sample(1,2,3),[0,0,2]);
close(F.magnitude({source:v}).sample(3,4),5);
near(F.direction({source:v}).sample(3,4),[-0.8,0.6]);
near(F.normalize({source:v}).sample(0,0),[0,0]);
near(F.flow({source:v,step:0.1}).sample(1,0),[0.995,0.1]);
close(T.warp({source:disk,distortion:v}).sample(1,0),Math.SQRT2-1);
close(T.progressive({source:disk,distortion:v,iterations:2}).sample(1,0),1);
for (const name of ["bend","twist","polar","repeat","fold","mirror"]) {
  const x = T[name]({source:disk});
  assert.equal(x.metadata.distance,"approximate");
  close(x.sample(0.1,0.2),disk.sample(0.1,0.2));
}
close(T.repeat({source:disk}).sample(1,1),-1);
assert.throws(()=>T.warp({source:disk,distortion:q}));
assert.throws(()=>T.warp({source:disk,distortion:rotation}));
const volume = S.volume(e,[4,3,2],{step:0.25});
for (let i=0;i<volume.length;i++) close(volume[i],e.sample(i%4/4,Math.floor(i/4)%3/4,Math.floor(i/12)/4));
assert.deepEqual(S.batch(disk,[[0,0],[0,1]]),[-1,0]);
assert.deepEqual([...S.levels(disk,[10,10],3)].map(x=>x.length),[100,25,9]);
const [left,right] = [...S.stream(q,[{shape:[5,2],index:[-4,0]},{shape:[5,2]}],{step:0.1})];
assert.equal(left[9],right[5]);
const tree = S.adaptive(q,{min:[-1,-1],max:[1,1],maxDepth:3});
assert(tree.hits>0 && tree.leaves.length>1);
assert.throws(()=>S.grid(q,[10000,10000]));
assert.throws(()=>S.grid(q,[2,2],{signal:{aborted:true}}),/cancelled/);
console.log("Distance classifications, transforms, derivatives, volumes, adaptive sampling and cancellation passed");
