import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {normalizeAndroidApplication,escapeAndroidXml,validateAndroidApk} from '../target/android-package.js';

test('Android metadata rejects Gradle/XML injection and accepts safe customization',()=>{
  const app=normalizeAndroidApplication({applicationId:'dev.luminarylabs.example',label:'Dungeon & Hallway',versionCode:7,versionName:'1.0.0'});
  assert.equal(app.label,'Dungeon & Hallway');assert.equal(escapeAndroidXml(app.label),'Dungeon &amp; Hallway');
  assert.throws(()=>normalizeAndroidApplication({applicationId:'org.bad\nexec evil'}),/application ID/);
  assert.throws(()=>normalizeAndroidApplication({versionCode:-1}),/version code/);
  assert.throws(()=>normalizeAndroidApplication({label:'Oops\nBad'}),/label/);
  assert.throws(()=>normalizeAndroidApplication({targetSdk:40}),/SDK compatibility/);
});
test('APK verifier checks entries, alignment and v2+ signature, not META-INF',async()=>{
  const root=await mkdtemp(path.join(tmpdir(),'nx-apk-'));
  try{
    const apk=path.join(root,'test.apk');await writeFile(apk,new Uint8Array([0x50,0x4b,0x03,0x04]));
    const calls=[];
    const processExecution={run:async(command,args)=>{calls.push([command,args]);return command==='unzip' ? {ok:true,stdout:'AndroidManifest.xml\nclasses.dex\n'}:{ok:true,stdout:'verified'}}};
    const result=await validateAndroidApk({processExecution,apk,stage:root,toolchain:{apksigner:'/sdk/apksigner',zipalign:'/sdk/zipalign'},requiredEntries:['AndroidManifest.xml','classes.dex']});
    assert.equal(result.ok,true);assert.equal(result.signed,true);assert.equal(calls.length,3);
    assert.deepEqual(calls.map(([command])=>command),['unzip','/sdk/zipalign','/sdk/apksigner']);
    assert.equal(calls[2][1][0],'verify');
    for(const payload of ['assets/main.js','assets/bytecode/main.qbc','lib/arm64-v8a/libquickjs.so','assets/index.html']){
      const checked=await validateAndroidApk({processExecution:{run:async()=>({ok:true,stdout:'lib/arm64-v8a/libnexus_player.so\n'+payload})},
        apk,stage:root,toolchain:{apksigner:'sign',zipalign:'align'},compiled:true,requiredEntries:[]});
      assert.equal(checked.ok,false);assert.match(checked.error,/Non-native Android payload/);
    }
    const noEntries=await validateAndroidApk({processExecution,apk,stage:root,toolchain:{apksigner:'/sdk/apksigner',zipalign:'/sdk/zipalign'},requiredEntries:['lib/missing.so']});
    assert.equal(noEntries.ok,false);assert.equal(noEntries.error,'APK missing required entries');
  }finally{await rm(root,{recursive:true,force:true})}
});

import {androidApplication} from '../target/android/kits/android-target-kit/services.js';
import {nativePlayer,lowerProject} from '../target/android/kits/android-target-kit/native.js';
import {lowerPlatformGlobals} from '../analysis/kits/effect-analysis-kit/services.js';
import {androidPlayerFiles} from '../target/android/kits/android-target-kit/host.js';
import {deployAndroid} from '../target/android/kits/android-target-kit/deploy.js';
import {contentIntegrity} from '../contracts.js';

test('Android player selection, scoped bindings and offline privileges',async()=>{
  const project={root:'/app',files:[{path:'index.html',bytes:Buffer.from('<title>Run & Fly</title>')},
    {path:'package.json',bytes:Buffer.from('{"name":"flight","scripts":{"build":"vite build"}}')}]};
  const {app,buildScript,lock}=androidApplication(project);
  assert.equal(buildScript,'vite build');
  assert.equal(lock,false);
  const files=androidPlayerFiles(app,{androidGradlePlugin:'9.1.1',buildTools:'36.0.0'},'auto');
  assert.match(files['src/main/AndroidManifest.xml'],/Run &amp; Fly/);
  assert.doesNotMatch(files['src/main/AndroidManifest.xml'],/INTERNET|OPENXR|headtracking/);
  const activity=Object.entries(files).find(([key])=>key.endsWith('.java'))[1];
  assert.match(activity,/application\/wasm/);
  assert.match(activity,/setAllowFileAccess\(false\)/);
  assert.match(activity,/setDomStorageEnabled\(true\)/);
  assert.doesNotMatch(activity,/addJavascriptInterface/);
  const native=nativePlayer(app,{androidGradlePlugin:'9.1.1',buildTools:'36.0.0'},'auto');
  assert.doesNotMatch(JSON.stringify(native.gradle),/android\.webkit|WebView/);
  assert.match(JSON.stringify(native.gradle),/GLSurfaceView/);
  assert.match(native.cpp['CMakeLists.txt'],/GLESv3 aaudio/);
  assert.doesNotMatch(native.player['worker.js'],/nxGraphics\(/);
  const rust=nativePlayer(app,{androidGradlePlugin:'9.1.1',buildTools:'36.0.0'},'auto',false,true);
  assert(!rust.player);
  assert(!rust.cpp['player.cpp']);
  assert.doesNotMatch(rust.cpp['application.cpp'],/JS_Eval|quickjs|JSContext/);
  assert.match(rust.cpp['application.cpp'],/nexus_application_frame/);
  assert.match(rust.abi.entrypoints,/NexusApplication::new/);
  assert.match(rust.abi.provider,/fn glShaderSource/);
  assert.match(rust.abi.provider,/fn nx_audio_start/);
  assert.match(rust.abi.provider,/fn nx_raster/);
  assert.match(rust.abi.provider,/fn ng_render_into/);
  assert.doesNotMatch(rust.abi.source,/\bnx(?:Graphics|Platform|Audio)\(/);
  assert.equal(new Set(rust.abi.functions).size,rust.abi.functions.length);
  const sample='function f(window){return window.x} const x={window, document:4};';
  const lowered=lowerPlatformGlobals(sample,'main.js',{window:'app',document:'ui'});
  assert.equal(lowered.code,'function f(window){return window.x} const x={window:__nx.app, document:4};');
  assert.throws(()=>lowerPlatformGlobals('new WebSocket(url)','main.js',{}),/Missing platform provider/);
  await assert.rejects(lowerProject('.',[],'<script src="missing.js"></script>',{}),/Unavailable Android module/);
  assert.throws(()=>androidPlayerFiles(app,{},'"invalid'),/Invalid Android quality/);
});

test('Deployment rejects ambiguous devices and altered packages before installing',async()=>{
  const root=await mkdtemp(path.join(tmpdir(),'nx-device-'));
  try {
    await writeFile(path.join(root,'test.apk'),'original');
    const proof={signed:true,aligned:true,apk:'test.apk',apkIntegrity:contentIntegrity('original'),applicationId:'dev.example.app',component:'dev.example.app/.Main'};
    const receipt={targets:[{target:'android',destination:root,status:'succeeded',packageValidation:proof}]};
    const calls=[];
    const build={stateRoot:root,services:{toolchainDiscovery:{inspectAndroidApp:()=>({adb:'adb'})},
      processExecution:{async run(command,args){
        calls.push(args);
        return {ok:true,stdout:args[0]==='devices'?'a\tdevice\nb\tdevice':args.includes('install')?'Success':args.includes('am')?'Status: ok':args.includes('pidof')?'100':'Document loaded'};
      }}}};
    await assert.rejects(deployAndroid(build,receipt),/authorized Android device/);
    assert.equal(calls.length,1);
    assert.equal((await deployAndroid(build,receipt,'a')).gameplayVerified,false);
    await writeFile(path.join(root,'test.apk'),'tampered');
    await assert.rejects(deployAndroid(build,receipt,'a'),/changed/);
  } finally {await rm(root,{recursive:true,force:true});}
});

import {specializeArithmetic} from '../analysis/kits/javascript-ast-kit/functions.js';
import {nativeCalculations} from '../../../../kits/compute/android/jobs.js';

test('Numeric specializations honor inputs, lexical bindings and dynamic fallback',()=>{
  const k=nativeCalculations();
  const source='const size=8*16;function scale(x){const t=x*x;return t*t+3*t-1} function local(x,Math){return Math.floor(x*x*x*x*x)}';
  const {code,uses}=lowerPlatformGlobals(source,'test.js',{},[],(ast,ambient)=>specializeArithmetic(ast,ambient,k.emit));
  assert.equal(uses['build:precomputed'],1);
  assert.equal(uses['compute:native'],1);
  assert.equal(k.size(),1);
  let hits=0;
  const run=Function('__nxNumber',code+';return {scale,size,local}')((_id,x)=>{hits++;return x**4+3*x*x-1});
  assert.equal(run.size,128);
  assert.equal(run.scale(2),27);
  assert.equal(run.scale('2'),27);
  assert.equal(run.local(2,{floor:()=>9}),9);
  assert.equal(hits,1);
});

test('Only selected Android XR canvases receive OpenXR dependencies',()=>{
  const app=normalizeAndroidApplication(),tools={androidGradlePlugin:'9.1.1',buildTools:'36.0.0'};
  const a=nativePlayer(app,tools,'auto'),b=nativePlayer(app,tools,'auto',true);
  assert(!a.cpp['surface.inc']);
  assert(b.cpp['surface.inc']);
  assert.match(b.gradle['src/main/AndroidManifest.xml'],/IMMERSIVE_HMD/);
  assert.doesNotMatch(a.gradle['src/main/AndroidManifest.xml'],/IMMERSIVE_HMD/);
  assert.equal(a.player['host.js'],b.player['host.js']);
});

test('Counted buffer kernels retain fallback and preserve JavaScript side effects',()=>{
  const k=nativeCalculations();
  const source=[
    'function make(n){const a=new Uint8Array(n);for(let i=0;i<n;i++)a[i]=i*3;return a}',
    'function edit(a,start,end){for(let i=start;i<end;i++)a[i]=a[i]+2}',
    'function dynamic(a,n,read){for(let i=0;i<n;i++)a[i]=read()}'
  ].join('\n');
  const {code}=lowerPlatformGlobals(source,'buffers.js',{},[],(ast,ambient)=>specializeArithmetic(ast,ambient,k.emit));
  assert.equal(k.bufferCount(),2);
  let calls=0;
  const api=Function('__nxNumber','__nxIntrinsics',code+';return {make,edit,dynamic}')(
    ()=>{calls++;return undefined},{u8:Uint8Array});
  const bytes=api.make(5);
  assert.deepEqual([...bytes],[0,3,6,9,12]);
  api.edit(bytes,1,4);
  assert.deepEqual([...bytes],[0,5,8,11,12]);
  let reads=0;
  api.dynamic(bytes,2,()=>++reads);
  assert.equal(reads,2);
  assert.equal(calls,2);
  assert.match(k.source(),/\.commit\(\)/);
});
