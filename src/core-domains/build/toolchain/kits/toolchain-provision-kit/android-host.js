import {nativeAndroid,rustDistributions} from '../toolchain-source-kit/android-release.js';
import {mkdir, mkdtemp, realpath, rename, rm} from 'node:fs/promises';
import path from 'node:path';
import {provisionAndroidSdk} from './android-sdk.js';

// SHA-256 identities from Node SHASUMS, Temurin release assets, Gradle and the
// Android command-line tools distribution. Downloads are restricted to these hosts.
const pins = {
  'darwin-arm64': ['a1a54f46a750d2523d628d924aab61758a51c9dad3e0238beb14141be9615dd3','01ca390455216ca27bdddf8cfad51aaedb4f90e1e23aad9bfd9e90caaa2c5f1b','ad8b5eb52d4c3138caa7cc23533d6ac2fb2768276c4c2ccf903965e89a39bb9a'],
  'darwin-x64': ['f2879eb810e25993a0578e5d878930266fd2eafcffe9f2839b3d8db354d4879e','7484d5d4cdb02fc17a842ab86ddac2524a0365066659c46b2e258c64152379cd','68fff08b9029a454da85def3ecba2063853e59ec68895734ab64bee222d83bda'],
  'linux-x64': ['dbf5b8665dec15e59e6359a517fefb47b23fdb9152d8def975b9bca3dfc6d355','ea3b9bd464d6dd253e9a7accf59f7ccd2a36e4aa69640b7251e3370caef896a4','c71a5ad028f8cd0ed744b0876beb0007f93d082a7ba3e215685bb2b6420da9d3']
};
export function androidDistributions(platform = process.platform, arch = process.arch) {
  const host = platform+'-'+arch;
  if (!pins[host]) throw Error('Unsupported managed Android build host: '+host);
  const [node,jdk,cli] = pins[host];
  const java = (arch==='arm64'?'aarch64':'x64')+'_'+(platform==='darwin'?'mac':'linux');
  const sdk = platform==='linux'?'linux':arch==='arm64'?'mac_arm64':'mac_x86_64';
  return {
    node:['node-license',node,'https://nodejs.org/dist/v24.14.0/node-v24.14.0-'+host+'.tar.gz'],
    jdk:['temurin-license',jdk,'https://github.com/adoptium/temurin21-binaries/releases/download/jdk-21.0.10%2B7/OpenJDK21U-jdk_'+java+'_hotspot_21.0.10_7.tar.gz'],
    gradle:['apache-2.0','2ab2958f2a1e51120c326cad6f385153bb11ee93b3c216c5fccebfdfbb7ec6cb','https://services.gradle.org/distributions/gradle-9.4.1-bin.zip'],
    cli:['android-sdk-license',cli,'https://dl.google.com/android/repository/commandlinetools-'+sdk+'-17093898_latest.zip']
  };
}

export async function provisionAndroidApp({processExecution,cache,provision,inspect}, request = {}) {
  let profile = inspect();
  const native=profile.variant==='native';
  const missingRust=native && (!profile.tools.rustc.available || !profile.tools.cargo.available);
  const missingSdk = (native && (!profile.ndkRoot || profile.ndkVersion!==nativeAndroid.ndk || !profile.tools.cmake.available || !profile.tools.ninja.available)) || !profile.androidJar || !profile.apksigner || !profile.aapt2 || !profile.zipalign || (request.deploy && !profile.adb);
  if (profile.status==='ready' && !missingSdk) return {status:'cached',toolchain:profile};
  const packages = androidDistributions();
  const {tools} = profile;
  const needed = [
    ...(!tools.java.available || !tools.javac.available ? ['jdk'] : []),
    ...(!tools.node.available || !tools.npm.available ? ['node'] : []),
    ...(!tools.gradle.available ? ['gradle'] : []),
    ...(missingSdk && !profile.sdkManager ? ['cli'] : [])
  ];
  const licenses = [...new Set([...(missingRust?['rust-license']:[]),...needed.map(key=>packages[key][0]),...(missingSdk?['android-sdk-license']:[])])];
  const pending = licenses.filter(id=>!request.acceptedLicenses?.includes(id));
  if (request.allowNetwork!==true || pending.length) return {
    status:request.allowNetwork?'license-approval-required':'approval-required',needed,licenses:pending,requirements:profile.requirements
  };
  const root = processExecution.allowedRoot;
  await mkdir(root,{recursive:true});
  let base = await realpath(root);
  for (const dir of ['toolchains','android']) {
    base=path.join(base,dir);
    await mkdir(base,{recursive:true});
    if(await realpath(base)!==base)throw Error('Unsafe Android cache path');
  }
  const dir = path.join(root,'toolchains','android');
  for (const name of needed) {
    const [license,hash,canonicalLocator] = packages[name];
    const integrity='sha256:'+hash;
    const stored = await provision({id:name+'@'+hash,integrity,canonicalLocator,license,resolutionStatus:'resolved'},request);
    if (!stored.path) return stored;
    await cache.get(integrity);
    const temp = await mkdtemp(path.join(dir,'.install-'));
    try {
      const zip=canonicalLocator.endsWith('.zip');
      const result=await processExecution.run(zip?'unzip':'tar',zip?['-q',stored.path]:['-xzf',stored.path,'--strip-components=1'],{cwd:temp});
      if(!result.ok) throw Error('Cannot unpack '+name+': '+(result.error||result.stderr));
      const entry=zip?path.join(temp,name==='gradle'?'gradle-9.4.1':'cmdline-tools'):temp;
      await rename(entry,path.join(dir,name));
    } finally { await rm(temp,{recursive:true,force:true}); }
  }
  if (missingRust) {
    const parent=path.join(base,'rust');
    await mkdir(parent,{recursive:true});
    if(await realpath(parent)!==parent)throw Error('Unsafe Rust installation path');
    const temp=await mkdtemp(path.join(parent,'.parts-'));
    try {
      const prefix=path.join(temp,'prefix');
      for (const dist of rustDistributions()) {
        const stored=await provision(dist,request);
        if(!stored.path)return stored;
        await cache.get(dist.integrity);
        const part=await mkdtemp(path.join(temp,'component-'));
        const unpack=await processExecution.run('tar',['-xJf',stored.path,'--strip-components=1'],{cwd:part});
        if(!unpack.ok)throw Error('Rust extraction failed: '+unpack.stderr);
        const install=await processExecution.run('sh',['install.sh','--disable-ldconfig','--prefix='+prefix],{cwd:part,timeoutMs:300000});
        if(!install.ok)throw Error('Rust component failed: '+install.stderr);
      }
      await rename(prefix,path.join(parent,nativeAndroid.rust));
    } finally {await rm(temp,{recursive:true,force:true});}
  }
  profile=inspect();
  if (missingSdk) {
    const result=await provisionAndroidSdk({stateRoot:root,processExecution,
      sdkManager:profile.sdkManager || path.join(dir,'cli','bin','sdkmanager'),inspectAndroid:inspect},
      {...request,variant:native?'native':'webview',ndkVersion:native?nativeAndroid.ndk:undefined,compileSdk:profile.compileSdk,buildTools:profile.buildTools,javaHome:profile.javaHome});
    if (!['cached','provisioned'].includes(result.status)) return result;
    profile=inspect();
  }
  return {status:profile.status==='ready'?'provisioned':'incomplete',toolchain:profile,requirements:profile.requirements};
}
