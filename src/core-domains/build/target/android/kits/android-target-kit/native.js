import {androidLinker} from '../../../android-package.js';
import {readFileSync} from 'node:fs';
import {copyFile,mkdir,writeFile,readFile,rm,rename} from 'node:fs/promises';
import path from 'node:path';
import {contentIntegrity,stableJson,assertInside} from '../../../../contracts.js';
import {lowerPlatformGlobals} from '../../../../analysis/kits/effect-analysis-kit/services.js';
import {specializeBuffers} from '../../../../analysis/kits/javascript-ast-kit/buffers.js';
import {specializeArithmetic} from '../../../../analysis/kits/javascript-ast-kit/functions.js';
import {bytecodeSource,precompileModules} from '../../../../compile/kits/javascript-fallback-kit/services.js';
import {nativeAndroid} from '../../../../toolchain/kits/toolchain-source-kit/android-release.js';
import {binding} from '../../../kits/target-registry-kit/services.js';
import {androidPlayerFiles} from './host.js';
import * as runtime from '../../../../../../../kits/runtime/android/runtime.js';
import * as storage from '../../../../../../../kits/runtime/android/persistence.js';
import * as nexusGL from '../../../../../../../kits/render/graphics-language-kit/android/nexusgl.js';
import * as render from '../../../../../../../kits/render/graphics-language-kit/android/graphics.js';
import * as jobs from '../../../../../../../kits/compute/android/jobs.js';
import * as audio from '../../../../../../../kits/presentation/android/audio.js';
import * as panels from '../../../../../../../kits/presentation/android/ui.js';
import * as layout from '../../../../../../../kits/presentation/android/layout.js';
import * as input from '../../../../../../../kits/interaction/android/input.js';

const providers=[runtime,nexusGL,storage,render,panels,layout,jobs,audio,input];
const globals=Object.assign({},...providers.map(domain=>domain.globals));
function androidBindings(runtime,provider){
 const dependencies=[runtime];
 return [
  binding(runtime,provider,[],true),
  binding('graphics:draw','OpenGL ES 3',dependencies,true),
  binding('browser:document','Presentation',dependencies),
  binding('browser:window','Runtime',dependencies),
  binding('browser:navigator','Interaction',dependencies),
  binding('browser:storage','Persistence',dependencies),
  binding('audio:playback','AAudio',dependencies),
  binding('network:fetch','Android packaged assets',dependencies)
 ];
}
export const nativeBindings=androidBindings('runtime:rust','Rust');
export const developmentBindings=androidBindings('runtime:quickjs-ng','QuickJS-NG');
const files={
  'player.cpp':'native/', 'activity.inc':'native/', 'CMakeLists.txt':'native/', 'MainActivity.java':'native/',
  'target.inc':'render/graphics-language-kit/', 'render.inc':'render/graphics-language-kit/', 'Raster.java':'render/graphics-language-kit/',
  'compute.inc':'compute/', 'audio.inc':'presentation/', 'Panels.java':'presentation/',
  'Touch.java':'interaction/', 'Storage.java':'runtime/'
};
function source(name){
  const dir=files[name];
  return readFileSync(new URL((dir==='native/'?dir:'../../../../../../../kits/'+dir+'android/')+name,import.meta.url),'utf8');
}
function bootstrap(quality,worker=false){
  const domains=worker?[runtime,nexusGL,jobs]:providers;
  const names=Object.assign({},...domains.map(d=>d.globals));
  if(worker)delete names.window;
  return [
    'globalThis.__nxIntrinsics=Object.freeze({...Object.fromEntries(Object.getOwnPropertyNames(Math).map(k=>[k,Math[k]])),integer:Number.isInteger,u8:Uint8Array,entries:Array.prototype.entries});',
    'globalThis.__nx={quality:'+JSON.stringify(quality)+',main:'+!worker+
      (worker?',resolution:[1,1,1]':',resolution:JSON.parse(nxPlatform("surface","")),budget:nxPlatform("budget","")')+'};',
    ...(worker?[]:[`Object.assign(__nx,{
        audioPorts:Object.fromEntries(['start','stop','level','pitch','res','open'].map(k=>[k,(...args)=>nxAudio(k,...(k==='open'?[0]:args))])),
        gpu:Object.fromEntries(${JSON.stringify(render.graphicsCommands)}.map(k=>[k,(...args)=>nxGraphics(k,...args)])),
        submit:(a,n)=>nxGraphics('submit',a,n),
        upload:(i,w,h,b)=>nxPlatform('pixels/'+i+'/'+w+'/'+h,b),
        raster:d=>nxPlatform('raster',d,true),display:id=>nxPlatform('bitmap',String(id)),
        layout:nxRead('layout.json'),confirm:()=>false,presentPanels:d=>nxPlatform('panels',d),persist:d=>nxPlatform('storage',d)});`]),
    '__nx.connectGraphics=('+nexusGL.connectGraphics.toString()+');',
    ...domains.map(d=>'('+d.install.toString()+')(__nx);'),
    'for(const [key,property] of Object.entries('+JSON.stringify(names)+')){',
    ' if(__nx[property]!==undefined){__nx.app[key]=__nx[property];globalThis[key]=__nx[property];}',
    '}'
  ].join('\n');
}
export function nativePlayer(app,tools,quality,xr=false,compiled=false){
  const gradle=androidPlayerFiles(app,tools,quality,source('MainActivity.java').replace('__XR_SURFACE__',String(xr))
    .replace('    // __DEVELOPMENT_COMMANDS__',compiled?'':readFileSync(new URL('./native/development.inc',import.meta.url),'utf8')),xr);
  const cpp=compiled?{'application.cpp':readFileSync(new URL('./native/application.cpp',import.meta.url),'utf8')}:nexusGL.nativeSources();
  for (const name of Object.keys(files)) {
    if(compiled&&!name.endsWith('.java')&&!['CMakeLists.txt','target.inc','activity.inc','audio.inc'].includes(name))continue;
    if(name==='MainActivity.java')continue; // Already configured by androidPlayerFiles.
    if(name.endsWith('.java'))gradle['src/main/java/dev/nexusengine/player/'+name]=source(name);
    else cpp[name]=source(name);
  }
  if(xr){
    for(const [kit,names] of Object.entries({
      runtime:['surface.inc','nexus_openxr_runtime.c','nexus_openxr_host.h'],
      render:['nexus_openxr_render.c'],input:['nexus_openxr_input.c']
    }))for(const name of names)
        cpp[name]=readFileSync(new URL('../../../openxr/kits/openxr-'+kit+'-kit/native/'+name,import.meta.url),'utf8');
  }
  if(compiled){
    const {['nexus.inc']:legacy,...graphics}=nexusGL.nativeSources();
    return {gradle,cpp:{...cpp,...graphics},abi:androidApplicationAbi(quality)};
  }
  const player={'host.js':bootstrap(quality),'worker.js':bootstrap(quality,true)};
  const compiler=contentIntegrity([panels.compile,lowerPlatformGlobals,specializeArithmetic,specializeBuffers,jobs.nativeCalculations,bytecodeSource,precompileModules,compilePlayer,lowerProject,nexusGL.linkFactory,render.replacesArtifact].join('\n'));
  return {gradle,cpp,player,compiler};
}

// Process only isolated compiler output. Reject unsupported entrypoints instead
// of shipping an APK that loads remote pages or silently changing its host.
export async function lowerProject(root,assets,html,player,cpp){
  const kernels=cpp?jobs.nativeCalculations():null;
  const scripts=[...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
    .filter(([,attrs])=>!/\btype\s*=/.test(attrs)||/["'](?:module|text\/javascript)["']/.test(attrs));
  if(!scripts.length)throw Error('Native Android needs an executable module entry');
  const entries=[];
  for(const [,attrs,body] of scripts){
    const src=attrs.match(/\bsrc\s*=\s*["']([^"']+)["']/i)?.[1];
    if(!src&&!body.trim())continue;
    const name=src?path.posix.normalize(decodeURIComponent(src.split(/[?#]/)[0]).replace(/^\/+/,''))
      :'inline-'+entries.length+'.mjs';
    if(src&&!assets.includes(name))throw Error('Unavailable Android module '+name);
    if(!src){await writeFile(path.join(root,name),body,{flag:'wx'});assets.push(name)}
    entries.push(name);
  }
  if(!entries.length)throw Error('Empty Android entry');
  const css=[...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map(m=>m[1]);
  const translations={},artifacts=[];
  for(const name of assets){
    const file=assertInside(root,path.join(root,name),'Android resource');
    if(/\.css$/i.test(name))css.push(await readFile(file,'utf8'));
    if(render.replacesArtifact(name)){artifacts.push(file);continue}
    if(/\.(?:html?|css|map)$/i.test(name)){
      await rm(file);
      continue;
    }
    if(/\.wasm$/i.test(name))throw Error('No Android provider registered for '+name);
    if(!/\.m?js$/i.test(name))continue;
    const {code,uses}=lowerPlatformGlobals(await readFile(file,'utf8'),name,globals,[nexusGL.linkFactory],
      kernels?(source,ambient)=>specializeArithmetic(source,ambient,kernels.emit):undefined);
    translations[name]=uses;
    await writeFile(file,code);
  }
  const linked=Object.values(translations).some(uses=>uses['graphics:nexusgl-2']);
  if(artifacts.length&&!linked)throw Error('NexusGL software assets require a supported graphics ABI');
  for(const file of artifacts)await rm(file);
  const entry=entries.length===1?entries[0]:'android-entry.mjs';
  if(entries.length!==1)await writeFile(path.join(root,entry),entries.map(n=>'import '+JSON.stringify('./'+n)+';').join('\n'),{flag:'wx'});
  for(const [name,data] of Object.entries({...player,entry,'layout.json':JSON.stringify(panels.compile(html,css.join('\n')))}))
    await writeFile(path.join(root,name),data,{flag:'wx'});
  if(cpp)cpp['numeric.inc']=kernels.source();
  return {entry,translations,nativeKernels:kernels?.size()??0,bufferKernels:kernels?.bufferCount()??0};
}

export async function compilePlayer({config,tools,work,app,site,cpp,run,network,modules}){
  const record=config.toolchainSource.get('git:quickjs-ng@v0.15.0');
  const qjs=await config.javascriptFallback.materialize({
    allowNetwork:network,destination:path.join(config.stateRoot,'toolchains','quickjs-ng',record.exactVersion)
  });
  if(!['cached','provisioned'].includes(qjs.status))throw Error('QuickJS source unavailable: '+qjs.status);
  await copyFile(path.join(qjs.path,'LICENSE'),path.join(site,'QuickJS-LICENSE'));
  const bytecode=await precompileModules({work,site,quickjs:qjs.path,modules,run});
  return linkPlayer({config,tools,work,app,cpp,run,network,qjs,record,bytecode});
}

async function linkPlayer({config,tools,work,app,cpp,run,network,qjs,record,bytecode,archive}){
  const {abi,api}=nativeAndroid;
  const jni=path.join(app,'src/main/jniLibs',abi);
  await mkdir(jni,{recursive:true});
  const lib='libnexus_player.so';
  const xr=cpp['surface.inc']?config.openxrRuntime.sourceRecord:null;
  const key=contentIntegrity(stableJson({cpp,record,xr,tools:tools.id,abi,api})).slice(7);
  const loader='libopenxr_loader.so';
  const cache=path.join(config.stateRoot,'toolchains','player',key);
  const output=path.join(jni,lib);
  let bytes,loaderBytes;
  try{
    const digest=await readFile(path.join(cache,'digest'),'utf8');
    const saved=await readFile(path.join(cache,lib));
    if(xr)loaderBytes=await readFile(path.join(cache,loader));
    if(contentIntegrity(xr?Buffer.concat([saved,loaderBytes]):saved)===digest)bytes=saved;
  } catch(error){if(error.code!=='ENOENT')throw error}
  if(!bytes){
    const src=path.join(work,'src'),out=path.join(work,'obj');
    await mkdir(src);
    for(const [name,text] of Object.entries(cpp)){
      const file=assertInside(src,path.join(src,name),'Native player source');
      await mkdir(path.dirname(file),{recursive:true});
      await writeFile(file,text);
    }
    const defines=[];
    if(xr){
      const sdk=await config.toolchainProvision.materialize(xr,{
        allowNetwork:network,acceptedLicenses:['Apache-2.0'],
        destination:path.join(config.stateRoot,'toolchains','openxr',xr.exactVersion)});
      if(!['cached','provisioned'].includes(sdk.status))throw Error('OpenXR source unavailable: '+sdk.status);
      const headers=path.join(work,'headers');
      await config.openxrRuntime.prepareHeaders(sdk.path,headers);
      defines.push('-DOPENXR_SOURCE_ROOT='+sdk.path,'-DOPENXR_INCLUDE_ROOT='+headers);
    }
    const cmake=tools.tools.cmake.path;
    await run(cmake,['-S',src,'-B',out,'-G','Ninja','-DCMAKE_MAKE_PROGRAM='+tools.tools.ninja.path,
      '-DCMAKE_TOOLCHAIN_FILE='+path.join(tools.ndkRoot,'build/cmake/android.toolchain.cmake'),
      '-DANDROID_ABI='+abi,'-DANDROID_PLATFORM=android-'+api,'-DANDROID_STL=c++_static',
      '-DCMAKE_BUILD_TYPE=Release',archive?'-DNEXUS_APPLICATION='+archive:'-DQUICKJS_ROOT='+qjs.path,...defines],work);
    await run(cmake,['--build',out,'--target','nexus_player','--parallel','4'],work);
    bytes=await readFile(path.join(out,lib));
    await mkdir(cache,{recursive:true});
    if(xr)loaderBytes=await readFile(path.join(out,'xr-lib',loader));
    const digest=contentIntegrity(xr?Buffer.concat([bytes,loaderBytes]):bytes);
    for(const [name,data] of [[lib,bytes],...(xr?[[loader,loaderBytes]]:[]),['digest',digest]]){
      const temp=path.join(work,name);
      await writeFile(temp,data);
      await rename(temp,path.join(cache,name));
    }
  }
  if(archive&&(!bytes.includes(Buffer.from('nexus_application_start'))||bytes.includes(Buffer.from('JS_NewRuntime'))||
     bytes.includes(Buffer.from('JS_Eval'))))throw Error('Invalid Rust application library');
  await writeFile(output,bytes);
  if(xr)await writeFile(path.join(jni,loader),loaderBytes);
  return {record,bytecode,xr,library:'lib/'+abi+'/'+lib,identity:contentIntegrity(bytes)};
}

const baseDomains=[runtime.compiledRuntime,render.compiledGraphics,jobs.compiledJobs,storage.compiledStorage,panels.compiledPanels,layout.compiledLayout,audio.compiledAudio,input.compiledInput];
export function androidApplicationAbi(quality,graphics=true){
  const compiledDomains=graphics?[...baseDomains,nexusGL.compiledNexusGL]:baseDomains;
  const functions=Object.assign({},...compiledDomains.map(d=>d.functions));
  const globals=Object.assign({},...compiledDomains.map(d=>d.globals));
  const exports=[...new Set(Object.values(globals))].map(key=>'export const port_'+key+'=N.'+key+';');
  for(const key of Object.keys(globals))globals[key]='port_'+globals[key];
  const source=[
    'const androidQuality='+JSON.stringify(quality)+';',
    ...compiledDomains.map(d=>d.source),
    ...exports
  ].join('\n');
  const entries=Object.entries(functions);
  const entrypoints=readFileSync(new URL('./native/application.rs',import.meta.url),'utf8');
  const workerSource=readFileSync(new URL('../../../../../../../kits/compute/android/workers.rs',import.meta.url),'utf8');
  const provider=`
    ${workerSource}
    ${compiledDomains.map(d=>d.native??'').join('\n')}
    fn android_vector<const N:usize>(heap:&mut Heap,args:&[Value])->Result<[f64;N],Value>{
      let mut output=[0.;N];
      for (i,value) in output.iter_mut().enumerate(){*value=to_number(heap,argument(args,i))?;}
      Ok(output)
    }
    ${entries.map(([name,body])=>`fn ${name}(heap:&mut Heap,environment:Handle,this:Value,args:&[Value])->Result<Value,Value>{${body}}`).join('\n')}
    pub fn android_install(heap:&mut Heap,globals:Handle)->Result<(),Value>{
      ${entries.map(([name],i)=>`{
        let v=function(heap,globals,${name},"${name}",0)?;
        heap.declare(globals,${0x110000+i},false).map_err(fault)?;
        heap.initialize(globals,${0x110000+i},v).map_err(fault)?;
      }`).join('\n')}
      Ok(())
    }`;
  return {functions:Object.keys(functions),globals,source,provider,entrypoints,
    install:'nexus_standard::android_install(&mut heap,globals)?;',retainSource:false};
}

export async function compileApplication({config,tools,work,app,site,cpp,run,network,assets,html,abi}){
  const sources=new Map(),workers=[],entries=[];
  const remove=[],styles=[];
  for(const [,attrs,body] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)){
    if(/\btype\s*=/.test(attrs)&&!/["'](?:module|text\/javascript)["']/.test(attrs))continue;
    const src=attrs.match(/\bsrc\s*=\s*["']([^"']+)["']/i)?.[1];
    if(!src&&!body.trim())continue;
    if(src){
      const name=path.posix.normalize(decodeURIComponent(src.split(/[?#]/)[0]).replace(/^\/+/,''));
      if(!assets.includes(name))throw Error('Unavailable Android module '+name);
      entries.push(name);
    }else{
      const name='nexus-inline-'+entries.length+'.mjs';
      if(assets.includes(name))throw Error('Reserved Android module '+name);
      sources.set(name,body);entries.push(name);
    }
  }
  if(!entries.length)throw Error('Native Android needs an executable module entry');
  for(const name of assets){
    const file=assertInside(site,path.join(site,name),'Android resource');
    if(/\.css$/i.test(name))styles.push(await readFile(file,"utf8"));
    if(/\.(?:html?|css|map)$/i.test(name)||render.replacesArtifact(name)){remove.push(file);continue}
    if(/\.(?:wasm|qbc|[cm]?tsx?)$/i.test(name))throw Error('Uncompiled executable asset '+name);
    if(!/\.[cm]?js$/i.test(name))continue;
    const code=await readFile(file,'utf8');
    sources.set(name,code);remove.push(file);
  }
  if(sources.has('nexus-entry.mjs')||sources.has('nexus:platform'))throw Error('Reserved Android module name');
  const entry='nexus-entry.mjs';
  sources.set(entry,'export {frame,event,controllers} from "nexus:platform";\n'+entries.map(n=>'import '+JSON.stringify('./'+n)+';').join('\n'));
  sources.set('nexus:platform',abi.source);
  const {bundle,uses}=config.executionIr.linkApplication({sources,entry,workers,
    platform:{...abi,providers:[nexusGL.linkFactory]},ir:config.kitIr,validation:config.irValidation});
  const split=bundle.modules.reduce((sum,m)=>sum+m.functions.length,0)>256;
  const lowered=config.rustLowering.applicationBundle(bundle,{...abi,split});
  const nativeDependencies=[];
  for(const record of lowered.nativeSources){
    const found=await config.toolchainProvision.materialize(record,{destination:path.join(work,'native-dependencies',record.package),
      allowNetwork:network,acceptedLicenses:[record.license]});
    if(!['cached','provisioned'].includes(found.status))throw Error(record.id+' unavailable: '+found.status);
    nativeDependencies.push(found);
  }
  const crate=await config.rustLowering.write(work,lowered,{nativeDependencies,crateTypes:[split?'rlib':'staticlib']});
  const triple='aarch64-linux-android';
  const linker=await androidLinker(tools.ndkRoot,nativeAndroid.api);
  const archive=await config.rustLowering.compileRustArchive({run,tools,lowered,crate,triple,linker});
  const archiveHash=contentIntegrity(await readFile(archive));
  const linked=await linkPlayer({config,tools,work,app,cpp,run,network,archive,record:{archiveHash}});
  for(const file of remove)await rm(file);
  const css=[...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map(m=>m[1]);
  const layoutData=panels.compile(html,[...css,...styles].join('\n'));
  if(layoutData.body.trim()||Object.values(uses).some(uses=>uses.document||uses.confirm))
    await writeFile(path.join(site,'layout.json'),JSON.stringify(layoutData),{flag:'wx'});
  await writeFile(path.join(site,'native-notices.json'),stableJson(lowered.nativeNotices)+'\n',{flag:'wx'});
  return {proof:{entry,compiler:'rust',moduleHashes:bundle.sourceHashes,translations:uses,workers:bundle.workers,
    ir:bundle.contentHash,source:lowered.sourceIntegrity,units:lowered.unitHashes,archive:archiveHash,
    identity:linked.identity,library:linked.library,...(linked.xr&&{openxr:'tracked-canvas'})},
    records:[...lowered.nativeSources,...(linked.xr?[linked.xr]:[])]};
}
