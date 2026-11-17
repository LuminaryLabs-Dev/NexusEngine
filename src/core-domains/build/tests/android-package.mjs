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
    const noEntries=await validateAndroidApk({processExecution,apk,stage:root,toolchain:{apksigner:'/sdk/apksigner',zipalign:'/sdk/zipalign'},requiredEntries:['lib/missing.so']});
    assert.equal(noEntries.ok,false);assert.equal(noEntries.error,'APK missing required entries');
  }finally{await rm(root,{recursive:true,force:true})}
});
