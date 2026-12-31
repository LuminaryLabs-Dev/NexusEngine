import {nativePromiseRuntime} from './native-promises.js';
import {nativeDateRuntime} from './native-date.js';
import {nativeUrlRuntime} from './native-url.js';
import {nativeBufferRuntime} from './native-buffers.js';
import {nativeFaultProvider} from './native-faults.js';
import {nativeBigIntRuntime} from './native-bigints.js';
import {nativeRegexRuntime} from './native-regex.js';
import {nativeNumberRuntime} from './native-numbers.js';
import {nativeStringRuntime} from './native-strings.js';
import {nativeArrayAdvancedRuntime} from './native-array-advanced.js';
import {nativeJsonRuntime} from './native-json.js';
import {nativeCloneRuntime} from './native-clone.js';
import {nativeMapSetRuntime} from './native-map-set.js';
import {nativeErrorLibrary} from './native-error-library.js';
import {nativeArrayRuntime} from './native-arrays.js';
import {nativeObjectRuntime} from './native-objects.js';
// Native standard-library providers shared by all source modules in one realm.
// This module contains Rust implementations, not source or opcode evaluation.
export const nativeStandardRuntime=String.raw`use crate::nexus_values::*;
pub fn number(value:&Value)->Result<f64,Value>{match value{Value::Number(value)=>Ok(*value),Value::Bool(value)=>Ok(if *value{1.0}else{0.0}),Value::Null=>Ok(0.0),Value::String(value)=>Ok(string_number(value)),Value::Undefined=>Ok(f64::NAN),_=>Err(Value::fault(NativeFaultKind::TypeError,"Value cannot be converted to Number"))}}
pub fn text(value:&Value)->Result<Vec<u16>,Value>{Ok(match value{Value::String(value)=>(**value).clone(),Value::Undefined=>"undefined".encode_utf16().collect(),Value::Null=>"null".encode_utf16().collect(),Value::Bool(value)=>if *value{"true"}else{"false"}.encode_utf16().collect(),Value::Number(value)=>ryu_js::Buffer::new().format(*value).encode_utf16().collect(),Value::BigInt(value)=>bigint_text(value,10),_=>return Err(Value::string("Native object conversion provider pending"))})}
pub fn nexus_uint32(value:f64)->u32{if !value.is_finite()||value==0.0{0}else{value.trunc().rem_euclid(4294967296.0)as u32}}
pub fn nexus_power(base:f64,exponent:f64)->f64{
 if exponent.is_nan(){return f64::NAN}if exponent==0.0{return 1.0}if base.is_nan(){return f64::NAN}
 let odd=exponent.is_finite()&&exponent.fract()==0.0&&exponent.abs()%2.0==1.0;
 if exponent.is_infinite(){return if base.abs()==1.0{f64::NAN}else if (base.abs()>1.0)==exponent.is_sign_positive(){f64::INFINITY}else{0.0}}
 if base.is_infinite()||base==0.0{let magnitude=if (base.is_infinite())==(exponent>0.0){f64::INFINITY}else{0.0};return if base.is_sign_negative()&&odd{-magnitude}else{magnitude}}
 if base<0.0&&exponent.fract()!=0.0{return f64::NAN}base.powf(exponent)
}
#[inline(never)]
fn fault(error:HeapError)->Value{Value::heap_fault(error)}
fn argument(args:&[Value],index:usize)->&Value{args.get(index).unwrap_or(&Value::Undefined)}
fn white(unit:u16)->bool{matches!(unit,0x0009..=0x000d|0x0020|0x00a0|0x1680|0x2000..=0x200a|0x2028|0x2029|0x202f|0x205f|0x3000|0xfeff)}
fn radix_number(digits:&[u8],width:usize)->f64{
 let radix=1u8<<width;let mut count=0usize;let mut mantissa=0u64;let mut guard=false;let mut sticky=false;
 if digits.is_empty(){return f64::NAN}
 for digit in digits{let value=match digit{b'0'..=b'9'=>digit-b'0',b'a'..=b'f'=>digit-b'a'+10,b'A'..=b'F'=>digit-b'A'+10,_=>return f64::NAN};if value>=radix{return f64::NAN}
  for index in (0..width).rev(){let bit=(value>>index)&1;if count==0&&bit==0{continue}count+=1;if count<=53{mantissa=(mantissa<<1)|u64::from(bit)}else if count==54{guard=bit!=0}else{sticky|=bit!=0}}
 }
 if count<=53{return mantissa as f64}if guard&&(sticky||mantissa&1!=0){mantissa+=1}if count>1076{return f64::INFINITY}(mantissa as f64)*2f64.powi((count-53)as i32)
}
fn string_number(units:&[u16])->f64{
 let start=units.iter().position(|unit|!white(*unit)).unwrap_or(units.len());let end=units.iter().rposition(|unit|!white(*unit)).map(|index|index+1).unwrap_or(start);
 let text=match String::from_utf16(&units[start..end]){Ok(value)=>value,Err(_)=>return f64::NAN};if text.is_empty(){return 0.0}
 match text.as_str(){"Infinity"|"+Infinity"=>return f64::INFINITY,"-Infinity"=>return f64::NEG_INFINITY,_=>{}}
 let bytes=text.as_bytes();if bytes.len()>=2&&bytes[0]==b'0'{match bytes[1]{b'x'|b'X'=>return radix_number(&bytes[2..],4),b'o'|b'O'=>return radix_number(&bytes[2..],3),b'b'|b'B'=>return radix_number(&bytes[2..],1),_=>{}}}
 let mut index=usize::from(matches!(bytes.first(),Some(b'+')|Some(b'-')));let mut digits=0;
 while index<bytes.len()&&bytes[index].is_ascii_digit(){index+=1;digits+=1}
 if bytes.get(index)==Some(&b'.'){index+=1;while index<bytes.len()&&bytes[index].is_ascii_digit(){index+=1;digits+=1}}
 if digits==0{return f64::NAN}if matches!(bytes.get(index),Some(b'e')|Some(b'E')){index+=1;if matches!(bytes.get(index),Some(b'+')|Some(b'-')){index+=1}let start=index;while index<bytes.len()&&bytes[index].is_ascii_digit(){index+=1}if start==index{return f64::NAN}}
 if index!=bytes.len(){return f64::NAN}text.parse().unwrap_or(f64::NAN)
}
fn function(heap:&mut Heap,environment:Handle,code:NativeCode,name:&str,length:usize)->Result<Value,Value>{
 let properties=vec![Property{accessor:None,key:Key::text("name"),value:Value::string(name),enumerable:false,writable:false,configurable:true},Property{accessor:None,key:Key::text("length"),value:Value::Number(length as f64),enumerable:false,writable:false,configurable:true}];
 Ok(Value::Ref(heap.allocate(Node::Function{source:FunctionSource::Native(name.encode_utf16().collect()),constructor:Constructor::None,prototype:match heap.binding(environment,12){Ok(Value::Ref(handle))=>Some(handle),Err(HeapError::MissingBinding)=>None,_=>return Err(Value::string("Invalid function prototype"))},environment,code,extensible:true,properties}).map_err(fault)?))
}
fn method(heap:&mut Heap,object:Handle,environment:Handle,name:&str,length:usize,code:NativeCode)->Result<(),Value>{let value=function(heap,environment,code,name,length)?;heap.define(object,Property{accessor:None,key:Key::text(name),value,enumerable:false,writable:true,configurable:true}).map_err(fault)}
fn constant(heap:&mut Heap,object:Handle,name:&str,value:f64)->Result<(),Value>{heap.define(object,Property{accessor:None,key:Key::text(name),value:Value::Number(value),enumerable:false,writable:false,configurable:false}).map_err(fault)}
macro_rules! unary{($name:ident,$method:ident)=>{fn $name(_heap:&mut Heap,_environment:Handle,_this:Value,args:&[Value])->Result<Value,Value>{Ok(Value::Number(number(argument(args,0))?.$method()))}}}
unary!(math_abs,abs);unary!(math_floor,floor);unary!(math_ceil,ceil);unary!(math_trunc,trunc);unary!(math_sqrt,sqrt);unary!(math_sin,sin);unary!(math_cos,cos);unary!(math_tan,tan);unary!(math_asin,asin);unary!(math_acos,acos);unary!(math_atan,atan);unary!(math_exp,exp);unary!(math_log,ln);unary!(math_log2,log2);unary!(math_log10,log10);
fn math_max(_heap:&mut Heap,_environment:Handle,_this:Value,args:&[Value])->Result<Value,Value>{let mut result=f64::NEG_INFINITY;let mut nan=false;for value in args{let value=number(value)?;nan|=value.is_nan();if value>result||value==0.0&&result==0.0&&value.is_sign_positive(){result=value}}Ok(Value::Number(if nan{f64::NAN}else{result}))}
fn math_min(_heap:&mut Heap,_environment:Handle,_this:Value,args:&[Value])->Result<Value,Value>{let mut result=f64::INFINITY;let mut nan=false;for value in args{let value=number(value)?;nan|=value.is_nan();if value<result||value==0.0&&result==0.0&&value.is_sign_negative(){result=value}}Ok(Value::Number(if nan{f64::NAN}else{result}))}
fn math_round(_heap:&mut Heap,_environment:Handle,_this:Value,args:&[Value])->Result<Value,Value>{let value=number(argument(args,0))?;Ok(Value::Number(if !value.is_finite()||value==0.0{value}else if value>=-0.5&&value<0.0{-0.0}else{let floor=value.floor();if value-floor<0.5{floor}else{floor+1.0}}))}
fn math_sign(_heap:&mut Heap,_environment:Handle,_this:Value,args:&[Value])->Result<Value,Value>{let value=number(argument(args,0))?;Ok(Value::Number(if value==0.0||value.is_nan(){value}else if value<0.0{-1.0}else{1.0}))}
fn math_fround(_heap:&mut Heap,_environment:Handle,_this:Value,args:&[Value])->Result<Value,Value>{Ok(Value::Number(number(argument(args,0))?as f32 as f64))}
fn math_clz32(_heap:&mut Heap,_environment:Handle,_this:Value,args:&[Value])->Result<Value,Value>{Ok(Value::Number(nexus_uint32(number(argument(args,0))?).leading_zeros()as f64))}
fn math_imul(_heap:&mut Heap,_environment:Handle,_this:Value,args:&[Value])->Result<Value,Value>{let a=nexus_uint32(number(argument(args,0))?);let b=nexus_uint32(number(argument(args,1))?);Ok(Value::Number(a.wrapping_mul(b)as i32 as f64))}
fn math_pow(_heap:&mut Heap,_environment:Handle,_this:Value,args:&[Value])->Result<Value,Value>{Ok(Value::Number(nexus_power(number(argument(args,0))?,number(argument(args,1))?)))}
fn math_atan2(_heap:&mut Heap,_environment:Handle,_this:Value,args:&[Value])->Result<Value,Value>{Ok(Value::Number(number(argument(args,0))?.atan2(number(argument(args,1))?)))}
// Use the platform's robust hypot primitive, as the pinned Quest reference does.
// Scaling then summing squares changes final rounding for ordinary mesh normals.
fn math_hypot(_heap:&mut Heap,_environment:Handle,_this:Value,args:&[Value])->Result<Value,Value>{let values=args.iter().map(number).collect::<Result<Vec<_>,_>>()?;let mut result=values.first().copied().unwrap_or(0.0).abs();for value in values.iter().skip(1){result=result.hypot(*value);}Ok(Value::Number(result))}
fn math_random(_heap:&mut Heap,_environment:Handle,_this:Value,_args:&[Value])->Result<Value,Value>{
 #[cfg(unix)]{use std::io::Read;let mut bytes=[0u8;8];std::fs::File::open("/dev/urandom").and_then(|mut file|file.read_exact(&mut bytes)).map_err(|_|Value::string("Native host entropy is unavailable"))?;return Ok(Value::Number((u64::from_le_bytes(bytes)>>11)as f64/9007199254740992.0));}
 #[cfg(not(unix))]{Err(Value::string("Native Math.random requires a supported host entropy provider"))}
}
fn number_constructor(heap:&mut Heap,_environment:Handle,_this:Value,args:&[Value])->Result<Value,Value>{Ok(Value::Number(if args.is_empty(){0.0}else{match to_primitive(heap,&args[0],false)?{Value::BigInt(value)=>bigint_number(&value),value=>number(&value)?}}))}
fn number_finite(_heap:&mut Heap,_environment:Handle,_this:Value,args:&[Value])->Result<Value,Value>{Ok(Value::Bool(matches!(argument(args,0),Value::Number(value) if value.is_finite())))}
fn number_integer(_heap:&mut Heap,_environment:Handle,_this:Value,args:&[Value])->Result<Value,Value>{Ok(Value::Bool(matches!(argument(args,0),Value::Number(value) if value.is_finite()&&value.fract()==0.0)))}
fn number_safe(_heap:&mut Heap,_environment:Handle,_this:Value,args:&[Value])->Result<Value,Value>{Ok(Value::Bool(matches!(argument(args,0),Value::Number(value) if value.is_finite()&&value.fract()==0.0&&value.abs()<=9007199254740991.0)))}
fn number_nan(_heap:&mut Heap,_environment:Handle,_this:Value,args:&[Value])->Result<Value,Value>{Ok(Value::Bool(matches!(argument(args,0),Value::Number(value) if value.is_nan())))}
fn string_constructor(heap:&mut Heap,_environment:Handle,_this:Value,args:&[Value])->Result<Value,Value>{Ok(Value::utf16(if args.is_empty(){vec![]}else{to_text(heap,&args[0])?}))}
fn boolean_constructor(_heap:&mut Heap,_environment:Handle,_this:Value,args:&[Value])->Result<Value,Value>{Ok(Value::Bool(argument(args,0).truthy()))}
fn from_char_code(_heap:&mut Heap,_environment:Handle,_this:Value,args:&[Value])->Result<Value,Value>{Ok(Value::utf16(args.iter().map(|value|number(value).map(|value|nexus_uint32(value)as u16)).collect::<Result<Vec<_>,_>>()?))}

fn native_symbol(_heap:&mut Heap,_environment:Handle,_this:Value,_args:&[Value])->Result<Value,Value>{
 static NEXT:std::sync::atomic::AtomicU64=std::sync::atomic::AtomicU64::new(16);
 let id=NEXT.fetch_update(std::sync::atomic::Ordering::Relaxed,std::sync::atomic::Ordering::Relaxed,|n|n.checked_add(1))
   .map_err(|_|Value::fault(NativeFaultKind::RangeError,"Symbol identity exhausted"))?;
 Ok(Value::Symbol(id))
}
fn native_iterator_self(_heap:&mut Heap,_env:Handle,this:Value,_args:&[Value])->Result<Value,Value>{Ok(this)}
fn native_iterable(heap:&mut Heap,env:Handle,this:Value,_args:&[Value])->Result<Value,Value>{
 iterable(heap,env,this)?.ok_or_else(||Value::fault(NativeFaultKind::TypeError,"Not an iterable"))
}
fn setup_symbols(heap:&mut Heap,environment:Handle)->Result<(),Value>{
 let symbol=function(heap,environment,native_symbol,"Symbol",0)?;
 let handle=reference(&symbol)?;
 for (id,name) in [(1,"iterator"),(2,"asyncIterator"),(3,"toStringTag"),(4,"species"),(5,"toPrimitive")]{
  heap.define(handle,Property{key:Key::text(name),value:Value::Symbol(id),enumerable:false,writable:false,configurable:false,accessor:None}).map_err(fault)?;
 }
 heap.declare(environment,0x100008,true).map_err(fault)?;
 heap.initialize(environment,0x100008,symbol).map_err(fault)?;
 let identity=function(heap,environment,native_iterator_self,"[Symbol.iterator]",0)?;
 let built_in=function(heap,environment,native_iterable,"values",0)?;
 for id in [13,60,61,64,77,78,1048832,1048833,1048834,1048835,1048836,1048837,1048838]{
  let target=intrinsic(heap,environment,id)?;
  let method=if id==64{identity.clone()}else if id==60{read_property(heap,target,&Key::text("entries"))?}
   else{let value=read_property(heap,target,&Key::text("values"))?;if matches!(value,Value::Undefined){built_in.clone()}else{value}};
  heap.define(target,Property{key:Key::Symbol(1),value:method,enumerable:false,writable:true,configurable:true,accessor:None}).map_err(fault)?;
 }
 Ok(())
}


pub fn create(heap:&mut Heap)->Result<Handle,Value>{
 let environment=heap.environment(None).map_err(fault)?;setup_objects(heap,environment)?;setup_arrays(heap,environment)?;setup_errors(heap,environment)?;heap.bind_fault_factory(environment,native_fault_object).map_err(fault)?;setup_collections(heap,environment)?;setup_clone(heap,environment)?;setup_json(heap,environment)?;setup_array_advanced(heap,environment)?;setup_strings(heap,environment)?;setup_regex(heap,environment)?;setup_bigint(heap,environment)?;setup_buffers(heap,environment)?;setup_url(heap,environment)?;setup_date(heap,environment)?;setup_promises(heap,environment)?;setup_symbols(heap,environment)?;let math=heap.allocate(Node::Object{prototype:Some(intrinsic(heap,environment,11)?),extensible:true,properties:vec![]}).map_err(fault)?;
 let methods:&[(&str,usize,NativeCode)]=&[("max",2,math_max),("min",2,math_min),("abs",1,math_abs),("floor",1,math_floor),("ceil",1,math_ceil),("trunc",1,math_trunc),("round",1,math_round),("sign",1,math_sign),("sqrt",1,math_sqrt),("sin",1,math_sin),("cos",1,math_cos),("tan",1,math_tan),("asin",1,math_asin),("acos",1,math_acos),("atan",1,math_atan),("atan2",2,math_atan2),("exp",1,math_exp),("log",1,math_log),("log2",1,math_log2),("log10",1,math_log10),("pow",2,math_pow),("hypot",2,math_hypot),("imul",2,math_imul),("clz32",1,math_clz32),("fround",1,math_fround)];
 for(name,length,code)in methods{method(heap,math,environment,name,*length,*code)?;}method(heap,math,environment,"random",0,math_random)?;
 for(name,value)in [("E",std::f64::consts::E),("PI",std::f64::consts::PI),("LN2",std::f64::consts::LN_2),("LN10",std::f64::consts::LN_10),("LOG2E",std::f64::consts::LOG2_E),("LOG10E",std::f64::consts::LOG10_E),("SQRT2",std::f64::consts::SQRT_2),("SQRT1_2",std::f64::consts::FRAC_1_SQRT_2)]{constant(heap,math,name,value)?;}
 let number=function(heap,environment,number_constructor,"Number",1)?;let number_object=match number{Value::Ref(value)=>value,_=>unreachable!()};setup_numbers(heap,environment,number_object)?;for(name,code)in [("isNaN",number_nan as NativeCode),("isFinite",number_finite as NativeCode),("isInteger",number_integer as NativeCode),("isSafeInteger",number_safe as NativeCode)]{method(heap,number_object,environment,name,1,code)?;}
 for(name,value)in [("NaN",f64::NAN),("POSITIVE_INFINITY",f64::INFINITY),("NEGATIVE_INFINITY",f64::NEG_INFINITY),("EPSILON",f64::EPSILON),("MAX_VALUE",f64::MAX),("MIN_VALUE",f64::from_bits(1)),("MAX_SAFE_INTEGER",9007199254740991.0),("MIN_SAFE_INTEGER",-9007199254740991.0)]{constant(heap,number_object,name,value)?;}
 let string=function(heap,environment,string_constructor,"String",1)?;if let Value::Ref(object)=string{method(heap,object,environment,"fromCharCode",1,from_char_code)?;let prototype=intrinsic(heap,environment,14)?;heap.define(object,Property{accessor:None,key:Key::text("prototype"),value:Value::Ref(prototype),enumerable:false,writable:false,configurable:false}).map_err(fault)?;heap.define(prototype,Property{accessor:None,key:Key::text("constructor"),value:Value::Ref(object),enumerable:false,writable:true,configurable:true}).map_err(fault)?;}
 let boolean=function(heap,environment,boolean_constructor,"Boolean",1)?;
 for(id,value)in [(6,Value::Ref(math)),(7,number),(8,string),(9,boolean)]{heap.declare(environment,id,true).map_err(fault)?;heap.initialize(environment,id,value).map_err(fault)?;}
 Ok(environment)
}
`+nativeObjectRuntime+nativeArrayRuntime+nativeErrorLibrary+nativeMapSetRuntime+nativeCloneRuntime+nativeJsonRuntime+nativeArrayAdvancedRuntime+nativeStringRuntime+nativeNumberRuntime+nativeRegexRuntime+nativeBigIntRuntime+nativeFaultProvider+nativeBufferRuntime+nativeUrlRuntime+nativeDateRuntime+nativePromiseRuntime;
