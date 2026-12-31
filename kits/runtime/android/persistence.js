export const globals={localStorage:'save'};
export function install(N){
  if(!N.main)return;
  const op=(...a)=>N.persist(JSON.stringify(a));
  N.save=N.app.localStorage={
    get length(){return JSON.parse(op('list')).length},
    getItem:key=>op('get',String(key)),setItem:(key,val)=>op('set',String(key),String(val)),
    removeItem:key=>op('remove',String(key)),clear:()=>op('clear'),
    key:index=>JSON.parse(op('list'))[index]??null
  };
}

export const compiledStorage={
  globals,
  functions:{
    nxPersist:`
      extern "C"{fn nx_storage(text:*const u16,n:usize,out:*mut *const u8)->isize;}
      let units=to_text(heap,argument(args,0))?;
      let mut out=std::ptr::null();
      let size=unsafe{nx_storage(units.as_ptr(),units.len(),&mut out)};
      if size== -1{return Ok(Value::Null)}
      if size<0||out.is_null(){return Err(Value::string("Android storage unavailable"))}
      Ok(Value::string(&String::from_utf8_lossy(unsafe{std::slice::from_raw_parts(out,size as usize)})))
    `
  },
  source:`N.persist=nxPersist;(${install.toString()})(N);`
};
