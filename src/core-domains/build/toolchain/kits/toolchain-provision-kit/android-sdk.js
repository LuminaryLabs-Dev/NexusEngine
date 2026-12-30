import { mkdir, readFile, realpath, rename, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';

// The Android SDK Manager is the approved package installer. We never accept
// license prompts implicitly or install into an arbitrary external SDK root.
export async function provisionAndroidSdk(config = {}, request = {}) {
  const root = config.stateRoot ?? config.processExecution?.allowedRoot;
  if (typeof root !== 'string' || !path.isAbsolute(root) || !config.processExecution)
    throw new TypeError('An absolute isolated Nexus build state root and process executor are required');
  const stateRoot = path.resolve(root);
  const allowedRoot = path.resolve(config.processExecution.allowedRoot);
  if (stateRoot !== allowedRoot && !stateRoot.startsWith(allowedRoot + path.sep))
    throw new RangeError('Android provisioning root escapes the isolated build state');
  const sdkRoot = path.join(stateRoot, 'toolchains', 'android', 'sdk');
  const native = request.variant === 'native';
  const web = request.variant === "webview";
  const ndkVersion = web ? undefined : request.ndkVersion;
  if (!web && (typeof ndkVersion !== 'string' || !/^\d+(?:\.\d+){2,3}$/.test(ndkVersion)))
    return Object.freeze({status:'blocked',requirements:[{code:'android-ndk-version-required'}]});
  const packages = [`platforms;android-${request.compileSdk ?? 35}`, `build-tools;${request.buildTools ?? '35.0.0'}`, ...(native?['platform-tools']:[]), ...(web ? ['platform-tools'] : [`ndk;${ndkVersion}`, 'cmake;3.22.1'])];
  if (!packages.every(item => item === 'platform-tools' || /^[a-z0-9.\-]+;[a-z0-9.\-]+$/i.test(item)))
    throw new TypeError('Invalid Android SDK package identifier');
  const inspect = config.inspectAndroid;
  if (typeof inspect !== 'function') throw new TypeError('Android inspection service is required');
  const checkInstalled = () => inspect({sdkRoot,ndkVersion,restrictRoots:true});
  const packageComplete = resolved => Boolean(resolved.androidJar && resolved.aapt2 && resolved.apksigner && resolved.zipalign && (web ? !request.deploy || resolved.adb : resolved.ndkRoot && resolved.ndkVersion === ndkVersion && (!native || (resolved.tools.cmake.available && resolved.tools.ninja.available && (!request.deploy||resolved.adb)))));
  const receiptPath = path.join(sdkRoot,native?'nexusengine-android-native.json':web?'nexusengine-android-app.json':'nexusengine-android-toolchain.json');
  try {
    const prior = JSON.parse(await readFile(receiptPath,'utf8'));
    const current = checkInstalled();
    if (prior.schema === 'nexusengine.android-sdk-receipt/1' &&
      JSON.stringify(prior.packages) === JSON.stringify(packages) &&
      prior.toolchainId === current.id && packageComplete(current))
      return Object.freeze({status:'cached',sdkRoot,toolchain:current,receipt:prior});
  } catch (error) { if (error.code !== 'ENOENT' && !(error instanceof SyntaxError)) throw error; }
  if (request.allowNetwork !== true) return Object.freeze({status:'approval-required',requirements:[{code:'android-network-approval-required',packages}]});
  if (!request.acceptedLicenses?.includes('android-sdk-license'))
    return Object.freeze({status:'license-approval-required',requirements:[{code:'android-license-approval-required',license:'android-sdk-license'}]});
  const manager = config.sdkManager;
  if (typeof manager !== 'string' || !path.isAbsolute(manager))
    return Object.freeze({status:'blocked',requirements:[{code:'android-commandline-tools-unavailable',message:'Provide a verified official sdkmanager installation before provisioning.'}]});
  // Reject symlinked managed components before an installer can write elsewhere.
  const canonicalState = await realpath(stateRoot);
  let current = canonicalState;
  for (const part of ['toolchains','android','sdk']) {
    current = path.join(current,part);
    await mkdir(current,{recursive:true});
    if (await realpath(current) !== current)
      throw new RangeError('Android SDK managed path resolves outside its expected directory');
  }
  const args = [`--sdk_root=${sdkRoot}`, '--install', ...packages];
  const result = await config.processExecution.run(manager,args,{
    cwd:stateRoot,
    timeoutMs:request.timeoutMs ?? 900000,
    ...((web||native) && {input:'y\n'}),
    env:{ANDROID_SDK_ROOT:sdkRoot,ANDROID_HOME:sdkRoot,...((web||native) && {JAVA_HOME:request.javaHome})}
  });
  if (!result.ok) return Object.freeze({status:'failed',requirements:[{code:'android-sdkmanager-failed',error:String(result.error ?? result.stderr).slice(0,4000)}]});
  const resolved = checkInstalled();
  if (!packageComplete(resolved)) return Object.freeze({status:'incomplete',requirements:resolved.requirements});
  const metadata = {schema:'nexusengine.android-sdk-receipt/1',packages,androidSdkRoot:sdkRoot,ndkVersion,
    toolchainId:resolved.id,installer:'sdkmanager',installVerification:'sdkmanager-managed-package-probes'};
  const integrity = createHash('sha256').update(JSON.stringify(metadata)).digest('hex');
  const receipt = Object.freeze({...metadata,id:`sha256:${integrity}`});
  const temporary = receiptPath + '.' + process.pid + '.tmp';
  await writeFile(temporary,JSON.stringify(receipt,null,2)+'\n',{flag:'wx'});
  await rename(temporary,receiptPath);
  return Object.freeze({status:'provisioned',sdkRoot,toolchain:resolved,receipt});
}
