import assert from "node:assert/strict";
import {existsSync,readFileSync,writeFileSync} from "node:fs";
import {PNG} from "pngjs";
import {createEngine} from "nexusengine";
import {createDataKit} from "nexusengine/domains/runtime/data";
import {createSimulationKit,createParticleSystemKit}
  from "nexusengine/domains/simulation";
import {createProceduralSpatialDomain,createVectorMathKit}
  from "nexusengine/domains/spatial";
const {sequence,particleSystem:p} = createEngine({kits:[
  createSimulationKit(),...createProceduralSpatialDomain(),
  createVectorMathKit(),createDataKit(),
  createParticleSystemKit({seed:"dock",tickSeconds:1/60})
]}).n;
// Use the fixture pair together, either copied into this lesson or in the checkout.
const here = new URL("./", import.meta.url);
const dir = existsSync(new URL("particle-parent.nexus",here))
  ? here : new URL("../../factories/particles/",here);
const file = name => JSON.parse(readFileSync(new URL(name+".nexus",dir),"utf8"));
const child = file("particle-leaf");
const parent = {...file("particle-parent"),definitions:[child]};
const spark = {id:"spark",emitters:[{id:"sparks",count:12,
  lifetimeTicks:6,velocity:{min:[-1,0,0],max:[1,2,0]}}]};
const leaf = await sequence.run(child,{definition:spark});
const result = await sequence.run(parent,{
  base:{id:"impact",emitters:[{id:"flash",lifetimeTicks:2}]},
  child:spark,trigger:{id:"after",event:"death",emitter:"flash",delayTicks:1}
},{record:true});
assert.equal(leaf.definition.id,"spark");
assert.deepEqual((await sequence.reproduce(result.receipt)).outputs,result.outputs);
p.launch({operationId:"R17",definition:result.outputs.definition,origin:[0,0,0]});
const image = new PNG({width:640,height:64});
image.data.fill(0);
const counts = [];
for (let f=0;f<10;f++) {
  p.advance({operationId:"draw-"+f});
  const points = p.frame().particles;
  counts.push(points.length);
  for (const q of points) {
    const x = Math.round(32+q.position[0]*150);
    const y = Math.round(40-q.position[1]*150);
    const a = Math.round(255*(1-q.ageTicks/q.lifetimeTicks));
    for (let j=y-1;j<=y+1;j++) for (let i=x-1;i<=x+1;i++) {
      if (i<0 || i>=64 || j<0 || j>=64) continue;
      const at = 4*(640*j+64*f+i);
      image.data.set([255,188,60,a],at);
    }
  }
}
console.log(counts);
writeFileSync("glint.png",PNG.sync.write(image),{flag:"wx"});
