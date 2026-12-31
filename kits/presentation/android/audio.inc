#include <aaudio/AAudio.h>
#include <array>
// Fixed-size mixer. The audio callback never allocates or enters JavaScript.
namespace nxmix {
struct Voice {
  int id=0,kind=0;float level=0,freq=0,res=1,phase=0,a=0,b=0;
  float base=0,attack=0,release=0,peak=0;int duration=0,age=0;
  shared_ptr<vector<float>> samples;
  int offset=0;
};
static array<Voice,24> voices;
static mutex guard;
static AAudioStream* stream=nullptr;
static aaudio_data_callback_result_t mix(AAudioStream*,void*,void*data,int32_t frames){
  float*out=(float*)data;fill(out,out+frames,0.f);
  unique_lock g(guard,try_to_lock);if(!g)return AAUDIO_CALLBACK_RESULT_CONTINUE;
  for(auto&v:voices){
    if(!v.id)continue;
    float rate=min(0.87f,6.2831853f*v.freq/48000.f);
    for(int j=0;j<frames;j++,v.age++){
      if(v.age<0)continue;
      if(v.duration>0&&v.age>=v.duration){v.id=0;break;}
      float x=0;
      if(v.samples && !v.samples->empty()){
        auto idx=(size_t(v.age)+v.offset)%v.samples->size();
        x=(*v.samples)[idx];
        if(rate>0){
          v.a+=rate*v.b;
          v.b+=rate*(x-v.a-v.b/max(1.f,v.res));
          x=v.b;
        }
      }else{
        v.phase+=rate;if(v.phase>6.2831853f)v.phase-=6.2831853f;
        x=v.kind==1?1-abs(v.phase/1.57079633f-2):sinf(v.phase);
      }
      float seconds=v.age/48000.f;
      float volume=v.level;
      if(v.release>0)volume=v.peak*min(1.f,seconds/max(.0001f,v.attack))*expf(-6.f*max(0.f,seconds-v.attack)/v.release);
      out[j]+=x*volume;
    }
  }
  for(int i=0;i<frames;i++)out[i]=clamp(out[i],-1.f,1.f);
  return AAUDIO_CALLBACK_RESULT_CONTINUE;
}
}
static void pauseAudio(bool paused){
  using namespace nxmix;
  if(stream){if(paused)AAudioStream_requestPause(stream);else AAudioStream_requestStart(stream);}
}
static void stopAudio(){
  using namespace nxmix;
  if(stream){AAudioStream_requestStop(stream);AAudioStream_close(stream);stream=nullptr;}
  lock_guard g(guard);voices={};
}
extern "C" int nx_audio_open(){
  using namespace nxmix;
  if(!stream){
    AAudioStreamBuilder* builder=nullptr;
    if(AAudio_createStreamBuilder(&builder)==AAUDIO_OK){
      AAudioStreamBuilder_setSampleRate(builder,48000);
      AAudioStreamBuilder_setFormat(builder,AAUDIO_FORMAT_PCM_FLOAT);
      AAudioStreamBuilder_setChannelCount(builder,1);
      AAudioStreamBuilder_setUsage(builder,AAUDIO_USAGE_GAME);
      AAudioStreamBuilder_setDataCallback(builder,mix,nullptr);
      auto rc=AAudioStreamBuilder_openStream(builder,&stream);
      AAudioStreamBuilder_delete(builder);
      if(rc==AAUDIO_OK){LOG("AAudio output started");pauseAudio(false);}
      else ERR("AAudio unavailable %d",rc);
    }
  }
  return stream?1:0;
}
extern "C" void nx_audio_start(const float* data,const unsigned char* samples,size_t count,float offset){
  using namespace nxmix;
  Voice start;
  start.id=int(data[0]);start.kind=int(data[1]);start.level=data[2];start.freq=data[3];start.res=data[4];
  start.age=-int(48000*clamp(data[5],0.f,60.f));start.peak=data[6];start.attack=data[7];start.release=data[8];
  start.offset=int(48000*clamp(offset,0.f,60.f));
  if(samples&&count){
    start.samples=make_shared<vector<float>>(count);
    memcpy(start.samples->data(),samples,count*sizeof(float));
  }
  lock_guard g(guard);
  for(auto &v:voices)if(!v.id){v=move(start);break;}
}
extern "C" void nx_audio_adjust(int op,int id,float value){
  using namespace nxmix;
  lock_guard g(guard);
  for(auto &v:voices)if(v.id==id&&id>0){
    if(op==0)v.duration=max(1,v.age+int(48000*clamp(value,0.f,60.f)));
    if(op==1)v.level=value;
    if(op==2)v.freq=value;
    if(op==3)v.res=value;
  }
}
#ifndef NEXUS_APPLICATION
static JSValue audio(JSContext*c,JSValueConst,int n,JSValueConst*a){
  if(n<2)return JS_ThrowTypeError(c,"Expected audio command");
  auto f=[&](int i){double v=0;if(i<n)JS_ToFloat64(c,&v,a[i]);return isfinite(v)?float(v):0.f;};
  auto op=stringOf(c,a[0]);int id=(int)f(1);
  if(op=="open")nx_audio_open();
  else if(op=="start"&&id>0){
    float params[9];for(int i=0;i<9;i++)params[i]=f(i+1);
    if(n>10&&!JS_IsNull(a[10])){
      View v(c,a[10]);if(!v.data||v.size%4)return JS_ThrowTypeError(c,"PCM buffer");
      nx_audio_start(params,(const unsigned char*)v.data,v.size/4,f(11));
    }else nx_audio_start(params,nullptr,0,f(11));
  }else nx_audio_adjust(op=="stop"?0:op=="level"?1:op=="pitch"?2:op=="res"?3:-1,id,f(2));
  return JS_UNDEFINED;
}
#endif
