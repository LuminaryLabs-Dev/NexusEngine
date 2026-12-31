import path from 'node:path';
import {mkdir,mkdtemp,writeFile,readFile,readdir,lstat,copyFile,rm} from 'node:fs/promises';
import {assertInside,assertOutside,contentIntegrity,stableJson} from '../../../../contracts.js';
import {binding,browserBindings,defineBuildTargetProvider} from '../../../kits/target-registry-kit/services.js';
import {normalizeAndroidApplication,validateAndroidApk} from '../../../android-package.js';
import {webPlan} from '../../../web-target-helpers.js';
import {androidEnvironment} from '../../../../toolchain/kits/toolchain-discovery-kit/android-host.js';
import {nativePlayer,compileApplication,nativeBindings,developmentBindings,compilePlayer,lowerProject} from './native.js';
import {androidPlayerFiles} from './host.js';

export function androidApplication(project, settings={}) {
  const files = new Map(project.files.map(file=>[file.path,file.bytes]));
  const pkg = JSON.parse(files.get('package.json')?.toString() || '{}');
  const html = files.get('index.html')?.toString() ?? '';
  const title = html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1]?.trim();
  const name = pkg.name || title || path.basename(project.root);
  const slug = name.toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,60);
  const app = normalizeAndroidApplication({
    applicationId:'dev.nexusengine.game.app'+(slug||contentIntegrity(name).slice(7,17)),
    label:title || name,versionName:pkg.version ?? '1.0',versionCode:1,...settings
  });
  return {app, buildScript:pkg.scripts?.build ?? null,hasHtml:!!html,lock:files.has('package-lock.json')};
}

async function copyFiles(root,files) {
  for (const [name,bytes] of files) {
    const file=assertInside(root,path.join(root,name),'Android build input');
    await mkdir(path.dirname(file),{recursive:true});
    await writeFile(file,bytes,{flag:'wx'});
  }
}

// The web compiler is allowed to emit files only. Never follow a build-output
// symlink into the build machine or include the dependency tree in the APK.
async function siteFiles(root, dir='') {
  const result=[];
  const current=path.join(root,dir);
  if (!(await lstat(current)).isDirectory()) throw Error('Expected web output directory');
  for (const item of await readdir(current,{withFileTypes:true})) {
    const relative=path.posix.join(dir,item.name);
    if (item.isDirectory() && item.name!=='node_modules') result.push(...await siteFiles(root,relative));
    else if (item.isFile()) result.push(relative);
    else throw Error('Unsupported web output: '+relative);
  }
  return result.sort();
}

export function createAndroidTargetProvider(config={}) {
  const {toolchainDiscovery,processExecution,webModuleLinker} = config;
  const compatible=[...browserBindings.filter(b=>b.capability!=='xr:session'),
    binding('network:fetch','packaged-assets',['runtime:browser']),binding('runtime:webview','Android WebView',['runtime:browser'],true)];
  return defineBuildTargetProvider({
    id:'android',label:'Android offline',
    environments:['android','rust','node-build','browser'],
    bindings:nativeBindings,
    bindingsForProfile:profile=>profile==='compatible'?compatible:profile==='development'?developmentBindings:nativeBindings,
    capabilities:['apk','offline','gles3','touch','storage','workers','aaudio','webview-compatible'],
    plan(context) {
      let {app,buildScript,hasHtml,lock}=androidApplication(context.projectSource,config.androidApp);
      const native=context.request.profile!=='compatible';
      const compiled=native&&context.request.profile!=='development';
      const tools=toolchainDiscovery.inspectAndroidApp({native});
      const requirements=[...tools.requirements];
      const quality=context.request.options.androidQuality ?? 'auto';
      const supported=hasHtml && !context.bundle;
      const compiler=supported ? buildScript ? 'npm' : 'static' : 'linker';
      const link=compiler==='linker' ? webPlan(context,'android',webModuleLinker) : null;
      if(link) requirements.push(...link.errors);
      if(compiler==='npm' && !lock)requirements.push({code:'android-lockfile-required'});
      if(app.compileSdk!==tools.compileSdk)requirements.push({code:'android-compile-sdk-mismatch'});
      const xrSurface=!!config.xrSurface;
      if(xrSurface){
        if(!native)requirements.push({code:'xr-requires-native-player'});
        const packaging=context.deviceProfiles?.packaging;
        if(packaging&&((packaging.format&&packaging.format!=='apk')||app.minSdk<packaging.minSdk))requirements.push({code:'device-packaging-incompatible'});
        if(!config.androidApp?.applicationId)app=normalizeAndroidApplication({...app,applicationId:app.applicationId+'.xr'});
        if(packaging?.supportedDevices)app=normalizeAndroidApplication({...app,supportedDevices:packaging.supportedDevices});
      }
      const host=contentIntegrity(stableJson(native?nativePlayer(app,tools,quality,xrSurface,compiled):androidPlayerFiles(app,tools,quality)));
      return {status:requirements.length?'blocked':'ready',requirements,compiler,entry:link?.entry??'index.html',
        androidApp:app,quality,host,...(xrSurface&&{xrSurface:true}),player:native?'native':'webview',runtime:compiled?'rust':native?'quickjs-ng':'webview',androidToolchain:tools,buildScript:compiler==='npm'?buildScript:null};
    },
    async execute(context) {
      const {targetPlan:target,projectSource,request,signal}=context;
      const native=context.request.profile!=='compatible';
      const compiled=native&&context.request.profile!=='development';
      const tools=toolchainDiscovery.inspectAndroidApp({native});
      if (tools.status!=='ready'||tools.id!==target.androidToolchain.id) throw Error('Android toolchain changed after planning');
      const network=request.options.allowNetwork===true;
      const env=androidEnvironment(tools);
      const root=assertOutside(projectSource.root,path.join(config.stateRoot,'android-work'),'Android workspace');
      await mkdir(root,{recursive:true});
      const work=await mkdtemp(path.join(root,'player-'));
      const project=path.join(work,'project'),app=path.join(work,'android');
      const folder=native?'player':'site';
      const site=path.join(app,'src/main/assets',folder);
      async function run(command,args,cwd,extra={}) {
        const result=await processExecution.run(command,args,{cwd,env:{...env,...extra},signal,timeoutMs:900000,maxOutputBytes:8*1024*1024});
        if(!result.ok)throw Error([path.basename(command),args[0],result.error,result.stdout?.slice(-5200),result.stderr?.slice(-3500)].filter(Boolean).join(' '));
      }
      try {
        await mkdir(site,{recursive:true});
        const files=native?nativePlayer(target.androidApp,tools,target.quality,!!target.xrSurface,compiled):androidPlayerFiles(target.androidApp,tools,target.quality);
        if(contentIntegrity(stableJson(files))!==target.host)throw Error('Android host changed after planning');
        await copyFiles(app,Object.entries(native?files.gradle:files));
        let bundleRecords = [], packages = [];
        if (target.compiler==='linker') {
          const closure=await webModuleLinker.link({...context,stage:site,entry:target.entry},{mode:'static'});
          bundleRecords=closure.sourceRecords;
        } else if(target.compiler==='npm') {
          const compiled=await webModuleLinker.compileProject(context,{root:project,npm:tools.tools.npm.path,env,network});
          const {dist}=compiled;
          packages=compiled.packages;
          for(const name of await siteFiles(dist)) {
            const dest=path.join(site,name);
            await mkdir(path.dirname(dest),{recursive:true});
            await copyFile(path.join(dist,name),dest);
          }
        } else {
          const safe=projectSource.files.filter(f=>!f.path.split('/').some(p=>p.startsWith('.')) &&
            !/^(package(-lock)?\.json|node_modules\/)/.test(f.path) &&
            !/\.(?:keystore|jks|pem|p12|key|pfx)$/i.test(f.path));
          await copyFiles(site,safe.map(f=>[f.path,f.bytes]));
        }
        const assets=await siteFiles(site);
        if(!assets.includes('index.html')) throw Error('Web build did not emit index.html');
        const html=await readFile(path.join(site,'index.html'),'utf8');
        if(/<(script|link|img|audio|video)\b[^>]*\b(?:src|href)\s*=\s*["'](?:https?:)?\/\//i.test(html))
          throw Error('External asset referenced by offline HTML');
        let nativeProof;
        if(compiled){
          const result=await compileApplication({config,tools,work,app,site,cpp:files.cpp,abi:files.abi,run,network,assets,html});
          bundleRecords.push(...result.records);
          nativeProof=result.proof;
        }else if(native){
          // Explicit development profile only. A failed Rust build never retries here.
          const lowered=await lowerProject(site,assets,html,files.player,files.cpp);
          const modules=[...Object.keys(lowered.translations),lowered.entry,...Object.keys(files.player)];
          const {record,library,identity,bytecode,xr}=await compilePlayer({config,tools,work,app,site,cpp:files.cpp,run,network,modules});
          bundleRecords.push(record,...(xr?[xr]:[]));
          nativeProof={...lowered,library,identity,bytecode,...(xr&&{openxr:'tracked-canvas'})};
        }
        const hashes={};
        for(const name of nativeProof?.bytecode?.modules??[]){
          const file='bytecode/'+name+'.qbc';
          hashes['assets/'+file]=contentIntegrity(await readFile(path.join(site,'..',file)));
        }
        for(const name of await siteFiles(site)) hashes['assets/'+folder+'/'+name]=contentIntegrity(await readFile(path.join(site,name)));
        await run(tools.tools.gradle.path,['--no-daemon','--console=plain',...(network?[]:['--offline']),'assembleDebug'],app);
        const entry='package/'+target.androidApp.applicationId+'-debug.apk';
        const apk=path.join(context.stage,entry);
        await mkdir(path.dirname(apk),{recursive:true});
        const output=path.join(app,'build/outputs/apk/debug');
        const apks=(await readdir(output)).filter(name=>name.endsWith('.apk'));
        if(apks.length!==1)throw Error('Expected one Android debug APK');
        await copyFile(path.join(output,apks[0]),apk);
        const requiredEntries=['AndroidManifest.xml','classes.dex',...(native?[nativeProof.library]:[]),...(target.xrSurface?['lib/arm64-v8a/libopenxr_loader.so']:[]),...Object.keys(hashes)];
        const verification=await validateAndroidApk({processExecution,apk,stage:context.stage,toolchain:tools,requiredEntries,env,compiled});
        if(!verification.ok)throw Error(verification.error+': '+(verification.missingEntries??[]).slice(0,6));
        const packageValidation={...verification,packages,player:target.player,...(native&&{nativeProof}),apk:entry,hardware:false,applicationId:target.androidApp.applicationId,
          component:target.androidApp.applicationId+'/dev.nexusengine.player.MainActivity',assets:hashes};
        await writeFile(path.join(context.stage,'nexusengine-android-package.json'),stableJson(packageValidation)+'\n');
        return {ok:true,status:'built',executionMode:compiled?'native':'javascript',entry,proof:'package-proven',packageValidation,
          toolchain:tools,sourceRecords:bundleRecords,remoteRuntimeDependencies:[]};
      } finally {
        await rm(work,{recursive:true,force:true});
      }
    }
  });
}
export default createAndroidTargetProvider;
