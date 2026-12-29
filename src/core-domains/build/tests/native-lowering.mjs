import {createAndroidXrTargetProvider} from "../target/android-xr/kits/android-xr-target-kit/services.js";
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

// Exercise the generated ABI with the same inputs as Core's restitution solver.
const { restitutionSolver } = await import("../../physics/solver/linear-solver.js");
const frameRoot = path.join(stateRoot, "native-frame");
await mkdir(frameRoot);
await writeFile(path.join(frameRoot, "package.json"), JSON.stringify({
  name: "native-frame", version: "1.0.0", type: "module", module: "game.js"
}));
const entry = path.join(frameRoot, "game.js");
await writeFile(entry, `import { restitutionSolver } from "nexusengine/domains/physics/solver/restitution-solver";
export const nexusBuildMode = "native";
export function nexusFrame(dt, input, state, vertices, haptics) {
  const speed = Math.abs(input.right.y);
  state[0] = state[0] + dt * restitutionSolver(speed, 0.75, 0.2);
  vertices[8] = state[0];
  haptics[0] = input.left.trigger > 0.5 ? 0.25 : 0;
  haptics[1] = 20;
}`);
const application = await build.inspect(frameRoot);
assert.equal(application.irValidation.ok, true);
assert.deepEqual(application.rustLowering.frame.sizes, { state: 1, vertices: 9 });
const frameBuild = await build.services.rustLowering.write(path.join(stateRoot, "output"),
  build.services.rustLowering.lower(application.executionIr, application.classification));
await writeFile(path.join(frameBuild, "src", "main.rs"), `fn main() {
    let mut input = [0f32; 38];
    let mut state = [0f64; 1];
    let mut vertices = [0f32; 24];
    let mut haptics = [0f32; 4];
    input[22] = -2.0;
    input[10] = 0.8;
    for size in [8, 24, 24] {
        let status = unsafe { nexus_generated_runtime::nexus_frame_v1(
            0.5, input.as_ptr(), state.as_mut_ptr(), 1, vertices.as_mut_ptr(), size, haptics.as_mut_ptr()) };
        assert_eq!(status, if size < 9 { -1 } else { 0 });
    }
    assert_eq!(vertices[8], ${restitutionSolver(2, 0.75, 0.2)}f32);
    assert_eq!(haptics, [0.25,20.0,0.0,0.0]);
}`);
const executed = await build.services.processExecution.run("cargo", ["run","--quiet","--locked"], { cwd: frameBuild });
assert.equal(executed.ok, true, executed.stderr || executed.error);
await writeFile(path.join(frameRoot, "math.js"), `export const nexusBuildMode = "native";
export function twice(value) {
    const doubled = value * 2;
    if (doubled < 0) return 0;
    return doubled;
}`);
await writeFile(entry, `import { twice as scale } from "./math.js";
export const nexusBuildMode = "native";
export function start(state) { state[1] = 1; }
export function pause(state) { state[1] = state[1] + 2; }
export function resume(state) { state[1] = scale(state[1]); }
export function shutdown(state) { state[1] = 0; }
export function nexusFrame(dt,input,state,vertices,haptics,resources,pixels) {
  let accumulated = 0;
  if (dt > 0) {
    for (let i=0; i<24; i++) vertices[i] = scale(i);
    resources[0] = 3;
    resources[1] = 1;
    resources[2] = 1;
    for (let i=0; i<input.left.x; i++) accumulated = accumulated + i;
    state[0] = accumulated;
    pixels[state[1] + 3] = 255;
    vertices[state[1] + 23] = 46;
  } else {
    resources[0] = 0;
    resources[1] = 0;
    resources[2] = 0;
  }
}`);
const dynamic = await build.inspect(frameRoot);
assert.equal(dynamic.irValidation.ok, true, JSON.stringify(dynamic.irValidation));
const dynamicBuild = await build.services.rustLowering.write(path.join(stateRoot, "resources"),
  build.services.rustLowering.lower(dynamic.executionIr, dynamic.classification));
await writeFile(path.join(dynamicBuild, "src", "main.rs"), `use nexus_generated_runtime::*;
fn main() {
    let mut state = [0f64; 2];
    extern "C" {
        fn realloc(ptr: *mut std::ffi::c_void, size: usize) -> *mut std::ffi::c_void;
        fn free(ptr: *mut std::ffi::c_void);
    }
    let (mut vertices, mut pixels) = (std::ptr::null_mut(), std::ptr::null_mut());
    let (mut vertex_len, mut pixel_len) = (0, 0);
    let mut resources = [0u32; 3];
    unsafe {
        for (event, expected) in [(0,1.), (1,3.), (2,6.), (3,0.)] {
            assert_eq!(nexus_lifecycle_v1(event,state.as_mut_ptr(),2),0);
            assert_eq!(state[1],expected);
        }
        let mut input = [0f32; 38];
        input[2] = 4.;
        for (dt,offset) in [(1.,0.),(1.,64.),(0.,0.)] {
            state[1] = offset;
            assert_eq!(nexus_frame_resources_v2(dt,input.as_ptr(),state.as_mut_ptr(),2,
                &mut vertices,&mut vertex_len,[0.;4].as_mut_ptr(),resources.as_mut_ptr(),
                &mut pixels,&mut pixel_len,Some(realloc)),0);
            if dt > 0. {
                assert_eq!(state[0],6.);
                assert_eq!(*vertices.add(offset as usize + 23),46.);
                assert_eq!(resources,[3,1,1]);
                assert_eq!(*pixels.add(offset as usize + 3),255);
            }
        }
        assert_eq!(resources,[0,0,0]);
        assert_eq!(*vertices.add(24),0.);
        assert_eq!(*pixels.add(4),0);
        input[2] = 1025.;
        assert_eq!(nexus_frame_resources_v2(1.,input.as_ptr(),state.as_mut_ptr(),2,
            &mut vertices,&mut vertex_len,[0.;4].as_mut_ptr(),resources.as_mut_ptr(),
            &mut pixels,&mut pixel_len,Some(realloc)),-4);
        input[2] = 4.;
        state[1] = -100.;
        assert_eq!(nexus_frame_resources_v2(1.,[0.;38].as_ptr(),state.as_mut_ptr(),2,
            &mut vertices,&mut vertex_len,[0.;4].as_mut_ptr(),resources.as_mut_ptr(),
            &mut pixels,&mut pixel_len,Some(realloc)),-4);
        free(vertices.cast());
        free(pixels.cast());
    }
}`);
const run = await build.services.processExecution.run("cargo", ["run","--quiet","--locked"], {cwd:dynamicBuild});
assert.equal(run.ok,true,run.stderr || run.error);
const { advanceSpherePair, constraintSolver, contactResolution, impulseSolver } =
  await import("../../physics/solver/linear-solver.js");
const moving = {position:[0,0,0],velocity:[1,0,0],inverseMass:1};
const wall = {position:[2,0,0],velocity:[0,0,0],inverseMass:0};
const material = {normal:[1,0,0],restitution:0.5,friction:0.2};
const options = {shapeA:{id:"a",radius:0.5},shapeB:{id:"b",radius:0.5},step:2,restitution:0.5};
const struck = impulseSolver(moving,wall,[-1,1,0]);
const contact = contactResolution(struck.a,struck.b,material);
const joint = constraintSolver(contact.a,contact.b,1.25);
const hit = advanceSpherePair(moving,wall,options);
const expected = [joint.a.position[0],contact.a.velocity[0],contact.a.velocity[1],contact.impulse,
  contact.drag,hit.a.position[0],hit.a.velocity[0],hit.impulse];
await writeFile(entry, `import { advanceSpherePair } from "nexusengine/domains/physics/solver/fixed-step-solver";
import { impulseSolver } from "nexusengine/domains/physics/solver/impulse-solver";
import { contactResolution } from "nexusengine/domains/physics/solver/contact-resolution";
import { constraintSolver } from "nexusengine/domains/physics/solver/constraint-solver";
export const nexusBuildMode = "native";
export function nexusFrame(dt,input,state,vertices,haptics) {
  const struck = impulseSolver({position:[0,0,0],velocity:[dt,0,0],inverseMass:1},
    {position:[2,0,0],velocity:[0,0,0],inverseMass:0},[-1,1,0]);
  const contact = contactResolution(struck.a,struck.b,{normal:[1,0,0],restitution:0.5,friction:0.2});
  const joint = constraintSolver(contact.a,contact.b,1.25);
  const hit = advanceSpherePair({position:[0,0,0],velocity:[dt,0,0],inverseMass:1},
    {position:[2,0,0],velocity:[0,0,0],inverseMass:0},
    {shapeA:{id:"a",radius:0.5},shapeB:{id:"b",radius:0.5},step:2,restitution:0.5});
  state[0] = joint.a.position[0];
  state[1] = contact.a.velocity[0];
  state[2] = contact.a.velocity[1];
  state[3] = contact.impulse;
  state[4] = contact.drag;
  state[5] = hit.a.position[0];
  state[6] = hit.a.velocity[0];
  state[7] = hit.impulse;
}`);
const bodies = await build.inspect(frameRoot);
assert.equal(bodies.irValidation.ok,true,JSON.stringify(bodies.irValidation));
const physicsBuild = await build.services.rustLowering.write(path.join(stateRoot,"bodies"),
  build.services.rustLowering.lower(bodies.executionIr,bodies.classification));
await writeFile(path.join(physicsBuild,"src","main.rs"), `fn main() {
    let mut state = [0f64;8];
    unsafe {
        assert_eq!(nexus_generated_runtime::nexus_frame_v1(1.,[0.;38].as_ptr(),state.as_mut_ptr(),8,
            [0.;24].as_mut_ptr(),24,[0.;4].as_mut_ptr()),0);
    }
    for (actual,expected) in state.iter().zip([${expected.map(v=>v+"f64").join(",")}]) {
        assert!((actual-expected).abs() < 1e-10);
    }
}`);
const physics = await build.services.processExecution.run("cargo",["run","--quiet","--locked"],{cwd:physicsBuild});
assert.equal(physics.ok,true,physics.stderr || physics.error);
for (const invalid of ["state[0] = input.left.unknown", "resources[1] = 4",
  "for(let i=0;i<1025;i++) state[i] = 0", "pixels[0] = 0", "haptics[4] = 1", "input.right.x = 2"]) {
  await writeFile(entry, `export const nexusBuildMode = "native";
export function nexusFrame(dt,input,state,vertices,haptics){ ${invalid}; }`);
  const rejected = await build.inspect(frameRoot);
  assert.equal(rejected.irValidation.ok, false);
  assert.equal(rejected.rustLowering.semanticParity, false);
}
await writeFile(entry, `export const nexusBuildMode = "native";
export function recurse(x) { return recurse(x); }`);
assert.equal((await build.inspect(frameRoot)).irValidation.ok,false);
await writeFile(entry, `export function update() { console.log("hello"); }`);
const unsupportedXr = await build.plan({project:frameRoot,targets:["android-xr","pcvr"]});
for (const target of unsupportedXr.targets) {
  assert.equal(target.executionSelection.mode,"unsupported");
  assert.equal(target.status,"blocked");
}
console.log("Native frame ABI passed lifecycle, resources, imports, bounds, Core solver parity and XR fallback rejection");

// Application-specific compiler planning is additive; compatibility gates survive.
const savedAndroid={sdk:process.env.ANDROID_SDK_ROOT,ndk:process.env.ANDROID_NDK_HOME};
try {
 process.env.ANDROID_SDK_ROOT=stateRoot;process.env.ANDROID_NDK_HOME=stateRoot;
 const provider=createAndroidXrTargetProvider({toolchainDiscovery:{inspectAndroid:()=>({status:"ready",requirements:[]})},packageBuilder:async()=>({ok:true}),planExtension:(_context,baseline)=>({...baseline,status:'ready',requirements:[],executionMode:'native',sourceCompilation:{profile:'fixture-only'}})});
 const context={toolchains:['cargo','cmake','gradle','java','rustc'].map(command=>({command,available:true})),toolchainSources:[],executionSelection:{mode:'native'},javascriptFallback:{available:true},rustLowering:{semanticParity:true}};
 const accepted=await provider.plan(context);assert.equal(accepted.status,'ready');assert.equal(accepted.executionMode,'native');assert.equal(accepted.sourceCompilation.profile,'fixture-only');
 const blocked=await provider.plan({...context,toolchains:[]});assert.equal(blocked.status,'blocked');assert.ok(blocked.requirements.some(item=>item.code==='toolchain-command-missing'));
 const unsupported=await provider.plan({...context,executionSelection:{mode:'unsupported'}});assert.equal(unsupported.status,'blocked');assert.ok(unsupported.requirements.some(item=>item.code==='execution-mode-unsupported'));
} finally {
 if(savedAndroid.sdk===undefined)delete process.env.ANDROID_SDK_ROOT;else process.env.ANDROID_SDK_ROOT=savedAndroid.sdk;
 if(savedAndroid.ndk===undefined)delete process.env.ANDROID_NDK_HOME;else process.env.ANDROID_NDK_HOME=savedAndroid.ndk;
}

const devices=await build.plan({project:fixture,targets:["android-xr"],options:{deviceProfiles:["quest-3s","quest-3"]}});
const selectedDevices=devices.targets[0].deviceProfiles;
assert.deepEqual(devices.targets[0].androidApp.supportedDevices,["quest3","quest3s"]);
assert.equal(build.services.targetRegistry.matchDevice(selectedDevices,{model:"Quest 3S",architecture:"arm64-v8a"}).profileId,"quest-3s");
assert.throws(()=>build.services.targetRegistry.resolveDeviceProfiles(["quest-3","steam-frame-linux"]),/Incompatible/);
