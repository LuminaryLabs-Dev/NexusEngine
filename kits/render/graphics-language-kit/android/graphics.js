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
  const commands=["activeTexture","attachShader","bindBuffer","bindFramebuffer","bindRenderbuffer","bindTexture","bindVertexArray","blitFramebuffer","clear","clearColor","compileShader","createProgram","createShader","deleteProgram","deleteShader","disable","drawArrays","drawArraysInstanced","drawElements","drawElementsInstanced","enable","enableVertexAttribArray","disableVertexAttribArray","framebufferRenderbuffer","framebufferTexture2D","generateMipmap","linkProgram","polygonOffset","readBuffer","renderbufferStorage","texParameterf","texParameteri","texStorage2D","uniform1f","uniform1i","uniform2f","uniform3f","uniform4f","useProgram","vertexAttribDivisor","vertexAttribPointer","viewport","blendFunc","cullFace","depthMask","depthFunc","scissor","checkFramebufferStatus","createBuffer","deleteBuffer","createTexture","deleteTexture","createFramebuffer","deleteFramebuffer","createVertexArray","deleteVertexArray","createRenderbuffer","deleteRenderbuffer","bufferData","bufferSubData","shaderSource","getProgramInfoLog","getProgramParameter","getShaderInfoLog","getShaderParameter","getUniformLocation","uniformMatrix4fv","uniformMatrix3fv","uniform2fv","uniform3fv","uniform4fv","drawBuffers","clearBufferfv","texImage2D","texSubImage2D","getParameter","getError"];
    const stream=new Float64Array(4096);
    let used=0;
    function flush(){
      if(!used)return;
      const n=used;used=0;nxGraphics('submit',stream,n);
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
        if(key==='EXT_color_buffer_float' && nxGraphics('getParameter',7939)?.includes('GL_'+key))return {};
        return null;
      }};
    for (const op of commands)g[op]=grouped[op]??((...args)=>{
      flush();
      if(op.startsWith('uniform') && args[0]==null)return;
      if(op==='bindFramebuffer' && args[0]!==g.READ_FRAMEBUFFER)primary=!args[1];
      if(op==='viewport' && primary){
        return nxGraphics('viewport',...args,surface.width,surface.height,N.width,N.height,+N.adaptive);
      }
      if(op==='texImage2D'&&args.length===6){
        const [t,m,f,s,kind,image]=args;
        args=[t,m,f,image.width,image.height,0,s,kind,image.data??image.getContext('2d').raster()];
      }
      if(op==='drawBuffers')args[0]=new Uint32Array(args[0]);
      if(op.endsWith('fv')&&!(args.at(-1) instanceof Float32Array))args[args.length-1]=new Float32Array(args.at(-1));
      const value=nxGraphics(op,...args);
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
          if(store)nxPlatform('pixels/'+canvas.idNumber+'/'+canvas.width+'/'+canvas.height,this.bitmap);
          return this.bitmap;
        }
        return nxPlatform('raster',JSON.stringify([canvas.idNumber,canvas.width,canvas.height,commands,store]),true);
      },
      putImageData(image,x,y){
        if(x||y||image.width!==canvas.width||image.height!==canvas.height||image.data.byteLength!==canvas.width*canvas.height*4)
          throw RangeError('Expected a complete RGBA frame');
        commands.length=0;this.bitmap=image.data;
        if(canvas.parentNode){this.raster(true);nxPlatform('bitmap',String(canvas.idNumber))}
      },
      measureText(str){return {width:String(str).length*(parseFloat(ctx.font)||16)*.56}},
      createLinearGradient(...points){return {points,colors:[],addColorStop(at,color){this.colors.push([at,color]);}}},
      getImageData(){return new N.pixels(this.raster(),canvas.width,canvas.height)},
      drawImage(image,...coords){if(!image.idNumber)throw Error('Missing source image');
        if(this.globalCompositeOperation==='copy')commands.length=0;
        image.getContext('2d').raster(true);commands.push(['drawImage',image.idNumber,...coords]);
        if(canvas.parentNode){this.raster(true);nxPlatform('bitmap',String(canvas.idNumber))}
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
// distribution is a browser asset and cannot be loaded by QuickJS.
export function replacesArtifact(name){
  return /(?:^|\/)artifacts\/nexusgl\.(wasm|mjs)$/i.test(name);
}

// Direct GLES calls for compiled surfaces. Only exported entry points can be
// referenced by the application linker. No string-based graphics dispatcher.
export const compiledGraphics={
  globals:{},
  functions:{
    nxClearColor:`extern "C"{fn glClearColor(r:f32,g:f32,b:f32,a:f32);}
      let [r,g,b,a]=android_vector(heap,args)?;
      unsafe{glClearColor(r as f32,g as f32,b as f32,a as f32)};Ok(Value::Undefined)`,
    nxClear:`extern "C"{fn glClear(mask:u32);}
      let [mask]=android_vector(heap,args)?;
      unsafe{glClear(nexus_uint32(mask))};Ok(Value::Undefined)`,
    nxViewport:`extern "C"{fn glViewport(x:i32,y:i32,w:i32,h:i32);}
      let [x,y,w,h]=android_vector(heap,args)?;
      unsafe{glViewport(x as i32,y as i32,w as i32,h as i32)};Ok(Value::Undefined)`
  },
  source:`
    export const graphics={clearColor:nxClearColor,clear:nxClear,viewport:nxViewport,
      COLOR_BUFFER_BIT:16384,DEPTH_BUFFER_BIT:256,STENCIL_BUFFER_BIT:1024};
  `
};
