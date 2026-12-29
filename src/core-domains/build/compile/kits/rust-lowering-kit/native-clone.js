// Structured data cloning preserves graph identity without serializing through
// JSON. Source accessors run through the shared native property boundary.
export const nativeCloneRuntime=String.raw`
fn clone_failure(heap:&mut Heap,environment:Handle,message:&str)->Value{let result=intrinsic(heap,environment,50).and_then(|prototype|heap.allocate(Node::Error{prototype:Some(prototype),extensible:true,properties:vec![Property{accessor:None,key:Key::text("name"),value:Value::string("DataCloneError"),enumerable:false,writable:true,configurable:true},Property{accessor:None,key:Key::text("message"),value:Value::string(message),enumerable:false,writable:true,configurable:true}],kind:50}).map_err(fault));match result{Ok(handle)=>Value::Ref(handle),Err(value)=>value}}
fn clone_data(heap:&mut Heap,environment:Handle,value:Value,seen:&mut std::collections::BTreeMap<Handle,Handle>,depth:usize)->Result<Value,Value>{
 if depth>128{return Err(clone_failure(heap,environment,"Structured data exceeds the native clone depth limit"))}
 let source=match value{Value::Symbol(_)=>return Err(clone_failure(heap,environment,"Symbol values cannot be cloned")),Value::Ref(handle)=>handle,value=>return Ok(value)};if let Some(target)=seen.get(&source){return Ok(Value::Ref(*target))}
 let node=heap.snapshot_node(source).map_err(fault)?;let target=match &node{
  Node::NativeObject{payload,..}if payload.as_any().is::<DatePayload>()=>{let value=payload.as_any().downcast_ref::<DatePayload>().unwrap().time.get();reference(&make_date(heap,environment,value,None)?)?},
  Node::NativeObject{payload,..}if payload.as_any().is::<RegexPayload>()=>reference(&regex_object(heap,environment,payload.clone(),None)?)?,
  Node::NativeObject{payload,..}if payload.as_any().is::<BufferPayload>()=>{let data=payload.as_any().downcast_ref::<BufferPayload>().unwrap();reference(&make_buffer(heap,environment,data.bytes.borrow().clone(),None)?)?},
  Node::NativeObject{payload,..}if payload.as_any().is::<ViewPayload>()=>{let data=payload.as_any().downcast_ref::<ViewPayload>().unwrap();let buffer=clone_data(heap,environment,Value::Ref(data.buffer),seen,depth+1)?;reference(&make_view(heap,environment,reference(&buffer)?,data.kind,data.offset,data.length,None)?)?},
  Node::Object{..}=>native_object(heap,environment)?,
  Node::Array{elements,..}=>reference(&native_array(heap,environment,vec![Value::Hole;elements.len()])?)?,
  Node::Map{..}=>{let prototype=intrinsic(heap,environment,60)?;heap.allocate(Node::Map{prototype:Some(prototype),extensible:true,properties:vec![],entries:vec![]}).map_err(fault)?},
  Node::Set{..}=>{let prototype=intrinsic(heap,environment,61)?;heap.allocate(Node::Set{prototype:Some(prototype),extensible:true,properties:vec![],entries:vec![]}).map_err(fault)?},
  Node::Error{kind,..}=>{let name=read_property(heap,source,&Key::text("name"))?;let kind=if name.strict_equal(&Value::string("TypeError")){51}else if name.strict_equal(&Value::string("RangeError")){52}else if name.strict_equal(&Value::string("SyntaxError")){54}else if name.strict_equal(&Value::string("ReferenceError")){56}else{let _=kind;50};let prototype=intrinsic(heap,environment,kind)?;heap.allocate(Node::Error{prototype:Some(prototype),extensible:true,properties:vec![],kind:kind as u8}).map_err(fault)?},
  _=>return Err(clone_failure(heap,environment,"This native value cannot be structured-cloned"))
 };seen.insert(source,target);
 match node{
  Node::NativeObject{..}=>{},
  Node::Map{entries,..}=>{for(key,value)in entries{if matches!(key,Value::Hole){continue}let key=clone_data(heap,environment,key,seen,depth+1)?;let value=clone_data(heap,environment,value,seen,depth+1)?;heap.map_set(target,key,value).map_err(fault)?;}},
  Node::Set{entries,..}=>{let mut output=Vec::new();for value in entries{if !matches!(value,Value::Hole){output.push(clone_data(heap,environment,value,seen,depth+1)?);}}if let Node::Set{entries,..}=heap.node_mut(target).map_err(fault)?{*entries=output;}},
  Node::Error{..}=>{for name in ["message","stack","cause"]{if let Some(property)=heap.own_descriptor(source,&Key::text(name)).map_err(fault)?{let value=if name=="message"&&property.accessor.is_some(){continue}else{read_property(heap,source,&Key::text(name))?};let value=clone_data(heap,environment,value,seen,depth+1)?;heap.define(target,Property{accessor:None,key:Key::text(name),value,enumerable:false,writable:true,configurable:true}).map_err(fault)?;}}},
  _=>{let keys=heap.own_keys(source,false).map_err(fault)?;for key in keys{if !matches!(key,Key::String(_)){continue}if !heap.own_descriptor(source,&key).map_err(fault)?.is_some_and(|property|property.enumerable){continue}let value=read_property(heap,source,&key)?;let value=clone_data(heap,environment,value,seen,depth+1)?;heap.define(target,Property::data(key,value)).map_err(fault)?;}}
 }Ok(Value::Ref(target))
}
fn structured_clone(heap:&mut Heap,environment:Handle,_this:Value,args:&[Value])->Result<Value,Value>{
 if args.is_empty(){return Err(Value::fault(NativeFaultKind::TypeError,"structuredClone requires a value"))}
 match argument(args,1){Value::Undefined|Value::Null=>{},Value::Ref(options)=>{let transfer=read_property(heap,*options,&Key::text("transfer"))?;if !matches!(transfer,Value::Undefined){let iterator=iterable(heap,environment,transfer)?.ok_or_else(||Value::fault(NativeFaultKind::TypeError,"transfer list must be iterable"))?;let iterator=reference(&iterator)?;let next=read_property(heap,iterator,&Key::text("next"))?;if iterator_step(heap,iterator,next)?.is_some(){return Err(clone_failure(heap,environment,"Native transferable providers are required"))}}},_=>return Err(Value::fault(NativeFaultKind::TypeError,"clone options must be an object"))}
 clone_data(heap,environment,argument(args,0).clone(),&mut std::collections::BTreeMap::new(),0)
}
fn setup_clone(heap:&mut Heap,environment:Handle)->Result<(),Value>{let clone=function(heap,environment,structured_clone,"structuredClone",1)?;heap.declare(environment,24,true).map_err(fault)?;heap.initialize(environment,24,clone).map_err(fault)}
`;
