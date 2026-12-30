import { readFileSync, readdirSync, realpathSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';

// Build-time only. One profile feeds both android and android-xr targets.
export const ANDROID_BASELINE = Object.freeze({
  api: 29, compileSdk: 35, buildTools: '35.0.0', androidGradlePlugin: '8.7.3', abi: 'arm64-v8a'
});

const versionOf = (root) => {
  try {
    const source = readFileSync(path.join(root, 'source.properties'), 'utf8');
    return source.match(/^Pkg\.Revision\s*=\s*(.+)$/m)?.[1]?.trim() ?? null;
  } catch { return null; }
};
const existingFile = (file) => {
  try { return statSync(file).isFile() ? realpathSync(file) : null; } catch { return null; }
};
const existingDir = (dir) => {
  try { return statSync(dir).isDirectory() ? realpathSync(dir) : null; } catch { return null; }
};
function first(paths, kind = existingFile) {
  for (const value of paths) {
    if (typeof value !== 'string' || !value.trim()) continue;
    const result = kind(path.resolve(value));
    if (result) return result;
  }
  return null;
}
function findNdk(sdkRoot, options) {
  const explicit = first([options.ndkRoot, options.restrictRoots ? null : options.env.ANDROID_NDK_HOME], existingDir);
  if (explicit && versionOf(explicit) && (options.variant!=='native'||versionOf(explicit)===options.ndkVersion)) return explicit;
  if (!sdkRoot) return null;
  const ndkBase = path.join(sdkRoot, 'ndk');
  let versions = [];
  try { versions = readdirSync(ndkBase).sort().reverse(); } catch { /* absent */ }
  for (const version of versions) {
    if (options.ndkVersion && version !== options.ndkVersion) continue;
    const candidate = first([path.join(ndkBase, version)], existingDir);
    if (candidate && versionOf(candidate)) return candidate;
  }
  return null;
}
function executable(root, parts) {
  if (!root) return null;
  const file = path.join(root, ...parts);
  return first(process.platform === 'win32' ? [file + '.exe', file + '.bat', file] : [file]);
}
function inspectSdk(root, options) {
  const ndkRoot = options.variant === 'webview' ? null : findNdk(root, options);
  const sdkManager = first([
    executable(root, ['cmdline-tools', 'latest', 'bin', 'sdkmanager']),
    executable(root, ['cmdline-tools', 'bin', 'sdkmanager']),
    executable(root, ['tools', 'bin', 'sdkmanager'])
  ]);
  return {
    sdkRoot: root,
    ndkRoot,
    ndkVersion: ndkRoot ? versionOf(ndkRoot) : null,
    sdkManager,
    androidJar: executable(root, ['platforms', `android-${options.compileSdk}`, 'android.jar']),
    aapt2: executable(root, ['build-tools', options.buildTools, 'aapt2']),
    apksigner: executable(root, ['build-tools', options.buildTools, 'apksigner']),
    zipalign: executable(root, ['build-tools', options.buildTools, 'zipalign'])
  };
}
const hasCommand = value => value?.available === true;

export function inspectAndroidToolchain(config = {}) {
  const env = config.env ?? process.env;
  const stateRoot = path.resolve(config.stateRoot ?? env.NEXUSENGINE_HOME ?? path.join(homedir(), '.nexusengine'));
  const web = config.variant === 'webview';
  const sdkConfig = { ...ANDROID_BASELINE, ...config, env };
  const candidates = config.restrictRoots ? [config.sdkRoot] : [config.sdkRoot, env.ANDROID_SDK_ROOT, env.ANDROID_HOME,
    path.join(stateRoot, 'toolchains', 'android', 'sdk'),
    path.join(homedir(), 'Android', 'Sdk'), path.join(homedir(), 'Library', 'Android', 'sdk'), ...(config.sdkRoots ?? [])];
  const snapshots = [...new Set(candidates.filter(Boolean))].map(root => existingDir(path.resolve(root))).filter(Boolean).map(root => inspectSdk(root, sdkConfig));
  // Prefer a complete SDK; do not choose an empty managed directory over a working installation.
  const score = snapshot => (config.ndkVersion && snapshot.ndkVersion===config.ndkVersion ? 8 : 0) +
    Number(config.variant==='native' && !!executable(snapshot.sdkRoot,['cmake','3.22.1','bin','cmake'])) + Number(Boolean(snapshot.androidJar)) + Number(Boolean(snapshot.aapt2)) + Number(!web && Boolean(snapshot.ndkRoot)) + Number(Boolean(snapshot.apksigner)) + Number(Boolean(snapshot.zipalign));
  const selected = snapshots.sort((a, b) => score(b) - score(a))[0] ?? inspectSdk(null, sdkConfig);
  const inspect = typeof config.inspectCommand === 'function' ? config.inspectCommand : () => ({available: false});
  const commands = config.commands ?? ['java', 'javac', 'gradle', 'cmake', 'ninja', 'cargo', 'rustc'];
  const tools = Object.fromEntries(commands.map(command => [command, inspect(command)]));
  const requirements = [];
  if (!selected.sdkRoot) requirements.push({code:'android-sdk-missing'});
  if (!selected.androidJar) requirements.push({code:'android-platform-missing',package:`platforms;android-${sdkConfig.compileSdk}`});
  if (!selected.aapt2 || !selected.apksigner || !selected.zipalign) requirements.push({code:'android-build-tools-missing',package:`build-tools;${sdkConfig.buildTools}`});
  if (!web && !selected.ndkRoot) requirements.push({code:'android-ndk-missing',package:sdkConfig.ndkVersion?`ndk;${sdkConfig.ndkVersion}`:null});
  if (!web && sdkConfig.ndkVersion && selected.ndkVersion !== sdkConfig.ndkVersion) requirements.push({code:'android-ndk-version-mismatch',expected:sdkConfig.ndkVersion,actual:selected.ndkVersion});
  for (const command of commands) if (!hasCommand(tools[command])) requirements.push({code:'android-command-missing',command});
  const identity = createHash('sha256').update(JSON.stringify({platform:process.platform,arch:process.arch,compileSdk:sdkConfig.compileSdk,buildTools:sdkConfig.buildTools,ndkVersion:selected.ndkVersion,sdkRoot:selected.sdkRoot,ndkRoot:selected.ndkRoot,commands:Object.entries(tools).map(([k,v])=>[k,v.available,v.version,...(web||config.variant==='native'?[v.path]:[])])})).digest('hex');
  return Object.freeze({schema:'nexusengine.android-toolchain/1',id:`sha256:${identity}`,status:requirements.length?'blocked':'ready',
    platform:process.platform,arch:process.arch,androidApi:sdkConfig.api,compileSdk:sdkConfig.compileSdk,buildTools:sdkConfig.buildTools,abi:sdkConfig.abi,
    sdkRoot:selected.sdkRoot,ndkRoot:selected.ndkRoot,ndkVersion:selected.ndkVersion,
    sdkManager:selected.sdkManager ?? snapshots.find(s=>s.sdkManager)?.sdkManager ?? null,androidJar:selected.androidJar,aapt2:selected.aapt2,zipalign:selected.zipalign,apksigner:selected.apksigner,
    tools,requirements:Object.freeze(requirements)});
}
