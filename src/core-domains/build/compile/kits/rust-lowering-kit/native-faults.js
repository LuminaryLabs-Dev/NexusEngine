// Internal native failures stay distinguishable from an application throwing a
// string with the same text. The selected realm supplies real Error objects.
export const nativeFaultValues=String.raw`
#[derive(Clone,Copy,Debug,Eq,PartialEq)]pub enum NativeFaultKind{Error,TypeError,ReferenceError,RangeError,SyntaxError}
#[derive(Clone,Debug)]pub struct NativeFault{pub kind:NativeFaultKind,pub message:Vec<u16>}
pub type NativeFaultFactory=fn(&mut Heap,Handle,&NativeFault)->Value;
`;

export const nativeFaultProvider=String.raw`
fn native_fault_object(heap:&mut Heap,environment:Handle,fault:&NativeFault)->Value{let prototype=match fault.kind{NativeFaultKind::TypeError=>51,NativeFaultKind::ReferenceError=>56,NativeFaultKind::RangeError=>52,NativeFaultKind::SyntaxError=>54,NativeFaultKind::Error=>50};match error_create(heap,environment,Value::Undefined,&[Value::utf16(fault.message.clone())],prototype){Ok(value)=>value,Err(value)=>value}}
`;
