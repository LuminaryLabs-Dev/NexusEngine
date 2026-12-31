import {nativeDateRuntime} from './native-date.js';
import {nativeNumberRadixRuntime} from './native-number-radix.js';
import {createApplicationAsync} from './application-async.js';
import {Buffer} from 'node:buffer';
import {nativeStandardRuntime} from './native-standard.js';
import {createApplicationPatterns} from './application-patterns.js';
import {applicationFlow,createApplicationStatements,scopeCreatesCapture} from './application-statements.js';
import {nativeCollections} from './native-collections.js';
import {BUILD_TOOLCHAIN_SOURCES} from '../../../toolchain/kits/toolchain-source-kit/services.js';
import {nativeValueRuntime} from "./native-values.js";
import {contentIntegrity,stableJson} from '../../../contracts.js';
const units=values=>`vec![${values.map(value=>`${value}_u16`).join(',')}]`;
const rustString=value=>'"'+Array.from(value,character=>character==='"'?'\\"':character==='\\'?'\\\\':character==='\n'?'\\n':character==='\r'?'\\r':character==='\t'?'\\t':character.codePointAt(0)<32?'\\u{'+character.codePointAt(0).toString(16)+'}':character).join('')+'"';
// Constant data stays native data. Preserve lone surrogates rather than coercing
// them through Rust's Unicode scalar representation.
function unitsText(values){let result='';for(let i=0;i<values.length;i+=8192)result+=String.fromCharCode(...values.slice(i,i+8192));return result;}
function validUnicode(values){for(let i=0;i<values.length;i++){const unit=values[i];if(unit>=0xd800&&unit<=0xdbff){const next=values[++i];if(!(next>=0xdc00&&next<=0xdfff))return false;}else if(unit>=0xdc00&&unit<=0xdfff)return false;}return true;}
function literalData(value,depth=0){
 if(depth>64)return null;
 switch(value.kind){
  case 'null':return 'null';case 'boolean':return value.value?'true':'false';
  case 'number':return Number.isFinite(value.value)?Object.is(value.value,-0)?'-0':String(value.value):null;
  case 'string':return JSON.stringify(unitsText(value.units));
  case 'unary':if(value.value?.kind==='number'&&['+','-'].includes(value.operator)){const number=value.operator==='-'?-value.value.value:+value.value.value;return Number.isFinite(number)?Object.is(number,-0)?'-0':String(number):null;}return null;
  case 'array':{const values=value.elements.map(item=>literalData(item,depth+1));return values.includes(null)?null:'['+values.join(',')+']';}
  case 'object':{const values=[];for(const item of value.properties){if(item.proto||item.spread||item.accessor||item.key?.kind!=='string'||unitsText(item.key.units)==='__proto__')return null;const text=literalData(item.value,depth+1);if(text===null)return null;values.push(JSON.stringify(unitsText(item.key.units))+':'+text);}return '{'+values.join(',')+'}';}
  default:return null;
 }
}
const nativeNotices=Object.freeze([{id:'quickjs-calendar-mit',text:nativeDateRuntime.slice(0,nativeDateRuntime.indexOf('*/')+2).trim()},{id:'v8-radix-bsd',text:nativeNumberRadixRuntime.slice(0,nativeNumberRadixRuntime.indexOf('*/')+2).trim()}].map(Object.freeze));
const nativeSources=Object.freeze(["crates-io:ryu-js@1.0.3", "crates-io:regress@0.12.0", "crates-io:memchr@2.8.3", "crates-io:num-bigint@0.4.6", "crates-io:num-integer@0.1.46", "crates-io:num-traits@0.2.19", "crates-io:autocfg@1.5.0", "crates-io:url@2.5.8", "crates-io:form_urlencoded@1.2.2", "crates-io:idna@1.1.0", "crates-io:idna_adapter@1.1.0", "crates-io:idna_mapping@1.1.0", "crates-io:percent-encoding@2.3.2", "crates-io:smallvec@1.15.1", "crates-io:utf8_iter@1.0.4", "crates-io:unicode-bidi@0.3.18", "crates-io:unicode-joining-type@1.0.0", "crates-io:unicode-normalization@0.1.25", "crates-io:tinyvec@1.10.0", "crates-io:tinyvec_macros@0.1.1", "crates-io:libc@0.2.177"].map(id=>BUILD_TOOLCHAIN_SOURCES.find(source=>source.id===id)));
const nativeLibraries=Object.freeze([{"id": "crates-io:ryu-js@1.0.3", "root": true, "features": [], "dependencies": []}, {"id": "crates-io:regress@0.12.0", "root": true, "features": ["std", "backend-pikevm", "utf16"], "dependencies": ["crates-io:memchr@2.8.3"]}, {"id": "crates-io:memchr@2.8.3", "root": false, "features": [], "dependencies": []}, {"id": "crates-io:num-bigint@0.4.6", "root": true, "features": ["std"], "dependencies": ["crates-io:num-integer@0.1.46", "crates-io:num-traits@0.2.19"]}, {"id": "crates-io:num-integer@0.1.46", "root": false, "features": [], "dependencies": ["crates-io:num-traits@0.2.19"]}, {"id": "crates-io:num-traits@0.2.19", "root": true, "features": ["std"], "dependencies": ["crates-io:autocfg@1.5.0"]}, {"id": "crates-io:autocfg@1.5.0", "root": false, "features": [], "dependencies": []}, {"id": "crates-io:url@2.5.8", "root": true, "features": [], "dependencies": ["crates-io:form_urlencoded@1.2.2", "crates-io:idna@1.1.0", "crates-io:percent-encoding@2.3.2"]}, {"id": "crates-io:form_urlencoded@1.2.2", "root": false, "features": [], "dependencies": ["crates-io:percent-encoding@2.3.2"]}, {"id": "crates-io:idna@1.1.0", "root": false, "features": [], "dependencies": ["crates-io:idna_adapter@1.1.0", "crates-io:smallvec@1.15.1", "crates-io:utf8_iter@1.0.4"]}, {"id": "crates-io:idna_adapter@1.1.0", "root": false, "features": [], "dependencies": ["crates-io:idna_mapping@1.1.0", "crates-io:unicode-bidi@0.3.18", "crates-io:unicode-normalization@0.1.25"]}, {"id": "crates-io:idna_mapping@1.1.0", "root": false, "features": [], "dependencies": ["crates-io:unicode-joining-type@1.0.0"]}, {"id": "crates-io:percent-encoding@2.3.2", "root": false, "features": [], "dependencies": []}, {"id": "crates-io:smallvec@1.15.1", "root": false, "features": [], "dependencies": []}, {"id": "crates-io:utf8_iter@1.0.4", "root": false, "features": [], "dependencies": []}, {"id": "crates-io:unicode-bidi@0.3.18", "root": false, "features": [], "dependencies": []}, {"id": "crates-io:unicode-joining-type@1.0.0", "root": false, "features": [], "dependencies": []}, {"id": "crates-io:unicode-normalization@0.1.25", "root": true, "features": ["std"], "dependencies": ["crates-io:tinyvec@1.10.0"]}, {"id": "crates-io:tinyvec@1.10.0", "root": false, "features": [], "dependencies": ["crates-io:tinyvec_macros@0.1.1"]}, {"id": "crates-io:tinyvec_macros@0.1.1", "root": false, "features": [], "dependencies": []}, {"id": "crates-io:libc@0.2.177", "root": true, "features": [], "dependencies": []}]);
const transportMethods=String.raw`
// Structured host boundary. Inputs are JSON data, never source expressions.
pub fn call_json(&mut self,name:&str,input:&str)->Result<String,Value>{self.heap.begin_native_frame(&[Value::Ref(self.globals)]).map_err(Value::heap_fault)?;let result=(||{let function=match self.export(name)?{Value::Ref(function)=>function,_=>return Err(self.heap.normalize_fault(Value::fault(NativeFaultKind::TypeError,"Native export is not callable")))};let input=crate::nexus_standard::transport_parse(&mut self.heap,self.globals,input).map_err(|error|self.heap.normalize_fault(error))?;let value=self.heap.call(function,Value::Undefined,&[input])?;crate::nexus_standard::transport_stringify(&mut self.heap,self.globals,value).map_err(|error|self.heap.normalize_fault(error))})();self.heap.end_native_frame(result.as_ref().err()).map_err(Value::heap_fault)?;result}
pub fn error_text(&mut self,error:&Value)->String{crate::nexus_standard::transport_error_text(&mut self.heap,error)}
`;
const helpers=String.raw`
use crate::nexus_values::*;
use crate::nexus_standard::{number,text,nexus_uint32,nexus_power};
#[inline(never)]
fn fault(error:HeapError)->Value{Value::heap_fault(error)}
fn reference(value:Value)->Result<Handle,Value>{match value{Value::Ref(handle)=>Ok(handle),_=>Err(Value::fault(NativeFaultKind::TypeError,"object required"))}}
fn nexus_property_key(value:&Value)->Result<Key,Value>{match value{Value::Symbol(id)=>Ok(Key::Symbol(*id)),_=>Ok(Key::String(text(value)?))}}
fn get(heap:&mut Heap,environment:Handle,object:Value,name:Value)->Result<Value,Value>{let key=nexus_property_key(&name)?;match object{Value::Ref(handle)=>crate::nexus_standard::read_property(heap,handle,&key),Value::String(text)=>{if key==Key::text("length"){return Ok(Value::Number(text.len() as f64))}if let Key::String(units)=&key{let index=String::from_utf16(units).ok().and_then(|value|value.parse::<usize>().ok().filter(|index|index.to_string()==value));if let Some(unit)=index.and_then(|index|text.get(index)){return Ok(Value::utf16(vec![*unit]))}}heap.get_property(crate::nexus_standard::intrinsic(heap,environment,14)?,&key,Value::String(text))},Value::Null|Value::Undefined=>Err(Value::fault(NativeFaultKind::TypeError,"cannot read null or undefined")),value@Value::BigInt(_)=>heap.get_property(crate::nexus_standard::intrinsic(heap,environment,74)?,&key,value),value@Value::Number(_)=>heap.get_property(crate::nexus_standard::intrinsic(heap,environment,70)?,&key,value),_=>Ok(Value::Undefined)}}
fn binary(heap:&mut Heap,environment:Handle,operator:&str,left:Value,right:Value)->Result<Value,Value>{crate::nexus_standard::numeric_binary(heap,environment,operator,left,right)}
`+nativeCollections+applicationFlow;

// Rustc retains type-checking data for a crate. Emit bounded native
// compilation units for large applications. The only shared state is the
// original Heap. All callbacks are resolved by the static linker.
function compilationUnits(index){
 const prefix='nx_module_'+index+'_';
 const units=[],symbols=new Set();
 let pending='',sequence=0;
 function reference(id){
  const symbol=prefix+'function_'+id;
  symbols.add(symbol);
  return 'unsafe{'+symbol+'}';
 }
 function flush(){
  if(!pending)return;
  const declarations=[...symbols].map(name=>'static '+name+':NativeCode;').join('\n');
  const source=`use nexus_generated_runtime::{nexus_standard,nexus_values,nexus_import,nexus_import_url};
${helpers}
extern "Rust"{${declarations}}
${pending}`;
  const name=prefix+'unit_'+sequence++;
  units.push({name,source,identity:contentIntegrity(source)});
  pending='';symbols.clear();
 }
 return {units,reference,
  begin(){if(pending.length>=480*1024)flush()},
  emit(id,body,fragments){
    const symbol=prefix+'function_'+id;
    pending+=`mod owner_${id}{use super::*;
     ${fragments.splice(0).join('\n')}
     ${body}
     #[export_name="${symbol}"] pub static CALLBACK:NativeCode=nexus_application_function_${id}::invoke;
    }\n`;
  },
  finish(initializer){
    // Export names are based solely on the numeric identity in the emitted graph.
    pending+='mod init{use super::*;'+initializer.replace('pub fn declare_module(',`#[export_name="${prefix}declare"] pub fn declare_module(`)
      .replace('pub fn evaluate_module(',`#[export_name="${prefix}evaluate"] pub fn evaluate_module(`)+'}';
    flush();
    return `use crate::nexus_values::*;
     extern "Rust"{
      fn ${prefix}declare(heap:&mut Heap,globals:Handle)->Result<Handle,Value>;
      fn ${prefix}evaluate(heap:&mut Heap,env:Handle)->Result<Value,Value>;
     }
     pub fn declare_module(heap:&mut Heap,globals:Handle)->Result<Handle,Value>{unsafe{${prefix}declare(heap,globals)}}
     pub fn evaluate_module(heap:&mut Heap,env:Handle)->Result<Value,Value>{unsafe{${prefix}evaluate(heap,env)}}`;
  }
 };
}


export function lowerApplication(executionIr,{moduleOnly=false,dynamic=new Map(),retainSource=true,parts}={}){
 if(executionIr.imports?.length&&!moduleOnly)throw new Error('Imported application source requires a linked bundle');
 if(executionIr.schema!=='nexusengine.application-execution-ir/1'||executionIr.diagnostics.length)throw new Error('Valid application Execution IR is required');
 let chainSequence=0;
 const functions=new Map(executionIr.functions.map(record=>[record.id,record]));
 const code=id=>parts?parts.reference(id):`nexus_application_function_${Number(id)}::invoke`;
 const allocation=(id,environment='environment')=>{const fn=functions.get(id);if(!fn)throw new Error('Unknown application function');return `crate::nexus_standard::source_function(heap,${environment},${code(id)},${rustString(retainSource?fn.source??'':'')},${rustString(fn.name??'')},${fn.length??fn.parameters.length},${!!fn.constructible},${fn.selfBinding===null||fn.selfBinding===undefined?'None':`Some(${fn.selfBinding})`})?`;};
 function expression(value){
  if(value.kind==='object'||value.kind==='array'){const data=literalData(value);if(data!==null&&data.length>=4096)return `crate::nexus_standard::transport_parse(heap,environment,${rustString(data)})?`;}
  switch(value.kind){
   case 'undefined':return 'Value::Undefined';case 'null':return 'Value::Null';case 'hole':return 'Value::Hole';case 'nan':return 'Value::Number(f64::NAN)';case 'infinity':return 'Value::Number(f64::INFINITY)';
   case 'number':return `Value::Number(${Number.isInteger(value.value)&&!/[eE]/.test(String(value.value))?value.value+'.0':String(value.value)}_f64)`;
   case 'boolean':return `Value::Bool(${value.value?'true':'false'})`;
   case 'string':return validUnicode(value.units)?`Value::string(${rustString(unitsText(value.units))})`:`Value::utf16(${units(value.units)})`;
   case 'binding':return `heap.binding(environment,${value.id}).map_err(fault)?`;
   case 'packaged-import':return `{let address=${expression(value.url)};crate::nexus_import_url(heap,environment,address)?}`;
   case 'dynamic-import':{
    if(!dynamic.has(value.specifier))throw Error('Unresolved dynamic import '+value.specifier);
    return `crate::nexus_import(heap,environment,${dynamic.get(value.specifier)})?`;
   }
   case 'await':return asyncLowering.awaitExpression(value);
   case 'function':if(!functions.has(value.id))throw new Error('Unknown application function');return allocation(value.id);
   case 'bigint':return `Value::bigint(false,vec![${value.words.map(word=>word+'_u32').join(',')}])`;
   case 'regexp':return `crate::nexus_standard::regex_literal(heap,environment,${units(value.pattern)},${units(value.flags)})?`;
   case 'array':return `{let mut elements=Vec::new();${appendValues(value.elements,'elements')}Value::Ref(heap.allocate(Node::Array{prototype:Some(crate::nexus_standard::intrinsic(heap,environment,13)?),extensible:true,frozen:false,elements,properties:vec![]}).map_err(fault)?)}`;
   case 'object':return `{let object=heap.allocate(Node::Object{prototype:Some(crate::nexus_standard::intrinsic(heap,environment,11)?),extensible:true,properties:vec![]}).map_err(fault)?;${value.properties.map(item=>item.proto?`{let parent=${expression(item.proto)};match parent{Value::Null=>{heap.set_prototype(object,None).map_err(fault)?;},Value::Ref(h)=>{heap.set_prototype(object,Some(h)).map_err(fault)?;},_=>{}}}`:item.spread?`{let source=${expression(item.spread)};nexus_copy_properties(heap,object,source)?;}`:`{let key=nexus_property_key(&${expression(item.key)})?;let value=${expression(item.value)};${item.accessor?`crate::nexus_standard::define_accessor(heap,object,key,reference(value)?,${item.accessor==='get'},true)?;`:'heap.define(object,Property::data(key,value)).map_err(fault)?;'}}`).join('')}Value::Ref(object)}`;
   case 'freeze':return `{let value=${expression(value.value)};heap.freeze_object(reference(value.clone())?).map_err(fault)?;value}`;
   case 'get':return `{let object=${expression(value.object)};let key=${expression(value.key)};get(heap,environment,object,key)?}`;
   case 'chain':return chain(value,false);
   case 'class':return `{let environment=heap.environment(Some(environment)).map_err(fault)?;${value.selfBinding===null?'':`heap.declare(environment,${value.selfBinding},false).map_err(fault)?;`}let (parent,prototype_parent)=${value.derived?`{let parent=${expression(value.parent)};match parent{Value::Null=>(Some(crate::nexus_standard::intrinsic(heap,environment,12)?),None),Value::Ref(parent)=>{if !heap.is_constructor(parent).map_err(fault)?{return Err(Value::fault(NativeFaultKind::TypeError,"class extends nonconstructor"))}let prototype=match crate::nexus_standard::read_property(heap,parent,&Key::text("prototype"))?{Value::Null=>None,Value::Ref(handle)=>Some(handle),_=>return Err(Value::fault(NativeFaultKind::TypeError,"invalid superclass prototype"))};(Some(parent),prototype)},_=>return Err(Value::fault(NativeFaultKind::TypeError,"invalid class parent"))}}`:'(Some(crate::nexus_standard::intrinsic(heap,environment,12)?),Some(crate::nexus_standard::intrinsic(heap,environment,11)?))'};let prototype=heap.allocate(Node::Object{prototype:prototype_parent,extensible:true,properties:vec![]}).map_err(fault)?;let constructor=${value.constructor===null?`crate::nexus_standard::class_constructor(heap,environment,${value.derived},${JSON.stringify(value.name)},0)?`:allocation(value.constructor)};let constructor=reference(constructor)?;heap.set_function_source(constructor,FunctionSource::Source(${rustString(value.source)})).map_err(fault)?;heap.set_constructor(constructor,Constructor::${value.derived?'Derived':'Class'}).map_err(fault)?;heap.set_prototype(constructor,parent).map_err(fault)?;heap.define(constructor,Property{accessor:None,key:Key::text("prototype"),value:Value::Ref(prototype),enumerable:false,writable:false,configurable:false}).map_err(fault)?;heap.define(constructor,Property{accessor:None,key:Key::text("name"),value:Value::utf16(${units(Array.from({length:value.name.length},(_,index)=>value.name.charCodeAt(index)))}),enumerable:false,writable:false,configurable:true}).map_err(fault)?;heap.define(prototype,Property{accessor:None,key:Key::text("constructor"),value:Value::Ref(constructor),enumerable:false,writable:true,configurable:true}).map_err(fault)?;heap.declare(environment,35,false).map_err(fault)?;heap.initialize(environment,35,Value::Ref(constructor)).map_err(fault)?;${value.methods.map(method=>`{let key=nexus_property_key(&${expression(method.key)})?;let value=${allocation(method.function)};${method.accessor?`crate::nexus_standard::define_accessor(heap,${method.static?'constructor':'prototype'},key,reference(value)?,${method.accessor==='get'},false)?;`:`heap.define(${method.static?'constructor':'prototype'},Property{accessor:None,key,value,enumerable:false,writable:true,configurable:true}).map_err(fault)?;`}}`).join('')}${value.selfBinding===null?'':`heap.initialize(environment,${value.selfBinding},Value::Ref(constructor)).map_err(fault)?;`}Value::Ref(constructor)}`;
   case 'instanceof':return `{let value=${expression(value.value)};let constructor=${expression(value.constructor)};Value::Bool(heap.instance_of(value,reference(constructor)?)?)}`;
   case 'construct':return `{let constructor=${expression(value.callee)};let mut arguments=Vec::new();${appendValues(value.args,'arguments')}let constructor=match constructor{Value::Ref(handle)if matches!(heap.node(handle),Ok(Node::Function{..}))=>handle,_=>return Err(crate::nexus_standard::native_type_error(heap,environment,"Value is not a constructor"))};if !heap.is_constructor(constructor).map_err(fault)?{return Err(crate::nexus_standard::native_type_error(heap,environment,"Value is not a constructor"))}let fallback=crate::nexus_standard::intrinsic(heap,environment,11)?;heap.construct(constructor,&arguments,constructor,fallback)?}`;
   case 'call':return `{${callReference(value.callee)}let mut arguments=Vec::new();${appendValues(value.args,'arguments')}heap.call(reference(function)?,receiver,&arguments)?}`;
   case 'template':return `{let mut units=text(&${expression(value.head)})?;${value.spans.map(span=>`{let value=${expression(span.value)};units.extend(text(&value)?);units.extend(text(&${expression(span.tail)})?);}`).join('')}Value::utf16(units)}`;
   case 'nullish-equality':return `{let value=${expression(value.value)};Value::Bool(${value.equal?'':'!'}matches!(&value,Value::Null|Value::Undefined))}`;
   case 'has':return `{let property=${expression(value.key)};let object=${expression(value.object)};Value::Bool(heap.has_property(reference(object)?,&nexus_property_key(&property)?).map_err(fault)?)}`;
   case 'delete':return value.value.kind==='get'?`{let object=${expression(value.value.object)};let property=${expression(value.value.key)};let removed=match object{Value::Ref(object)=>heap.delete_property(object,&nexus_property_key(&property)?).map_err(fault)?,Value::Null|Value::Undefined=>return Err(Value::fault(NativeFaultKind::TypeError,"cannot delete null or undefined property")),Value::String(units)=>{let property=nexus_property_key(&property)?;if property==Key::text("length"){false}else if let Key::String(key)=property{let index=String::from_utf16(&key).ok().and_then(|value|value.parse::<usize>().ok().filter(|index|index.to_string()==value));!index.is_some_and(|index|index<units.len())}else{true}},_=>true};if !removed{return Err(Value::fault(NativeFaultKind::TypeError,"property is not configurable"))}Value::Bool(true)}`:`{let _=${expression(value.value)};Value::Bool(true)}`;
   case 'typeof':return `{let value=${expression(value.value)};Value::string(match &value{Value::Undefined=>"undefined",Value::Null=>"object",Value::Bool(_)=>"boolean",Value::Number(_)=>"number",Value::BigInt(_)=>"bigint",Value::Fault(_)=>"object",Value::String(_)=>"string",Value::Symbol(_)=>"symbol",Value::Ref(handle)=>if matches!(heap.node(*handle).map_err(fault)?,Node::Function{..}){"function"}else{"object"},Value::Hole=>"undefined"})}`;
   case 'void':return `{let _=${expression(value.value)};Value::Undefined}`;
   case 'sequence':return `{let _=${expression(value.left)};${expression(value.right)}}`;
   case 'update':{
    const binding=value.target.kind==='binding';
    const target=binding?'':`let receiver=${expression(value.target.object)};let property=${expression(value.target.key)};`;
    const before=binding?expression(value.target):'get(heap,environment,receiver.clone(),property.clone())?';
    return `{${target}let previous=${before};let primitive=crate::nexus_standard::to_primitive(heap,&previous,false)?;let previous=if matches!(&primitive,Value::BigInt(_)){primitive}else{Value::Number(number(&primitive)?)};let one=if matches!(&previous,Value::BigInt(_)){Value::bigint(false,vec![1])}else{Value::Number(1.0)};let next=binary(heap,environment,${JSON.stringify(value.increment?'+':'-')},previous.clone(),one)?;${binding?`heap.assign(environment,${value.target.id},next.clone()).map_err(fault)?;`:'crate::nexus_standard::put_property(heap,reference(receiver)?,nexus_property_key(&property)?,next.clone())?;'}${value.prefix?'next':'previous'}}`;
   }
   case 'conditional':return `{let condition=${expression(value.condition)};if condition.truthy(){${expression(value.yes)}}else{${expression(value.no)}}}`;
   case 'binary':if(['&&','||','??'].includes(value.operator)){const condition=value.operator==='&&'?'left.truthy()':value.operator==='||'?'!left.truthy()':'matches!(&left,Value::Null|Value::Undefined)';return `{let left=${expression(value.left)};if ${condition}{${expression(value.right)}}else{left}}`;}return `{let left=${expression(value.left)};let right=${expression(value.right)};binary(heap,environment,${JSON.stringify(value.operator)},left,right)?}`;
   case 'unary':return `{let value=${expression(value.value)};${value.operator==='!'?'Value::Bool(!value.truthy())':`crate::nexus_standard::numeric_unary(heap,environment,${JSON.stringify(value.operator)},value)?`}}`;
   case 'assign-pattern':return `{let assigned=${expression(value.right)};${bind(value.pattern,'assigned.clone()',false)}assigned}`;
   case 'assign':{
    const binding=value.left.kind==='binding';
    const target=binding?'':`let receiver=${expression(value.left.object)};let property=${expression(value.left.key)};`;
    const before=value.operator==='='?'':`let previous=${binding?expression(value.left):'get(heap,environment,receiver.clone(),property.clone())?'};`;
    const result=value.operator==='='?expression(value.right):`{let right=${expression(value.right)};binary(heap,environment,${JSON.stringify(value.operator.slice(0,-1))},previous,right)?}`;
    const assign=binding?`heap.assign(environment,${value.left.id},value.clone()).map_err(fault)?;`:'crate::nexus_standard::put_property(heap,reference(receiver)?,nexus_property_key(&property)?,value.clone())?;';
    if(['&&=','||=','??='].includes(value.operator)){const condition=value.operator==='&&='?'previous.truthy()':value.operator==='||='?'!previous.truthy()':'matches!(&previous,Value::Null|Value::Undefined)';return `{${target}${before}if ${condition}{let value=${expression(value.right)};${assign}value}else{previous}}`;}
    return `{${target}${before}let value=${result};${assign}value}`;
   }
   default:throw new Error('Unknown application expression: '+value.kind);
  }
 }
 // Parentheses preserve a property reference, unlike conditional/comma values.
 // Carry its receiver until the call, including through an optional-chain boundary.
 function appendValues(values,target){return values.map(value=>`{let value=${expression(value.kind==='spread'?value.value:value)};${value.kind==='spread'?`nexus_spread(heap,environment,&mut ${target},value)?;`:`nexus_append(heap,&mut ${target},value)?;`}}`).join('');}
 function callReference(value){
  if(value.kind==='get')return `let receiver=${expression(value.object)};let property=${expression(value.key)};let function=get(heap,environment,receiver.clone(),property)?;`;
  if(value.kind==='chain')return `let (function,receiver)=${chain(value,true)};`;
  return `let receiver=Value::Undefined;let function=${expression(value)};`;
 }
 function chain(value,asReference){
  const label='nexus_chain_'+(++chainSequence);
  const absent=asReference?'(Value::Undefined,Value::Undefined)':'Value::Undefined';
  return `'${label}: {let (mut current,mut receiver)={${callReference(value.base)}(function,receiver)};${value.steps.map(step=>`${step.optional?`if matches!(&current,Value::Null|Value::Undefined){break '${label} ${absent};}`:''}${step.kind==='get'?`receiver=current.clone();let property=${expression(step.key)};current=get(heap,environment,current,property)?;`:`let mut arguments=Vec::new();${appendValues(step.args,'arguments')}current=heap.call(reference(current)?,receiver,&arguments)?;receiver=Value::Undefined;`}`).join('')}${asReference?'(current,receiver)':'current'}}`;
 }
 const fragments=[];let canPartition=true;
 function fragment(code,type='NexusApplicationFlow'){
  const name='nexus_application_fragment_'+fragments.length;
  fragments.push(`#[allow(unused_variables,unused_mut,unused_assignments,unreachable_code)]#[inline(never)]fn ${name}(heap:&mut Heap,environment:Handle)->Result<${type},Value>{${code}}`);
  return `${name}(heap,environment)?`;
 }
 function partition(pieces){
  if(!canPartition||pieces.length<24&&pieces.reduce((size,piece)=>size+piece.length,0)<32768)return pieces.join('\n');
  const chunks=[];for(let i=0;i<pieces.length;i+=16){const code=pieces.slice(i,i+16).join('\n');chunks.push(`{let flow=${fragment(code+'Ok(NexusApplicationFlow::Normal)')};if !matches!(&flow,NexusApplicationFlow::Normal){return Ok(flow);}}`);}return chunks.join('\n');
 }
 function definitions(body){
  const pieces=[...body.declarations.map(binding=>`heap.declare(environment,${binding.id},${binding.mutable}).map_err(fault)?;${binding.initialParameter!==undefined?`{let value=heap.binding(environment,${binding.initialParameter}).map_err(fault)?;heap.initialize(environment,${binding.id},value).map_err(fault)?;}`:binding.initializeUndefined?`heap.initialize(environment,${binding.id},Value::Undefined).map_err(fault)?;`:""}`),...body.functions.map(item=>`{let value=${allocation(item.function)};heap.initialize(environment,${item.binding},value).map_err(fault)?;}`)];
  if(pieces.length<32)return pieces.join('\n');
  const chunks=[];for(let i=0;i<pieces.length;i+=16)chunks.push(fragment(pieces.slice(i,i+16).join('\n')+'Ok(())','()')+';');return chunks.join('\n');
 }

 let asyncLowering;
 const {bind}=createApplicationPatterns({expression});
 const {completion}=createApplicationStatements({expression,definitions,bind,partition,withExceptionFrame:(frame,emit)=>asyncLowering.withExceptionFrame(frame,emit)});
 asyncLowering=createApplicationAsync({expression,completion});
 const parameterSetup=fn=>`${fn.argumentsId?`{
  heap.check_array_length(arguments.len()).map_err(fault)?;
  let list=heap.allocate(Node::Array{prototype:Some(crate::nexus_standard::intrinsic(heap,environment,13)?),extensible:true,frozen:false,elements:arguments.to_vec(),properties:vec![]}).map_err(fault)?;
  heap.declare(environment,${fn.argumentsId},true).map_err(fault)?;
  heap.initialize(environment,${fn.argumentsId},Value::Ref(list)).map_err(fault)?;
 }`:''}${fn.arrow?'':'heap.declare(environment,0,false).map_err(fault)?;heap.initialize(environment,0,this).map_err(fault)?;'}${fn.parameters.flatMap(parameter=>parameter.pattern?parameter.bindings:[parameter.id]).map(id=>`heap.declare(environment,${id},true).map_err(fault)?;`).join('')}${fn.parameters.map((parameter,index)=>`{let mut value=${parameter.rest?`{let values=arguments.get(${index}..).unwrap_or(&[]);heap.check_array_length(values.len()).map_err(fault)?;Value::Ref(heap.allocate(Node::Array{prototype:Some(crate::nexus_standard::intrinsic(heap,environment,13)?),extensible:true,frozen:false,elements:values.to_vec(),properties:vec![]}).map_err(fault)?)}`:`arguments.get(${index}).cloned().unwrap_or(Value::Undefined)`};${parameter.default?`if matches!(&value,Value::Undefined){value=${expression(parameter.default)};}`:''}${parameter.pattern?bind(parameter.pattern,'value',true):`heap.initialize(environment,${parameter.id},value).map_err(fault)?;`}}`).join('')}`;
 const bodies=executionIr.functions.map(fn=>{
  parts?.begin();
  asyncLowering.begin(fn);canPartition=!fn.asynchronous;
  const release=!scopeCreatesCapture({parameters:fn.parameters,body:fn.body});
  const parameters=parameterSetup(fn);
  const prelude=fn.separateParameterEnvironment&&!release?'let environment=heap.environment(Some(environment)).map_err(fault)?;':'';
  const flow=completion(fn.body,fn.separateParameterEnvironment&&release);
  const cleanup='heap.compiler_release_environment(function_environment).map_err(fault)?;';
  const body=fn.asynchronous?`let target=crate::nexus_standard::async_promise_new(heap,environment)?;heap.declare(environment,97,false).map_err(fault)?;heap.initialize(environment,97,Value::Ref(target)).map_err(fault)?;let function_result=(||->Result<NexusApplicationFlow,Value>{${parameters}${prelude}Ok(${flow})})();match function_result{Ok(NexusApplicationFlow::Suspend)=>{},Ok(NexusApplicationFlow::Normal)=>crate::nexus_standard::async_promise_complete(heap,environment,target,Value::Undefined,false)?,Ok(NexusApplicationFlow::Return(value))=>crate::nexus_standard::async_promise_complete(heap,environment,target,value,false)?,Ok(NexusApplicationFlow::Throw(value))|Err(value)=>crate::nexus_standard::async_promise_complete(heap,environment,target,value,true)?,_=>return Err(Value::fault(NativeFaultKind::TypeError,"Invalid compiled async flow"))}${cleanup}Ok(Value::Ref(target))`:`let function_result=(||->Result<Value,Value>{${parameters}${prelude}nexus_finish(${flow})})();${cleanup}function_result`;
  const resumes=asyncLowering.finish();
  const bodySource=`mod nexus_application_function_${Number(fn.id)}{use super::*;#[allow(unused_variables,unused_mut,unused_assignments,unreachable_code)]\n#[inline(never)]pub(super) fn invoke(heap:&mut Heap,parent:Handle,this:Value,arguments:&[Value])->Result<Value,Value>{let function_environment=heap.environment(Some(parent)).map_err(fault)?;let environment=function_environment;${body}}${resumes}}`;
  if(!parts)return bodySource;
  parts.emit(fn.id,bodySource,fragments);
  return '';
 }).join('\n');
 canPartition=true;
 const exportLookup=records=>{const sorted=[...records].sort((a,b)=>Buffer.compare(Buffer.from(a.name),Buffer.from(b.name)));return `const EXPORTS:&[(&str,u32)]=&[${sorted.map(item=>`(${rustString(item.name)},${item.id})`).join(',')}];let index=EXPORTS.binary_search_by(|(candidate,_)|candidate.cmp(&name)).map_err(|_|Value::string("Unknown application export"))?;self.heap.binding(environment,EXPORTS[index].1).map_err(fault)`;};
 const exported=exportLookup(executionIr.exports);
 parts?.begin();
 let moduleSource=`${parts?'':helpers}\n${bodies}\npub fn declare_module(heap:&mut Heap,globals:Handle)->Result<Handle,Value>{let environment=heap.environment(Some(globals)).map_err(fault)?;heap.declare(environment,0,false).map_err(fault)?;heap.initialize(environment,0,Value::Undefined).map_err(fault)?;${definitions(executionIr.body)}Ok(environment)}\n#[allow(unused_variables)]\npub fn evaluate_module(heap:&mut Heap,environment:Handle)->Result<Value,Value>{nexus_finish(${completion({declarations:[],functions:[],statements:executionIr.body.statements})})}\n`;
 moduleSource=fragments.join('\n')+'\n'+moduleSource;
 if(parts)return {moduleSource:parts.finish(moduleSource)};
 const source=`pub mod nexus_values;\nmod nexus_standard{${nativeStandardRuntime}}\npub use nexus_standard::NfcCodepointStringHost;\n${moduleSource}\npub struct NexusApplication{pub heap:Heap,module:Root,globals:Handle}\nimpl NexusApplication{pub fn new(limits:Limits)->Result<Self,Value>{Self::from_heap(Heap::new(limits).map_err(fault)?)}pub fn from_heap(mut heap:Heap)->Result<Self,Value>{let initialized=(||->Result<(Handle,Root),Value>{let globals=nexus_standard::create(&mut heap)?;let environment=declare_module(&mut heap,globals)?;let module=heap.root(Value::Ref(environment)).map_err(fault)?;evaluate_module(&mut heap,environment).map_err(|value|heap.normalize_fault(value))?;Ok((globals,module))})();match initialized{Ok((globals,module))=>Ok(Self{heap,module,globals}),Err(error)=>{if matches!(&error,Value::Ref(_)){Err(Value::string(&nexus_standard::transport_error_text(&mut heap,&error)))}else{Err(error)}}}}#[inline(never)]pub fn export(&self,name:&str)->Result<Value,Value>{let environment=reference(self.heap.rooted(self.module).map_err(fault)?)?;${exported}}${transportMethods}}\n`;
 const payload={schema:'nexusengine.application-rust/1',sourceExecutionIrHash:executionIr.contentHash,status:'experimental-native-application',semanticParity:false,nativeSources,nativeLibraries,nativeNotices,requirements:['complete-native-stdlib','application-target-and-transport-provider'],exports:executionIr.exports,valueRuntimeIntegrity:contentIntegrity(nativeValueRuntime),sourceIntegrity:contentIntegrity(source)};
 return Object.freeze({...payload,source,moduleSource,contentHash:contentIntegrity(stableJson(payload))});
}

// Compile entrypoints and suspended imports to statically linked function calls.
// Each worker creates its own application heap, including its own module cache.
function moduleInitializers(bundle, modules, indices) {
 const eager=modules.map(m=>[...new Set(bundle.links.filter(link=>link.from===m.entry&&link.kind!=='dynamic').map(l=>indices.get(l.to)))]);
 const run=modules.map((m,i)=>`${i}=>{
    ${eager[i].map(k=>`nexus_start(heap,globals,${k})?;`).join('\n')}
    nexus_module_${i}::evaluate_module(heap,environment)?;
 }`).join(',\n');
 return `
fn nexus_start(heap:&mut Heap,globals:Handle,index:u32)->Result<Value,Value>{
 let slot=0x70000000+index*4;
 let state=heap.binding(globals,slot).map_err(fault)?;
 let namespace=heap.binding(globals,slot+1).map_err(fault)?;
 match state{
   Value::Bool(true)=>return Ok(namespace),
   Value::Bool(false)=>return Err(heap.binding(globals,slot+2).map_err(fault)?),
   _=>()
 }
 // Mark evaluating before descending through cyclic live bindings.
 heap.assign(globals,slot,Value::Bool(true)).map_err(fault)?;
 let environment=nexus_standard::intrinsic(heap,globals,slot+3)?;
 let outcome=(||->Result<(),Value>{match index{${run},_=>return Err(Value::string("Missing compiled module"))} Ok(())})();
 if let Err(error)=outcome{
  let error=heap.normalize_fault(error);
  heap.assign(globals,slot,Value::Bool(false)).map_err(fault)?;
  heap.assign(globals,slot+2,error.clone()).map_err(fault)?;
  return Err(error)
 }
 Ok(namespace)
}
pub fn nexus_import_url(heap:&mut Heap,environment:Handle,address:Value)->Result<Value,Value>{
 let value=nexus_standard::to_primitive(heap,&address,true)?;
 let text=String::from_utf16_lossy(&nexus_standard::text(&value)?);
 let index=match text.strip_prefix("asset:///").unwrap_or(&text){
  ${modules.map((m,i)=>`${rustString(m.entry)}=>${i},`).join('\n')}
  _=>{
    let target=nexus_standard::async_promise_new(heap,environment)?;
    nexus_standard::async_promise_complete(heap,environment,target,Value::fault(NativeFaultKind::TypeError,"Module outside the compiled closure"),true)?;
    return Ok(Value::Ref(target))
  }
 };
 nexus_import(heap,environment,index)
}
pub fn nexus_import(heap:&mut Heap,environment:Handle,index:u32)->Result<Value,Value>{
 let target=nexus_standard::async_promise_new(heap,environment)?;
 let globals=nexus_standard::intrinsic(heap,environment,0x6fffffff)?;
 let result=nexus_start(heap,globals,index);
 let failed=result.is_err();
 nexus_standard::async_promise_complete(heap,environment,target,result.unwrap_or_else(|v|v),failed)?;
 Ok(Value::Ref(target))
}`;
}


export function lowerApplicationBundle(bundle,{provider='',install='',entrypoints='',retainSource=true,split=false}={}){
 if(bundle.schema!=='nexusengine.application-bundle-ir/1'||bundle.diagnostics.length)throw new Error('Valid application bundle IR is required');
 const modules=[...bundle.modules].sort((a,b)=>a.entry<b.entry?-1:a.entry>b.entry?1:0),indices=new Map(modules.map((module,index)=>[module.entry,index]));
 const partitions=split?modules.map((_,i)=>compilationUnits(i)):[];
 const lowered=modules.map((module,index)=>lowerApplication({...module,schema:'nexusengine.application-execution-ir/1'},{moduleOnly:true,retainSource,parts:partitions[index],dynamic:new Map(bundle.links.filter(l=>l.from===module.entry&&l.kind==='dynamic').map(l=>[l.specifier,indices.get(l.to)]))}));
 if(install&&indices.has('nexus:platform')){
  const workers=(bundle.workers??[]).map(name=>`(${rustString(name)},${indices.get(name)})`);
  provider+='\nconst NX_PLATFORM:u32='+indices.get('nexus:platform')+';\nconst NX_WORKERS:&[(&str,u32)]=&['+workers.join(',')+'];';
 }
 const entry=indices.get(bundle.entry);if(entry===undefined)throw new Error('Unknown application bundle entry');
 const exports=modules[entry].exports;
 const exported=`const EXPORTS:&[(&str,u32)]=&[${[...exports].sort((a,b)=>Buffer.compare(Buffer.from(a.name),Buffer.from(b.name))).map(item=>`(${rustString(item.name)},${item.id})`).join(',')}];let index=EXPORTS.binary_search_by(|(candidate,_)|candidate.cmp(&name)).map_err(|_|Value::string("Unknown application export"))?;self.heap.binding(environment,EXPORTS[index].1).map_err(fault)`;
 const source=`pub mod nexus_values;\npub mod nexus_standard{${nativeStandardRuntime}\n${provider}}\n${moduleInitializers(bundle,modules,indices)}\n${entrypoints}\npub use nexus_standard::NfcCodepointStringHost;\nuse nexus_values::*;\n${lowered.map((item,index)=>`mod nexus_module_${index}{${item.moduleSource}}`).join('\n')}\n#[inline(never)]
fn fault(error:HeapError)->Value{Value::heap_fault(error)}\npub struct NexusApplication{pub heap:Heap,modules:Vec<Root>,globals:Handle}\nimpl NexusApplication{pub fn new(limits:Limits)->Result<Self,Value>{Self::from_heap(Heap::new(limits).map_err(fault)?)}pub fn from_heap(heap:Heap)->Result<Self,Value>{Self::with_entry(heap,${entry})} pub fn with_entry(mut heap:Heap,entry:u32)->Result<Self,Value>{let initialized=(||->Result<(Handle,Vec<Root>),Value>{let globals=nexus_standard::create(&mut heap)?;
heap.declare(globals,0x6fffffff,false).map_err(fault)?;
heap.initialize(globals,0x6fffffff,Value::Ref(globals)).map_err(fault)?;
${install}
let mut environments=Vec::new();let mut namespaces=Vec::new();let mut roots=Vec::new();${modules.map((module,index)=>`let environment=nexus_module_${index}::declare_module(&mut heap,globals)?;environments.push(environment);roots.push(heap.root(Value::Ref(environment)).map_err(fault)?);`).join('')}${modules.map((module,index)=>`let namespace=heap.allocate(Node::Namespace{environment:environments[${index}],exports:vec![${[...module.exports].sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:0).map(item=>`(Key::String(${units(Array.from({length:item.name.length},(_,position)=>item.name.charCodeAt(position)))}),${item.id})`).join(',')}]}).map_err(fault)?;namespaces.push(namespace);roots.push(heap.root(Value::Ref(namespace)).map_err(fault)?);`).join('')}${bundle.links.filter(link=>link.id!==null).map(link=>link.kind==='namespace'?`heap.initialize(environments[${indices.get(link.from)}],${link.id},Value::Ref(namespaces[${indices.get(link.to)}])).map_err(fault)?;`:`heap.alias(environments[${indices.get(link.from)}],${link.id},environments[${indices.get(link.to)}],${link.targetId}).map_err(fault)?;`).join('')}for (i,env) in environments.iter().enumerate(){
 let slot=0x70000000+(i as u32)*4;
 for (key,value) in [(slot,Value::Undefined),(slot+1,Value::Ref(namespaces[i])),(slot+2,Value::Undefined),(slot+3,Value::Ref(*env))]{
  heap.declare(globals,key,key==slot||key==slot+2).map_err(fault)?;
  heap.initialize(globals,key,value).map_err(fault)?;
 }
}
nexus_start(&mut heap,globals,entry)?;
Ok((globals,roots))})();match initialized{Ok((globals,roots))=>Ok(Self{heap,modules:roots,globals}),Err(error)=>{if matches!(&error,Value::Ref(_)){Err(Value::string(&nexus_standard::transport_error_text(&mut heap,&error)))}else{Err(error)}}}}#[inline(never)]pub fn export(&self,name:&str)->Result<Value,Value>{let environment=match self.heap.rooted(self.modules[${entry}]).map_err(fault)?{Value::Ref(value)=>value,_=>return Err(Value::string("Invalid module root"))};${exported}}${transportMethods}}\n`;
 const emitted=partitions.flatMap(p=>p.units);
 const payload={schema:'nexusengine.application-rust/1',sourceExecutionIrHash:bundle.contentHash,status:'experimental-native-application',semanticParity:false,nativeSources,nativeLibraries,nativeNotices,requirements:['complete-native-stdlib','application-target-and-transport-provider'],exports,valueRuntimeIntegrity:contentIntegrity(nativeValueRuntime),sourceIntegrity:contentIntegrity(source),unitHashes:emitted.map(u=>u.identity)};return Object.freeze({...payload,source,units:emitted,contentHash:contentIntegrity(stableJson(payload))});
}
