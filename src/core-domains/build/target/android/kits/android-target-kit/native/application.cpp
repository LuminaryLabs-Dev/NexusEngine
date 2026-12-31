// The GL thread owns the Rust application. Only typed lifecycle calls cross
// the device boundary. No code, serialized program or function lookup crosses it.
#include <jni.h>
#include <android/asset_manager_jni.h>
#include <cstddef>
#include <android/log.h>
#include <GLES3/gl3.h>
#include <chrono>
#include <atomic>
#include <algorithm>
#include <vector>
#include <mutex>
#include <memory>
#include <cstring>
#include <cmath>
using namespace std;
#define LOG(...) __android_log_print(ANDROID_LOG_INFO,"NexusNative",__VA_ARGS__)
#define ERR(...) __android_log_print(ANDROID_LOG_ERROR,"NexusNative",__VA_ARGS__)
#include "target.inc"
#include "activity.inc"
#include "audio.inc"
#ifdef NEXUS_XR_SURFACE
#include "surface.inc"
#endif
extern "C" {
  struct Application;
  Application* nexus_application_start();
  bool nexus_application_frame(Application*);
  bool nexus_application_event(Application*,const char*,int,float,float,int);
  bool nexus_application_controllers(Application*,const float*);
  void nexus_application_drop(Application*);
  double nx_clock(){return chrono::duration<double,milli>(chrono::steady_clock::now().time_since_epoch()).count();}
  void nx_log(const char* data,size_t len){LOG("%.*s",int(min(len,size_t(4096))),data);}
}

// Packaged assets belong to the application, including its native workers.
// AAssetManager can be shared. Each read opens and closes its own AAsset.
static atomic<AAssetManager*> resources{nullptr};
extern "C" ptrdiff_t nx_asset(const char* name,size_t length,void* bytes,size_t cap){
  auto manager=resources.load();if(!manager)return -1;
  string key="player/"+string(name,length);
  auto asset=AAssetManager_open(manager,key.c_str(),AASSET_MODE_BUFFER);
  if(!asset)return -1;
  ptrdiff_t n=AAsset_getLength64(asset);
  if(bytes){
    if(n<0||size_t(n)!=cap)n=-1;
    else if(n){
      const void* p=AAsset_getBuffer(asset);
      if(p)memcpy(bytes,p,cap);else n=-1;
    }
  }
  AAsset_close(asset);
  return n;
}


struct Player{
  Application* app=nullptr;
  SurfaceTarget target;
  bool ready=false;
  int frames=0;
  double workMs=0;
#ifdef NEXUS_XR_SURFACE
  XRSurface xr;
#endif
};
static thread_local SurfaceTarget* surface;
extern "C" unsigned nx_framebuffer(){return surface?surface->fbo:0;}
extern "C" void nx_viewport(const double* v){
  if(!surface)return;
  auto i=[&](int n){return isfinite(v[n])?int(clamp(v[n],-2147483648.,2147483647.)):0;};
#ifdef NEXUS_XR_SURFACE
  constexpr bool force=true;
#else
  constexpr bool force=false;
#endif
  surface->viewport(i(0),i(1),i(2),i(3),i(4),i(5),i(6),i(7),v[8]>0,force);
}
static thread_local int width,height;
extern "C" int nx_width(){return width;}
extern "C" int nx_height(){return height;}
#define JNI(name) extern "C" JNIEXPORT
JNI(start) jlong JNICALL Java_dev_nexusengine_player_MainActivity_start(JNIEnv*env,jobject host,jobject manager){
  ActivityCall call(env,host);
  resources=AAssetManager_fromJava(env,manager);
  auto p=new Player();
  auto cls=env->GetObjectClass(host);
  width=env->GetIntField(host,env->GetFieldID(cls,"width","I"));
  height=env->GetIntField(host,env->GetFieldID(cls,"height","I"));
  env->DeleteLocalRef(cls);
#ifdef NEXUS_XR_SURFACE
  if(!p->xr.open(env,host))return (jlong)p;
#endif
  surface=&p->target;
  p->app=nexus_application_start();
  p->ready=p->app!=nullptr;
  LOG("Rust application ready=%d",p->ready);
  return (jlong)p;
}
JNI(frame) jboolean JNICALL Java_dev_nexusengine_player_MainActivity_frame(JNIEnv*env,jobject host,jlong id){
  auto p=(Player*)id;if(!p||!p->ready)return JNI_FALSE;
  ActivityCall call(env,host);
#ifdef NEXUS_XR_SURFACE
  float hands[38]={};
  if(!p->xr.startFrame(hands))return JNI_FALSE;
  p->ready=nexus_application_controllers(p->app,hands);
  p->target.viewport(0,0,width,height,width,height,width,height,false,true);
#endif
  const double begin=nx_clock();
  if(p->ready)p->ready=nexus_application_frame(p->app);
#ifdef NEXUS_XR_SURFACE
  p->xr.finish(env,host,p->target);
#else
  p->target.present(0,width,height);
#endif
  p->workMs+=nx_clock()-begin;
  if(p->ready&&++p->frames==60){
    p->target.adapt(p->workMs/p->frames);
    LOG("Average Rust frame work %.2f ms",p->workMs/p->frames);
    p->workMs=0;p->frames=0;
  }
  return p->ready?JNI_TRUE:JNI_FALSE;
}
JNI(signal) void JNICALL Java_dev_nexusengine_player_MainActivity_signal(JNIEnv*env,jobject host,jlong id,jstring name,jint pointer,jfloat x,jfloat y,jint key){
  auto p=(Player*)id;if(!p||!p->ready)return;
  ActivityCall call(env,host);
  const char* event=env->GetStringUTFChars(name,nullptr);
  if(!event)return;
  if(strcmp(event,"resize")==0){width=int(x);height=int(y);}
  if(strcmp(event,"pause")==0)pauseAudio(true);
  if(strcmp(event,"resume")==0)pauseAudio(false);
  p->ready=nexus_application_event(p->app,event,pointer,x,y,key);
  env->ReleaseStringUTFChars(name,event);
}
JNI(dispose) void JNICALL Java_dev_nexusengine_player_MainActivity_dispose(JNIEnv*,jobject,jlong id){
  auto p=(Player*)id;if(!p)return;
  nexus_application_drop(p->app);
  stopAudio();
  surface=nullptr;
  p->target.release();
#ifdef NEXUS_XR_SURFACE
  p->xr.close();
#endif
  delete p;
}
