import {spawnSync} from 'node:child_process';
import {existsSync, realpathSync} from 'node:fs';
import path from 'node:path';
import {nativeAndroid} from '../toolchain-source-kit/android-release.js';
import {homedir} from 'node:os';
import {inspectAndroidToolchain} from './android-profile.js';

// Gradle and the SDK must see the same JDK as discovery. Never change the caller's environment.
export function androidEnvironment(profile, env = process.env) {
  const dirs = Object.values(profile.tools).filter(tool => tool.path).map(tool => path.dirname(tool.path));
  return {
    PATH: [...new Set([...dirs, env.PATH])].join(path.delimiter),
    JAVA_HOME: profile.javaHome,
    ANDROID_SDK_ROOT: profile.sdkRoot,
    ANDROID_HOME: profile.sdkRoot
  };
}

export function inspectAndroidApp(config = {}) {
  const env = config.env ?? process.env;
  const state = config.stateRoot ?? env.NEXUSENGINE_HOME ?? path.join(homedir(), '.nexusengine');
  const base = path.join(state,'toolchains','android');
  const sdkRoots = ['/opt/homebrew/share/android-commandlinetools','/usr/local/share/android-commandlinetools',
    '/usr/lib/android-sdk',env.LOCALAPPDATA && path.join(env.LOCALAPPDATA,'Android','Sdk')];
  const byPath = (env.PATH ?? '').split(path.delimiter).filter(p => path.isAbsolute(p));
  const tools = {};
  const preferred = [path.join(base,'jdk','Contents','Home'),path.join(base,'jdk'),env.JAVA_HOME,
    '/opt/homebrew/opt/openjdk/libexec/openjdk.jdk/Contents/Home',
    '/usr/local/opt/openjdk/libexec/openjdk.jdk/Contents/Home',
    '/Applications/Android Studio.app/Contents/jbr/Contents/Home','/opt/android-studio/jbr'];
  let javaHome;
  function locate(command, dirs, accepts) {
    for (const dir of new Set(dirs.filter(Boolean))) {
      const bin = path.join(dir,command);
      if (!existsSync(bin)) continue;
      const probe = spawnSync(bin,['--version'],{encoding:'utf8',timeout:15000,
        env:{...env,...(javaHome && {JAVA_HOME:javaHome}),PATH:dir+path.delimiter+env.PATH}});
      const out = (probe.stdout || probe.stderr || '').trim();
      const version = command === 'gradle' ? out.match(/^Gradle (\d[^\s]*)/m)?.[1] : out.split(/\r?\n/)[0];
      if (probe.status !== 0 || !version || !accepts(version)) continue;
      return {available:true,path:bin,version};
    }
    return {available:false};
  }
  const javaDirs = [...preferred.filter(Boolean).map(root => path.join(root,'bin')),...byPath];
  tools.javac = locate('javac',javaDirs,v => /^javac (1[789]|2[0-5])\./.test(v));
  if (tools.javac.path) javaHome = path.dirname(path.dirname(realpathSync(tools.javac.path)));
  tools.java = locate('java',javaHome?[path.join(javaHome,'bin')]:[],v => /\b(1[789]|2[0-5])\./.test(v));
  tools.gradle = locate('gradle',[path.join(base,'gradle','bin'),...byPath],v => {
    const [major,minor,patch] = v.split('.').map(Number);
    return major===9 && (minor>3 || minor===3 && patch>=1);
  });
  tools.node = locate('node',[path.join(base,'node','bin'),path.dirname(process.execPath),...byPath],v => {
    const [major,minor] = v.slice(1).split('.').map(Number);
    return major>=23 || major===22 && minor>=12 || major===20 && minor>=19;
  });
  tools.npm = locate('npm',[tools.node.path && path.dirname(tools.node.path),...byPath],v=>parseInt(v,10)>=9);
  const native = config.native === true;
  const variant = native ? 'native' : 'webview';
  const sdkOptions = {...config,variant, ...(native && {ndkVersion:nativeAndroid.ndk}),commands:Object.keys(tools),
    sdkRoots,buildTools:'36.0.0',compileSdk:35,androidGradlePlugin:'9.1.1',abi:native?nativeAndroid.abi:null,
    inspectCommand:command => tools[command]};
  let profile=inspectAndroidToolchain(sdkOptions);
  if(native){
    const sdkBin=profile.sdkRoot&&path.join(profile.sdkRoot,'cmake',nativeAndroid.cmake,'bin');
    for (const name of ['cmake','ninja'])tools[name]=locate(name,[sdkBin],()=>true);
    const managed=path.join(base,'rust',nativeAndroid.rust,'bin');
    const bins=[managed,...byPath,path.join(homedir(),'.rustup','toolchains','stable-'+(process.arch==='arm64'?'aarch64':'x86_64')+(process.platform==='darwin'?'-apple-darwin':'-unknown-linux-gnu'),'bin')];
    const rustDirs=bins.filter(dir=>existsSync(path.resolve(dir,'../lib/rustlib',nativeAndroid.target,'lib')));
    for(const name of ['rustc','cargo'])tools[name]=locate(name,rustDirs,v=>v.startsWith(name+' '));
    profile=inspectAndroidToolchain({...sdkOptions,commands:Object.keys(tools)});
  }
  const adb = profile.sdkRoot && path.join(profile.sdkRoot,'platform-tools','adb');
  const managedCli=path.join(base,'cli','bin','sdkmanager');
  return Object.freeze({...profile,variant,sdkManager:profile.sdkManager??(existsSync(managedCli)?managedCli:null),javaHome,androidGradlePlugin:'9.1.1',
    adb:[adb,path.join(base,'sdk','platform-tools','adb'),...byPath.map(d=>path.join(d,'adb'))].find(p=>p&&existsSync(p))??null});
}
