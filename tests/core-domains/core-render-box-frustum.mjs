import assert from "node:assert/strict";
import { prepareBoxFrustum } from "nexusengine/domains/render/visibility";

const identity = [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1];
const test = prepareBoxFrustum(identity);
const depth = prepareBoxFrustum(identity,{zeroToOne:true});
const behind = {min:[0,0,-1],max:[1,1,-.1]};
assert(test(behind));
assert(!depth(behind));
assert(test({min:[1,0,0],max:[2,1,1]}));
assert(!test({min:[2,-230,0],max:[3,120,1]}));
assert.throws(()=>test({min:[0,0,2],max:[1,1,1]}));
assert.throws(()=>prepareBoxFrustum(identity.map(()=>0)));
assert.throws(()=>prepareBoxFrustum([...identity, ...identity]));
// Independent homogeneous clip test over all corners, including eye crossings.
for (let k=0;k<100;k++) {
  const m = identity.map((_,i)=>Math.sin(k*5+i*i));
  for (const zeroToOne of [true,false]) {
    const inside = prepareBoxFrustum(m,{zeroToOne});
    for (let j=0;j<50;j++) {
      const min = [1,2,3].map(i=>Math.cos(i*j+k)*9);
      const max = min.map((v,i)=>v+i+1);
      const corners = Array.from({length:8},(_,mask)=>{
        const [x,y,z,w] = [0,1,2,3].map(r=>m[r+12]+min.reduce((s,v,i)=>s+m[4*i+r]*(mask&(1<<i)?max[i]:v),0));
        return [w-x,w+x,w-y,w+y,w-z,zeroToOne?z:w+z];
      });
      const expected = corners[0].every((_,i)=>corners.some(c=>c[i]>=0));
      assert.equal(inside({min,max}),expected);
    }
  }
}
console.log("10,000 box visibility comparisons passed");
