// A conventional app exports a single canvas, not a pair of eye cameras.
// Submit that canvas and its transparent Android controls on a tracked plane.
// Native XR documents continue to use the projection-view renderer.
#include <EGL/egl.h>
#define XR_USE_PLATFORM_ANDROID
#define XR_USE_GRAPHICS_API_OPENGL_ES
#include "nexus_openxr_host.h"
#include <openxr/openxr_platform.h>
extern "C" XrResult nexus_openxr_android_loader(JNIEnv*,jobject);
struct XRSurface {
  NexusOpenXrCore core{};
  NexusOpenXrInput input{};
  NexusOpenXrFrame frame{};
  vector<XrSwapchainImageOpenGLESKHR> images[2];
  unsigned width=1280,height=720;
  GLuint framebuffer=0;
  jmethodID hud=nullptr;
  bool active=false,failed=false,anchored=false;
  XrPosef pose{{0,0,0,1},{0,0,-2}};
  double sampleStart=0;
  unsigned submitted=0;
  bool check(XrResult r,const char* phase){
    if(XR_SUCCEEDED(r))return true;
    ERR("OpenXR %s failed %d",phase,int(r));failed=true;return false;
  }
#define NX_CALL(action) if(!check((action),#action))return false
#define NX_PROC(fn) PFN_##fn fn=nullptr;NX_CALL(nexus_openxr_proc(core.instance,#fn,(PFN_xrVoidFunction*)&fn))
  bool open(JNIEnv*env,jobject host){
    auto cls=env->GetObjectClass(host);hud=env->GetMethodID(cls,"drawXRHUD","(III)V");env->DeleteLocalRef(cls);
    if(!hud)return false;
    NX_CALL(nexus_openxr_android_loader(env,host));
    NX_CALL(nexus_openxr_create_instance(&core,"NexusEngine"));
    NX_PROC(xrGetOpenGLESGraphicsRequirementsKHR);
    XrGraphicsRequirementsOpenGLESKHR requirements{XR_TYPE_GRAPHICS_REQUIREMENTS_OPENGL_ES_KHR};
    NX_CALL(xrGetOpenGLESGraphicsRequirementsKHR(core.instance,core.system_id,&requirements));
    auto display=eglGetCurrentDisplay();auto context=eglGetCurrentContext();
    EGLint id=0,count=0;EGLConfig config{};
    eglQueryContext(display,context,EGL_CONFIG_ID,&id);
    EGLint attrs[]={EGL_CONFIG_ID,id,EGL_NONE};
    if(!eglChooseConfig(display,attrs,&config,1,&count)||!count)return check(XR_ERROR_GRAPHICS_DEVICE_INVALID,"EGL config");
    XrGraphicsBindingOpenGLESAndroidKHR binding{XR_TYPE_GRAPHICS_BINDING_OPENGL_ES_ANDROID_KHR,nullptr,display,config,context};
    NX_CALL(nexus_openxr_create_session(&core,&binding));
    NX_CALL(nexus_openxr_create_local_space(&core));
    NX_CALL(nexus_openxr_create_actions(&core,&input));
    NX_CALL(nexus_openxr_attach_actions(&core,&input));
    NX_PROC(xrEnumerateSwapchainFormats);
    uint32_t n=0;NX_CALL(xrEnumerateSwapchainFormats(core.session,0,&n,nullptr));
    vector<int64_t> formats(n);NX_CALL(xrEnumerateSwapchainFormats(core.session,n,&n,formats.data()));
    int64_t format=find(formats.begin(),formats.end(),GL_RGBA8)!=formats.end()?GL_RGBA8:GL_SRGB8_ALPHA8;
    NX_CALL(nexus_openxr_create_stereo_swapchains(&core,&frame,format,width,height));
    NX_PROC(xrEnumerateSwapchainImages);
    for(int i=0;i<2;i++){
      NX_CALL(xrEnumerateSwapchainImages(frame.swapchains[i],0,&n,nullptr));
      if(!n||n>64)return check(XR_ERROR_RUNTIME_FAILURE,"swapchain images");
      images[i].resize(n,{XR_TYPE_SWAPCHAIN_IMAGE_OPENGL_ES_KHR});
      NX_CALL(xrEnumerateSwapchainImages(frame.swapchains[i],n,&n,(XrSwapchainImageBaseHeader*)images[i].data()));
    }
    glGenFramebuffers(1,&framebuffer);
    LOG("OpenXR surface ready %ux%u",width,height);return true;
  }
  bool startFrame(float *samples){
    if(failed)return false;
    int exit=0;
    for(int i=0;i<64;i++){
      auto event=nexus_openxr_poll_event(&core,&exit);
      if(event==XR_EVENT_UNAVAILABLE)break;
      if(!check(event,"poll")||exit){failed=true;return false;}
      if(core.session_state==XR_SESSION_STATE_READY)active=true;
      if(core.session_state==XR_SESSION_STATE_STOPPING)active=false;
    }
    if(!active)return false;
    NX_CALL(nexus_openxr_begin_frame(&core,&frame));
    if(!frame.state.shouldRender||!check(nexus_openxr_locate_views(&core,&frame),"locate")||!frame.tracked){
      check(nexus_openxr_end_frame(&core,&frame,nullptr,0),"idle");return false;
    }
    if(!anchored){
      auto q=frame.views[0].pose.orientation;
      auto a=frame.views[0].pose.position,b=frame.views[1].pose.position;
      const float yaw=atan2f(2*(q.w*q.y+q.x*q.z),1-2*(q.x*q.x+q.y*q.y));
      pose.orientation={0,sinf(yaw/2),0,cosf(yaw/2)};
      pose.position={(a.x+b.x)*.5f-2*sinf(yaw),(a.y+b.y)*.5f,(a.z+b.z)*.5f-2*cosf(yaw)};
      anchored=true;
    }
    if(core.session_state==XR_SESSION_STATE_FOCUSED&&XR_SUCCEEDED(nexus_openxr_sync_actions(&core,&input,frame.state.predictedDisplayTime)))
      memcpy(samples,input.sample,sizeof(input.sample));
    return true;
  }
  void finish(JNIEnv*env,jobject host,SurfaceTarget& target){
    if(!target.fbo||!check(nexus_openxr_acquire_images(&core,&frame),"acquire")){
      check(nexus_openxr_end_frame(&core,&frame,nullptr,0),"empty");return;
    }
    GLint oldDraw,oldTexture,oldBuffer;
    glGetIntegerv(GL_DRAW_FRAMEBUFFER_BINDING,&oldDraw);
    glGetIntegerv(GL_TEXTURE_BINDING_2D,&oldTexture);
    glGetIntegerv(GL_PIXEL_UNPACK_BUFFER_BINDING,&oldBuffer);
    glBindFramebuffer(GL_DRAW_FRAMEBUFFER,framebuffer);
    glFramebufferTexture2D(GL_DRAW_FRAMEBUFFER,GL_COLOR_ATTACHMENT0,GL_TEXTURE_2D,images[0][frame.image_indices[0]].image,0);
    bool ok=glCheckFramebufferStatus(GL_DRAW_FRAMEBUFFER)==GL_FRAMEBUFFER_COMPLETE;
    if(ok)target.present(framebuffer,width,height);
    glBindFramebuffer(GL_DRAW_FRAMEBUFFER,oldDraw);
    auto texture=images[1][frame.image_indices[1]].image;
    glBindBuffer(GL_PIXEL_UNPACK_BUFFER,0);glBindTexture(GL_TEXTURE_2D,texture);
    env->CallVoidMethod(host,hud,jint(texture),jint(width),jint(height));
    if(env->ExceptionCheck()){env->ExceptionDescribe();env->ExceptionClear();ok=false;}
    glBindTexture(GL_TEXTURE_2D,oldTexture);glBindBuffer(GL_PIXEL_UNPACK_BUFFER,oldBuffer);
    glFlush();
    ok=check(nexus_openxr_release_images(&core,&frame),"release")&&ok;
    XrCompositionLayerQuad layers[2]{};
    const XrCompositionLayerBaseHeader* list[2]{};
    for(int i=0;i<2;i++){
      auto &l=layers[i];l.type=XR_TYPE_COMPOSITION_LAYER_QUAD;l.space=core.local_space;
      l.eyeVisibility=XR_EYE_VISIBILITY_BOTH;l.pose=pose;l.size={3.2f,1.8f};
      if(i)l.layerFlags=XR_COMPOSITION_LAYER_BLEND_TEXTURE_SOURCE_ALPHA_BIT;
      l.subImage.swapchain=frame.swapchains[i];l.subImage.imageRect.extent={(int)width,(int)height};
      list[i]=(const XrCompositionLayerBaseHeader*)&l;
    }
    if(!check(nexus_openxr_end_frame(&core,&frame,list,ok?2:0),"end")||!ok)return;
    const auto now=chrono::duration<double,milli>(chrono::steady_clock::now().time_since_epoch()).count();
    if(!submitted){sampleStart=now;LOG("OpenXR first game layer submitted");}
    if(++submitted%60==0){LOG("OpenXR submitted %u game frames, last interval %.1f ms",submitted,now-sampleStart);sampleStart=now;}
  }
  void close(){
    if(framebuffer)glDeleteFramebuffers(1,&framebuffer);
    nexus_openxr_shutdown(&core);failed=true;
  }
#undef NX_CALL
#undef NX_PROC
};
