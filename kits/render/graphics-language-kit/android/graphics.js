// Graphics Language Kit. Map portable canvas commands to GLES on a native
// surface or to Android Canvas for raster textures.
export const globals={OffscreenCanvas:'surface',ImageData:'pixels'};
export function install(N){
  const constants={NONE:0,POINTS:0,LINES:1,TRIANGLES:4,TRIANGLE_STRIP:5,DEPTH_BUFFER_BIT:256,COLOR_BUFFER_BIT:16384,
    DEPTH_TEST:2929,CULL_FACE:2884,BLEND:3042,SCISSOR_TEST:3089,SRC_ALPHA:770,ONE_MINUS_SRC_ALPHA:771,
    ARRAY_BUFFER:34962,ELEMENT_ARRAY_BUFFER:34963,DYNAMIC_DRAW:35048,STATIC_DRAW:35044,STREAM_DRAW:35040,
    FLOAT:5126,UNSIGNED_INT:5125,UNSIGNED_SHORT:5123,UNSIGNED_BYTE:5121,VERTEX_SHADER:35633,FRAGMENT_SHADER:35632,
    LINK_STATUS:35714,COMPILE_STATUS:35713,RENDERER:7937,MAX_TEXTURE_SIZE:3379,VERSION:7938,VENDOR:7936,
    MAX_VERTEX_ATTRIBS:34921,MAX_TEXTURE_IMAGE_UNITS:34930,MAX_COMBINED_TEXTURE_IMAGE_UNITS:35661,
    TEXTURE_2D:3553,TEXTURE_CUBE_MAP:34067,TEXTURE_CUBE_MAP_POSITIVE_X:34069,TEXTURE_WRAP_S:10242,TEXTURE_WRAP_T:10243,
    TEXTURE_MAG_FILTER:10240,TEXTURE_MIN_FILTER:10241,TEXTURE_MIN_LOD:33082,TEXTURE_COMPARE_MODE:34892,COMPARE_REF_TO_TEXTURE:34894,
    LINEAR:9729,LINEAR_MIPMAP_LINEAR:9987,NEAREST:9728,CLAMP_TO_EDGE:33071,REPEAT:10497,
    RGBA:6408,RGB:6407,RED:6403,R8:33321,RGBA8:32856,SRGB8_ALPHA8:35907,RGBA16F:34842,
    FRAMEBUFFER:36160,FRAMEBUFFER_COMPLETE:36053,RENDERBUFFER:36161,DEPTH_COMPONENT24:33190,DEPTH_ATTACHMENT:36096,
    READ_FRAMEBUFFER:36008,DRAW_FRAMEBUFFER:36009,COLOR_ATTACHMENT0:36064,COLOR:6144,DEPTH:6145,POLYGON_OFFSET_FILL:32823};
  for(let i=0;i<32;i++)constants['TEXTURE'+i]=33984+i;
  const commands=Object.keys(N.gpu);
    const stream=new Float64Array(4096);
    let used=0;
    function flush(){
      if(!used)return;
      const n=used;used=0;N.submit(stream,n);
    }
    N.flushGraphics=flush;
    function put(code,a,b,c,d,e){
      if(used+6>stream.length)flush();
      stream[used++]=code;stream[used++]=a;stream[used++]=b;
      stream[used++]=c;stream[used++]=d;stream[used++]=e;
    }
    const grouped={
      bindVertexArray:v=>put(1,v,0,0,0,0),
      useProgram:v=>put(2,v,0,0,0,0),
      bindTexture:(t,v)=>put(3,t,v,0,0,0),
      activeTexture:v=>put(4,v,0,0,0,0),
      uniform1f:(u,a)=>{if(u!=null)put(5,u,a,0,0,0)},
      uniform1i:(u,a)=>{if(u!=null)put(6,u,a,0,0,0)},
      uniform2f:(u,a,b)=>{if(u!=null)put(7,u,a,b,0,0)},
      uniform3f:(u,a,b,c)=>{if(u!=null)put(8,u,a,b,c,0)},
      uniform4f:(u,a,b,c,d)=>{if(u!=null)put(9,u,a,b,c,d)},
      drawArrays:(m,f,n)=>put(10,m,f,n,0,0),
      drawArraysInstanced:(m,f,n,k)=>put(11,m,f,n,k,0)
    };

  function gl(surface){
    let primary=true;
    const g={...constants,canvas:surface,get drawingBufferWidth(){return surface.width},
      get drawingBufferHeight(){return surface.height},isContextLost:()=>false,
      getExtension(key){
        if(key==='WEBGL_debug_renderer_info')return {UNMASKED_RENDERER_WEBGL:constants.RENDERER};
        if(key==='EXT_color_buffer_float' && N.gpu.getParameter(7939)?.includes('GL_'+key))return {};
        return null;
      }};
    for (const op of commands)g[op]=(N.submit?grouped[op]:null)??((...args)=>{
      flush();
      if(op.startsWith('uniform') && args[0]==null)return;
      if(op==='bindFramebuffer' && args[0]!==g.READ_FRAMEBUFFER)primary=!args[1];
      if(op==='viewport' && primary){
        return N.gpu.viewport(...args,surface.width,surface.height,N.width,N.height,+N.adaptive);
      }
      if(op==='texImage2D'&&args.length===6){
        const [t,m,f,s,kind,image]=args;
        args=[t,m,f,image.width,image.height,0,s,kind,image.data??image.getContext('2d').raster()];
      }
      if(op==='drawBuffers')args[0]=new Uint32Array(args[0]);
      if(op.endsWith('fv')&&!(args.at(-1) instanceof Float32Array))args[args.length-1]=new Float32Array(args.at(-1));
      const value=N.gpu[op](...args);
      if(op.startsWith('create'))return value?Object.freeze({valueOf:()=>value}):null;
      if(op==='getUniformLocation')return value==null?null:Object.freeze({valueOf:()=>value});
      return value;
    });
    return g;
  }
  let serial=0;
  function paint(canvas){
    const commands=[], stack=[];
    const ctx={canvas,fillStyle:'#000000',strokeStyle:'#000000',globalAlpha:1,lineWidth:1,font:'16px sans-serif',
      raster(store=false){
        if(this.bitmap){
          if(store)N.upload(canvas.idNumber,canvas.width,canvas.height,this.bitmap);
          return this.bitmap;
        }
        return N.raster(JSON.stringify([canvas.idNumber,canvas.width,canvas.height,commands,store]),store);
      },
      putImageData(image,x,y){
        if(x||y||image.width!==canvas.width||image.height!==canvas.height||image.data.byteLength!==canvas.width*canvas.height*4)
          throw RangeError('Expected a complete RGBA frame');
        commands.length=0;this.bitmap=image.data;
        if(canvas.parentNode){this.raster(true);N.display(canvas.idNumber)}
      },
      measureText(str){return {width:String(str).length*(parseFloat(ctx.font)||16)*.56}},
      createLinearGradient(...points){return {points,colors:[],addColorStop(at,color){this.colors.push([at,color]);}}},
      getImageData(){return new N.pixels(this.raster(),canvas.width,canvas.height)},
      drawImage(image,...coords){if(!image.idNumber)throw Error('Missing source image');
        if(this.globalCompositeOperation==='copy')commands.length=0;
        image.getContext('2d').raster(true);commands.push(['drawImage',image.idNumber,...coords]);
        if(canvas.parentNode){this.raster(true);N.display(canvas.idNumber)}
      },
      save(){stack.push([this.fillStyle,this.strokeStyle,this.globalAlpha,this.lineWidth]);commands.push(['save'])},
      restore(){if(stack.length)[this.fillStyle,this.strokeStyle,this.globalAlpha,this.lineWidth]=stack.pop();commands.push(['restore'])}};
    for(const name of ['beginPath','moveTo','lineTo','bezierCurveTo','quadraticCurveTo','closePath','arc','ellipse','rect','clip','translate','rotate','scale','clearRect'])
      ctx[name]=(...a)=>{
        if(name==='clearRect'&&a[0]<=0&&a[1]<=0&&a[2]>=canvas.width&&a[3]>=canvas.height&&!stack.length){
          commands.length=0;ctx.bitmap=null;
        }
        commands.push([name,...a]);
      };
    for(const name of ['fill','stroke','fillRect','strokeRect','fillText','strokeText'])
      ctx[name]=(...a)=>commands.push([name,name.startsWith('stroke')?ctx.strokeStyle:ctx.fillStyle,ctx.globalAlpha,ctx.lineWidth,...a]);
    return ctx;
  }
  N.pixels=class{constructor(data,width,height){Object.assign(this,{data,width,height})}};
  N.surface=class{constructor(w=300,h=150){this.width=w;this.height=h;this.idNumber=--serial}
    getContext(k){
      if(k==='webgl2')return this.gl??=gl(this);
      if(k==='2d')return this.paint??=paint(this);
      throw Error('Render cannot provide '+k);
    }};
}

// The GLES provider owns the GPU route. Its optional software renderer
// distribution is replaced by the linked renderer in native applications.
export function replacesArtifact(name){
  return /(?:^|\/)artifacts\/nexusgl\.(wasm|mjs)$/i.test(name);
}


// The domain specifies each signature once. The generated functions call GLES
// directly and keep the validated array borrow alive through each native call.
const scalars={
 activeTexture:'u',attachShader:'uu',bindBuffer:'uu',bindRenderbuffer:'uu',bindTexture:'uu',bindVertexArray:'u',
 blitFramebuffer:'iiiiiiiiuu',clear:'u',clearColor:'ffff',compileShader:'u',createProgram:'',createShader:'u',
 deleteProgram:'u',deleteShader:'u',disable:'u',drawArrays:'uii',drawArraysInstanced:'uiii',
 drawElements:'uiup',drawElementsInstanced:'uiupi',enable:'u',enableVertexAttribArray:'u',
 disableVertexAttribArray:'u',framebufferRenderbuffer:'uuuu',framebufferTexture2D:'uuuui',generateMipmap:'u',
 linkProgram:'u',polygonOffset:'ff',readBuffer:'u',renderbufferStorage:'uuii',texParameterf:'uuf',
 texParameteri:'uui',texStorage2D:'uiuii',uniform1f:'if',uniform1i:'ii',uniform2f:'iff',uniform3f:'ifff',
 uniform4f:'iffff',useProgram:'u',vertexAttribDivisor:'uu',vertexAttribPointer:'uiubip',
 blendFunc:'uu',cullFace:'u',depthMask:'b',depthFunc:'u',scissor:'iiii',checkFramebufferStatus:'u',getError:''
};
const methods={};
for(const [name,layout] of Object.entries(scalars)){
  const args=[...layout],symbol='gl'+name[0].toUpperCase()+name.slice(1);
  const output=/^(create|check|get)/.test(name);
  const declaration=args.map((t,i)=>'v'+i+':'+({u:'u32',i:'i32',b:'u8',f:'f32',p:'*const u8'}[t]));
  const call=args.map((t,i)=>'v['+i+']'+({u:' as u32',i:' as i32',b:' as u8',f:' as f32',p:' as usize as *const u8'}[t]));
  methods[name]=`extern "C"{fn ${symbol}(${declaration})${output?'->u32':''};}
   let v:[f64;${args.length}]=android_vector(heap,args)?;
   ${layout.includes('p')?`if gles_parameter(${name==='vertexAttribPointer'?34964:34965})==0{return Err(Value::string("A GPU buffer must be bound"))}`:''}
   let result=unsafe{${symbol}(${call})};
   Ok(${output?'Value::Number(result as f64)':'Value::Undefined'})`;
}
for(const type of ['Buffer','Texture','Framebuffer','VertexArray','Renderbuffer']){
  methods['create'+type]=`extern "C"{fn glGen${type}s(n:i32,ids:*mut u32);}
    let mut id=0;unsafe{glGen${type}s(1,&mut id)};Ok(Value::Number(id as f64))`;
  methods['delete'+type]=`extern "C"{fn glDelete${type}s(n:i32,ids:*const u32);}
    let [id]=android_vector(heap,args)?;unsafe{glDelete${type}s(1,&(id as u32))};Ok(Value::Undefined)`;
}
for(const type of ['Program','Shader']){
  methods['get'+type+'InfoLog']=`extern "C"{fn glGet${type}InfoLog(id:u32,max:i32,len:*mut i32,out:*mut u8);}
    let [id]=android_vector(heap,args)?;let mut bytes=[0u8;8192];let mut len=0;
    unsafe{glGet${type}InfoLog(id as u32,8192,&mut len,bytes.as_mut_ptr())}
    Ok(Value::string(&String::from_utf8_lossy(&bytes[..(len as usize).min(8192)])))`;
  methods['get'+type+'Parameter']=`extern "C"{fn glGet${type}iv(id:u32,name:u32,value:*mut i32);}
    let [id,name]=android_vector(heap,args)?;let mut result=0;
    unsafe{glGet${type}iv(id as u32,name as u32,&mut result)}
    Ok(Value::Number(result as f64))`;
}
for(const [method,width] of Object.entries({uniform2fv:2,uniform3fv:3,uniform4fv:4,uniformMatrix3fv:9,uniformMatrix4fv:16})){
  const matrix=width>4,fn='glU'+method.slice(1);
  methods[method]=`extern "C"{fn ${fn}(id:i32,count:i32,${matrix?'transpose:u8,':''}data:*const f32);}
   let id=to_number(heap,argument(args,0))? as i32;
   let view=ng_view_data(heap,args,${matrix?2:1},ViewKind::F32,${width})?;
   let bytes=view.bytes.borrow();let data=bytes[view.offset..].as_ptr().cast();
   unsafe{${fn}(id,(view.length/${width})as i32,${matrix?'0,':''}data)};Ok(Value::Undefined)`;
}
methods.bindFramebuffer=`extern "C"{fn glBindFramebuffer(t:u32,id:u32);fn nx_framebuffer()->u32;}
 let [t,id]=android_vector(heap,args)?;
 unsafe{glBindFramebuffer(t as u32,if id==0.{nx_framebuffer()}else{id as u32})};Ok(Value::Undefined)`;
methods.viewport=`extern "C"{fn glViewport(x:i32,y:i32,w:i32,h:i32);fn nx_viewport(args:*const f64);}
 let v:[f64;9]=android_vector(heap,args)?;
 unsafe{if args.len()>=9{nx_viewport(v.as_ptr())}else{glViewport(v[0]as i32,v[1]as i32,v[2]as i32,v[3]as i32)}}
 Ok(Value::Undefined)`;
methods.getParameter=`extern "C"{fn glGetString(k:u32)->*const std::ffi::c_char;}
 let [key]=android_vector(heap,args)?;
 match key as u32{
   7936..=7939=>{let p=unsafe{glGetString(key as u32)};if p.is_null(){return Ok(Value::Null)}
     Ok(Value::string(&unsafe{std::ffi::CStr::from_ptr(p)}.to_string_lossy()))},
   3379|34921|35661|34930=>Ok(Value::Number(gles_parameter(key as u32)as f64)),_=>Ok(Value::Null)
 }`;
methods.bufferData=`extern "C"{fn glBufferData(t:u32,len:isize,ptr:*const u8,usage:u32);}
 let t=to_number(heap,argument(args,0))? as u32;let usage=to_number(heap,argument(args,2))? as u32;
 if let Value::Number(n)=argument(args,1){
   if !(0.0..=268435456.).contains(n){return Err(Value::string("Buffer size"))}
   unsafe{glBufferData(t,*n as isize,std::ptr::null(),usage)}
 }else{
   let (v,_)=gles_bytes(heap,argument(args,1))?;unsafe{glBufferData(t,v.len() as isize,v.as_ptr(),usage)}
 }
 Ok(Value::Undefined)`;
methods.bufferSubData=`extern "C"{fn glBufferSubData(t:u32,dst:isize,n:isize,ptr:*const u8);}
 let [t,dst]=android_vector(heap,args)?;
 let (v,stride)=gles_bytes(heap,argument(args,2))?;
 let start=native_index(heap,argument(args,3))?.saturating_mul(stride);
 let len=native_index(heap,argument(args,4))?.saturating_mul(stride);
 let end=if len==0{v.len()}else{start.saturating_add(len)};
 let slice=v.get(start..end).ok_or_else(||Value::string("Invalid buffer view"))?;
 unsafe{glBufferSubData(t as u32,dst as isize,slice.len() as isize,slice.as_ptr())};Ok(Value::Undefined)`;
methods.shaderSource=`extern "C"{fn glShaderSource(id:u32,n:i32,source:*const *const u8,length:*const i32);}
 let [id]=android_vector(heap,args)?;
 let text=String::from_utf16_lossy(&to_text(heap,argument(args,1))?);
 let len=i32::try_from(text.len()).map_err(|_|Value::string("Shader too large"))?;
 unsafe{glShaderSource(id as u32,1,&text.as_ptr(),&len)};Ok(Value::Undefined)`;
methods.getUniformLocation=`extern "C"{fn glGetUniformLocation(id:u32,name:*const u8)->i32;}
 let [id]=android_vector(heap,args)?;
 let text=std::ffi::CString::new(String::from_utf16_lossy(&to_text(heap,argument(args,1))?)).map_err(|_|Value::string("Uniform name"))?;
 let n=unsafe{glGetUniformLocation(id as u32,text.as_ptr().cast())};
 Ok(if n<0{Value::Null}else{Value::Number(n as f64)})`;
methods.drawBuffers=`extern "C"{fn glDrawBuffers(n:i32,p:*const u32);}
 let view=ng_view_data(heap,args,0,ViewKind::U32,0)?;let bytes=view.bytes.borrow();
 unsafe{glDrawBuffers(view.length as i32,bytes[view.offset..].as_ptr().cast())};Ok(Value::Undefined)`;
methods.clearBufferfv=`extern "C"{fn glClearBufferfv(t:u32,k:i32,p:*const f32);}
 let [t,k]=android_vector(heap,args)?;
 if !matches!(t as u32,6144|6145){return Err(Value::string("Unsupported buffer"))}
 let v=ng_view_data(heap,args,2,ViewKind::F32,if t==6145.{1}else{4})?;let bytes=v.bytes.borrow();
 unsafe{glClearBufferfv(t as u32,k as i32,bytes[v.offset..].as_ptr().cast())};Ok(Value::Undefined)`;
for(const method of ['texImage2D','texSubImage2D']){
  const sub=method==='texSubImage2D',fn=sub?'glTexSubImage2D':'glTexImage2D';
  methods[method]=`extern "C"{fn glPixelStorei(t:u32,x:i32);fn ${fn}(t:u32,l:i32,f:i32,x:i32,y:i32,z:i32,format:u32,kind:u32,p:*const u8);}
    let [t,l,f,x,y,z,format,kind]=android_vector(heap,args)?;
    let (w,h)=${sub?'(y,z)':'(x,y)'};
    if !(0.0..=16384.).contains(&w)||!(0.0..=16384.).contains(&h)||w.fract()!=0.||h.fract()!=0.{return Err(Value::string("Invalid texture size"))}
    let channels=match format as u32{6408=>4,6407=>3,6403=>1,_=>return Err(Value::string("Texture format"))};
    let stride=match kind as u32{5121=>1,5126=>4,_=>return Err(Value::string("Texture type"))};
    let data=if !${sub}&&matches!(argument(args,8),Value::Null){None}else{
      let (bytes,_)=gles_bytes(heap,argument(args,8))?;
      if bytes.len()<(w as usize)*(h as usize)*channels*stride{return Err(Value::string("Short texture buffer"))}
      Some(bytes)
    };
    unsafe{glPixelStorei(3317,1);${fn}(t as u32,l as i32,f as i32,x as i32,y as i32,z as i32,format as u32,kind as u32,data.as_ref().map_or(std::ptr::null(),|b|b.as_ptr()))}
    Ok(Value::Undefined)`;
}
export const graphicsCommands=Object.keys(methods);
export const compiledGraphics={
  globals,
  native:`
    fn ng_view_data(heap:&Heap,args:&[Value],i:usize,kind:ViewKind,count:usize)->Result<ViewPayload,Value>{
      let payload=view_payload(heap,argument(args,i),true)?;
      let view=payload.as_any().downcast_ref::<ViewPayload>().ok_or_else(||Value::string("Expected graphics data"))?;
      if view.kind!=kind||view.length<count{return Err(Value::string("Incorrect graphics buffer type or length"))}
      Ok(view.clone())
    }
    fn gles_parameter(key:u32)->i32{
      extern "C"{fn glGetIntegerv(t:u32,v:*mut i32);}
      let mut n=0;unsafe{glGetIntegerv(key,&mut n)}n
    }
    fn gles_bytes(heap:&Heap,value:&Value)->Result<(Vec<u8>,usize),Value>{
      let payload=native_payload(heap,value)?;
      if let Some(buffer)=payload.as_any().downcast_ref::<BufferPayload>(){return Ok((buffer.bytes.borrow().clone(),1))}
      let v=payload.as_any().downcast_ref::<ViewPayload>().ok_or_else(||Value::string("Expected graphics buffer"))?;
      let width=v.kind.width();let bytes=v.bytes.borrow();
      Ok((bytes[v.offset..v.offset+v.length*width].to_vec(),width))
    }
  `,
  functions:{
    ...Object.fromEntries(Object.entries(methods).map(([k,v])=>['gles_'+k,v])),
    nxUpload:`extern "C"{fn nx_upload(id:i32,w:i32,h:i32,p:*const u8,n:usize)->i32;}
      let [id,w,h]=android_vector(heap,args)?;
      let (data,_)=gles_bytes(heap,argument(args,3))?;
      if unsafe{nx_upload(id as i32,w as i32,h as i32,data.as_ptr(),data.len())}!=1{return Err(Value::string("Cannot upload pixels"))}
      Ok(Value::Undefined)`,
    nxDisplay:`extern "C"{fn nx_display(id:i32)->i32;}
      let [id]=android_vector(heap,args)?;
      if unsafe{nx_display(id as i32)}!=1{return Err(Value::string("Cannot display bitmap"))}
      Ok(Value::Undefined)`,
    nxRaster:`extern "C"{fn nx_raster(text:*const u16,n:usize,out:*mut *const u8)->isize;}
      let source=to_text(heap,argument(args,0))?;
      let mut ptr=std::ptr::null();
      let n=unsafe{nx_raster(source.as_ptr(),source.len(),&mut ptr)};
      if n== -1&&matches!(argument(args,1),Value::Bool(true)){return Ok(Value::Undefined)}
      if n<0||ptr.is_null(){return Err(Value::string("Cannot rasterize canvas"))}
      let bytes=unsafe{std::slice::from_raw_parts(ptr,n as usize)}.to_vec();
      let buffer=make_buffer(heap,environment,bytes,None)?;
      make_view(heap,environment,reference(&buffer)?,ViewKind::Clamped,0,n as usize,None)`
  },
  source:`
    N.gpu={${graphicsCommands.map(k=>k+':gles_'+k).join(',')}};
    export const graphics={...N.gpu,COLOR_BUFFER_BIT:16384,DEPTH_BUFFER_BIT:256,STENCIL_BUFFER_BIT:1024};
    N.upload=nxUpload;N.raster=nxRaster;N.display=nxDisplay;
    (${install.toString()})(N);
  `
};
