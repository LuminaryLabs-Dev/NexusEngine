import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { inspectAndroidToolchain } from '../toolchain/kits/toolchain-discovery-kit/android-profile.js';
import { provisionAndroidSdk } from '../toolchain/kits/toolchain-provision-kit/android-sdk.js';
const withRoot = async action => {const root=await mkdtemp(path.join(tmpdir(),'nx-android-'));try{return await action(root)}finally{await rm(root,{recursive:true,force:true})}};
async function populated(root){const sdk=path.join(root,'sdk');const files=['platforms/android-35/android.jar','build-tools/35.0.0/aapt2','build-tools/35.0.0/apksigner','build-tools/35.0.0/zipalign','cmdline-tools/latest/bin/sdkmanager','ndk/26.3.11579264/source.properties'];for(const file of files){await mkdir(path.dirname(path.join(sdk,file)),{recursive:true});await writeFile(path.join(sdk,file),file.endsWith('source.properties')?'Pkg.Revision = 26.3.11579264\n':'fixture')};return sdk}
const found = () => ({available:true,version:'pinned-fixture'});
test('empty environment fails without guessing tools',async()=>withRoot(async root=>{
  const profile=inspectAndroidToolchain({stateRoot:root,sdkRoot:path.join(root,'missing'),env:{},inspectCommand:()=>({available:false})});
  assert.equal(profile.status,'blocked');assert.ok(profile.requirements.some(r=>r.code==='android-sdk-missing'));
}));
test('installed sdk and ndk gives stable identity and paths',async()=>withRoot(async root=>{
  const sdk=await populated(root);const options={sdkRoot:sdk,stateRoot:root,env:{},inspectCommand:found,ndkVersion:'26.3.11579264'};
  const one=inspectAndroidToolchain(options),two=inspectAndroidToolchain(options);
  assert.equal(one.status,'ready');assert.equal(one.id,two.id);assert.equal(one.ndkVersion,'26.3.11579264');
  assert.ok(one.apksigner.endsWith('apksigner'));
  const mismatch=inspectAndroidToolchain({...options,ndkVersion:'27.0.000000'});assert.equal(mismatch.status,'blocked');
  assert.ok(mismatch.requirements.some(r=>r.code==='android-ndk-version-mismatch'));
}));
test('provisioner is approval gated and never sends implicit license approval',async()=>withRoot(async root=>{
  const sdk=await populated(root);const calls=[];
  const config={stateRoot:root,sdkManager:path.join(sdk,'cmdline-tools/latest/bin/sdkmanager'),processExecution:{allowedRoot:root,run:async(command,args)=>{calls.push({command,args});return{ok:true}}},inspectAndroid:params=>inspectAndroidToolchain({stateRoot:root,sdkRoot:params.sdkRoot,env:{},inspectCommand:found,ndkVersion:params.ndkVersion})};
  const request={ndkVersion:'26.3.11579264'};
  assert.equal((await provisionAndroidSdk(config,request)).status,'approval-required');
  assert.equal((await provisionAndroidSdk(config,{...request,allowNetwork:true})).status,'license-approval-required');
  assert.equal(calls.length,0);
  const blocked=await provisionAndroidSdk({...config,sdkManager:null},{...request,allowNetwork:true,acceptedLicenses:['android-sdk-license']});
  assert.equal(blocked.status,'blocked');assert.equal(calls.length,0);
}));

test('approved sdkmanager installation writes receipt and subsequent offline call is cached',async()=>withRoot(async root=>{
  const bootstrap=await populated(root);const manager=path.join(bootstrap,'cmdline-tools/latest/bin/sdkmanager');
  const managedSdk=path.join(root,'toolchains/android/sdk');let calls=0;
  const exec={allowedRoot:root,run:async(command,args,options)=>{
    calls++;assert.equal(command,manager);assert.equal(options.cwd,root);
    assert.ok(args.includes('platforms;android-35'));assert.ok(args.includes('build-tools;35.0.0'));
    const files=['platforms/android-35/android.jar','build-tools/35.0.0/aapt2','build-tools/35.0.0/apksigner','build-tools/35.0.0/zipalign','ndk/26.3.11579264/source.properties'];
    for(const file of files){await mkdir(path.dirname(path.join(managedSdk,file)),{recursive:true});await writeFile(path.join(managedSdk,file),file.endsWith('source.properties')?'Pkg.Revision = 26.3.11579264\n':'fixture');}
    return {ok:true};
  }};
  const config={stateRoot:root,sdkManager:manager,processExecution:exec,inspectAndroid:params=>inspectAndroidToolchain({stateRoot:root,sdkRoot:params.sdkRoot,restrictRoots:params.restrictRoots,env:{},inspectCommand:found,ndkVersion:params.ndkVersion})};
  const request={ndkVersion:'26.3.11579264',allowNetwork:true,acceptedLicenses:['android-sdk-license']};
  const first=await provisionAndroidSdk(config,request);assert.equal(first.status,'provisioned');assert.equal(calls,1);
  const cached=await provisionAndroidSdk(config,{ndkVersion:request.ndkVersion});assert.equal(cached.status,'cached');assert.equal(calls,1);
  assert.equal(cached.receipt.id,first.receipt.id);
}));

test('provisioning rejects escaping state roots and invalid package names',async()=>withRoot(async root=>{
  const executor={allowedRoot:root,run:async()=>{throw new Error('MUST_NOT_EXECUTE')}};
  const config={stateRoot:path.dirname(root),processExecution:executor,inspectAndroid:()=>({})};
  await assert.rejects(()=>provisionAndroidSdk(config,{ndkVersion:'26.3.11579264'}),/escapes/);
  await assert.rejects(()=>provisionAndroidSdk({...config,stateRoot:root},{ndkVersion:'26.3.11579264',compileSdk:'35;evil'}),/package identifier/);
}));

import {provisionAndroidApp} from '../toolchain/kits/toolchain-provision-kit/android-host.js';
test('Compatible Android requires no NDK or native compiler',async()=>withRoot(async root=>{
  const sdk=await populated(root);
  await rm(path.join(sdk,'ndk'),{recursive:true});
  const options={variant:'webview',commands:['java','javac','gradle','node','npm'],restrictRoots:true,
    sdkRoot:sdk,stateRoot:root,env:{},inspectCommand:found};
  const profile=inspectAndroidToolchain(options);
  assert.equal(profile.status,'ready');
  assert.equal(profile.ndkRoot,null);
  assert.equal((await provisionAndroidApp({inspect:()=>profile})).status,'cached');
  assert.equal(inspectAndroidToolchain({...options,variant:'xr'}).status,'blocked');
  const empty=()=>({...profile,status:'blocked',androidJar:null});
  assert.equal((await provisionAndroidApp({inspect:empty})).status,'approval-required');
  assert.equal((await provisionAndroidApp({inspect:empty},{allowNetwork:true})).status,'license-approval-required');
}));

test('native phone provisioning requires the approved NDK, CMake, platform tools and Rust',async()=>withRoot(async root=>{
  const sdk=await populated(root);
  const tools=Object.fromEntries(['node','java','javac','npm','gradle','rustc','cargo','cmake','ninja'].map(k=>[k,found()]));
  const blocked={variant:'native',tools:{...tools,rustc:{available:false}},status:'blocked',sdkManager:'sdkmanager'};
  const pending=await provisionAndroidApp({inspect:()=>blocked},{allowNetwork:true});
  assert.equal(pending.status,'license-approval-required');
  assert.deepEqual(new Set(pending.licenses),new Set(['rust-license','android-sdk-license']));
  let installed=false;
  const profile=()=>({tools,androidJar:installed,aapt2:installed,apksigner:installed,zipalign:installed,
    ndkRoot:installed,ndkVersion:'28.2.13676358',id:'native-android'});
  const result=await provisionAndroidSdk({stateRoot:root,sdkManager:path.join(sdk,'cmdline-tools/latest/bin/sdkmanager'),
    inspectAndroid:profile,processExecution:{allowedRoot:root,run:async(command,args)=>{
      for(const pkg of ['platform-tools','build-tools;36.0.0','ndk;28.2.13676358','cmake;3.22.1'])assert.ok(args.includes(pkg));
      installed=true;
      return {ok:true};
    }}},{variant:'native',ndkVersion:'28.2.13676358',compileSdk:35,buildTools:'36.0.0',
      allowNetwork:true,acceptedLicenses:['android-sdk-license']});
  assert.equal(result.status,'provisioned');
}));
