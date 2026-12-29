import {readFileSync} from "node:fs";
import {createEngine} from "nexusengine";
const ref = "offer.nexus";
const child = JSON.parse(readFileSync(
  new URL(ref,import.meta.url),"utf8"));
const source = {
  id:"Docks", version:"1", imports:[{ref,version:"1"}],
  inputs:{east:"boolean",west:"boolean"},
  steps:["east","west"].map(id => ({
    id, use:"offer", version:"1",
    bind:{ready:"input."+id,yes:{value:"cross"},no:{value:"wait"}}
  })),
  outputs:{east:"east.action",west:"west.action"}
};
const docs = new Map([[ref,child]]);
const api = createEngine().n.sequence;
const session = api.prepare(source,{documents:docs});
console.log(await session.run({east:true,west:false}));
