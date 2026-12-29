import assert from 'node:assert/strict';
import path from 'node:path';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';

// External reference only. This executable is never a native application input.
export async function questCollationReference(build,stage,pairs,{evidenceDirectory=path.resolve(process.env.NEXUSENGINE_HOME??'build/validation','native-application-frontend')}={}){
 const record=build.services.toolchainSource.get('git:quickjs-ng@v0.15.0');
 const source=await build.services.toolchainProvision.materialize(record,{destination:path.join(stage,'collation-reference-source'),allowNetwork:true,acceptedLicenses:[record.license]});
 const unicodeSource=await readFile(path.join(source.path,'unicode_download.sh'),'utf8');assert.ok(unicodeSource.includes('/17.0.0/ucd'));
 const tool=build.services.toolchainDiscovery.inspect('cmake');assert.equal(tool.available,true);
 const directory=path.join(stage,'collation-reference-build');const commands=[];
 async function run(command,args,cwd){const result=await build.services.processExecution.run(command,args,{cwd,timeoutMs:60000});commands.push({command,args,...result});assert.equal(result.ok,true,String(result.stderr));return result;}
 await run(tool.command,['-S',source.path,'-B',directory,'-DCMAKE_BUILD_TYPE=Debug','-DQJS_BUILD_EXAMPLES=OFF','-DQJS_ENABLE_INSTALL=OFF'],stage);
 await run(tool.command,['--build',directory,'--target','qjs_exe','--parallel','2'],stage);
 const script='const pairs='+JSON.stringify(pairs)+';print(JSON.stringify(pairs.map(([a,b])=>[a.localeCompare(b),a.localeCompare(b,"ignored_locale",{get sensitivity(){throw "unused";}})])));';
 const result=await run(path.join(directory,'qjs'),['-e',script],stage);const comparisons=JSON.parse(result.stdout.trim());assert.equal(comparisons.length,pairs.length);for(const values of comparisons){assert.equal(values.length,2);assert.ok(values.every(value=>[-1,0,1].includes(value)));assert.equal(values[0],values[1]);}
 await mkdir(evidenceDirectory,{recursive:true});await writeFile(path.join(evidenceDirectory,'collation-reference.json'),JSON.stringify({source:record,tool,scriptHash:'sha256:'+createHash('sha256').update(script).digest('hex'),pairs,comparisons,commands},null,2)+'\n');return comparisons;
}

export async function questDateReference(build,stage,source,vectors){
 const methods=['dateParseValue','dateIsoValue','dateStringValue','dateLocalFields','dateConstructLocal','dateEarlyConversions'];
 const script=source+'\nconst methods={'+methods.join(',')+'};const vectors='+JSON.stringify(vectors)+';print(JSON.stringify(vectors.map(([name,args])=>{const value=methods[name](...args);return {kind:typeof value,value:String(value)};})));';
 const result=await build.services.processExecution.run(path.join(stage,'collation-reference-build/qjs'),['--module','-e',script],{cwd:stage,timeoutMs:10000});assert.equal(result.ok,true,String(result.stderr));const observations=JSON.parse(result.stdout.trim());assert.equal(observations.length,vectors.length);
 await writeFile(path.resolve(process.env.NEXUSENGINE_HOME??'build/validation','native-application-frontend/date-reference.json'),JSON.stringify({sourceReference:'collation-reference.json',scriptHash:'sha256:'+createHash('sha256').update(script).digest('hex'),sourceHash:'sha256:'+createHash('sha256').update(source).digest('hex'),vectors,observations,result},null,2)+'\n');return observations;
}

// Math rounding is implementation-approximated by ECMAScript. Match the pinned
// Quest reference, retaining exact bit comparisons rather than adding tolerances.
export async function questMathReference(build,stage,vectors){
 const script='const vectors=['+vectors.map(values=>'['+values.map(value=>String(value)).join(',')+']').join(',')+'];print(JSON.stringify(vectors.map(values=>String(Math.hypot(...values)))));';
 const result=await build.services.processExecution.run(path.join(stage,'collation-reference-build/qjs'),['-e',script],{cwd:stage,timeoutMs:10000});assert.equal(result.ok,true,String(result.stderr));const observations=JSON.parse(result.stdout.trim());assert.equal(observations.length,vectors.length);
 await writeFile(path.resolve(process.env.NEXUSENGINE_HOME??'build/validation','native-application-frontend/math-reference.json'),JSON.stringify({sourceReference:'collation-reference.json',scriptHash:'sha256:'+createHash('sha256').update(script).digest('hex'),vectors:vectors.map(values=>values.map(String)),observations,result},null,2)+'\n');return observations.map(Number);
}

// Test target preparation uses the same verified Toolchain sources as delivery.
// Compilation itself performs no network request or implicit provisioning.
export async function writeNativeApplication(build,stage,lowered){
 const nativeDependencies=[];
 for(const source of lowered.nativeSources??[]){
  const record=build.services.toolchainSource.get(source.id);
  assert.equal(record.integrity,source.integrity);
  const materialized=await build.services.toolchainProvision.materialize(record,{
   destination:path.join(stage,'native-dependencies',record.package),
   allowNetwork:true,acceptedLicenses:[record.license]
  });
  assert.ok(['cached','provisioned'].includes(materialized.status));
  nativeDependencies.push(materialized);
 }
 return build.services.rustLowering.write(stage,lowered,{nativeDependencies,crateTypes:['rlib']});
}
