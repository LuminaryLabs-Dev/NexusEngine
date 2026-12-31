// Activity references are borrowed exclusively while in a lifecycle callback.
struct ActivityCall{
  JNIEnv* env;
  jobject host;
  static thread_local ActivityCall* current;
  ActivityCall(JNIEnv* e,jobject h):env(e),host(h){current=this;}
  ~ActivityCall(){current=nullptr;}
  jmethodID method(const char* name,const char* signature){
    auto cls=env->GetObjectClass(host);
    auto mid=env->GetMethodID(cls,name,signature);
    env->DeleteLocalRef(cls);return mid;
  }
  bool failed(){
    if(!env->ExceptionCheck())return false;
    env->ExceptionDescribe();env->ExceptionClear();return true;
  }
};
thread_local ActivityCall* ActivityCall::current=nullptr;
extern "C" int nx_panels(const uint16_t* text,size_t n){
  auto c=ActivityCall::current;if(!c||n>INT32_MAX)return 0;
  auto value=c->env->NewString(text,n);
  if(value)c->env->CallVoidMethod(c->host,c->method("renderPanels","(Ljava/lang/String;)V"),value);
  c->env->DeleteLocalRef(value);
  return c->failed()?0:1;
}
extern "C" int nx_confirm(const uint16_t* text,size_t n){
  auto c=ActivityCall::current;if(!c||n>INT32_MAX)return -1;
  auto value=c->env->NewString(text,n);
  auto result=c->env->CallBooleanMethod(c->host,c->method("confirmAction","(Ljava/lang/String;)Z"),value);
  c->env->DeleteLocalRef(value);
  return c->failed()?-1:int(result);
}
static ptrdiff_t readBytes(const char* method,const uint16_t* text,size_t n,const uint8_t** out){
  auto c=ActivityCall::current;if(!c||n>INT32_MAX)return -2;
  auto env=c->env;
  auto value=env->NewString(text,n);
  auto result=(jbyteArray)env->CallObjectMethod(c->host,c->method(method,"(Ljava/lang/String;)[B"),value);
  env->DeleteLocalRef(value);
  if(c->failed())return -2;
  if(!result)return -1;
  auto len=env->GetArrayLength(result);
  static thread_local vector<uint8_t> data;
  data.resize(max(1,int(len)));
  if(len)env->GetByteArrayRegion(result,0,len,(jbyte*)data.data());
  env->DeleteLocalRef(result);
  if(c->failed())return -2;
  *out=data.data();return len;
}

extern "C" ptrdiff_t nx_storage(const uint16_t* text,size_t n,const uint8_t** out){
  return readBytes("persist",text,n,out);
}
extern "C" ptrdiff_t nx_raster(const uint16_t* text,size_t n,const uint8_t** out){
  return readBytes("rasterize",text,n,out);
}
extern "C" int nx_upload(int id,int w,int h,const uint8_t* bytes,size_t n){
  auto c=ActivityCall::current;if(!c||n>INT32_MAX)return 0;
  auto env=c->env;
  auto value=env->NewByteArray(n);
  if(!value){c->failed();return 0;}
  env->SetByteArrayRegion(value,0,n,(const jbyte*)bytes);
  if(!env->ExceptionCheck())env->CallVoidMethod(c->host,c->method("uploadPixels","(III[B)V"),id,w,h,value);
  env->DeleteLocalRef(value);
  return c->failed()?0:1;
}
extern "C" int nx_display(int id){
  auto c=ActivityCall::current;if(!c)return 0;
  c->env->CallVoidMethod(c->host,c->method("presentBitmap","(I)V"),id);
  return c->failed()?0:1;
}
