import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {createBuildDomain,createBuildMcpProvider} from '../src/core-domains/build/index.js';
import {createEngine} from '../src/engine.js';
import {createMcpDomain} from '../src/core-domains/mcp/index.js';
const state=await mkdtemp(path.join(tmpdir(),'nexus-checked-errors-')),project=path.join(state,'project');await mkdir(project);
await writeFile(path.join(project,'package.json'),JSON.stringify({name:'checked-native-errors',version:'1.0.0',type:'module',module:'main.mjs'}));
await writeFile(path.join(project,'checked.mjs'),String.raw`export const nexusBuildMode='native';
export function typeError(value){throw new TypeError('typed');}
export function rangeError(value){throw new RangeError('range');}
export function ordinary(value){throw new Error('ordinary');}
export function primitive(value){throw value;}
export function text(value){throw '\uD800';}
export function good(value){return value+1;}
`);
await writeFile(path.join(project,'main.mjs'),String.raw`import assert from 'node:assert/strict';import * as native from './checked.mjs';
for(const [name,kind,message] of [['typeError',TypeError,'typed'],['rangeError',RangeError,'range'],['ordinary',Error,'ordinary']]){
 let thrown;try{native[name](1);}catch(error){thrown=error;}assert(thrown instanceof kind);assert.equal(thrown.message,message);assert.equal(native.good(1),2);
}
for(const value of [-0,0,42,NaN]){let thrown;try{native.primitive(value);}catch(error){thrown=error;}assert(Object.is(thrown,value));assert.equal(native.good(1),2);}
let thrown;try{native.text(1);}catch(error){thrown=error;}assert.equal(typeof thrown,'string');assert.equal(thrown.charCodeAt(0),0xD800);
console.log(JSON.stringify({checkedErrors:true,errorClasses:true,primitiveValues:true,utf16:true,noStaleError:true}));
`);
const build=createBuildDomain({stateRoot:path.join(state,'build')});
const engine=createEngine({kits:createMcpDomain({providers:[createBuildMcpProvider({build})]})});
const output=path.resolve(process.env.NEXUSENGINE_HOME??'build/validation','native-checked-errors');await mkdir(output,{recursive:true});
async function call(name,args,authorize=false){const result=await engine.n.mcp.callTool(name,args,authorize?{authorize:async()=>true}:{});if(result.isError)throw new Error(JSON.stringify(result));return result.structuredContent;}
try{
 const plan=await call('build_plan',{project,targets:['host-native'],profile:'native-preferred'});assert.equal(plan.targets[0].status,'ready',JSON.stringify(plan.targets[0].requirements));
 const receipt=await call('build_apply',{planId:plan.id,approvePlan:plan.id},true);await writeFile(path.join(output,'receipt.json'),JSON.stringify(receipt,null,2)+'\n');assert.equal(receipt.status,'succeeded',JSON.stringify(receipt.targets));
 const execution=JSON.parse(await readFile(path.join(receipt.targets[0].destination,'execution.json'),'utf8'));const result=JSON.parse(execution.stdout);assert.equal(result.utf16,true);await writeFile(path.join(output,'result.json'),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({scope:'checked scalar native ABI through real NAPI host; not an application-native claim',...result}));
}finally{await build.shutdown();}
