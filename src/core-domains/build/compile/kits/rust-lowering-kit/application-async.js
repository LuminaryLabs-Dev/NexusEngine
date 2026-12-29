// AOT terminal-await continuations. Source finally bodies become native resume
// functions; the host queues function pointers, never source/IR instructions.
export function createApplicationAsync({expression,completion}) {
 let current=null;
 function begin(fn){current=fn.asynchronous?{frames:[],states:[]}:null;}
 function withExceptionFrame(frame,emit){if(!current)return emit();current.frames.push(frame);try{return emit();}finally{current.frames.pop();}}
 function awaitExpression(value){
  if(!current)throw new Error('Await outside a compiled async function');
  if(current.frames.some(frame=>frame.caught))throw new Error('Await catch continuation is not admitted');
  const id=current.states.length;current.states.push({id,frames:[...current.frames].reverse()});
  return `{let awaited=${expression(value.value)};crate::nexus_standard::async_promise_await(heap,environment,awaited,resume_${id}_fulfilled,resume_${id}_rejected)?;return Ok(NexusApplicationFlow::Suspend);Value::Undefined}`;
 }
 function finish(){
  if(!current)return '';
  const state=current;current=null;
  return state.states.flatMap(({id,frames})=>[false,true].map(rejected=>`#[allow(unused_variables,unreachable_code)]#[inline(never)]fn resume_${id}_${rejected?'rejected':'fulfilled'}(heap:&mut Heap,environment:Handle,_this:Value,arguments:&[Value])->Result<Value,Value>{let target=reference(heap.binding(environment,97).map_err(fault)?)?;let mut flow=NexusApplicationFlow::${rejected?'Throw':'Return'}(arguments.first().cloned().unwrap_or(Value::Undefined));${frames.filter(frame=>frame.finally).map(frame=>`{let final_flow=${completion(frame.finally,true)};if !matches!(&final_flow,NexusApplicationFlow::Normal){flow=final_flow;}}`).join('')}match flow{NexusApplicationFlow::Return(value)=>crate::nexus_standard::async_promise_complete(heap,environment,target,value,false)?,NexusApplicationFlow::Throw(value)=>crate::nexus_standard::async_promise_complete(heap,environment,target,value,true)?,_=>return Err(Value::fault(NativeFaultKind::TypeError,"Invalid compiled async completion"))}Ok(Value::Undefined)}`)).join('\n');
 }
 return {begin,withExceptionFrame,awaitExpression,finish};
}
