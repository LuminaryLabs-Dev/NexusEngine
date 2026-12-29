import assert from "node:assert/strict";
import {readFile, writeFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {createEngine} from "nexusengine";
import {createAuthoringDomain} from "nexusengine/domains/authoring";

const editor = () => createEngine({kits:createAuthoringDomain()}).n;
// Export into the working directory so the lesson can be run from a clean folder.
const save = (name,data) => writeFile(name,data,{flag:"wx"});
const post = process.argv.includes("--factory")
  ? (await import("./080.mjs")).openPost() : null;
const near = (a,b) => assert.ok(Math.abs(a-b)<1e-6, [a,b].join(" vs "));
const rows = [];
for (const [id,height] of [["low",2],["tall",3]]) {
  const {top,eye} = post ? await post.run({height})
    : height===2 ? {top:2.25,eye:1.50} : {top:3.25,eye:2.50};
  const p = editor().authoringProject;
  const primitive = (id,parameters) =>
    ({id:"mesh.primitive",args:{id,parameters}});
  const node = (id,meshId,translation) =>
    ({id,name:id,meshId,transform:{translation}});
  const nodes = [node("support","beam",[0.95,top/2,0]),
    node("anchor","handle",[0.8,eye,0])];
  const preview = p.preview({requestId:id,epoch:p.context().epoch,
    operations:[
      primitive("beam",{type:"box",width:0.2,height:top,depth:0.2}),
      primitive("handle",{type:"sphere",radius:0.05}),
      {id:"assembly.set",args:{id:"dock",content:{nodes}}}
    ]});
  p.acceptPreview(preview);
  const reopened = editor();
  reopened.authoringProject.loadSnapshot(p.getSnapshot());
  assert.equal(reopened.authoringProject.getDocument("dock").hash,
    p.getDocument("dock").hash);
  const glb = await reopened.authoringExport.export({
    format:"glb",assemblyId:"dock"});
  const name = id+".glb";
  await save(name,glb.bytes);
  const bytes = await readFile(name);
  const fresh = editor();
  const {assemblyId} = await fresh.authoringImport.import({
    requestId:"read-"+id,prefix:"copy",format:"glb",
    bytes:new Uint8Array(bytes)});
  const {assembly} = fresh.authoringPublishing.prepare({assemblyId});
  const pos = name => {
    const n = assembly.nodes.find(n=>n.name===name);
    assert.ok(n,"Missing node "+name);
    return [12,13,14].map(k=>n.worldMatrix[k]*assembly.units.metersPerUnit);
  };
  const grip = pos("anchor");
  const anchor = assembly.nodes.find(n=>n.name==="anchor");
  assert.ok(assembly.nodes.some(n=>n.parent===anchor.id && n.meshId));
  const support = assembly.nodes.find(n=>n.name==="support");
  const geom = assembly.nodes.find(n=>n.parent===support.id && n.meshId);
  assert.ok(geom,"Missing beam geometry");
  const m = geom.worldMatrix;
  const mesh = fresh.authoringProject.getDocument(geom.meshId).content;
  const ys = mesh.vertices.map(({position:[x,y,z]}) =>
    (m[1]*x+m[5]*y+m[9]*z+m[13])*assembly.units.metersPerUnit);
  near(Math.min(...ys),0);
  near(Math.max(...ys),top);
  grip.forEach((v,k)=>near(v,[0.8,eye,0][k]));
  rows.push({id,top:Math.max(...ys),eye:grip[1],grip,
    colliderId:id+"-pull",
    revision:createHash("sha256").update(bytes).digest("hex")});
}
await save("placements.json",JSON.stringify(rows,null,2));
assert.deepEqual(JSON.parse(await readFile("placements.json","utf8")),rows);
console.table(rows.map(({id,top,eye})=>({id,top,eye})));
