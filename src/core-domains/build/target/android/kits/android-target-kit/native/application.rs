
extern "C"{
 fn nx_log(data:*const u8,length:usize);
 fn nx_clock()->f64;
 fn nx_width()->i32;
 fn nx_height()->i32;
}
fn android_log(text:&str){unsafe{nx_log(text.as_ptr(),text.len())}}
fn android_error(error:Value){match &error{
 Value::String(value)=>android_log(&String::from_utf16_lossy(value)),
 _=>android_log(&format!("Native application failure: {:?}",error))
}}
fn android_call(app:&mut NexusApplication,name:&str,args:&[Value])->bool{
 let result=(||->Result<(),Value>{
   let Value::Ref(f)=app.export(name)? else{return Err(Value::string("Missing Android lifecycle export"))};
   app.heap.call(f,Value::Undefined,args)?;
   app.heap.run_jobs(16384)?;
   app.heap.collect(&[]).map_err(fault)?;
   Ok(())
 })();
 if let Err(e)=result{android_log(&app.error_text(&e));return false}
 true
}
#[no_mangle]
pub extern "C" fn nexus_application_start()->*mut NexusApplication{
 let mut app=match NexusApplication::new(Limits::default()){
  Ok(a)=>a,Err(e)=>{android_error(e);return std::ptr::null_mut()}
 };
 if let Err(e)=app.heap.run_jobs(16384){android_log(&app.error_text(&e));return std::ptr::null_mut()}
 Box::into_raw(Box::new(app))
}
#[no_mangle]
pub unsafe extern "C" fn nexus_application_frame(app:*mut NexusApplication)->bool{
 if let Err(e)=nexus_standard::pump_workers(&mut *app){android_log(&(*app).error_text(&e));return false}
 android_call(&mut *app,"frame",&[Value::Number(nx_clock())])
}
#[no_mangle]
pub unsafe extern "C" fn nexus_application_event(app:*mut NexusApplication,name:*const std::ffi::c_char,id:i32,x:f32,y:f32,key:i32)->bool{
 let name=std::ffi::CStr::from_ptr(name).to_string_lossy();
 android_call(&mut *app,"event",&[Value::string(&name),Value::Number(id as f64),Value::Number(x as f64),Value::Number(y as f64),Value::Number(key as f64)])
}
#[no_mangle]
pub unsafe extern "C" fn nexus_application_controllers(app:*mut NexusApplication,hands:*const f32)->bool{
 let values=std::slice::from_raw_parts(hands,38);
 let args=[12,13,31,32,29,33,34,14,15,20].map(|i|Value::Number(values[i] as f64));
 android_call(&mut *app,"controllers",&args)
}
#[no_mangle]
pub unsafe extern "C" fn nexus_application_drop(app:*mut NexusApplication){if !app.is_null(){nexus_standard::close_workers();drop(Box::from_raw(app))}}
