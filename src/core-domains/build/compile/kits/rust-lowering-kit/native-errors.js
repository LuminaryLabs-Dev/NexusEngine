// Generated checked scalar boundary. This supports synchronous typed exceptions;
// the structured application/handle ABI is a separate extension of runtime-abi-kit.
export const nativeErrorRuntime = `
#[derive(Clone,Debug)]
pub enum NexusException { Number(f64), String(std::rc::Rc<Vec<u16>>), Error{kind:u32,message:std::rc::Rc<Vec<u16>>} }
impl NexusException {
 fn truthy(&self)->bool {match self {Self::Number(value)=>*value!=0.0&&!value.is_nan(),Self::String(value)=>!value.is_empty(),Self::Error{..}=>true}}
 fn message(&self)->Option<std::rc::Rc<Vec<u16>>>{match self {Self::Error{message,..}=>Some(message.clone()),_=>None}}
 fn equals(&self,other:&Self)->bool {match(self,other){(Self::Number(a),Self::Number(b))=>a==b,(Self::String(a),Self::String(b))=>a==b,(Self::Error{kind:a,message:x},Self::Error{kind:b,message:y})=>a==b&&std::rc::Rc::ptr_eq(x,y),_=>false}}
}
pub type NexusResult = Result<f64,NexusException>;
enum NexusFlow {Normal,Return(f64),Throw(NexusException),Break,Continue}
thread_local!{ static NEXUS_LAST_EXCEPTION:std::cell::RefCell<Option<NexusException>>=const{std::cell::RefCell::new(None)}; }
#[no_mangle] pub extern "C" fn nexus_runtime_error_clear(){NEXUS_LAST_EXCEPTION.with(|value|*value.borrow_mut()=None);}
#[no_mangle] pub extern "C" fn nexus_runtime_error_pending()->u32 {NEXUS_LAST_EXCEPTION.with(|value|match value.borrow().as_ref(){None=>0,Some(NexusException::Number(_))=>1,Some(NexusException::String(_))=>2,Some(NexusException::Error{kind,..})=>*kind})}
#[no_mangle] pub extern "C" fn nexus_runtime_error_number()->f64 {NEXUS_LAST_EXCEPTION.with(|value|match value.borrow().as_ref(){Some(NexusException::Number(n))=>*n,_=>f64::NAN})}
#[no_mangle] pub unsafe extern "C" fn nexus_runtime_error_message_utf16(output:*mut u16,capacity:usize)->usize {
 NEXUS_LAST_EXCEPTION.with(|value|{let item=value.borrow();let message=match item.as_ref(){Some(NexusException::String(text))=>text,Some(NexusException::Error{message,..})=>message,_=>return 0};if !output.is_null()&&capacity>0{std::ptr::copy_nonoverlapping(message.as_ptr(),output,message.len().min(capacity));}message.len()})
}
`;
