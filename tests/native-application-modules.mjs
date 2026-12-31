import {writeNativeApplication} from './native-application-support.mjs';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {createBuildDomain} from '../src/core-domains/build/index.js';
const state=await mkdtemp(path.join(tmpdir(),'nexus-application-modules-'));const build=createBuildDomain({stateRoot:state});
const sources={
 'state.mjs':`export const initialOrdering='z'.localeCompare('ä');if(initialOrdering===1)throw new TypeError('initialization-provider');export let current=0;export function readNativeGlobals(){return Math.max(2,5)+Number('3');}export default function createCounter(initial=0){let value=initial;return Object.freeze({increment(amount=1){value+=amount;current=value;return value;},read:()=>value});}`,
 'snapshot.mjs':`import {current} from './state.mjs';export default current;export {current as live};`,
 'forward.mjs':`export {current as forwarded} from './state.mjs';`,
 'anonymous.mjs':`export default function(){return 7;}`,
 'entry.mjs':`import snapshot,{live} from './snapshot.mjs';import {forwarded} from './forward.mjs';import anonymous from './anonymous.mjs';import create from './state.mjs';import {current,readNativeGlobals,initialOrdering} from './state.mjs';import * as state from './state.mjs';export {anonymous as '𐀀',anonymous as '\uE000',anonymous as 'é'};export function createCounter(){return create(3);}export function readOrdering(){return initialOrdering;}export function readCurrent(){return current;}export function readNamespace(){return state.current;}export function readSnapshot(){return snapshot;}export function readLive(){return live;}export function readForwarded(){return forwarded;}export function readAnonymous(){return anonymous();}export function readNative(){return readNativeGlobals();}export function sharedMethods(){let previous=Math.max;Math.max=(a,b)=>a-b;let result=readNativeGlobals();Math.max=previous;return result;}export function sharedRealm(){let previous=Math;Math={max:()=>7};let result=readNativeGlobals();Math=previous;return result;}`
};
sources['state.mjs']+='\n'+Array.from({length:96},(_,i)=>'const part'+i+'='+i+';').join('')+'export function readPartitioned(){return '+Array.from({length:96},(_,i)=>'part'+i).join('+')+';}';
sources['entry.mjs']+='export function readPartitioned(){return state.readPartitioned();}';
sources['entry.mjs']+=`
 export function views(){
  const floats=new Float32Array([0.5,-1.25,0]);
  const words=new Uint16Array(floats.buffer,8,2);
  words[1]=70000;
  const pixels=new Uint8ClampedArray([5.5,4.5,300,-1]);
  const doubles=new Float64Array(floats.subarray(0,2));
  let x=0,y=0;({x,y}={x:words[1],y:parseInt("ff",16)});
  return [doubles[0],doubles[1],x,y,words.byteOffset,pixels[0],pixels[1],pixels[2],pixels[3],arguments.length];
 }
 export function runtimeValues(){
   const keys=Array.from(new Set([1,2,1]));
   const value=keys[Symbol.iterator]().next().value;
   const items={[Symbol.iterator](){return keys.values();}};
   let sum=0;for(const item of items)sum+=item;
   return [value,sum,parseFloat("  -2.5e1px"),"abc22xyz33".match(/[0-9]+/g).length,"asset:///a".match(/^[a-z]+:/)[0]];
 }
 let observed=0;
 export function lazy(){return import('./lazy.mjs').then(v=>observed=v.next());}
 export function result(){return observed;}
`;
sources['lazy.mjs']='let count=0;export function next(){return ++count;}';
let passed=false;
try{
 const parsed=Object.entries(sources).map(([name,text])=>build.services.javascriptAst.parse({path:name,bytes:Buffer.from(text)}));const modules=parsed.map(parsed=>build.services.kitIr.application({parsed}));const graph={modules:[{path:'entry.mjs',imports:['state','snapshot','forward','anonymous','lazy'].map(name=>({specifier:'./'+name+'.mjs',external:false,resolved:name+'.mjs'}))},{path:'snapshot.mjs',imports:[{specifier:'./state.mjs',external:false,resolved:'state.mjs'}]},{path:'forward.mjs',imports:[{specifier:'./state.mjs',external:false,resolved:'state.mjs'}]},{path:'anonymous.mjs',imports:[]},{path:'state.mjs',imports:[]}]};const bundle=build.services.executionIr.applicationBundle({modules,entry:'entry.mjs',moduleGraph:graph});const validation=build.services.irValidation.applicationBundle(bundle);assert.equal(validation.ok,true,JSON.stringify(validation.errors));const lowered=build.services.rustLowering.applicationBundle(bundle);const generated=await writeNativeApplication(build,state,lowered);
 const main=String.raw`use nexus_generated_runtime::{NexusApplication,nexus_values::*};fn handle(value:Value)->Handle{match value{Value::Ref(value)=>value,_=>panic!()}}fn number(value:Value)->f64{match value{Value::Number(value)=>value,_=>panic!()}}struct RejectedHost;impl StringHost for RejectedHost{fn compare(&self,_left:&[u16],_right:&[u16])->Result<i32,String>{Ok(1)}}fn main(){let mut invalid=Heap::new(Limits::default()).unwrap();invalid.bind_string_host(std::rc::Rc::new(RejectedHost));match NexusApplication::from_heap(invalid){Err(Value::String(units))=>assert_eq!(String::from_utf16_lossy(&units),"TypeError: initialization-provider"),_=>panic!("module construction must not return a dangling error handle")}assert!(NexusApplication::new(Limits::default()).is_err());let mut heap=Heap::new(Limits::default()).unwrap();heap.bind_string_host(std::rc::Rc::new(nexus_generated_runtime::NfcCodepointStringHost));let mut app=NexusApplication::from_heap(heap).unwrap();for(name,expected)in [("readPartitioned",4560.0),("readOrdering",-1.0),("readNative",8.0),("sharedMethods",0.0),("sharedRealm",10.0),("readNative",8.0)]{let function=handle(app.export(name).unwrap());assert_eq!(number(app.heap.call(function,Value::Undefined,&[]).unwrap()),expected);}for name in ["𐀀","\u{e000}","é"]{let function=handle(app.export(name).unwrap());assert_eq!(number(app.heap.call(function,Value::Undefined,&[]).unwrap()),7.0);}assert!(app.export("missing").is_err());let factory=handle(app.export("createCounter").unwrap());let counter=handle(app.heap.call(factory,Value::Undefined,&[]).unwrap());let root=app.heap.root(Value::Ref(counter)).unwrap();let increment=handle(app.heap.property(counter,&Key::text("increment")).unwrap());assert_eq!(number(app.heap.call(increment,Value::Ref(counter),&[]).unwrap()),4.0);app.heap.collect(&[]).unwrap();for name in ["readCurrent","readNamespace","readLive","readForwarded"]{let read=handle(app.export(name).unwrap());assert_eq!(number(app.heap.call(read,Value::Undefined,&[]).unwrap()),4.0);}assert_eq!(number(app.heap.call(increment,Value::Ref(counter),&[Value::Number(2.0)]).unwrap()),6.0);let read=handle(app.export("readCurrent").unwrap());assert_eq!(number(app.heap.call(read,Value::Undefined,&[]).unwrap()),6.0);let snapshot=handle(app.export("readSnapshot").unwrap());assert_eq!(number(app.heap.call(snapshot,Value::Undefined,&[]).unwrap()),0.0);let anonymous=handle(app.export("readAnonymous").unwrap());assert_eq!(number(app.heap.call(anonymous,Value::Undefined,&[]).unwrap()),7.0);assert_eq!(app.call_json("readCurrent","null").unwrap(),"6");assert_eq!(app.call_json("views","null").unwrap(),"[0.5,-1.25,4464,255,8,6,4,255,0,1]");
 assert_eq!(app.call_json("runtimeValues","null").unwrap(),r#"[1,3,-25,2,"asset:"]"#);
 for i in 1..=2 {
   let load=handle(app.export("lazy").unwrap());
   app.heap.call(load,Value::Undefined,&[]).unwrap();
   app.heap.run_jobs(100).unwrap();
   assert_eq!(app.call_json("result","null").unwrap(),i.to_string());
 }
 app.heap.release(root).unwrap();app.heap.collect(&[]).unwrap();assert!(app.heap.node(counter).is_err());println!("native module composition: default/named/namespace imports, live bindings, factory callbacks and retained module state passed");}`;
 await writeFile(path.join(generated,'src/main.rs'),main);const result=await build.services.processExecution.run('cargo',['run','--quiet','--release','--offline','--locked','--manifest-path',path.join(generated,'Cargo.toml'),'--target-dir',path.join(state,'target')],{cwd:generated,timeoutMs:60000});await mkdir(path.resolve(process.env.NEXUSENGINE_HOME??'build/validation','native-application-modules'),{recursive:true});await writeFile(path.resolve(process.env.NEXUSENGINE_HOME??'build/validation','native-application-modules/compile.log'),String(result.stdout??'')+String(result.stderr??''));assert.equal(result.ok,true,result.stderr||result.error);console.log(result.stdout);
 const missing=build.services.executionIr.applicationBundle({modules,entry:'entry.mjs',moduleGraph:{modules:[]}});assert.equal(build.services.irValidation.applicationBundle(missing).ok,false);console.log(JSON.stringify({status:'PASS',sourceHashes:bundle.sourceHashes,order:bundle.order,scope:'bounded actual source module composition; complete Agora/stdlib pending'}));
passed=true;
}finally{await build.shutdown();if(passed)await rm(path.join(state,'target'),{recursive:true,force:true});}
