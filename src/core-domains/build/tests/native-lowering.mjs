import assert from "node:assert/strict";
import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { createBuildDomain } from "../index.js";

const fixture = path.resolve("src/core-domains/build/tests/fixtures/native-project");
const stateRoot = await mkdtemp(path.join(tmpdir(), "nexusengine-native-lowering-"));
const build = createBuildDomain({ stateRoot });
const inspection = await build.inspect(fixture);
assert.equal(inspection.irValidation.ok, true);
assert.equal(inspection.classification.mode, "native");
assert.equal(inspection.rustLowering.semanticParity, true);
assert.deepEqual(inspection.rustLowering.unsupportedModules, []);

const lowering = build.services.rustLowering.lower(inspection.executionIr, inspection.classification);
const generated = await build.services.rustLowering.write(stateRoot, lowering);
const add = lowering.exports.find((record) => record.name === "add");
const scaledOffset = lowering.exports.find((record) => record.name === "scaledOffset");
const identifierCollision = lowering.exports.find((record) => record.name === "identifierCollision");
const numericSigns = lowering.exports.find((record) => record.name === "numericSigns");
assert.ok(add);
assert.ok(scaledOffset);
assert.ok(identifierCollision);
assert.ok(numericSigns);
await mkdir(path.join(generated, "src"), { recursive: true });
await writeFile(path.join(generated, "src", "main.rs"), `fn main() {
    let add = nexus_generated_runtime::${add.symbol}(20.0, 22.0);
    let scaled = nexus_generated_runtime::${scaledOffset.symbol}(10.0, 4.0);
    let identifiers = nexus_generated_runtime::${identifierCollision.symbol}(20.0, 22.0);
    let signs = nexus_generated_runtime::${numericSigns.symbol}(42.0);
    println!("{add},{scaled},{identifiers},{signs}");
}
`);
const compiled = await build.services.processExecution.run("cargo", ["run", "--quiet", "--locked"], { cwd: generated });
assert.equal(compiled.ok, true, compiled.stderr || compiled.error);
assert.equal(compiled.stdout.trim(), "42,42,42,42");

const unsupportedRoot = path.join(stateRoot, "unsupported-project");
await mkdir(path.join(unsupportedRoot, "src"), { recursive: true });
await writeFile(path.join(unsupportedRoot, "package.json"), JSON.stringify({
  name: "unsupported-native-fixture",
  version: "1.0.0",
  type: "module",
  module: "src/index.js"
}));
await writeFile(path.join(unsupportedRoot, "src", "index.js"), `export const nexusBuildMode = "native";
export function wave(value) { return value + Math.random(); }
`);
const unsupported = await build.inspect(unsupportedRoot);
assert.equal(unsupported.classification.mode, "unsupported");
assert.equal(unsupported.irValidation.ok, false);
assert.equal(unsupported.rustLowering.semanticParity, false);

console.log("Build native lowering: supported numeric Kit IR compiles with Rust parity and unsupported syntax fails closed");

// Use the existing application host to compare compiled output against Sequence.
{
  const {createEngine}=await import("nexusengine");
  const {prepareNexus}=await import("nexusengine/kits/simulation/configured-scene-runtime");
  const {readFile}=await import("node:fs/promises");
  const project=await mkdtemp(path.join(tmpdir(),"nexus-calculations-"));
  const doc={id:"Calculations",version:"1",inputs:{weight:"number"},defaults:{weight:0.5},steps:[],outputs:{}};
  function add(use,values) {
    const id="op"+doc.steps.length;
    const bind=Object.fromEntries(Object.entries(values).map(([key,v])=>[key,v==="input.weight"?v:{value:v}]));
    doc.steps.push({id,use,bind});doc.outputs[id]=id+".value";
  }
  const a={x:-2,y:3,z:7}, b={x:3,y:1,z:4};
  for(const scope of ["vectorMath","transformMath"]) {
    for(const m of ["add","sub","dot","cross"])add(scope+"."+m,{a,b});
    for(const m of ["length","lengthSq"])add(scope+"."+m,{v:a});
    for(const m of ["midpoint","segmentLength"])add(scope+"."+m,{start:a,end:b});
    add(scope+".scale",{v:b,scalar:"input.weight"});
  }
  add("transformMath.smoothstep",{t:"input.weight"});
  add("transformMath.lerp",{a:-1,b:3,alpha:"input.weight"});
  add("transformMath.clamp",{value:"input.weight",min:0,max:1});
  add("sequence.read",{source:{nested:[4,7]},path:["nested",1]});
  add("sequence.select",{condition:false,ifTrue:9,ifFalse:6});
  const config={name:"native-calculations",type:"module",nexusengineBuild:{document:"Calc.nexus"}};
  await writeFile(path.join(project,"package.json"),JSON.stringify(config));
  await writeFile(path.join(project,"Calc.nexus"),JSON.stringify(doc));
  const {prepared}=await prepareNexus(createEngine(),doc,{compileOnly:true});
  const request={project,targets:["host-native"],profile:"strict-native"};
  const plan=await build.plan(request), target=plan.targets[0];
  assert.equal(target.status,"ready",JSON.stringify(target.requirements));
  const operations=target.analysis.document.operations;
  assert.equal(operations.length,23);
  assert.ok(operations.every(op=>op.support==="native"));
  assert.equal(new Set(operations.map(op=>op.intrinsic??op.implementation)).size,14);
  assert.ok(target.linking.libraries.includes("rustc"));
  const receipt=await build.apply(plan.id,plan.id);
  assert.equal(receipt.status,"succeeded",JSON.stringify(receipt.targets));
  const cwd=receipt.targets[0].destination;
  const rs=await readFile(path.join(cwd,"document.rs"),"utf8");
  const symbols=[...rs.matchAll(/fn (calc_[a-f0-9]+)/g)].map(m=>m[1]);
  assert.equal(symbols.length,new Set(symbols).size);
  for(const weight of [-1,0,0.5,1.25]) {
    const output=await build.services.processExecution.run(path.join(cwd,"nexus-native"),["weight="+weight],{cwd});
    assert.ok(output.ok,output.stderr);
    const reference=await prepared.run({weight});
    const parity=build.services.crossRuntimeParity.compareExecution(reference,JSON.parse(output.stdout));
    assert.ok(parity.ok,JSON.stringify(parity.differences));
  }
  config.nexusengineBuild.capabilities=[{capability:"physics:external",version:"7"}];
  await writeFile(path.join(project,"package.json"),JSON.stringify(config));
  const denied=await build.plan(request);
  assert.equal(denied.targets[0].status,"blocked");
  assert.deepEqual(denied.targets[0].capabilityResolution.missing,["physics:external"]);
  console.log("23 operations matched Sequence across four runs; shared symbols and provider rejection verified");
}

{
  const project=await mkdtemp(path.join(tmpdir(),"nexus-function-graph-"));
  await writeFile(path.join(project,"package.json"),JSON.stringify({name:"graph",type:"module",module:"index.mjs",
    nexusengineBuild:{nativeEntry:{export:"total",arguments:[3]}}}));
  await writeFile(path.join(project,"helper.mjs"),`export const nexusBuildMode="native";
    export function square(x){return x*x;}`);
  await writeFile(path.join(project,"index.mjs"),`import {square as sq} from "./helper.mjs";
    export const nexusBuildMode="native";
    function positive(x){return x<0?-x:x;}
    export function total(x){
      const values=[x,-2,4];
      return values.filter(v=>v>0).map(v=>sq(v)).reduce((a,b)=>a+b,0)+positive(-1);
    }`);
  const plan=await build.plan({project,targets:["host-native"],profile:"strict-native"});
  assert.equal(plan.targets[0].status,"ready",JSON.stringify(plan.targets[0].requirements));
  const built=await build.apply(plan.id,plan.id);
  assert.equal(built.status,"succeeded",JSON.stringify(built.targets));
  const cwd=built.targets[0].destination;
  const run=await build.services.processExecution.run(path.join(cwd,"nexus-native"),[],{cwd});
  assert.equal(run.stdout.trim(),"26",run.stderr);
  await writeFile(path.join(project,"index.mjs"),`export const nexusBuildMode="native";
    function again(x){return again(x);}
    export function total(x){return again(x);}`);
  const refused=await build.plan({project,targets:["host-native"],profile:"strict-native"});
  assert.equal(refused.targets[0].status,"blocked");
  console.log("Imported helpers, collection reduction and recursion rejection verified");
}
