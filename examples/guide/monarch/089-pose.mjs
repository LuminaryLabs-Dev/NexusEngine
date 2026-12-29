import assert from "node:assert/strict";
import {createEngine} from "nexusengine";
import {createAuthoringDomain} from "nexusengine/domains/authoring";
const n = createEngine({kits:createAuthoringDomain()}).n;
const p = n.authoringProject;
const keys = [0,0.5,1].map(time =>
  ({time,value:[time===0.5?0.8:0,1.5,0]}));
const bone = {id:"hand",name:"Hand",parent:null,length:0.1,
  rest:{translation:[0,1.5,0]}};
const clip = {id:"reach",name:"Reach",duration:1,tracks:[
  {id:"move",target:"hand",property:"translation",
   interpolation:"LINEAR",keys}]};
p.execute({requestId:"reach",epoch:p.context().epoch,operations:[
  {id:"rig.set",args:{id:"arm",content:{bones:[bone]}}},
  {id:"animation.set",args:{id:"motion",content:{rigId:"arm",clips:[clip]}}}
]});
const sample = t => n.authoringAnimation
  .sample("motion","reach",t).pose.hand.translation;
assert.deepEqual(sample(0.5),[0.8,1.5,0]);
assert.deepEqual(sample(0),sample(1));
console.log(sample(0.25),sample(0.5),sample(0.75));
