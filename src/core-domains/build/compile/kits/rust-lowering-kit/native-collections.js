// Compiled collection construction helpers. No source or IR is evaluated here.
export const nativeCollections = String.raw`
struct NexusForIn{object:Option<Handle>,keys:Vec<Key>,index:usize,virtual_length:usize,virtual_index:usize,visited:std::collections::BTreeSet<Vec<u16>>,objects:std::collections::BTreeSet<Handle>}
fn nexus_for_in(heap:&mut Heap,environment:Handle,source:Value)->Result<NexusForIn,Value>{let mut visited=std::collections::BTreeSet::new();let(mut object,mut virtual_length)=(None,0);match source{Value::Null|Value::Undefined=>{},Value::Ref(handle)=>object=Some(handle),Value::String(units)=>{virtual_length=units.len();visited.insert("length".encode_utf16().collect());object=Some(crate::nexus_standard::intrinsic(heap,environment,14)?);},Value::Number(_)=>object=Some(crate::nexus_standard::intrinsic(heap,environment,70)?),Value::Bool(_)=>return Err(Value::fault(NativeFaultKind::TypeError,"Native boxed Boolean enumeration provider required")),Value::BigInt(_)=>object=Some(crate::nexus_standard::intrinsic(heap,environment,74)?),_=>return Err(Value::fault(NativeFaultKind::TypeError,"Native primitive enumeration provider required"))}let keys=match object{Some(object)=>heap.own_keys(object,false).map_err(fault)?,None=>vec![]};let mut objects=std::collections::BTreeSet::new();objects.extend(object);Ok(NexusForIn{object,keys,index:0,virtual_length,virtual_index:0,visited,objects})}
fn nexus_for_in_next(heap:&mut Heap,iterator:&mut NexusForIn)->Result<Option<Value>,Value>{if iterator.virtual_index<iterator.virtual_length{let key=iterator.virtual_index.to_string().encode_utf16().collect::<Vec<_>>();iterator.virtual_index+=1;iterator.visited.insert(key.clone());return Ok(Some(Value::utf16(key)))}loop{let object=match iterator.object{Some(value)=>value,None=>return Ok(None)};while let Some(key)=iterator.keys.get(iterator.index).cloned(){iterator.index+=1;let text=match &key{Key::String(text)=>text,_=>continue};if iterator.visited.contains(text){continue}if let Some(property)=heap.own_descriptor(object,&key).map_err(fault)?{iterator.visited.insert(text.clone());if property.enumerable{return Ok(Some(Value::utf16(text.clone())))}}}iterator.object=heap.prototype(object).map_err(fault)?;iterator.index=0;if let Some(object)=iterator.object{if !iterator.objects.insert(object){return Err(Value::fault(NativeFaultKind::TypeError,"Cyclic enumeration prototype"))}iterator.keys=heap.own_keys(object,false).map_err(fault)?;}else{iterator.keys.clear();}}}
enum NexusIterator{Array{object:Handle,index:usize,done:bool},String{units:std::rc::Rc<Vec<u16>>,index:usize},Native{object:Handle,next:Value,done:bool}}
fn nexus_iterator(heap:&mut Heap,environment:Handle,source:Value)->Result<NexusIterator,Value>{match source{
 Value::String(units)=>Ok(NexusIterator::String{units,index:0}),
 Value::Ref(object) if matches!(heap.node(object).map_err(fault)?,Node::Array{..})=>Ok(NexusIterator::Array{object,index:0,done:false}),
 source=>{let iterator=crate::nexus_standard::iterable(heap,environment,source)?.ok_or_else(||Value::fault(NativeFaultKind::TypeError,"native iterable provider required"))?;let object=reference(iterator)?;let next=crate::nexus_standard::read_property(heap,object,&Key::text("next"))?;Ok(NexusIterator::Native{object,next,done:false})}}}
fn nexus_iterator_next(heap:&mut Heap,iterator:&mut NexusIterator)->Result<Option<Value>,Value>{match iterator{
 NexusIterator::Native{object,next,done}=>{if *done{return Ok(None)}let result=crate::nexus_standard::iterator_step(heap,*object,next.clone())?;if result.is_none(){*done=true;}Ok(result)},
 NexusIterator::Array{object,index,done}=>{if *done{return Ok(None)}let length=match heap.node(*object).map_err(fault)?{Node::Array{elements,..}=>elements.len(),_=>return Err(Value::string("Invalid array iterator"))};if *index>=length{*done=true;return Ok(None)}let value=crate::nexus_standard::read_property(heap,*object,&Key::text(&index.to_string()))?;*index+=1;Ok(Some(value))},
 NexusIterator::String{units,index}=>{if *index>=units.len(){return Ok(None)}let start=*index;*index+=1;if (0xd800..=0xdbff).contains(&units[start])&&*index<units.len()&&(0xdc00..=0xdfff).contains(&units[*index]){*index+=1;}Ok(Some(Value::utf16(units[start..*index].to_vec())))}}
}
fn nexus_append(heap:&Heap,values:&mut Vec<Value>,value:Value)->Result<(),Value>{
 heap.check_array_length(values.len().checked_add(1).ok_or_else(||fault(HeapError::Limit))?).map_err(fault)?;
 values.push(value);Ok(())
}
fn nexus_spread(heap:&mut Heap,environment:Handle,values:&mut Vec<Value>,source:Value)->Result<(),Value>{let mut iterator=nexus_iterator(heap,environment,source)?;while let Some(value)=nexus_iterator_next(heap,&mut iterator)?{nexus_append(heap,values,value)?;}Ok(())}
fn nexus_copy_properties(heap:&mut Heap,target:Handle,source:Value)->Result<(),Value>{nexus_copy_excluding(heap,target,source,&[])}
fn nexus_copy_excluding(heap:&mut Heap,target:Handle,source:Value,excluded:&[Key])->Result<(),Value>{
 match source{
  Value::String(units)=>{for(index,unit)in units.iter().enumerate(){let key=Key::text(&index.to_string());if !excluded.contains(&key){heap.define(target,Property::data(key,Value::utf16(vec![*unit]))).map_err(fault)?;}}}
  Value::Ref(handle)=>{let keys=heap.own_keys(handle,true).map_err(fault)?;for key in keys{if excluded.contains(&key){continue}let value=crate::nexus_standard::read_property(heap,handle,&key)?;heap.define(target,Property::data(key,value)).map_err(fault)?;}}
  _=>{}
 }Ok(())
}
`;
