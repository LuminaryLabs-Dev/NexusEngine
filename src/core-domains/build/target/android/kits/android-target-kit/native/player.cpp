// The Android host supplies the lifecycle and verified asset boundary. Each worker
// owns its own QuickJS runtime. Nothing from a runtime crosses a thread by pointer.
#include <jni.h>
#include <android/asset_manager_jni.h>
#include <android/log.h>
#include <GLES3/gl3.h>
#include <chrono>
#include <algorithm>
#include <thread>
#include <condition_variable>
#include <atomic>
#include <deque>
#include <unordered_map>
#include <memory>
#include <mutex>
#include <vector>
#include <string>
#include <cmath>
#include <cstdint>
#include <cstring>
#include "quickjs.h"
#include <cstdlib>
using namespace std;
#define LOG(...) __android_log_print(ANDROID_LOG_INFO,"NexusNative",__VA_ARGS__)
#define ERR(...) __android_log_print(ANDROID_LOG_ERROR,"NexusNative",__VA_ARGS__)
static string stringOf(JSContext*c,JSValueConst v){
  size_t n=0; const char*s=JS_ToCStringLen(c,&n,v);
  if(!s)return {};
  string r(s,n);JS_FreeCString(c,s);return r;
}
static void report(JSContext*c,JSValueConst v){
  string message=stringOf(c,v);
  if(JS_IsObject(v)){
    auto stack=JS_GetPropertyStr(c,v,"stack");
    message+=" "+stringOf(c,stack);JS_FreeValue(c,stack);
  }
  ERR("%s",message.c_str());
}
static bool checked(JSContext*c,JSValue v){
  if(JS_IsException(v)){
    auto ex=JS_GetException(c);report(c,ex);JS_FreeValue(c,ex);
    return false;
  }
  JS_FreeValue(c,v);return true;
}
static JSValue invoke(JSContext*c,const char*name,int n=0,JSValue*args=nullptr){
  JSValue global=JS_GetGlobalObject(c);
  JSValue fn=JS_GetPropertyStr(c,global,name);
  auto value=JS_IsFunction(c,fn)?JS_Call(c,fn,global,n,args):JS_UNDEFINED;
  JS_FreeValue(c,fn);JS_FreeValue(c,global);return value;
}
static void jobs(JSContext*c){
  JSContext *ctx=nullptr;
  int rc;
  while((rc=JS_ExecutePendingJob(JS_GetRuntime(c),&ctx))>0){}
  if(rc<0)checked(ctx,JS_EXCEPTION);
}
static JSValue timeNow(JSContext*c,JSValueConst,int,JSValueConst*){
  return JS_NewFloat64(c,chrono::duration<double,milli>(chrono::steady_clock::now().time_since_epoch()).count());
}
static JSValue logMessage(JSContext*c,JSValueConst,int n,JSValueConst*a){
  string msg;for(int i=0;i<n;i++)msg+=stringOf(c,a[i])+" ";
  LOG("%s",msg.c_str());return JS_UNDEFINED;
}
static void bindFunction(JSContext*c,const char*name,JSCFunction*fn){
  auto global=JS_GetGlobalObject(c);
  JS_SetPropertyStr(c,global,name,JS_NewCFunction(c,fn,name,1));JS_FreeValue(c,global);
}
struct Player;
struct Queue;
struct Machine {
  Player* root;
  Queue* queue=nullptr;
  JSRuntime* runtime=nullptr;
  JSContext* context=nullptr;
  int cached=0,parsed=0;
  bool init(const string& entry);
  ~Machine(){if(context)JS_FreeContext(context);if(runtime)JS_FreeRuntime(runtime);}
};
#include "target.inc"
#ifdef NEXUS_XR_SURFACE
#include "surface.inc"
#endif
struct Player {
  SurfaceTarget target;
#ifdef NEXUS_XR_SURFACE
  XRSurface xr;
#endif
  JNIEnv* env;
  jobject activity;
  AAssetManager* assets;
  Machine main{this};
  vector<unique_ptr<Queue>> workers;
  jmethodID call;
  bool ready=false;
  int sample=0;
  double frameMs=0,workerMs=0,jobMs=0;
  Player(JNIEnv* env,jobject host,jobject manager):env(env),activity(env->NewGlobalRef(host)),assets(AAssetManager_fromJava(env,manager)){
    auto cl=env->GetObjectClass(host);
    call=env->GetMethodID(cl,"dispatch","(Ljava/lang/String;[B)[B");env->DeleteLocalRef(cl);
  }
  ~Player();
};
static Machine* machine(JSContext*c){return (Machine*)JS_GetContextOpaque(c);}
static bool readResource(Player*host,const string&name,string&bytes,bool compiled=false){
  if(name.empty()||name[0]=='/'||name.find("..")!=string::npos||name.find('\\')!=string::npos)return false;
  auto asset=AAssetManager_open(host->assets,((compiled?"bytecode/":"player/")+name+(compiled?".qbc":"")).c_str(),AASSET_MODE_BUFFER);
  if(!asset)return false;
  auto size=AAsset_getLength64(asset);
  if(size<0||size>128*1024*1024){AAsset_close(asset);return false;}
  bytes.resize(size);
  auto count=AAsset_read(asset,bytes.data(),size);
  AAsset_close(asset);return count==size;
}
static JSValue localAsset(JSContext*c,JSValueConst,int argc,JSValueConst*a){
  string data;
  if(!argc || !readResource(machine(c)->root,stringOf(c,a[0]),data))return JS_NULL;
  if(argc>1&&JS_ToBool(c,a[1]))return JS_NewArrayBufferCopy(c,(const uint8_t*)data.data(),data.size());
  return JS_NewStringLen(c,data.data(),data.size());
}
static uint32_t nxU32(double d);
#include "render.inc"
static JSValue dispatchJS(JSContext*c,JSValueConst,int argc,JSValueConst*a){
  if(argc<2||machine(c)->queue)return JS_ThrowTypeError(c,"Platform operation requires presentation thread");
  auto p=machine(c)->root;auto env=p->env;
  string op=stringOf(c,a[0]);
  bool binary=JS_GetTypedArrayType(a[1])>=0;
  string payload=binary?"":stringOf(c,a[1]);
  View view(c,binary?a[1]:JS_UNDEFINED);
  size_t size=binary?view.size:payload.size();
  if(size>64u*1024*1024||(binary&&!view.data))return JS_ThrowRangeError(c,"Invalid platform buffer");
  auto key=env->NewStringUTF(op.c_str());auto bytes=env->NewByteArray(size);
  if(!bytes){env->ExceptionClear();env->DeleteLocalRef(key);return JS_ThrowOutOfMemory(c);}
  env->SetByteArrayRegion(bytes,0,size,binary?(const jbyte*)view.data:(const jbyte*)payload.data());
  auto result=(jbyteArray)env->CallObjectMethod(p->activity,p->call,key,bytes);
  env->DeleteLocalRef(bytes);env->DeleteLocalRef(key);
  if(env->ExceptionCheck()){env->ExceptionDescribe();env->ExceptionClear();return JS_ThrowInternalError(c,"Android %s failed",op.c_str());}
  if(!result)return JS_NULL;
  auto data=env->GetByteArrayElements(result,nullptr);int n=env->GetArrayLength(result);
  JSValue out=argc>2?JS_NewUint8ArrayCopy(c,(const uint8_t*)data,n):JS_NewStringLen(c,(const char*)data,n);
  env->ReleaseByteArrayElements(result,data,JNI_ABORT);env->DeleteLocalRef(result);
  return out;
}
static JSValue cloneValue(JSContext*c,JSValueConst,int argc,JSValueConst*a){
  if(argc<1)return JS_UNDEFINED;
  size_t len;auto bytes=JS_WriteObject(c,&len,a[0],JS_WRITE_OBJ_REFERENCE);
  if(!bytes)return JS_EXCEPTION;
  auto result=JS_ReadObject(c,bytes,len,JS_READ_OBJ_REFERENCE);
  js_free(c,bytes);return result;
}
static double milliseconds(){
  return chrono::duration<double,milli>(chrono::steady_clock::now().time_since_epoch()).count();
}
// Bytecode is only read from the signed, compiler-owned tree. Neither the app
// asset API nor user storage can provide executable bytecode.
static JSValue program(JSContext*c,const char*name,bool module){
  Machine*m=machine(c);string bytes;
  if(readResource(m->root,name,bytes,true)){
    auto v=JS_ReadObject(c,(const uint8_t*)bytes.data(),bytes.size(),JS_READ_OBJ_BYTECODE);
    if(!JS_IsException(v)){
      m->cached++;return module?v:JS_EvalFunction(c,v);
    }
    JS_FreeValue(c,JS_GetException(c));
  }
  m->parsed++;
  if(!readResource(m->root,name,bytes))return JS_ThrowReferenceError(c,"Missing module %s",name);
  return JS_Eval(c,bytes.data(),bytes.size(),name,module?(JS_EVAL_TYPE_MODULE|JS_EVAL_FLAG_COMPILE_ONLY):JS_EVAL_TYPE_GLOBAL);
}
static JSModuleDef* loadModule(JSContext*c,const char*name,void*){
  auto compiled=program(c,name,true);
  if(JS_IsException(compiled))return nullptr;
  auto module=(JSModuleDef*)JS_VALUE_GET_PTR(compiled);
  auto meta=JS_GetImportMeta(c,module);
  JS_SetPropertyStr(c,meta,"url",JS_NewString(c,("asset:///"+string(name)).c_str()));
  JS_FreeValue(c,meta);JS_FreeValue(c,compiled);return module;
}
#include "compute.inc"
#include "nexus.inc"
#include "audio.inc"
bool Machine::init(const string&entry){
  double started=milliseconds();
  runtime=JS_NewRuntime();
  JS_SetMemoryLimit(runtime,(size_t)(queue?192:512)<<20);
  JS_SetMaxStackSize(runtime,768*1024);
  JS_SetModuleLoaderFunc(runtime,nullptr,loadModule,nullptr);
  JS_SetHostPromiseRejectionTracker(runtime,[](JSContext*c,JSValueConst,JSValueConst e,bool handled,void*){if(!handled)report(c,e);},nullptr);
  if(queue)JS_SetInterruptHandler(runtime,[](JSRuntime*,void*o)->int{return ((Queue*)o)->stop.load()?1:0;},queue);
  context=JS_NewContext(runtime);auto c=context;if(!c)return false;
  JS_SetContextOpaque(c,this);
  bindFunction(c,"__nxNumber",scalar);
  bindFunction(c,"nxNow",timeNow);bindFunction(c,"nxRead",localAsset);
  bindFunction(c,"nxClone",cloneValue);bindFunction(c,"nxPrint",logMessage);
  bindFunction(c,"nxSend",sendMessage);bindFunction(c,"nxGL",nexusGraphics);
  if(!queue){
    bindFunction(c,"nxLaunch",launchWorker);bindFunction(c,"nxPlatform",dispatchJS);
    bindFunction(c,"nxGraphics",graphics);bindFunction(c,"nxAudio",audio);
  }
  if(!checked(c,program(c,queue?"worker.js":"host.js",false)))return false;
  double host=milliseconds();
  auto mod=loadModule(c,entry.c_str(),nullptr);
  if(!mod)return checked(c,JS_EXCEPTION);
  auto obj=JS_DupValue(c,JS_MKPTR(JS_TAG_MODULE,mod));
  if(JS_ResolveModule(c,obj)<0){JS_FreeValue(c,obj);return checked(c,JS_EXCEPTION);}
  double loaded=milliseconds();
  if(!checked(c,JS_EvalFunction(c,obj)))return false;
  double evaluated=milliseconds();
  jobs(c);
  LOG("Init %s host=%.1f link=%.1f eval=%.1f jobs=%.1f ms bytecode=%d source=%d",
      entry.c_str(),host-started,loaded-host,evaluated-loaded,milliseconds()-evaluated,cached,parsed);
  return true;
}
Player::~Player(){
  for(auto &w:workers)w->cancel();
  workers.clear();stopAudio();
#ifdef NEXUS_XR_SURFACE
  xr.close();
#endif
  env->DeleteGlobalRef(activity);
}
#define JNI(name) extern "C" JNIEXPORT
JNI(start) jlong JNICALL Java_dev_nexusengine_player_MainActivity_start(JNIEnv*env,jobject self,jobject manager){
  auto p=new Player(env,self,manager);
  string entry;
  p->ready=readResource(p,"entry",entry)&&p->main.init(entry);
#ifdef NEXUS_XR_SURFACE
  if(p->ready)p->ready=p->xr.open(env,p->activity);
#endif
  LOG("Native host ready=%d entry=%s",p->ready,entry.c_str());return (jlong)p;
}
JNI(frame) void JNICALL Java_dev_nexusengine_player_MainActivity_frame(JNIEnv*env,jobject,jlong handle){
  auto p=(Player*)handle;if(!p||!p->ready)return;
  p->env=env;auto c=p->main.context;
#ifdef NEXUS_XR_SURFACE
  float hands[38]={};
  if(!p->xr.startFrame(hands))return;
  JSValue controls[10];
  const int axes[]={12,13,31,32,29,33,34,14,15,20};
  for(int j=0;j<10;j++)controls[j]=JS_NewFloat64(c,hands[axes[j]]);
  checked(c,invoke(c,"nxControllers",10,controls));
  for(auto value:controls)JS_FreeValue(c,value);
#endif
  const double begin=milliseconds();
  for(size_t i=0;i<p->workers.size();++i)p->workers[i]->deliver(c,i);
  const double delivered=milliseconds();
  p->ready=checked(c,invoke(c,"nxFrame"));
#ifdef NEXUS_XR_SURFACE
  p->xr.finish(env,p->activity,p->target);
#else
  p->target.present(0,p->target.displayW,p->target.displayH);
#endif
  const double drawn=milliseconds();
  jobs(c);const double end=milliseconds();
  p->workerMs+=delivered-begin;p->frameMs+=drawn-delivered;p->jobMs+=end-drawn;
  if(++p->sample==60){
    LOG("Average worker delivery=%.2f callbacks=%.2f pending jobs=%.2f ms",p->workerMs/60,p->frameMs/60,p->jobMs/60);
    p->target.adapt((p->workerMs+p->frameMs+p->jobMs)/60);
    p->sample=0;p->workerMs=p->frameMs=p->jobMs=0;
  }
}
JNI(signal) void JNICALL Java_dev_nexusengine_player_MainActivity_signal(JNIEnv*env,jobject,jlong handle,jstring name,jint id,jfloat x,jfloat y,jint code){
  auto p=(Player*)handle;if(!p||!p->ready)return;
  p->env=env;auto c=p->main.context;
  const char*op=env->GetStringUTFChars(name,nullptr);
  if(strcmp(op,"pause")==0)pauseAudio(true);
  if(strcmp(op,"resume")==0)pauseAudio(false);
  JSValue args[]={JS_NewString(c,op),JS_NewInt32(c,id),JS_NewFloat64(c,x),JS_NewFloat64(c,y),JS_NewInt32(c,code)};
  env->ReleaseStringUTFChars(name,op);
  checked(c,invoke(c,"nxSignal",5,args));for(auto a:args)JS_FreeValue(c,a);jobs(c);
}
JNI(close) void JNICALL Java_dev_nexusengine_player_MainActivity_dispose(JNIEnv*env,jobject,jlong handle){
  if(handle){auto p=(Player*)handle;p->env=env;delete p;}
}
