import path from 'node:path';
import {readFile} from 'node:fs/promises';
import {contentIntegrity,assertInside} from '../../../../contracts.js';

// A deployment is an explicit action, independent of artifact cache hits.
export async function deployAndroid(build, receipt, serial) {
  const target = receipt.targets.find(t=>t.target==='android')??receipt.targets.find(t=>t.target==='android-xr'&&t.packageValidation?.nativeProof?.openxr);
  const proof = target?.packageValidation;
  if (target?.status!=='succeeded'|| !proof?.signed || !proof.aligned) throw Error('A verified Android package is required');
  const apk=assertInside(target.destination,path.join(target.destination,proof.apk),'Verified APK');
  if(contentIntegrity(await readFile(apk))!==proof.apkIntegrity)throw Error('APK changed since verification');
  const {adb}=build.services.toolchainDiscovery.inspectAndroidApp({native:proof.player==='native'});
  if(!adb)throw Error('Install Android platform-tools to deploy');
  async function run(...args) {
    const result=await build.services.processExecution.run(adb,args,{cwd:build.stateRoot,timeoutMs:120000});
    if(!result.ok)throw Error(result.error||result.stderr||result.stdout);
    return result.stdout.trim();
  }
  const devices=(await run('devices')).split(/\r?\n/).map(line=>line.match(/^(\S+)\s+device$/)?.[1]).filter(Boolean);
  const selected=serial || (devices.length===1 && devices[0]);
  if(!selected || !devices.includes(selected))throw Error('Select one authorized Android device using --device SERIAL');
  const device=(...args)=>run('-s',selected,...args);
  const install=await device('install','-r',apk);
  if(!/\bSuccess\b/.test(install))throw Error('ADB install failed: '+install);
  const launch=await device('shell','am','start','-W','-n',proof.component);
  if(!/Status: ok/.test(launch))throw Error('Android launch failed: '+launch);
  const pid=await device('shell','pidof',proof.applicationId);
  if(!/^\d+$/.test(pid))throw Error('Player exited before inspection');
  const logs=await device('logcat','-d','--pid='+pid,'-t','80','NexusPlayer:I','NexusNative:I','AndroidRuntime:E','*:S');
  return {device:selected,install,launch,pid,logs,gameplayVerified:false};
}
