import assert from "node:assert/strict";
import { mkdir, mkdtemp, writeFile, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { createBuildDomain, createBuildMcpProvider } from "../index.js";
import { createEngine } from "../../../engine.js";
import { createMcpDomain } from "../../mcp/index.js";

const state = await mkdtemp(path.join(tmpdir(), "nexus-host-proof-"));
await writeFile(path.join(state, "Cargo.toml"), "[workspace]\nmembers = []\n");
await mkdir(path.join(state, ".cargo"));
await writeFile(
  path.join(state, ".cargo/config.toml"),
  '[build]\ntarget-dir = "unexpected-shared-target"\n',
);
const project = path.join(state, "project");
await mkdir(project);
await writeFile(
  path.join(project, "package.json"),
  JSON.stringify({
    name: "native-node-contract-proof",
    version: "1.0.0",
    type: "module",
    module: "main.mjs",
  }),
);
await writeFile(
  path.join(project, "math.mjs"),
  "/** @param {number} left @param {number} right @returns {number} */\nexport function add(left,right) { return left + right; }\n",
);
await writeFile(
  path.join(project, "cycle-a.mjs"),
  "import { getB } from './cycle-b.mjs'; export function getA() { return 'a'+getB(); }\n",
);
await writeFile(
  path.join(project, "cycle-b.mjs"),
  "import { getA } from './cycle-a.mjs'; export function getB() { return 'b'; } export function roundTrip() { return getA(); }\n",
);
await writeFile(
  path.join(project, "main.mjs"),
  `import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { add } from './math.mjs';
import { getA } from './cycle-a.mjs';
assert.equal(add(20,22),42);
assert.throws(()=>add('20',22),/requires numbers/);
assert.throws(()=>add(20),/arity/);
assert.equal(getA(),'ab');
const digest=await Promise.resolve(createHash('sha256').update('nexus').digest('hex'));
console.log(JSON.stringify({result:add(20,22),cycle:getA(),digest}));
`,
);
const build = createBuildDomain({ stateRoot: path.join(state, "build-state") });
const untyped = build.services.javascriptAst.parse({
  path: "untyped.mjs",
  bytes: Buffer.from("export function add(a,b) { return a+b; }"),
});
assert.equal(
  untyped.record.nativeFunctions.length,
  0,
  "untyped JavaScript coercion must remain in JavaScript",
);
for (const [text, expected] of [
  ["const document={value:1}; console.log(document.value);", []],
  ['document.createElement("canvas");', ["browser:document"]],
  ["function read(window) { return window.value; }", []],
  ["toString(); valueOf(); constructor; __proto__;", []],
]) {
  const parsed = build.services.javascriptAst.parse({
    path: "scope-probe.mjs",
    bytes: Buffer.from(text),
  });
  assert.deepEqual(
    build.services.effectAnalysis.analyze(parsed).effects,
    expected,
  );
}
const compiler = build.services.toolchainDiscovery.selectCpp({
  source: "int main() { return 0; }",
  candidates: ["/nonexistent/nexus-cxx", "c++"],
});
assert.equal(compiler.ok, true);
assert.equal(compiler.attempts[0].ok, false);
assert.equal(compiler.command, "c++");
assert.equal(
  build.services.toolchainDiscovery.selectCpp({
    source: "#error unsupported-required-feature",
    candidates: ["c++"],
  }).ok,
  false,
);
const engine = createEngine({
  kits: createMcpDomain({ providers: [createBuildMcpProvider({ build })] }),
});
const call = async (name, args, authorization) => {
  const result = await engine.n.mcp.callTool(name, args, authorization);
  if (result.isError) throw new Error(JSON.stringify(result));
  return result.structuredContent;
};
const inspected = await call("build_inspect", { project });
assert.equal(inspected.dependencyAnalysis.ok, true);
const plan = await call("build_plan", {
  project,
  targets: ["host-native"],
  profile: "native-preferred",
});
assert.equal(
  plan.targets[0].status,
  "ready",
  JSON.stringify(plan.targets[0].requirements),
);
assert.equal(plan.targets[0].executionResolution.mode, "hybrid");
assert.ok(
  plan.targets[0].executionResolution.groups.some(
    (group) => group.modules.length === 2 && group.mode === "node",
  ),
);
const repeated = await call("build_plan", {
  project,
  targets: ["host-native"],
  profile: "native-preferred",
});
assert.equal(repeated.id, plan.id);
await assert.rejects(
  call("build_apply", { planId: plan.id, approvePlan: plan.id }),
  /explicit authorization/,
);
await assert.rejects(
  call(
    "build_apply",
    { planId: plan.id, approvePlan: "wrong" },
    { authorize: async () => true },
  ),
  /changed after review/,
);
const receipt = await call(
  "build_apply",
  { planId: plan.id, approvePlan: plan.id },
  { authorize: async () => true },
);
assert.equal(receipt.status, "succeeded", JSON.stringify(receipt.targets));
assert.equal(receipt.targets[0].executionMode, "hybrid");
assert.equal(receipt.immutability.ok, true);
const executed = JSON.parse(
  await readFile(
    path.join(receipt.targets[0].destination, "execution.json"),
    "utf8",
  ),
);
assert.equal(JSON.parse(executed.stdout).result, 42);
assert.equal(JSON.parse(executed.stdout).cycle, "ab");
assert.equal(receipt.targets[0].validation.deviceValidated, false);
assert.equal(
  (
    await call(
      "build_apply",
      { planId: plan.id, approvePlan: plan.id },
      { authorize: async () => true },
    )
  ).noOp,
  true,
);
assert.equal(
  (await call("build_job_get", { planId: plan.id })).job.status,
  "succeeded",
);
const restarted = createBuildDomain({
  stateRoot: path.join(state, "build-state"),
});
assert.equal(
  (await restarted.apply(plan.id, plan.id)).noOp,
  true,
  "restart reconstructs and revalidates a stored plan",
);
await build.services.buildReceipt.putJob({
  planId: strictPlanPlaceholder(),
  status: "running",
});
assert.equal(
  (await restarted.getJob(strictPlanPlaceholder())).status,
  "interrupted",
);
function strictPlanPlaceholder() {
  return "sha256:" + "1".repeat(64);
}
const aborted = new AbortController();
aborted.abort();
assert.equal(
  (
    await build.services.processExecution.run(
      process.execPath,
      ["-e", "setInterval(()=>{},1000)"],
      { cwd: build.stateRoot, signal: aborted.signal },
    )
  ).error,
  "process-cancelled",
);
const strict = await call("build_plan", {
  project,
  targets: ["host-native"],
  profile: "strict-native",
});
assert.equal(strict.targets[0].status, "blocked");
assert.ok(
  strict.targets[0].requirements.some(
    (requirement) => requirement.code === "strict-native-rejects-javascript",
  ),
);
await writeFile(
  path.join(project, "main.mjs"),
  "import mystery from 'unavailable-addon'; console.log(mystery);\n",
);
const missing = await call("build_plan", { project, targets: ["host-native"] });
assert.equal(missing.targets[0].status, "blocked");
assert.ok(
  missing.targets[0].requirements.some(
    (requirement) => requirement.code === "external-runtime-closure-unproven",
  ),
);
await assert.rejects(
  restarted.apply(plan.id, plan.id),
  /changed after Build plan review/,
);
await writeFile(
  path.join(project, "main.mjs"),
  "export const nexusBuildMode = 'native'; export function multiply(left,right) { return left * right; }\n",
);
await writeFile(
  path.join(project, "package.json"),
  JSON.stringify({
    name: "native-only-proof",
    version: "1.0.0",
    type: "module",
    module: "main.mjs",
    nexusengineBuild: {
      nativeEntry: { export: "multiply", arguments: [6, 7] },
    },
  }),
);
const nativePlan = await build.plan({
  project,
  targets: ["host-native"],
  profile: "strict-native",
});
assert.equal(
  nativePlan.targets[0].status,
  "ready",
  JSON.stringify(nativePlan.targets[0].requirements),
);
const nativeReceipt = await build.apply(nativePlan.id, nativePlan.id);
assert.throws(
  () => {
    nativePlan.targets[0].status = "blocked";
  },
  TypeError,
  "reviewed plan records are immutable",
);
assert.equal(
  nativeReceipt.status,
  "succeeded",
  JSON.stringify(nativeReceipt.targets),
);
assert.equal(nativeReceipt.targets[0].executionMode, "native");
assert.equal(
  nativeReceipt.targets[0].artifact.files.some(
    (file) =>
      file.path.endsWith(".mjs") ||
      file.path.endsWith(".node") ||
      file.path === "nexus-host",
  ),
  false,
  "native output has no JavaScript execution environment",
);
assert.equal(
  JSON.parse(
    await readFile(
      path.join(nativeReceipt.targets[0].destination, "execution.json"),
      "utf8",
    ),
  ).stdout.trim(),
  "42",
);
const executionPath = path.join(
  nativeReceipt.targets[0].destination,
  "execution.json",
);
const executionBytes = await readFile(executionPath);
try {
  await writeFile(
    executionPath,
    Buffer.concat([executionBytes, Buffer.from("\n")]),
  );
  await assert.rejects(
    build.apply(nativePlan.id, nativePlan.id),
    /integrity validation/,
  );
} finally {
  await writeFile(executionPath, executionBytes);
}
assert.equal((await build.apply(nativePlan.id, nativePlan.id)).noOp, true);
console.log(
  JSON.stringify({
    ok: true,
    proof: "compiled Rust + embedded Node through generated API",
    planId: plan.id,
    artifact: receipt.targets[0].destination,
    deviceValidated: false,
  }),
);

{
  const {fileURLToPath}=await import("node:url");
  const portable=fileURLToPath(new URL("../../../../examples/portable/",import.meta.url));
  // A static look is part of graphics data. Playback events still require
  // a runtime. Exercise both plans against a private copy of the same input.
  const {cp}=await import("node:fs/promises");
  const styled=await mkdtemp(path.join(tmpdir(),"nexus-static-appearance-"));
  await cp(portable,styled,{recursive:true});
  const file=path.join(styled,"Sandbox.nexus");
  const sample=JSON.parse(await readFile(file,"utf8"));
  const planStyled=()=>build.plan({project:styled,targets:["host-native"],profile:"strict-native",options:{document:"Sandbox.nexus"}});
  sample.playback={quality:{effects:false,shadows:false},exposure:0};
  await writeFile(file,JSON.stringify(sample));
  const staticPlan=await planStyled();
  assert.equal(staticPlan.targets[0].status,"ready");
  assert.deepEqual(staticPlan.targets[0].analysis.document.graphics.limitations,[]);
  sample.playback.events=[];
  await writeFile(file,JSON.stringify(sample));
  assert.equal((await planStyled()).targets[0].analysis.document.native.available,false);
  for(const name of ["Adventure","Sandbox","Exploration"]){
    const doc=name+".nexus";
    const p=await build.plan({project:portable,targets:["host-native"],profile:"strict-native",options:{document:doc}});
    assert.equal(p.targets[0].status,"ready",JSON.stringify(p.targets[0].requirements));
    const manifest=p.targets[0].analysis.document;
    assert.ok(manifest.resources["Placement.nexus"]&&manifest.resources["beacon.json"]);
    const built=await build.apply(p.id,p.id);
    assert.equal(built.targets[0].status,"succeeded",JSON.stringify(built.targets[0].error));
    const cwd=built.targets[0].destination;
    const app=await createEngine().open(path.join(portable,doc),{mount:false});
    try{
      const execution=await build.services.processExecution.run(path.join(cwd,"nexus-native"),["held=true","x=2"],{cwd});
      assert.equal(execution.ok,true,execution.stderr);
      assert.deepEqual(JSON.parse(execution.stdout),await app.prepared.run({held:true,x:2}));
    }finally{app.dispose();}
  }
}

{
  const root=await mkdtemp(path.join(tmpdir(),"nexus-mixed-exports-"));
  await writeFile(path.join(root,"package.json"),JSON.stringify({type:"module",module:"main.mjs"}));
  await writeFile(path.join(root,"lib.mjs"),`/** @param {number} value @returns {number} */
export function square(value){return value*value;}
export function message(n){return "answer="+n;}`);
  await writeFile(path.join(root,"main.mjs"),`import {square,message} from "./lib.mjs"; console.log(message(square(6)));`);
  const p=await build.plan({project:root,targets:["host-native"],profile:"native-preferred"});
  assert.ok(p.targets[0].executionResolution.groups.some(g=>g.mode==="hybrid"));
  const r=await build.apply(p.id,p.id);
  assert.equal(r.status,"succeeded",JSON.stringify(r.targets));
  const result=JSON.parse(await readFile(path.join(r.targets[0].destination,"execution.json"),"utf8"));
  assert.equal(result.stdout.trim(),"answer=36");
}

{
  const root=await mkdtemp(path.join(tmpdir(),"nexus-adaptive-"));
  await writeFile(path.join(root,"package.json"),JSON.stringify({name:"adaptive",type:"module",module:"main.mjs"}));
  await writeFile(path.join(root,"main.mjs"),`
import {strict as assert} from 'node:assert';
/** @param {Float64Array} input @returns {number} */
export function energy(input){
  let total=0;
  for(const x of input)total+=x*x;
  return total;
}
export async function update(state,x,k,callback){
  const y=state.y;
  state.y=x*k+y;
  await callback(state.y);
  return state.y;
}
const state={y:2},events=[];
assert.equal(await update(state,3,4,async v=>events.push(v)),14);
assert.deepEqual(events,[14]);
assert.equal(await update({y:"!"},2,3,async()=>{}),"6!");
assert.equal(energy([2,3]),13);
const data=new Float64Array(65536).fill(1.5);
function reference(values){let total=0;for(const v of values)total+=v*v;return total;}
function measure(fn){
  const times=[];
  for(let i=0;i<11;i++){
    const start=performance.now();
    for(let j=0;j<40;j++)assert.equal(fn(data),147456);
    if(i>1)times.push(performance.now()-start);
  }
  return times.sort((a,b)=>a-b)[4];
}
console.log(JSON.stringify({events,jsMs:measure(reference),nativeMs:measure(energy)}));
`);
  const p=await build.plan({project:root,targets:["host-native"],profile:"native-preferred"});
  const t=p.targets[0];
  assert.equal(t.status,"ready",JSON.stringify(t.requirements));
  assert.deepEqual(t.executionResolution.groups.flatMap(g=>g.nativeCalls??[]).map(c=>c.kind).sort(),["batch","expression"]);
  const receipt=await build.apply(p.id,p.id);
  assert.equal(receipt.status,"succeeded",JSON.stringify(receipt.targets));
  const out=JSON.parse(await readFile(path.join(receipt.targets[0].destination,"execution.json"),"utf8"));
  console.log("Adaptive host",out.stdout.trim());
}
{
  const project=await mkdtemp(path.join(tmpdir(),"nexus-mixed-document-"));
  const doc={id:"Mixed",version:"1",inputs:{},steps:[
    {id:"move",use:"vectorMath.scale",bind:{v:{value:{x:2,y:3,z:4}},scalar:{value:2}}},
    {id:"changed",use:"realtime.emit",bind:{type:{value:"move"},payload:{fields:{position:"move.value"}}}}
  ],outputs:{position:"move.value"}};
  await writeFile(path.join(project,"package.json"),JSON.stringify({name:"mixed",type:"module",nexusengineBuild:{document:"Mixed.nexus"}}));
  await writeFile(path.join(project,"Mixed.nexus"),JSON.stringify(doc));
  const request={project,targets:["host-native"],profile:"native-preferred"};
  const strict=await build.plan({...request,profile:"strict-native"});
  assert.equal(strict.targets[0].status,"blocked");
  const p=await build.plan(request);
  assert.equal(p.targets[0].executionResolution.mode,"hybrid",JSON.stringify(p.targets[0].executionResolution));
  const r=await build.apply(p.id,p.id);
  assert.equal(r.status,"succeeded",JSON.stringify(r.targets));
  const cwd=r.targets[0].destination;
  const out=JSON.parse(await readFile(path.join(cwd,"execution.json"),"utf8"));
  assert.deepEqual(JSON.parse(out.stdout),{position:{x:4,y:6,z:8}});
  console.log("Mixed document and strict rejection passed");
}

// A project closure with record reads, matrix entries, state and async work
// must preserve the language's observable order on both sides of a guard.
{
  const root=await mkdtemp(path.join(tmpdir(),"nexus-region-"));
  await writeFile(path.join(root,"package.json"),JSON.stringify({type:"module",module:"index.mjs"}));
  await writeFile(path.join(root,"index.mjs"),`
    import assert from 'node:assert/strict';
    /** @param {number} x */
    export function adjust(x){let v=x;v*=2;v+=1;return v;}
    export function wide(a,b,c,d,e,f,g,h,i,j){return a*b+c*d+e*f+g*h+i*j;}
    function make(state){
      return async ({point,matrix},done)=>{
        state.x=point.x*matrix[0]+point.y*matrix[1]+matrix[2];
        await done(state.x);
      }
    }
    const state={},trace=[];
    const point={get x(){trace.push("x");return 3},get y(){trace.push("y");return 2}};
    const move=make(state), done=async x=>trace.push(x);
    await move({point,matrix:[2,4,3]},done);
    assert.deepEqual(trace,["x","y",17]);
    trace.length=0;
    await move({point,matrix:[{valueOf(){trace.push("coerce");return 2}},4,"!"]},done);
    assert.deepEqual(trace,["x","coerce","y","14!"]);
    assert.equal(wide(1,2,3,4,5,6,7,8,9,10),190);
    assert.equal(adjust(3),7);
    console.log("ordered");
  `);
  const plan=await build.plan({project:root,targets:["host-native"],profile:"native-preferred"});
  assert.equal(plan.targets[0].executionResolution.mode,"hybrid");
  assert.ok(plan.targets[0].analysis.calculations.some(c=>c.kind==="expression"));
  const r=await build.apply(plan.id,plan.id);
  assert.equal(r.status,"succeeded",JSON.stringify(r.targets));
  assert.equal(JSON.parse(await readFile(path.join(r.targets[0].destination,"execution.json"))).stdout.trim(),"ordered");
  const cwd=r.targets[0].destination;
  const probe=await build.services.processExecution.run(process.execPath,["--input-type=module","-e",`
    import {createRequire} from "node:module";
    const addon=createRequire(import.meta.url)("./nexus_native.node");
    const seen=[];
    for(const [symbol,impl] of Object.entries(addon))addon[symbol]=(...args)=>{
      seen.push(args.length);return impl(...args);
    };
    await import("./app/index.mjs");
    console.log(JSON.stringify(seen));
  `],{cwd});
  assert.ok(probe.ok,probe.stderr);
  assert.deepEqual(JSON.parse(probe.stdout.trim().split("\n").at(-1)),[5,10,1]);
  console.log("Wide arguments, captures and getter order passed with native arities 5, 10 and 1");
}

{
  const root=await mkdtemp(path.join(tmpdir(),"nexus-installed-regions-"));
  const doc={id:"Motion",version:"1",inputs:{x:"number"},defaults:{x:2},
    steps:[
      {id:"layers",use:"layeredWeather.replaceLayers",bind:{inputs:{value:[{id:"mist",coverage:0.6,wind:{x:3,z:4}}]}}},
      {id:"tick",use:"layeredWeather.advance",bind:{delta:{value:2}}},
      {id:"rotate",use:"quaternionMath.quatRotateVector",bind:{q:{value:{x:0,y:1,z:0,w:0}},vector:{fields:{x:"input.x",y:{value:3},z:{value:4}}}}}
    ],outputs:{position:"rotate.value",weather:"tick.value"}};
  await writeFile(path.join(root,"package.json"),JSON.stringify({name:"motion",type:"module",nexusengineBuild:{document:"Motion.nexus",xr:{inputs:{x:"x"},position:"position"}}}));
  await writeFile(path.join(root,"Motion.nexus"),JSON.stringify(doc));
  const plan=await build.plan({project:root,targets:["host-native"],profile:"native-preferred"});
  const target=plan.targets[0];
  for(const id of ["quaternionMath.quatRotateVector","layeredWeather.advance"]){
    const op=target.analysis.document.operations.find(o=>o.id===id);
    assert.equal(op.decomposition,"mixed",JSON.stringify(op));
  }
  const result=await build.apply(plan.id,plan.id);
  assert.equal(result.status,"succeeded",JSON.stringify(result.targets));
  const cwd=result.targets[0].destination;
  const {prepareNexus}=await import("nexusengine/kits/simulation/configured-scene-runtime");
  for(const x of [-3.125,0,2]){
    const run=await build.services.processExecution.run(path.join(cwd,"nexus-host"),[path.join(cwd,"app","nexus-start.mjs"),JSON.stringify({x})],{cwd});
    assert.ok(run.ok,run.stderr);
    const {prepared}=await prepareNexus(createEngine(),doc,{compileOnly:true});
    const reference=await prepared.run({x});
    assert.deepEqual(JSON.parse(run.stdout),reference);
  }
  const observed=await build.services.processExecution.run(process.execPath,["--input-type=module","-e",`
    import {createRequire} from "node:module";
    const addon=createRequire(import.meta.url)("./nexus_native.node");
    const counts=new Map();
    for(const [symbol,impl] of Object.entries(addon))addon[symbol]=(...args)=>{
      counts.set(symbol,(counts.get(symbol)??0)+1);return impl(...args);
    };
    await import("./app/nexus-start.mjs");
    console.log(JSON.stringify(Object.fromEntries(counts)));
  `],{cwd});
  assert.ok(observed.ok,observed.stderr);
  const hits=JSON.parse(observed.stdout.trim().split("\n").at(-1));
  for(const id of ["quaternionMath.quatRotateVector","layeredWeather.advance"]){
    const op=target.analysis.document.operations.find(o=>o.id===id);
    const expected=target.analysis.calculations.filter(c=>op.calculations.some(s=>s.module===c.module&&s.offset===c.start));
    assert.ok(expected.some(site=>Object.keys(hits).some(k=>k.includes(site.name))),id);
  }
  console.log("Observed Rust calls",Object.values(hits).reduce((a,b)=>a+b,0));
  console.log("Installed weather and quaternion calculations passed",target.analysis.calculations.length);
}
