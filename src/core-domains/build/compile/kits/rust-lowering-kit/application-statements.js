// Emit native control flow. Completion records preserve abrupt control through
// nested blocks and finally clauses; they are not executable source/IR nodes.
export const applicationFlow = String.raw`
enum NexusApplicationFlow{Normal,Return(Value),Throw(Value),Break,Continue,BreakTo(&'static str),ContinueTo(&'static str),Suspend}
fn nexus_finish(flow:NexusApplicationFlow)->Result<Value,Value>{match flow{
 NexusApplicationFlow::Normal=>Ok(Value::Undefined),NexusApplicationFlow::Return(value)=>Ok(value),
 NexusApplicationFlow::Throw(value)=>Err(value),_=>Err(Value::string("Invalid compiled completion"))}}
fn nexus_iteration_environment(heap:&mut Heap,parent:Handle,previous:Handle,ids:&[u32])->Result<Handle,Value>{
 let environment=heap.environment(Some(parent)).map_err(fault)?;
 for id in ids{let value=heap.binding(previous,*id).map_err(fault)?;heap.declare(environment,*id,true).map_err(fault)?;heap.initialize(environment,*id,value).map_err(fault)?;}Ok(environment)
}
`;

// Conservative proof over normalized IR. A closure/accessor/class anywhere in
// the scope keeps its environment traced, even if it appears not to escape.
// Only validated IR reaches this emitter; new function-producing forms must
// extend this proof before they can be admitted.
export function scopeCreatesCapture(value) {
 if(!value||typeof value!=='object')return false;
 if(value.kind==='function'||value.kind==='class'||value.kind==='await'||Array.isArray(value.functions)&&value.functions.length)return true;
 return Object.values(value).some(item=>scopeCreatesCapture(item));
}

export function createApplicationStatements({expression, definitions,bind,partition=pieces=>pieces.join('\n'),withExceptionFrame=(_frame,emit)=>emit()}) {
 const propagate = flow => `if !matches!(&${flow},NexusApplicationFlow::Normal){return Ok(${flow});}`;
 const scoped = body => completion(body, true);
 function completion(body, newEnvironment = false) {
  const ownsEnvironment=newEnvironment&&(body.declarations.length||body.functions.length);
  const release=ownsEnvironment;
  const code=`(||->Result<NexusApplicationFlow,Value>{${definitions(body)}${partition(body.statements.map(statement))}Ok(NexusApplicationFlow::Normal)})()`;
  return `{${ownsEnvironment?'let environment=heap.environment(Some(environment)).map_err(fault)?;':''}let scope_result=${code};${release?'heap.compiler_release_environment(environment).map_err(fault)?;':''}scope_result.unwrap_or_else(|value|NexusApplicationFlow::Throw(heap.normalize_fault(value)))}`;
 }
 function statement(item) {
  switch (item.kind) {
   case 'initialize': return `{let value=${expression(item.value)};heap.initialize(environment,${item.id},value).map_err(fault)?;}`;
   case 'destructure':return bind(item.pattern,expression(item.value),item.initialize);
   case 'expression': return `let _=${expression(item.value)};`;
   case 'return': return `return Ok(NexusApplicationFlow::Return(${expression(item.value)}));`;
   case 'throw': return `return Ok(NexusApplicationFlow::Throw(${expression(item.value)}));`;
   case 'break': return item.label ? `return Ok(NexusApplicationFlow::BreakTo(${JSON.stringify(item.label)}));` : 'return Ok(NexusApplicationFlow::Break);';
   case 'continue': return item.label ? `return Ok(NexusApplicationFlow::ContinueTo(${JSON.stringify(item.label)}));` : 'return Ok(NexusApplicationFlow::Continue);';
   case 'block': return `{let flow=${scoped(item.body)};${propagate('flow')}}`;
   case 'if': return `{let condition=${expression(item.condition)};let flow=if condition.truthy(){${scoped(item.yes)}}else{${item.no?scoped(item.no):'NexusApplicationFlow::Normal'}};${propagate('flow')}}`;
   case 'try': return `{let mut flow=${withExceptionFrame(item,()=>scoped(item.body))};if matches!(&flow,NexusApplicationFlow::Suspend){return Ok(flow);}${item.caught?`if matches!(&flow,NexusApplicationFlow::Throw(_)){let exception=match flow{NexusApplicationFlow::Throw(value)=>value,_=>unreachable!()};flow=(||->Result<NexusApplicationFlow,Value>{let environment=heap.environment(Some(environment)).map_err(fault)?;${item.caught.binding===null?'':`${item.caught.binding.ids.map(id=>`heap.declare(environment,${id},true).map_err(fault)?;`).join('')}${bind(item.caught.binding.pattern,'exception',true)}`}Ok(${completion(item.caught.body)})})().unwrap_or_else(|value|NexusApplicationFlow::Throw(heap.normalize_fault(value)));}`:''}${item.finally?`let final_flow=${scoped(item.finally)};if !matches!(&final_flow,NexusApplicationFlow::Normal){flow=final_flow;}`:''}${propagate('flow')}}`;
   case 'switch':return `{let discriminant=${expression(item.discriminant)};let environment=heap.environment(Some(environment)).map_err(fault)?;${definitions(item.body)}let mut selected:Option<usize>=None;${item.clauses.map((clause,index)=>clause?`if selected.is_none(){let value=${expression(clause)};if discriminant.strict_equal(&value){selected=Some(${index});}}`:'').join('')}let start=selected.or(${item.clauses.includes(null)?`Some(${item.clauses.indexOf(null)})`:'None'});let flow=(||->Result<NexusApplicationFlow,Value>{if let Some(start)=start{${item.clauses.map((_,index)=>`if start<=${index}{${item.body.statements.filter(statement=>statement.sourceGroup===index).map(statement).join('')}}`).join('')}}Ok(NexusApplicationFlow::Normal)})().unwrap_or_else(|value|NexusApplicationFlow::Throw(heap.normalize_fault(value)));match flow{NexusApplicationFlow::Normal|NexusApplicationFlow::Break=>{},other=>return Ok(other)}}`;
   case 'while': case 'do': case 'for': return loop(item);
   case 'for-of': case 'for-in': return forOf(item);
   default: throw new Error('Unsupported application statement: '+item.kind);
  }
 }
 function loop(item) {
  const captures=scopeCreatesCapture(item);
  const fresh=item.iteration.length&&captures?`loop_environment=nexus_iteration_environment(heap,outer_environment,loop_environment,&[${item.iteration.join(',')}])?;`:'';
  const condition=item.condition?`if !(${expression(item.condition)}).truthy(){break;}`:'';
  const code=`${definitions({declarations:item.declarations,functions:[]})}${item.initialize.map(statement).join('')}let mut loop_environment=environment;${fresh}loop{let environment=loop_environment;${item.kind==='do'?'':condition}let flow=${scoped(item.body)};match flow{NexusApplicationFlow::Normal|NexusApplicationFlow::Continue=>{},NexusApplicationFlow::Break=>break,${item.label?`NexusApplicationFlow::ContinueTo(${JSON.stringify(item.label)})=>{},NexusApplicationFlow::BreakTo(${JSON.stringify(item.label)})=>break,`:""}other=>return Ok(other)}${item.kind==='do'?condition:''}${fresh}let environment=loop_environment;${item.update?`let _=${expression(item.update)};`:''}}`;
  return `{let outer_environment=environment;${item.declarations.length?'let environment=heap.environment(Some(environment)).map_err(fault)?;':''}let loop_result=(||->Result<NexusApplicationFlow,Value>{${code}Ok(NexusApplicationFlow::Normal)})();${item.declarations.length&&!captures?'heap.compiler_release_environment(environment).map_err(fault)?;':''}let flow=loop_result?;${propagate('flow')}}`;
 }
 function forOf(item) {
  const target=item.target;
  const assign=target.kind==='pattern'?`${target.initialize?definitions({declarations:item.declarations,functions:[]}):''}${bind(target.pattern,'next_value',target.initialize)}`:target.kind==='binding'?(target.initialize?`heap.declare(environment,${target.id},${item.declarations.find(binding=>binding.id===target.id).mutable}).map_err(fault)?;heap.initialize(environment,${target.id},next_value).map_err(fault)?;`:`heap.assign(environment,${target.id},next_value).map_err(fault)?;`):`let receiver=${expression(target.object)};let property=${expression(target.key)};crate::nexus_standard::put_property(heap,reference(receiver)?,nexus_property_key(&property)?,next_value)?;`;
  return `{let environment=heap.environment(Some(environment)).map_err(fault)?;${definitions({declarations:item.declarations,functions:[]})}let iterable=${expression(item.iterable)};let mut iterator=${item.kind==='for-in'?'nexus_for_in':'nexus_iterator'}(heap,environment,iterable)?;while let Some(next_value)=${item.kind==='for-in'?'nexus_for_in_next':'nexus_iterator_next'}(heap,&mut iterator)?{let environment=heap.environment(Some(environment)).map_err(fault)?;${assign}let flow=${scoped(item.body)};match flow{NexusApplicationFlow::Normal|NexusApplicationFlow::Continue=>{},NexusApplicationFlow::Break=>break,${item.label?`NexusApplicationFlow::ContinueTo(${JSON.stringify(item.label)})=>{},NexusApplicationFlow::BreakTo(${JSON.stringify(item.label)})=>break,`:""}other=>return Ok(other)}}}`;
 }
 return {completion, statement};
}
