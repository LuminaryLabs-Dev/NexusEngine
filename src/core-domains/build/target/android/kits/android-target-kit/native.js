import {androidLinker} from '../../../android-package.js';
import {createReadStream,readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {mkdir,writeFile,readFile,rm,rename} from 'node:fs/promises';
import path from 'node:path';
import {contentIntegrity,stableJson,assertInside} from '../../../../contracts.js';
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

function androidBindings(){
 const runtime='runtime:rust';
 const dependencies=[runtime];
 return [
  binding(runtime,'Rust',[],true),
  binding('graphics:draw','OpenGL ES 3',dependencies,true),
  binding('browser:document','Presentation',dependencies),
  binding('browser:window','Runtime',dependencies),
  binding('browser:navigator','Interaction',dependencies),
  binding('browser:storage','Persistence',dependencies),
  binding('audio:playback','AAudio',dependencies),
  binding('network:fetch','Android packaged assets',dependencies)
 ];
}
export const nativeBindings=androidBindings();
const files={
  'application.cpp':'native/', 'activity.inc':'native/', 'CMakeLists.txt':'native/', 'MainActivity.java':'native/',
  'target.inc':'render/graphics-language-kit/', 'Raster.java':'render/graphics-language-kit/',
  'audio.inc':'presentation/', 'Panels.java':'presentation/',
  'Touch.java':'interaction/', 'Storage.java':'runtime/'
};
function source(name){
  const dir=files[name];
  return readFileSync(new URL((dir==='native/'?dir:'../../../../../../../kits/'+dir+'android/')+name,import.meta.url),'utf8');
}
export function nativePlayer(app,tools,quality,xr=false){
  const gradle=androidPlayerFiles(app,tools,quality,source('MainActivity.java').replace('__XR_SURFACE__',String(xr)),xr);
  const cpp=nexusGL.nativeSources();
  for(const name of Object.keys(files)){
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
  return {gradle,cpp,abi:androidApplicationAbi(quality)};
}

async function linkPlayer({config,tools,work,app,cpp,run,network,record,archive}){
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
      '-DCMAKE_BUILD_TYPE=Release','-DNEXUS_APPLICATION='+archive,...defines],work);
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
  if(!bytes.includes(Buffer.from('nexus_application_start'))||bytes.includes(Buffer.from('JS_NewRuntime'))||
     bytes.includes(Buffer.from('JS_Eval')))throw Error('Invalid Rust application library');
  await writeFile(output,bytes);
  if(xr)await writeFile(path.join(jni,loader),loaderBytes);
  return {record,xr,library:'lib/'+abi+'/'+lib,identity:contentIntegrity(bytes)};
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
  const digest=createHash('sha256');
  for await(const chunk of createReadStream(archive))digest.update(chunk);
  const archiveHash='sha256:'+digest.digest('hex');
  const linked=await linkPlayer({config,tools,work,app,cpp,run,network,archive,record:{archiveHash}});
  await rm(archive);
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
