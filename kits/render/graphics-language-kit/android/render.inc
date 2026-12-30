// GLES resources stay on the owning surface thread. Buffer views borrow only
// the range described by the source typed array during a synchronous upload.
struct View {
  JSContext* ctx;JSValue owner=JS_UNDEFINED;
  size_t size=0,stride=1;
  uint8_t* data=nullptr;
  View(JSContext*c,JSValueConst v):ctx(c) {
    if(JS_IsNull(v)||JS_IsUndefined(v))return;
    if(JS_IsArrayBuffer(v)){data=JS_GetArrayBuffer(c,&size,v);return;}
    size_t offset=0,element=0,total=0;
    owner=JS_GetTypedArrayBuffer(c,v,&offset,&size,&element);
    if(JS_IsException(owner))return;
    stride=element?element:1;
    auto ptr=JS_GetArrayBuffer(c,&total,owner);
    if(ptr&&offset<=total&&size<=total-offset)data=ptr+offset;
    else size=0;
  }
  ~View(){JS_FreeValue(ctx,owner);}
};
static JSValue graphics(JSContext*c,JSValueConst,int argc,JSValueConst*args){
  if(!argc)return JS_ThrowTypeError(c,"Missing graphics command");
  string op=stringOf(c,args[0]);const auto a=args+1;const int n=argc-1;
  auto V=[&](int i){return i<n?a[i]:JS_UNDEFINED;};
  auto I=[&](int i){int32_t v=0;if(i<n)JS_ToInt32(c,&v,a[i]);return v;};
  auto F=[&](int i){double v=0;if(i<n)JS_ToFloat64(c,&v,a[i]);return float(v);};
  if(op=="submit"){
    if(JS_GetTypedArrayType(V(0))!=JS_TYPED_ARRAY_FLOAT64)return JS_ThrowTypeError(c,"Expected graphics commands");
    View data(c,V(0));int count=I(1);
    if(!data.data||count<0||count%6||size_t(count)>data.size/sizeof(double)||count>4096)return JS_ThrowRangeError(c,"Malformed graphics commands");
    auto values=(const double*)data.data;
    for(int i=0;i<count;i+=6){
      auto p=values+i;
      auto id=[&](int j){return int32_t(nxU32(p[j]));};
      switch(id(0)){
        case 1:glBindVertexArray(id(1));break;
        case 2:glUseProgram(id(1));break;
        case 3:glBindTexture(id(1),id(2));break;
        case 4:glActiveTexture(id(1));break;
        case 5:glUniform1f(id(1),p[2]);break;
        case 6:glUniform1i(id(1),id(2));break;
        case 7:glUniform2f(id(1),p[2],p[3]);break;
        case 8:glUniform3f(id(1),p[2],p[3],p[4]);break;
        case 9:glUniform4f(id(1),p[2],p[3],p[4],p[5]);break;
        case 10:glDrawArrays(id(1),id(2),id(3));break;
        case 11:glDrawArraysInstanced(id(1),id(2),id(3),id(4));break;
        default:return JS_ThrowRangeError(c,"Unknown graphics command");
      }
    }
    return JS_UNDEFINED;
  }

  if(op=="getError")return JS_NewInt32(c,glGetError());
  if(op=="getParameter"){
    switch(I(0)){
      case GL_RENDERER:case GL_VENDOR:case GL_VERSION:case GL_EXTENSIONS:
        return JS_NewString(c,(const char*)glGetString(I(0)));
      case GL_MAX_TEXTURE_SIZE:case GL_MAX_VERTEX_ATTRIBS:case GL_MAX_COMBINED_TEXTURE_IMAGE_UNITS:case GL_MAX_TEXTURE_IMAGE_UNITS:{
        GLint x=0;glGetIntegerv(I(0),&x);return JS_NewInt32(c,x);}
      default:return JS_NULL;
    }
  }
  if(op=="vertexAttribPointer"||op=="drawElements"||op=="drawElementsInstanced"){
    GLint buffer=0;glGetIntegerv(op=="vertexAttribPointer"?GL_ARRAY_BUFFER_BINDING:GL_ELEMENT_ARRAY_BUFFER_BINDING,&buffer);
    if(buffer==0)return JS_ThrowTypeError(c,"Indexed draws and attributes require a bound GPU buffer");
  }
  if(op=="attachShader"){glAttachShader(I(0),I(1));return JS_UNDEFINED;}
  if(op=="bindBuffer"){glBindBuffer(I(0),I(1));return JS_UNDEFINED;}
  if(op=="bindFramebuffer"){glBindFramebuffer(I(0),I(1)?GLuint(I(1)):machine(c)->root->target.fbo);return JS_UNDEFINED;}
  if(op=="bindRenderbuffer"){glBindRenderbuffer(I(0),I(1));return JS_UNDEFINED;}
  if(op=="blitFramebuffer"){glBlitFramebuffer(I(0),I(1),I(2),I(3),I(4),I(5),I(6),I(7),I(8),I(9));return JS_UNDEFINED;}
  if(op=="clear"){glClear(I(0));return JS_UNDEFINED;}
  if(op=="clearColor"){glClearColor(F(0),F(1),F(2),F(3));return JS_UNDEFINED;}
  if(op=="compileShader"){glCompileShader(I(0));return JS_UNDEFINED;}
  if(op=="createProgram"){return JS_NewUint32(c,glCreateProgram());}
  if(op=="createShader"){return JS_NewUint32(c,glCreateShader(I(0)));}
  if(op=="deleteProgram"){glDeleteProgram(I(0));return JS_UNDEFINED;}
  if(op=="deleteShader"){glDeleteShader(I(0));return JS_UNDEFINED;}
  if(op=="disable"){glDisable(I(0));return JS_UNDEFINED;}
  if(op=="drawElements"){glDrawElements(I(0),I(1),I(2),(void*)(uintptr_t)I(3));return JS_UNDEFINED;}
  if(op=="drawElementsInstanced"){glDrawElementsInstanced(I(0),I(1),I(2),(void*)(uintptr_t)I(3),I(4));return JS_UNDEFINED;}
  if(op=="enable"){glEnable(I(0));return JS_UNDEFINED;}
  if(op=="enableVertexAttribArray"){glEnableVertexAttribArray(I(0));return JS_UNDEFINED;}
  if(op=="disableVertexAttribArray"){glDisableVertexAttribArray(I(0));return JS_UNDEFINED;}
  if(op=="framebufferRenderbuffer"){glFramebufferRenderbuffer(I(0),I(1),I(2),I(3));return JS_UNDEFINED;}
  if(op=="framebufferTexture2D"){glFramebufferTexture2D(I(0),I(1),I(2),I(3),I(4));return JS_UNDEFINED;}
  if(op=="generateMipmap"){glGenerateMipmap(I(0));return JS_UNDEFINED;}
  if(op=="linkProgram"){glLinkProgram(I(0));return JS_UNDEFINED;}
  if(op=="polygonOffset"){glPolygonOffset(F(0),F(1));return JS_UNDEFINED;}
  if(op=="readBuffer"){glReadBuffer(I(0));return JS_UNDEFINED;}
  if(op=="renderbufferStorage"){glRenderbufferStorage(I(0),I(1),I(2),I(3));return JS_UNDEFINED;}
  if(op=="texParameterf"){glTexParameterf(I(0),I(1),F(2));return JS_UNDEFINED;}
  if(op=="texParameteri"){glTexParameteri(I(0),I(1),I(2));return JS_UNDEFINED;}
  if(op=="texStorage2D"){glTexStorage2D(I(0),I(1),I(2),I(3),I(4));return JS_UNDEFINED;}
  if(op=="vertexAttribDivisor"){glVertexAttribDivisor(I(0),I(1));return JS_UNDEFINED;}
  if(op=="vertexAttribPointer"){glVertexAttribPointer(I(0),I(1),I(2),I(3),I(4),(void*)(uintptr_t)I(5));return JS_UNDEFINED;}
  if(op=="viewport"){if(n>=8){
      machine(c)->root->target.viewport(I(0),I(1),I(2),I(3),I(4),I(5),I(6),I(7),I(8)!=0,
#ifdef NEXUS_XR_SURFACE
        true
#else
        false
#endif
      );
    }else glViewport(I(0),I(1),I(2),I(3));return JS_UNDEFINED;}
  if(op=="blendFunc"){glBlendFunc(I(0),I(1));return JS_UNDEFINED;}
  if(op=="cullFace"){glCullFace(I(0));return JS_UNDEFINED;}
  if(op=="depthMask"){glDepthMask(I(0));return JS_UNDEFINED;}
  if(op=="depthFunc"){glDepthFunc(I(0));return JS_UNDEFINED;}
  if(op=="scissor"){glScissor(I(0),I(1),I(2),I(3));return JS_UNDEFINED;}
  if(op=="checkFramebufferStatus"){return JS_NewUint32(c,glCheckFramebufferStatus(I(0)));}
  if(op=="createBuffer"){GLuint h;glGenBuffers(1,&h);return JS_NewUint32(c,h);}
  if(op=="deleteBuffer"){GLuint h=I(0);glDeleteBuffers(1,&h);return JS_UNDEFINED;}
  if(op=="createTexture"){GLuint h;glGenTextures(1,&h);return JS_NewUint32(c,h);}
  if(op=="deleteTexture"){GLuint h=I(0);glDeleteTextures(1,&h);return JS_UNDEFINED;}
  if(op=="createFramebuffer"){GLuint h;glGenFramebuffers(1,&h);return JS_NewUint32(c,h);}
  if(op=="deleteFramebuffer"){GLuint h=I(0);glDeleteFramebuffers(1,&h);return JS_UNDEFINED;}
  if(op=="createVertexArray"){GLuint h;glGenVertexArrays(1,&h);return JS_NewUint32(c,h);}
  if(op=="deleteVertexArray"){GLuint h=I(0);glDeleteVertexArrays(1,&h);return JS_UNDEFINED;}
  if(op=="createRenderbuffer"){GLuint h;glGenRenderbuffers(1,&h);return JS_NewUint32(c,h);}
  if(op=="deleteRenderbuffer"){GLuint h=I(0);glDeleteRenderbuffers(1,&h);return JS_UNDEFINED;}
  if(op=="bufferData"){
    if(JS_IsNumber(V(1))){
      if(I(1)<0||I(1)>268435456)return JS_ThrowRangeError(c,"Buffer size");
      glBufferData(I(0),I(1),nullptr,I(2));
    } else {View v(c,V(1));if(JS_HasException(c))return JS_EXCEPTION;glBufferData(I(0),v.size,v.data,I(2));}
  }else if(op=="bufferSubData"){
    View v(c,V(2));if(JS_HasException(c))return JS_EXCEPTION;
    size_t offset=I(3),length=I(4),total=v.size/v.stride;
    if(offset>total||length>total-offset||!v.data)return JS_ThrowRangeError(c,"Invalid GPU upload range");
    glBufferSubData(I(0),I(1),(length?length:total-offset)*v.stride,v.data+offset*v.stride);
  }else if(op=="shaderSource"){
    string source=stringOf(c,V(1));const char*src=source.c_str();glShaderSource(I(0),1,&src,nullptr);
  }else if(op=="getUniformLocation"){
    GLint u=glGetUniformLocation(I(0),stringOf(c,V(1)).c_str());return u<0?JS_NULL:JS_NewInt32(c,u);
  }else if(op=="getProgramInfoLog"||op=="getShaderInfoLog"){
    char info[8192]={};
    if(op=="getProgramInfoLog")glGetProgramInfoLog(I(0),sizeof(info),nullptr,info);
    else glGetShaderInfoLog(I(0),sizeof(info),nullptr,info);
    if(info[0])ERR("Shader %s",info);return JS_NewString(c,info);
  }else if(op=="getProgramParameter"||op=="getShaderParameter"){
    GLint value=0;
    if(op=="getShaderParameter")glGetShaderiv(I(0),I(1),&value);
    else glGetProgramiv(I(0),I(1),&value);
    return JS_NewInt32(c,value);
  }else if(op=="clearBufferfv"||op=="drawBuffers"){
    View v(c,V(op=="drawBuffers"?0:2));if(!v.data||v.size%4)return JS_ThrowTypeError(c,"Expected typed buffer");
    if(op=="drawBuffers")glDrawBuffers(v.size/4,(GLenum*)v.data);
    else if(v.size>=4*(I(0)==GL_DEPTH?1:4))glClearBufferfv(I(0),I(1),(GLfloat*)v.data);
  }else if(op=="texImage2D"||op=="texSubImage2D"){
    View v(c,V(8));if(JS_HasException(c))return JS_EXCEPTION;
    int w=I(op=="texImage2D"?3:4),h=I(op=="texImage2D"?4:5);
    int components=I(6)==GL_RGBA?4:I(6)==GL_RGB?3:I(6)==GL_RED?1:0;
    int bytes=I(7)==GL_UNSIGNED_BYTE?1:I(7)==GL_FLOAT?4:0;
    if(!components||!bytes||w<0||h<0||w>16384||h>16384||
       ((v.data||op=="texSubImage2D")&&v.size<size_t(w)*h*components*bytes))
      return JS_ThrowRangeError(c,"Texture upload size or format invalid");
    glPixelStorei(GL_UNPACK_ALIGNMENT,1);
    if(op=="texImage2D")glTexImage2D(I(0),I(1),I(2),w,h,I(5),I(6),I(7),v.data);
    else glTexSubImage2D(I(0),I(1),I(2),I(3),w,h,I(6),I(7),v.data);
  }else if(op.rfind("uniform",0)==0){
    View v(c,V(n-1));if(!v.data||v.size%4)return JS_ThrowTypeError(c,"Expected float vector");
    const auto data=(const GLfloat*)v.data;const auto count=v.size/4;
    if(op=="uniform2fv")glUniform2fv(I(0),count/2,data);
    else if(op=="uniform3fv")glUniform3fv(I(0),count/3,data);
    else if(op=="uniform4fv")glUniform4fv(I(0),count/4,data);
    else if(op=="uniformMatrix4fv")glUniformMatrix4fv(I(0),count/16,false,data);
    else if(op=="uniformMatrix3fv")glUniformMatrix3fv(I(0),count/9,false,data);
    else return JS_ThrowTypeError(c,"Unsupported uniform");
  }else return JS_ThrowTypeError(c,"Unknown graphics command %s",op.c_str());
  return JS_UNDEFINED;
}
