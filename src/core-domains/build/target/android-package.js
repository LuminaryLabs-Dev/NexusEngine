import {readdir} from "node:fs/promises";
import path from "node:path";
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { NEXUS_ENGINE_VERSION } from '../../../release.js';

const DEFAULT_APP = Object.freeze({
  applicationId:'dev.luminarylabs.nexusengine.showcase',
  label:`NexusEngine ${NEXUS_ENGINE_VERSION} Showcase`,
  versionCode:8,versionName:NEXUS_ENGINE_VERSION,
  minSdk:29,targetSdk:35,compileSdk:35
});

export function normalizeAndroidApplication(input={}) {
  if(!input || typeof input !== 'object' || Array.isArray(input))throw new TypeError('Android app settings require an object');
  const app={...DEFAULT_APP,...input};
  if(typeof app.applicationId !== 'string'||! /^(?:[a-z][a-z0-9_]*\.)+[a-z][a-z0-9_]*$/.test(app.applicationId))
    throw new TypeError('Android application ID must be a reverse-domain identifier');
  if(typeof app.label !== 'string'||app.label.length<1||app.label.length>80||/[\x00-\x1f]/.test(app.label))throw new TypeError('Invalid Android application label');
  if(!Number.isSafeInteger(app.versionCode)||app.versionCode<1||app.versionCode>2100000000)throw new TypeError('Invalid Android version code');
  if(typeof app.versionName !== 'string'||! /^[a-zA-Z0-9_.-]{1,50}$/.test(app.versionName))throw new TypeError('Invalid Android version name');
  if(![app.minSdk,app.targetSdk,app.compileSdk].every(Number.isInteger) || app.minSdk<29 || app.targetSdk<app.minSdk || app.compileSdk<app.targetSdk)
    throw new TypeError('Invalid Android SDK compatibility configuration');
  return Object.freeze(app);
}

export const escapeAndroidXml = text=>String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&apos;');

// The same verifier can be consumed by standard Android and Android XR targets.
export async function validateAndroidApk({processExecution,apk,stage,toolchain,requiredEntries,env,compiled=false}) {
  if(!processExecution?.run||!toolchain?.apksigner||!toolchain?.zipalign)throw new TypeError('APK validation requires resolved signing and alignment tools');
  if(!Array.isArray(requiredEntries)||requiredEntries.some(x=>typeof x!=='string'||!x))throw new TypeError('APK entry list is required');
  const listed=await processExecution.run('unzip',['-Z1',apk],{cwd:stage,env});
  if(!listed.ok)return Object.freeze({ok:false,error:'APK archive listing failed'});
  const entries=new Set(listed.stdout.split(/\r?\n/).filter(Boolean));
  if(compiled){
    const uncompiled=[...entries].filter(name=>/\.(?:qbc|[cm]?[jt]sx?|wasm|html?)$|quickjs|^assets\/bytecode\//i.test(name));
    if(uncompiled.length)return Object.freeze({ok:false,error:'Non-native Android payload: '+uncompiled.slice(0,4).join(', ')});
    if(!entries.has('lib/arm64-v8a/libnexus_player.so'))return Object.freeze({ok:false,error:'Missing compiled Android player'});
  }
  const missingEntries=requiredEntries.filter(entry=>!entries.has(entry));
  if(missingEntries.length)return Object.freeze({ok:false,error:'APK missing required entries',missingEntries});
  const aligned=await processExecution.run(toolchain.zipalign,['-c','-p','4',apk],{cwd:stage,env});
  if(!aligned.ok)return Object.freeze({ok:false,error:'APK alignment check failed'});
  const signature=await processExecution.run(toolchain.apksigner,['verify','--verbose',apk],{cwd:stage,env});
  if(!signature.ok)return Object.freeze({ok:false,error:'APK signature verification failed'});
  const bytes=await readFile(apk);
  if(bytes.length<4||bytes[0]!==0x50||bytes[1]!==0x4b)return Object.freeze({ok:false,error:'APK ZIP header missing'});
  const integrity='sha256:'+createHash('sha256').update(bytes).digest('hex');
  return Object.freeze({ok:true,status:'package-proven',apkIntegrity:integrity,requiredEntries:Object.freeze([...requiredEntries]),missingEntries:Object.freeze([]),signed:true,aligned:true,hardware:false});
}

export async function androidLinker(ndkRoot,api) {
  const prebuiltRoot = path.join(ndkRoot, "toolchains", "llvm", "prebuilt");
  const entries = (await readdir(prebuiltRoot, { withFileTypes: true })).filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort();
  if (entries.length !== 1) throw new Error(`Expected one Android NDK prebuilt toolchain, received ${entries.length}.`);
  return path.join(prebuiltRoot, entries[0], "bin", `aarch64-linux-android${api}-clang`);
}
