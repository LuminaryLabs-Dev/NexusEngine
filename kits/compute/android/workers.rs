
// Worker messages contain owned data only. Heap handles and borrowed views
// never cross a thread boundary. Back references preserve cycles and aliases.
enum Parcel {
 Undefined,Null,Bool(bool),Number(f64),Text(Vec<u16>),Integer(bool,Vec<u32>),
 Reference(usize),Record(usize,Option<usize>,Vec<(Vec<u16>,Parcel)>),
 Buffer(usize,Vec<u8>),View(usize,Box<Parcel>,ViewKind,usize,usize),
}
fn pack_value(heap:&mut Heap,value:Value,seen:&mut std::collections::BTreeMap<Handle,usize>,depth:usize)->Result<Parcel,Value>{
 if depth>128{return Err(Value::string("Worker graph depth exceeded"))}
 let handle=match value{
  Value::Ref(h)=>h,Value::Null=>return Ok(Parcel::Null),Value::Undefined=>return Ok(Parcel::Undefined),
  Value::Bool(v)=>return Ok(Parcel::Bool(v)),Value::Number(v)=>return Ok(Parcel::Number(v)),
  Value::String(v)=>return Ok(Parcel::Text((*v).clone())),Value::BigInt(v)=>return Ok(Parcel::Integer(v.negative(),v.words().to_vec())),
  _=>return Err(Value::string("Unsupported worker value"))
 };
 if let Some(id)=seen.get(&handle){return Ok(Parcel::Reference(*id))}
 let id=seen.len();seen.insert(handle,id);
 let len=match heap.snapshot_node(handle).map_err(fault)?{
   Node::Array{elements,..}=>Some(elements.len()),Node::Object{..}=>None,
   Node::NativeObject{payload,..}=>{
     if let Some(buffer)=payload.as_any().downcast_ref::<BufferPayload>(){return Ok(Parcel::Buffer(id,buffer.bytes.borrow().clone()))}
     if let Some(view)=payload.as_any().downcast_ref::<ViewPayload>(){
       let data=pack_value(heap,Value::Ref(view.buffer),seen,depth+1)?;
       return Ok(Parcel::View(id,Box::new(data),view.kind,view.offset,view.length))
     }
     return Err(Value::string("Unsupported native worker object"))
   },
   _=>return Err(Value::string("Uncloneable worker object"))
 };
 let mut values=Vec::new();
 for key in heap.own_keys(handle,true).map_err(fault)?{
  if let Key::String(k)=&key{
   let child=read_property(heap,handle,&key)?;
   values.push((k.clone(),pack_value(heap,child,seen,depth+1)?));
  }
 }
 Ok(Parcel::Record(id,len,values))
}
fn unpack_value(heap:&mut Heap,env:Handle,data:Parcel,seen:&mut std::collections::BTreeMap<usize,Value>)->Result<Value,Value>{
 let (id,value)=match data{
  Parcel::Undefined=>return Ok(Value::Undefined),Parcel::Null=>return Ok(Value::Null),
  Parcel::Bool(v)=>return Ok(Value::Bool(v)),Parcel::Number(v)=>return Ok(Value::Number(v)),
  Parcel::Text(v)=>return Ok(Value::utf16(v)),Parcel::Integer(s,w)=>return Ok(Value::bigint(s,w)),
  Parcel::Reference(i)=>return seen.get(&i).cloned().ok_or_else(||Value::string("Unknown worker reference")),
  Parcel::Record(i,len,fields)=>{
   let target=if let Some(n)=len{native_array(heap,env,vec![Value::Hole;n])?}else{Value::Ref(native_object(heap,env)?)};
   seen.insert(i,target.clone());
   let obj=reference(&target)?;
   for (k,child) in fields{
    let value=unpack_value(heap,env,child,seen)?;
    heap.define(obj,Property::data(Key::String(k),value)).map_err(fault)?;
   }
   return Ok(target)
  },
  Parcel::Buffer(i,data)=>(i,make_buffer(heap,env,data,None)?),
  Parcel::View(i,buffer,kind,offset,len)=>{
   let storage=unpack_value(heap,env,*buffer,seen)?;
   (i,make_view(heap,env,reference(&storage)?,kind,offset,len,None)?)
  }
 };
 seen.insert(id,value.clone());Ok(value)
}
use std::sync::mpsc::{sync_channel,SyncSender,Receiver};
struct JobPort{inbox:Receiver<Parcel>,outbox:SyncSender<Parcel>,stop:std::sync::Arc<std::sync::atomic::AtomicBool>,thread:Option<std::thread::JoinHandle<()>>}
impl Drop for JobPort{fn drop(&mut self){self.stop.store(true,std::sync::atomic::Ordering::Release);}}
thread_local!{
 static WORKER_PORTS:std::cell::RefCell<std::collections::BTreeMap<u32,JobPort>>=std::cell::RefCell::new(std::collections::BTreeMap::new());
 static WORKER_REPLY:std::cell::RefCell<Option<SyncSender<Parcel>>>=std::cell::RefCell::new(None);
 static NEXT_WORKER:std::cell::Cell<u32>=std::cell::Cell::new(1);
}
fn deliver_job(app:&mut crate::NexusApplication,id:Option<u32>,parcel:Option<Parcel>)->Result<(),Value>{
 let heap=&mut app.heap;
 let port=crate::nexus_start(heap,app.globals,NX_PLATFORM)?;
 let key=if id.is_some(){"workerResult"}else{"workerReceive"};
 let handler=read_property(heap,reference(&port)?,&Key::text(key))?;
 let mut args=Vec::new();
 if let Some(k)=id{args.push(Value::Number(k as f64))}
 if let Some(data)=parcel{args.push(unpack_value(heap,app.globals,data,&mut std::collections::BTreeMap::new())?)}
 heap.call(callable(heap,&handler)?,Value::Undefined,&args)?;
 heap.run_jobs(16384)?;
 heap.collect(&[]).map_err(fault)?;
 Ok(())
}
fn run_worker(index:u32,inbox:Receiver<Parcel>,outbox:SyncSender<Parcel>,stop:std::sync::Arc<std::sync::atomic::AtomicBool>)->Result<(),Value>{
 WORKER_REPLY.with(|tx|*tx.borrow_mut()=Some(outbox));
 let heap=Heap::new(Limits::default()).map_err(fault)?;
 let mut app=crate::NexusApplication::with_entry(heap,index)?;
 app.heap.run_jobs(16384)?;
 while let Ok(parcel)=inbox.recv(){
  if stop.load(std::sync::atomic::Ordering::Acquire){break}
  if let Err(e)=deliver_job(&mut app,None,Some(parcel)){return Err(Value::string(&app.error_text(&e)))}
 }
 Ok(())
}
fn start_worker(path:&str)->Result<Value,Value>{
 let index=NX_WORKERS.iter().find(|p|p.0==path).ok_or_else(||Value::string("Unlinked worker"))?.1;
 if WORKER_REPLY.with(|tx|tx.borrow().is_some())||WORKER_PORTS.with(|ports|ports.borrow().len()>=32){
   return Err(Value::string("Worker limit reached"))
 }
 let id=NEXT_WORKER.with(|next|{let id=next.get();next.set(id.saturating_add(1));id});
 if id==u32::MAX{return Err(Value::string("Worker identity exhausted"))}
 let (send,receive)=sync_channel(64);let (reply,inbox)=sync_channel(64);
 let stop=std::sync::Arc::new(std::sync::atomic::AtomicBool::new(false));let flag=stop.clone();
 let thread=std::thread::Builder::new().name(format!("nexus-{}",id)).stack_size(8*1024*1024)
   .spawn(move||if let Err(error)=run_worker(index,receive,reply,flag){crate::android_error(error)})
   .map_err(|_|Value::string("Cannot start native worker"))?;
 WORKER_PORTS.with(|ports|ports.borrow_mut().insert(id,JobPort{inbox,outbox:send,stop,thread:Some(thread)}));
 Ok(Value::Number(id as f64))
}
fn worker_send(heap:&mut Heap,args:&[Value])->Result<Value,Value>{
 let id=nexus_uint32(to_number(heap,argument(args,0))?);
 if args.len()==1{WORKER_PORTS.with(|ports|ports.borrow_mut().remove(&id));return Ok(Value::Undefined)}
 let sender=if id==0{WORKER_REPLY.with(|tx|tx.borrow().clone())}else{WORKER_PORTS.with(|p|p.borrow().get(&id).map(|w|w.outbox.clone()))};
 let sender=sender.ok_or_else(||Value::string("Worker closed"))?;
 let data=pack_value(heap,args[1].clone(),&mut std::collections::BTreeMap::new(),0)?;
 sender.try_send(data).map_err(|_|Value::string("Worker queue full or closed"))?;
 Ok(Value::Undefined)
}
pub fn pump_workers(app:&mut crate::NexusApplication)->Result<(),Value>{
 let ids=WORKER_PORTS.with(|p|p.borrow().keys().copied().collect::<Vec<_>>());
 for id in ids{
  for _ in 0..64{
   let next=WORKER_PORTS.with(|p|p.borrow().get(&id).map(|w|w.inbox.try_recv()));
   match next{
    Some(Ok(parcel))=>deliver_job(app,Some(id),Some(parcel))?,
    Some(Err(std::sync::mpsc::TryRecvError::Disconnected))=>{
     let mut worker=WORKER_PORTS.with(|p|p.borrow_mut().remove(&id));
     if let Some(thread)=worker.as_mut().and_then(|w|w.thread.take()){let _=thread.join();}
     deliver_job(app,Some(id),None)?;break
    }
    _=>break
   }
  }
 }
 Ok(())
}
pub fn close_workers(){WORKER_PORTS.with(|p|p.borrow_mut().clear());}
