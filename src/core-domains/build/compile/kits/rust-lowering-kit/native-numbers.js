import {nativeNumberRadixRuntime} from './native-number-radix.js';
// Native number methods share the pinned ryu-js provider already used by Build.
export const nativeNumberRuntime=String.raw`
fn number_receiver(heap:&Heap,environment:Handle,value:&Value)->Result<f64,Value>{match value{Value::Number(value)=>Ok(*value),Value::Ref(handle)if *handle==intrinsic(heap,environment,70)?=>Ok(0.0),_=>Err(Value::fault(NativeFaultKind::TypeError,"Number receiver required"))}}
fn number_value(heap:&mut Heap,environment:Handle,this:Value,_args:&[Value])->Result<Value,Value>{Ok(Value::Number(number_receiver(heap,environment,&this)?))}
fn number_string(heap:&mut Heap,environment:Handle,this:Value,args:&[Value])->Result<Value,Value>{let value=number_receiver(heap,environment,&this)?;let radix=if matches!(argument(args,0),Value::Undefined){10.0}else{string_integer(heap,argument(args,0))?};if !(2.0..=36.0).contains(&radix){return Err(json_failure(heap,environment,52,"Number radix must be between 2 and 36"))}if radix==10.0||!value.is_finite(){return text(&Value::Number(value)).map(Value::utf16)}Ok(Value::utf16(format_radix(value,radix as u32)))}
fn number_fixed(heap:&mut Heap,environment:Handle,this:Value,args:&[Value])->Result<Value,Value>{let value=number_receiver(heap,environment,&this)?;let fraction=string_integer(heap,argument(args,0))?;if !(0.0..=100.0).contains(&fraction){return Err(json_failure(heap,environment,52,"Number fraction digits must be between 0 and 100"))}if !value.is_finite()||value.abs()>=1e21{return text(&Value::Number(value)).map(Value::utf16)}Ok(Value::string(ryu_js::Buffer::new().format_to_fixed(if value==0.0{0.0}else{value},fraction as u8)))}
fn parse_float(heap:&mut Heap,_env:Handle,_this:Value,args:&[Value])->Result<Value,Value>{
 let units=to_text(heap,argument(args,0))?;
 let skip=units.iter().take_while(|v|white(**v)).count();
 let text=String::from_utf16_lossy(&units[skip..]);
 let bytes=text.as_bytes();
 let mut i=if matches!(bytes.first(),Some(b'+')|Some(b'-')){1}else{0};
 if text[i..].starts_with("Infinity"){return Ok(Value::Number(if bytes.first()==Some(&b'-'){f64::NEG_INFINITY}else{f64::INFINITY}))}
 while bytes.get(i).is_some_and(u8::is_ascii_digit){i+=1}
 if bytes.get(i)==Some(&b'.'){i+=1;while bytes.get(i).is_some_and(u8::is_ascii_digit){i+=1}}
 if matches!(bytes.get(i),Some(b'e')|Some(b'E')){
  let end=i;i+=1;
  if matches!(bytes.get(i),Some(b'+')|Some(b'-')){i+=1}
  let digits=i;
  while bytes.get(i).is_some_and(u8::is_ascii_digit){i+=1}
  if digits==i{i=end}
 }
 Ok(Value::Number(text[..i].parse().unwrap_or(f64::NAN)))
}
fn parse_integer(heap:&mut Heap,_env:Handle,_this:Value,args:&[Value])->Result<Value,Value>{
 let units=to_text(heap,argument(args,0))?;
 let text=String::from_utf16_lossy(&units);
 let mut s=text.trim_start_matches(|c:char| (c.is_whitespace()&&c!='\u{85}')||c=='\u{feff}');
 let negative=s.starts_with('-');
 if negative||s.starts_with('+'){s=&s[1..]}
 let mut radix=nexus_uint32(to_number(heap,argument(args,1))?);
 if (radix==0||radix==16)&&(s.starts_with("0x")||s.starts_with("0X")){radix=16;s=&s[2..]}
 if radix==0{radix=10}
 if !(2..=36).contains(&radix){return Ok(Value::Number(f64::NAN))}
 let mut number=0.0;let mut count=0;
 for c in s.chars(){if let Some(d)=c.to_digit(radix){number=number*(radix as f64)+d as f64;count+=1;}else{break}}
 if count==0{return Ok(Value::Number(f64::NAN))}
 if radix==10{number=s[..count].parse().unwrap_or(f64::INFINITY)}
 Ok(Value::Number(if negative{-number}else{number}))
}
fn setup_numbers(heap:&mut Heap,environment:Handle,constructor:Handle)->Result<(),Value>{
 method(heap,constructor,environment,"parseFloat",1,parse_float)?;
 let float=read_property(heap,constructor,&Key::text("parseFloat"))?;
 heap.declare(environment,0x100009,true).map_err(fault)?;
 heap.initialize(environment,0x100009,float).map_err(fault)?;
 method(heap,constructor,environment,"parseInt",2,parse_integer)?;
 let parser=read_property(heap,constructor,&Key::text("parseInt"))?;
 heap.declare(environment,0x100007,true).map_err(fault)?;
 heap.initialize(environment,0x100007,parser).map_err(fault)?;
 let prototype=native_object(heap,environment)?;heap.declare(environment,70,false).map_err(fault)?;heap.initialize(environment,70,Value::Ref(prototype)).map_err(fault)?;heap.define(constructor,Property{accessor:None,key:Key::text("prototype"),value:Value::Ref(prototype),enumerable:false,writable:false,configurable:false}).map_err(fault)?;heap.define(prototype,Property{accessor:None,key:Key::text("constructor"),value:Value::Ref(constructor),enumerable:false,writable:true,configurable:true}).map_err(fault)?;for(name,length,code)in[("toString",1,number_string as NativeCode),("toFixed",1,number_fixed as NativeCode),("valueOf",0,number_value as NativeCode)]{method(heap,prototype,environment,name,length,code)?;}Ok(())}
`+nativeNumberRadixRuntime;
