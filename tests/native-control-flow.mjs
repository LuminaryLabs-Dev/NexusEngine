import assert from 'node:assert/strict';
import {mkdir,mkdtemp,writeFile,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {createBuildDomain} from '../src/core-domains/build/index.js';
const state=await mkdtemp(path.join(tmpdir(),'nexus-native-control-'));
const project=path.join(state,'project');await mkdir(project);
const source=`import {offset as importedOffset} from './math.mjs';
export const nexusBuildMode="native";
function twice(value){return value*2;}
export function accumulate(value,count){let total=0;for(let i=0;i<count;i++){if(i===2)continue;if(i>7)break;total+=twice(value);}return total;}
export function nested(value){let total=0;for(let i=0;i<3;i++){let j=0;while(j<3){j++;if(j===2)continue;total+=value;}if(i===1)continue;total+=i;}return total;}
export function scoped(value){let result=value;{let value=3;result+=value;}return result;}
export function countdown(value){let sum=0;while(value>0){value--;if(value===2)continue;sum+=value;}return sum;}
export function signed(value){return value?value:-0;}
export function choose(a,b){const valid=a===a;if(valid&&a>b){return a;}else{return b;}}
export function short(a,b){return (a&&b)||a;}
export function update(value){value+=1;value*=2;return value;}
export function collision(local_1_x){let x=2;return local_1_x+x;}
export function record(value){const item={second:2,first:value};const alias=item;alias.first+=3;let other={first:1,second:4};other=item;return (item===other?alias.first:0)+item.second;}
export function array(value){const values=[value,2];const alias=values;alias[0]=values[0]+4;return values[0]+values.length+(values===alias?1:0);}
export function referenceTruthy(value){const item={value:value};const list=[value];return item?(list?item.value:list[0]):0;}
export function callbacks(value){let current=value;const step=(amount)=>{current+=amount;return current;};const alias=step;const first=alias(2);const second=step(3);return first+second+current;}
export function captured(value){let x=value;const read=()=>x;x+=2;{let x=100;const inside=()=>x;x+=1;return read()+inside();}}
export function nestedCallback(value){let current=value;const outer=(amount)=>{const inner=()=>{current+=amount;return current;};return inner();};return outer(2)+outer(3);}
export function recordCallback(value){const item={value:value};const update=(amount)=>{item.value+=amount;return item.value;};return update(2)+update(3);}
export function fieldOrder(value){const item={x:value};const change=()=>{item.x=10;return 3;};item.x+=change();return item.x;}
export function emptyReference(value){return {}?([]?value:0):0;}
export function collection(value){const map=new Map([[0,1],[value,3]]);const alias=map;alias.set(-0,5);const before=map.get(value)??7;map.delete(value);return before+map.size+(map.has(value)?100:0);}
export function collectionMissing(value){const map=new Map();const missing=map.get(value);return (missing===undefined?1:0)+(missing??2)+(map.get(0)===3?100:0);}
export function setKeys(value){const set=new Set([NaN,-0,value]);set.add(NaN);set.add(0);const has=set.has(NaN);set.delete(value);return set.size+(has?10:0);}
export function collectionCapture(value){const map=new Map();const write=(amount)=>{map.set(value,amount);return map.get(value)??0;};return write(2)+write(3);}
export function loopCapture(value){let read=()=>0;for(let i=0;i<3;i++){read=()=>i;}return read()+value;}
export function initialCapture(value){let total=value;for(let i=0,read=()=>i;i<3;i++){total+=read();}return total;}
export function helperIdentity(value){const first=twice;const second=twice;return first===second?first(value):0;}
export function strings(value){const one="😀";const two="\\uD800";const text=one+two;return text.length+(text==="😀\\uD800"?10:0)+("😀"<"\\uE000"?100:0)+(one&&two?value:0);}
function throwing(value){if(value<0)throw new TypeError("negative");return value;}
export function caught(value){try{return throwing(value);}catch(error){const message=error.message??"primitive";return message==="negative"?7:9;}}
export function primitive(value){try{throw value;}catch(error){return error===value?3:4;}}
export function stringThrow(value){try{throw "text";}catch(error){return error==="text"?value:0;}}
export function finallyOverride(value){try{return value;}finally{return value+1;}}
export function finallyMutation(value){let current=value;try{try{throw new Error("problem");}finally{current+=2;}}catch(error){return current;}}
export function finallyLoop(value){let total=value;for(let i=0;i<4;i++){try{if(i===1)continue;if(i===3)break;total+=i;}finally{total+=10;}}return total;}
export function callbackError(value){const action=()=>{throw new RangeError("range");};try{return action();}catch(error){return (error.message??"")==="range"?value:0;}}
export function linked(value){try{return importedOffset(value);}catch(error){return 5;}}
export function prefix(value){const flag=!value;return flag?+value:-value;}
`;
await writeFile(path.join(project,'package.json'),JSON.stringify({name:'native-control-parity',type:'module',module:'main.mjs'}));await writeFile(path.join(project,'main.mjs'),source);
await writeFile(path.join(project,'math.mjs'),"export const nexusBuildMode='native';export function offset(value){if(value<0)throw new TypeError('negative');return value+40;}");
const build=createBuildDomain({stateRoot:path.join(state,'build')});
const reportDirectory=path.resolve(process.env.NEXUSENGINE_HOME??'build/validation','native-control');await mkdir(reportDirectory,{recursive:true});
await writeFile(path.join(reportDirectory,'parity.json'),JSON.stringify({status:'RUNNING',stateRoot:state})+'\n');
try{
 const inspection=await build.inspect(project);assert.equal(inspection.classification.mode,'native',JSON.stringify(inspection.classification.modules));assert.equal(inspection.irValidation.ok,true);
 const lowered=build.services.rustLowering.lower(inspection.executionIr,inspection.classification);assert(lowered.semanticParity);assert(!lowered.exports.some(e=>e.name==='twice'),'Private helpers are not numeric ABI exports');
 const functions=await import(pathToFileURL(path.join(project,'main.mjs')));
 const cases=[['accumulate',[3,10]],['accumulate',[-2,4]],['nested',[4]],['scoped',[10]],['countdown',[5]],['update',[20]],['collision',[40]],['linked',[2]],['linked',[-2]],['caught',[-2]],['caught',[2]],['primitive',[5]],['primitive',[NaN]],['stringThrow',[5]],['finallyOverride',[5]],['finallyMutation',[5]],['finallyLoop',[0]],['callbackError',[5]],['strings',[5]],['loopCapture',[5]],['initialCapture',[5]],['helperIdentity',[5]],['collection',[4]],['collection',[-0]],['collection',[NaN]],['collectionMissing',[3]],['setKeys',[3]],['setKeys',[NaN]],['collectionCapture',[1]],['callbacks',[5]],['captured',[5]],['nestedCallback',[5]],['recordCallback',[5]],['fieldOrder',[5]],['emptyReference',[5]],['record',[8]],['array',[6]],['referenceTruthy',[0]],['referenceTruthy',[NaN]],...[-0,0,-2,2,NaN,Infinity,-Infinity].flatMap(a=>[['signed',[a]],['prefix',[a]],...[-0,0,3,NaN].flatMap(b=>[['choose',[a,b]],['short',[a,b]]])])];
 const bits=n=>{if(Number.isNaN(n))return 'NaN';const buffer=new ArrayBuffer(8),view=new DataView(buffer);view.setFloat64(0,n);return view.getBigUint64(0).toString(16).padStart(16,'0');};
 const rust=n=>Number.isNaN(n)?'f64::NAN':n===Infinity?'f64::INFINITY':n===-Infinity?'f64::NEG_INFINITY':Object.is(n,-0)?'-0.0_f64':Number.isInteger(n)?n+'.0_f64':String(n)+'_f64';
 const expected=cases.map(([name,args])=>bits(functions[name](...args)));
 const generated=await build.services.rustLowering.write(path.join(state,'build'),lowered);
 const calls=cases.map(([name,args])=>{const item=lowered.exports.find(e=>e.name===name);assert(item);return `emit(nexus_generated_runtime::${item.symbol}(${args.map(rust).join(',')}));assert_eq!(nexus_generated_runtime::nexus_runtime_error_pending(),0);`;}).join('\n');
 await writeFile(path.join(generated,'src/main.rs'),`fn emit(value:f64){if value.is_nan(){println!("NaN");}else{println!("{:016x}",value.to_bits());}}\nfn main(){${calls}}`);
 const result=await build.services.processExecution.run('cargo',['run','--quiet','--offline','--manifest-path',path.join(generated,'Cargo.toml'),'--target-dir',path.join(state,'build/target')],{cwd:generated,timeoutMs:60000});
 await writeFile(path.join(reportDirectory,'rust.stderr.log'),result.stderr??'');assert.equal(result.ok,true,result.stderr||result.error);assert.deepEqual(result.stdout.trim().split('\n'),expected);
 const invalidProject=path.join(state,'invalid-import');await mkdir(invalidProject);await writeFile(path.join(invalidProject,'package.json'),JSON.stringify({name:'invalid-import',type:'module',module:'main.mjs'}));await writeFile(path.join(invalidProject,'math.mjs'),"export const nexusBuildMode='native';export function offset(value){return value+40;}");await writeFile(path.join(invalidProject,'main.mjs'),"import {offset} from './math.mjs';export const nexusBuildMode='native';export function f(value){return offset(value,value);}");
 const invalidImport=await build.inspect(invalidProject);assert.equal(invalidImport.irValidation.ok,false);assert.equal(invalidImport.rustLowering.semanticParity,false);
 const failures=[
  ['native default export','export default function f(x){return x;}'],
  ['native side effect import',"import './effect.mjs';export function f(x){return x;}"],
  ['captured self cycle','export function f(x){let read=()=>0;read=()=>read();return x;}'],
  ['captured indirect cycle','export function f(x){let read=()=>0;const other=()=>read();read=other;return x;}'],
  ['duplicate functions','function helper(x){return x;}function helper(x){return 0;}export function f(x){return helper(x);}'],
  ['missing record field','export function f(x){const r={x:x};return r.y;}'],
  ['array bounds','export function f(x){const a=[x];return a[1];}'],
  ['dynamic array index','export function f(x){const a=[x];return a[x];}'],
  ['array shape mutation','export function f(x){const a=[x];a.length=0;return a[0];}'],
  ['prototype mutation','export function f(x){const a={__proto__:x};return a.__proto__;}'],
  ['const mutation','export function f(x){const y=1;y=2;return y;}'],
  ['TDZ shadowing','export function f(x){let y=1;{let z=y;let y=2;}return y;}'],
  ['type change','export function f(x){let y=1;y=true;return y;}'],
  ['undefined return','export function f(x){if(x)return 1;}'],
  ['escaping binding','export function f(x){{let y=1;}return y;}'],
  ['var hoisting','export function f(x){var y=1;return y;}'],
  ['unknown call','export function f(x){return missing(x);}'],
  ['shadowed call','function helper(x){return x;}export function f(helper){return helper(1);}'],
  ['mixed value union','export function f(x){return x?true:1;}'],
  ['unsafe integer bit operation','export function f(x){return x|1;}']
 ];
 for(const [name,text]of failures){const parsed=build.services.javascriptAst.parse({path:'reject.mjs',bytes:Buffer.from('export const nexusBuildMode="native";'+text)});assert(parsed.record.nativeDiagnostics.length,name);}
 const typed=build.services.javascriptAst.parse({path:'typed.mjs',bytes:Buffer.from('/** @param {number} x @returns {number} */\nexport function f(x){let value=x;while(value<3){value++;}return value;}')});assert.equal(typed.record.nativeDiagnostics.length,0);assert(typed.record.nativeFunctions.length);
 const untyped=build.services.javascriptAst.parse({path:'untyped.mjs',bytes:Buffer.from('export function f(x){let y=x;return y;}')});assert.equal(untyped.record.nativeFunctions.length,0);
 const report={status:'PASS',execution:'actual generated Rust compared to original JS',cases:cases.length,rejections:failures.length,privateHelpers:true,signedZeroAndNaN:true,stateRoot:state};await writeFile(path.join(reportDirectory,'parity.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
}catch(error){await writeFile(path.join(reportDirectory,'parity.json'),JSON.stringify({status:'FAIL',error:error.message,stateRoot:state},null,2)+'\n');throw error;}finally{await build.shutdown();}
