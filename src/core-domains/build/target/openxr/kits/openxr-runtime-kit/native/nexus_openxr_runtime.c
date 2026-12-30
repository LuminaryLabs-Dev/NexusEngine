#include "nexus_openxr_host.h"

#include <stdio.h>
#include <string.h>

#if defined(_WIN32)
#include <windows.h>
static HMODULE nexus_loader;
#define NEXUS_LIBRARY_NAME "openxr_loader.dll"
#else
#include <dlfcn.h>
static void *nexus_loader;
#if defined(__ANDROID__)
#define NEXUS_LIBRARY_NAME "libopenxr_loader.so"
#else
#define NEXUS_LIBRARY_NAME "libopenxr_loader.so.1"
#endif
#endif

#ifdef __ANDROID__
#include <jni.h>
#include <android/log.h>
#include <unistd.h>
#include <EGL/egl.h>
#include <GLES3/gl3.h>
#define XR_USE_PLATFORM_ANDROID
#define XR_USE_GRAPHICS_API_OPENGL_ES
#include <openxr/openxr_platform.h>
static JavaVM *vm;
static jobject activity;
#elif defined(NEXUS_PC_HOST)
#include <GL/gl.h>
#define XR_USE_PLATFORM_WIN32
#define XR_USE_GRAPHICS_API_OPENGL
#include <openxr/openxr_platform.h>
#endif

static PFN_xrGetInstanceProcAddr nexus_get_instance_proc_addr;

#ifndef NEXUS_XR_SURFACE
#include "nexus_openxr_scene.h"
#endif
#ifdef NEXUS_NATIVE_FRAME
typedef int (*NexusLifecycle)(uint32_t, double *, size_t);
static NexusLifecycle application_lifecycle;
#ifdef NEXUS_DYNAMIC_RESOURCES
#define NEXUS_FRAME_SYMBOL "nexus_frame_resources_v2"
typedef int (*NexusFrame)(double, const float *, double *, size_t, float **, size_t *, float *, uint32_t *, uint8_t **, size_t *, void *(*)(void *, size_t));
#else
#define NEXUS_FRAME_SYMBOL "nexus_frame_v1"
typedef int (*NexusFrame)(double, const float *, double *, size_t, float *, size_t, float *);
#endif
static NexusFrame application_frame;
#endif

int nexus_openxr_contract_validate(void) {
#ifdef NEXUS_NATIVE_FRAME
    if (!application_frame) {
#if defined(_WIN32)
        HMODULE library = LoadLibraryExW(L"nexus_generated_runtime.dll", NULL, LOAD_LIBRARY_SEARCH_APPLICATION_DIR | LOAD_LIBRARY_SEARCH_SYSTEM32);
        if (!library) return 0;
        unsigned (*version)(void) = (unsigned (*)(void))GetProcAddress(library, "nexus_validate_package");
        NexusFrame entry = (NexusFrame)GetProcAddress(library, NEXUS_FRAME_SYMBOL);
        NexusLifecycle lifecycle = (NexusLifecycle)GetProcAddress(library, "nexus_lifecycle_v1");
#else
        void *library = dlopen("libnexus_generated_runtime.so", RTLD_NOW | RTLD_LOCAL);
        if (!library) return 0;
        unsigned (*version)(void) = (unsigned (*)(void))dlsym(library, "nexus_validate_package");
        NexusFrame entry = (NexusFrame)dlsym(library, NEXUS_FRAME_SYMBOL);
        NexusLifecycle lifecycle = (NexusLifecycle)dlsym(library, "nexus_lifecycle_v1");
#endif
        if (!version || version() != 1 || !entry || !lifecycle) {
#if defined(_WIN32)
            FreeLibrary(library);
#else
            dlclose(library);
#endif
            return 0;
        }
        application_lifecycle = lifecycle;
        application_frame = entry;
    }
#endif
    return XR_CURRENT_API_VERSION >= XR_MAKE_VERSION(1, 0, 0)
        && sizeof(XrView) > 0
        && sizeof(XrFrameState) > 0
        && sizeof(NexusOpenXrCore) > 0;
}

XrResult nexus_openxr_load(void) {
    if (nexus_get_instance_proc_addr) return XR_SUCCESS;
#if defined(_WIN32)
    nexus_loader = LoadLibraryA(NEXUS_LIBRARY_NAME);
    if (!nexus_loader) return XR_ERROR_RUNTIME_UNAVAILABLE;
    nexus_get_instance_proc_addr = (PFN_xrGetInstanceProcAddr)GetProcAddress(nexus_loader, "xrGetInstanceProcAddr");
#else
    nexus_loader = dlopen(NEXUS_LIBRARY_NAME, RTLD_NOW | RTLD_LOCAL);
    if (!nexus_loader) return XR_ERROR_RUNTIME_UNAVAILABLE;
    nexus_get_instance_proc_addr = (PFN_xrGetInstanceProcAddr)dlsym(nexus_loader, "xrGetInstanceProcAddr");
#endif
    return nexus_get_instance_proc_addr ? XR_SUCCESS : XR_ERROR_FUNCTION_UNSUPPORTED;
}

XrResult nexus_openxr_proc(XrInstance instance, const char *name, PFN_xrVoidFunction *function) {
    XrResult loaded = nexus_openxr_load();
    if (XR_FAILED(loaded)) return loaded;
    return nexus_get_instance_proc_addr(instance, name, function);
}


#if defined(__ANDROID__) || defined(NEXUS_PC_HOST)
#include <stdlib.h>
static int available(const XrExtensionProperties *items,uint32_t count,const char *name) {
    for(uint32_t i=0;i<count;i++)if(!strcmp(items[i].extensionName,name))return 1;
    return 0;
}

// Only request optional capabilities advertised by the current loader.
static void optional_extensions(NexusOpenXrCore *core,const char **extensions,uint32_t *size) {
    PFN_xrEnumerateInstanceExtensionProperties enumerate=NULL;
    uint32_t n=0;
    if(XR_FAILED(nexus_openxr_proc(XR_NULL_HANDLE,"xrEnumerateInstanceExtensionProperties",(PFN_xrVoidFunction*)&enumerate))
       || XR_FAILED(enumerate(NULL,0,&n,NULL)) || !n || n>4096)return;
    XrExtensionProperties *items=calloc(n,sizeof(*items));
    if(!items)return;
    for(uint32_t i=0;i<n;i++)items[i].type=XR_TYPE_EXTENSION_PROPERTIES;
    if(XR_SUCCEEDED(enumerate(NULL,n,&n,items))) {
        if(available(items,n,XR_EXT_HAND_TRACKING_EXTENSION_NAME)) {
            core->joints=1;extensions[(*size)++]=XR_EXT_HAND_TRACKING_EXTENSION_NAME;
        }
        if(core->ar && available(items,n,XR_FB_PASSTHROUGH_EXTENSION_NAME)){
            core->passthrough=1;extensions[(*size)++]=XR_FB_PASSTHROUGH_EXTENSION_NAME;
        }
#ifdef __ANDROID__
        if(core->ar && available(items,n,XR_META_ENVIRONMENT_DEPTH_EXTENSION_NAME)){
            core->depth=1;extensions[(*size)++]=XR_META_ENVIRONMENT_DEPTH_EXTENSION_NAME;
        }
        if(core->ar && available(items,n,XR_ANDROID_TRACKABLES_EXTENSION_NAME)
             && available(items,n,XR_ANDROID_RAYCAST_EXTENSION_NAME)){
            core->planes=1;
            extensions[(*size)++]=XR_ANDROID_TRACKABLES_EXTENSION_NAME;
            extensions[(*size)++]=XR_ANDROID_RAYCAST_EXTENSION_NAME;
        }
#endif
    }
    free(items);
}
#endif

XrResult nexus_openxr_create_instance(NexusOpenXrCore *core, const char *application_name) {
    if (!core || !application_name) return XR_ERROR_VALIDATION_FAILURE;
    PFN_xrCreateInstance create_instance = NULL;
    XrResult result = nexus_openxr_proc(XR_NULL_HANDLE, "xrCreateInstance", (PFN_xrVoidFunction *)&create_instance);
    if (XR_FAILED(result)) return result;
    XrInstanceCreateInfo info = { XR_TYPE_INSTANCE_CREATE_INFO };
    snprintf(info.applicationInfo.applicationName, XR_MAX_APPLICATION_NAME_SIZE, "%s", application_name);
    snprintf(info.applicationInfo.engineName, XR_MAX_ENGINE_NAME_SIZE, "%s", "NexusEngine");
#ifdef __ANDROID__
    const char *extensions[8]={XR_KHR_ANDROID_CREATE_INSTANCE_EXTENSION_NAME,XR_KHR_OPENGL_ES_ENABLE_EXTENSION_NAME};
    XrInstanceCreateInfoAndroidKHR android={XR_TYPE_INSTANCE_CREATE_INFO_ANDROID_KHR,NULL,vm,activity};
    info.next=&android;info.enabledExtensionCount=2;info.enabledExtensionNames=extensions;
#elif defined(NEXUS_PC_HOST)
    const char *extensions[8]={XR_KHR_OPENGL_ENABLE_EXTENSION_NAME};
    info.enabledExtensionCount=1;info.enabledExtensionNames=extensions;
#endif
#if defined(__ANDROID__) || defined(NEXUS_PC_HOST)
    optional_extensions(core,extensions,&info.enabledExtensionCount);
#endif
    info.applicationInfo.applicationVersion = 8;
    info.applicationInfo.engineVersion = 8;
    info.applicationInfo.apiVersion = XR_CURRENT_API_VERSION;
    result = create_instance(&info, &core->instance);
    if (XR_FAILED(result)) return result;
    PFN_xrGetSystem get_system = NULL;
    result = nexus_openxr_proc(core->instance, "xrGetSystem", (PFN_xrVoidFunction *)&get_system);
    if (XR_FAILED(result)) return result;
    XrSystemGetInfo system_info = { XR_TYPE_SYSTEM_GET_INFO };
    system_info.formFactor = XR_FORM_FACTOR_HEAD_MOUNTED_DISPLAY;
    return get_system(core->instance, &system_info, &core->system_id);
}

XrResult nexus_openxr_create_session(NexusOpenXrCore *core, const void *graphics_binding) {
    if (!core || core->instance == XR_NULL_HANDLE || core->system_id == XR_NULL_SYSTEM_ID || !graphics_binding) {
        return XR_ERROR_VALIDATION_FAILURE;
    }
    PFN_xrCreateSession create_session = NULL;
    XrResult result = nexus_openxr_proc(core->instance, "xrCreateSession", (PFN_xrVoidFunction *)&create_session);
    if (XR_FAILED(result)) return result;
    XrSessionCreateInfo info = { XR_TYPE_SESSION_CREATE_INFO };
    info.next = graphics_binding;
    info.systemId = core->system_id;
    return create_session(core->instance, &info, &core->session);
}

XrResult nexus_openxr_create_local_space(NexusOpenXrCore *core) {
    PFN_xrCreateReferenceSpace create_space = NULL;
    XrResult result = nexus_openxr_proc(core->instance, "xrCreateReferenceSpace", (PFN_xrVoidFunction *)&create_space);
    if (XR_FAILED(result)) return result;
    XrReferenceSpaceCreateInfo info = { XR_TYPE_REFERENCE_SPACE_CREATE_INFO };
    info.referenceSpaceType = XR_REFERENCE_SPACE_TYPE_LOCAL;
    info.poseInReferenceSpace.orientation.w = 1.0f;
    return create_space(core->session, &info, &core->local_space);
}

XrResult nexus_openxr_poll_event(NexusOpenXrCore *core, int *should_exit) {
    if (!core || core->instance == XR_NULL_HANDLE || !should_exit) return XR_ERROR_VALIDATION_FAILURE;
    *should_exit = 0;
    PFN_xrPollEvent poll_event = NULL;
    XrResult result = nexus_openxr_proc(core->instance, "xrPollEvent", (PFN_xrVoidFunction *)&poll_event);
    if (XR_FAILED(result)) return result;
    XrEventDataBuffer event = { XR_TYPE_EVENT_DATA_BUFFER };
    result = poll_event(core->instance, &event);
    if (result == XR_EVENT_UNAVAILABLE) return result;
    if (XR_FAILED(result)) return result;
    if (event.type != XR_TYPE_EVENT_DATA_SESSION_STATE_CHANGED) return XR_SUCCESS;
    const XrEventDataSessionStateChanged *changed = (const XrEventDataSessionStateChanged *)&event;
    core->session_state = changed->state;
    if (changed->state == XR_SESSION_STATE_READY) {
        PFN_xrBeginSession begin_session = NULL;
        result = nexus_openxr_proc(core->instance, "xrBeginSession", (PFN_xrVoidFunction *)&begin_session);
        if (XR_FAILED(result)) return result;
        XrSessionBeginInfo info = { XR_TYPE_SESSION_BEGIN_INFO };
        info.primaryViewConfigurationType = XR_VIEW_CONFIGURATION_TYPE_PRIMARY_STEREO;
        return begin_session(core->session, &info);
    }
    if (changed->state == XR_SESSION_STATE_STOPPING) {
        PFN_xrEndSession end_session = NULL;
        result = nexus_openxr_proc(core->instance, "xrEndSession", (PFN_xrVoidFunction *)&end_session);
        return XR_FAILED(result) ? result : end_session(core->session);
    }
    if (changed->state == XR_SESSION_STATE_EXITING || changed->state == XR_SESSION_STATE_LOSS_PENDING) *should_exit = 1;
    return XR_SUCCESS;
}

void nexus_openxr_shutdown(NexusOpenXrCore *core) {
    if (!core) return;
    PFN_xrDestroySpace destroy_space = NULL;
    PFN_xrDestroySession destroy_session = NULL;
    PFN_xrDestroyInstance destroy_instance = NULL;
    if (core->instance != XR_NULL_HANDLE) {
        nexus_openxr_proc(core->instance, "xrDestroySpace", (PFN_xrVoidFunction *)&destroy_space);
        nexus_openxr_proc(core->instance, "xrDestroySession", (PFN_xrVoidFunction *)&destroy_session);
        nexus_openxr_proc(core->instance, "xrDestroyInstance", (PFN_xrVoidFunction *)&destroy_instance);
    }
    if (destroy_space && core->local_space != XR_NULL_HANDLE) destroy_space(core->local_space);
    if (destroy_session && core->session != XR_NULL_HANDLE) destroy_session(core->session);
    if (destroy_instance && core->instance != XR_NULL_HANDLE) destroy_instance(core->instance);
    memset(core, 0, sizeof(*core));
}

#ifdef __ANDROID__
XrResult nexus_openxr_android_loader(JNIEnv*env,jobject self){
    (*env)->GetJavaVM(env,&vm);
    activity=self;
    PFN_xrInitializeLoaderKHR init=NULL;
    XrResult result=nexus_openxr_proc(XR_NULL_HANDLE,"xrInitializeLoaderKHR",(PFN_xrVoidFunction*)&init);
    if(XR_SUCCEEDED(result)){
        XrLoaderInitInfoAndroidKHR options={XR_TYPE_LOADER_INIT_INFO_ANDROID_KHR,NULL,vm,self};
        result=init((XrLoaderInitInfoBaseHeaderKHR*)&options);
    }
    return result;
}
#endif

#ifndef NEXUS_XR_SURFACE
#if defined(__ANDROID__) || (defined(_WIN32) && defined(NEXUS_PC_HOST))
#include <math.h>
#include <stdlib.h>

#ifdef NEXUS_MIXED_FRAME
int nexus_mixed_start(void *);
int nexus_mixed_step(int,float,float,float,float,float *);
void nexus_mixed_end(void);
#endif
typedef int (*NexusStep)(int,float,float,float,float,float *);
#define PROC(name) PFN_##name name=NULL; \
    if (XR_FAILED(result=nexus_openxr_proc(core.instance,#name,(PFN_xrVoidFunction*)&name))) goto done
#define CHECK(call) do {result=(call);if(XR_FAILED(result))goto done;} while(0)
#ifdef __ANDROID__
typedef XrSwapchainImageOpenGLESKHR Image;
#define IMAGE_TYPE XR_TYPE_SWAPCHAIN_IMAGE_OPENGL_ES_KHR
static _Atomic int stopped;
#else
typedef XrSwapchainImageOpenGLKHR Image;
#define IMAGE_TYPE XR_TYPE_SWAPCHAIN_IMAGE_OPENGL_KHR
static int stopped;
#define GL_FRAMEBUFFER 0x8D40
#define GL_FRAMEBUFFER_COMPLETE 0x8CD5
#define GL_COLOR_ATTACHMENT0 0x8CE0
#define EXT(ret,fn,...) ret (APIENTRY *fn)(__VA_ARGS__)=(void*)wglGetProcAddress(#fn); if(!fn)goto done
#endif

typedef struct {
    unsigned first, count;
    int binding, environment;
    unsigned start, duration;
    float x,y,z;
    unsigned albedo,normal;
} NxCommand;
#include "nexus_scene.h"

static float linear_rgb[256];
static int encode_srgb;
static float display_channel(float v){
    return encode_srgb?linear_rgb[(int)(v*255+.5f)]:v;
}
static int stream_scene(float *stream,const float *points,int ar,int visible,unsigned tick,unsigned *ends){
    unsigned count=0;
    for(unsigned i=0;i<NX_COMMANDS;i++){
        ends[i]=count;
        const NxCommand *c=&nx_commands[i];
        if((ar&&c->environment) || (c->binding==0&&!visible))continue;
        if(c->duration&&tick>=c->duration)continue;
        unsigned copies=c->duration?nx_ticks[c->start+tick][1]:1;
        for(unsigned j=0;j<copies;j++){
            float pos[3]={c->x,c->y,c->z};
            for(int d=0;d<3;d++){
                if(c->binding>=0)pos[d]+=points[3*c->binding+d];
                if(c->duration)pos[d]+=nx_samples[nx_ticks[c->start+tick][0]+j][d];
            }
            for(unsigned v=0;v<c->count;v++){
                const float *p=nx_mesh+NX_STRIDE*(c->first+v);
                float *out=stream+NX_STRIDE*count;
                int linear=0;
#ifdef __ANDROID__
                linear=p[11]>=0.f;
                memcpy(out+6,p+6,(NX_STRIDE-6)*sizeof(float));
#endif
                for(int d=0;d<3;d++){
                    out[d]=pos[d]+p[d];
                    out[d+3]=linear?p[d+3]:display_channel(p[d+3]);
                }
                count++;
            }
        }
    }
    ends[NX_COMMANDS]=count;
    return (int)count;
}

// Column-major right-handed world to clip matrix. The depth camera can
// have a different pose, field of view and range from the display.
static void projection(float *m,XrPosef pose,XrFovf fov,float near_z,float far_z){
    const XrQuaternionf q=pose.orientation;
    const XrVector3f p=pose.position;
    const float l=tanf(fov.angleLeft),r=tanf(fov.angleRight);
    const float b=tanf(fov.angleDown),t=tanf(fov.angleUp);
    const float ratio=(!isfinite(far_z)||far_z<=near_z)?0:near_z/(far_z-near_z);
    for(int i=0;i<4;i++){
        const float x=i==3?-p.x:(i==0),y=i==3?-p.y:(i==1),z=i==3?-p.z:(i==2);
        const float a=2*(q.y*z-q.z*y),d=2*(q.z*x-q.x*z),c=2*(q.x*y-q.y*x);
        const float vz=z-q.w*c+q.x*d-q.y*a;
        m[i*4]=(2*(x-q.w*a+q.y*c-q.z*d)+(r+l)*vz)/(r-l);
        m[i*4+1]=(2*(y-q.w*d+q.z*a-q.x*c)+(t+b)*vz)/(t-b);
        m[i*4+2]=-(1+2*ratio)*vz-(i==3?2*near_z*(1+ratio):0);
        m[i*4+3]=-vz;
    }
}
#ifdef __ANDROID__
static GLuint scene_program(void){
    const char *sources[]={
        "#version 300 es\nlayout(location=0) in vec3 position;layout(location=1) in vec3 rgb;layout(location=2) in vec2 uv;out vec2 coord;"
        "layout(location=3) in vec3 normal;layout(location=4) in vec3 factors;layout(location=5) in vec3 irradiance;"
        "out vec3 worldNormal,worldPoint,surfaceFactors,bakedLight;out vec2 surfaceUV;"
        "uniform mat4 clip, sensor;out vec3 color;out vec4 projected;"
        "void main(){bakedLight=irradiance;surfaceUV=uv;worldPoint=position;worldNormal=normal;surfaceFactors=factors;coord=uv;color=rgb;vec4 p=vec4(position,1.);gl_Position=clip*p;projected=sensor*p;}",
        "#version 300 es\nprecision highp float;in vec3 color;in vec4 projected;out vec4 pixel;"
        NX_SURFACE_SHADER
        "uniform bool linearTarget;"
        "uniform highp sampler2DArray depthImage;uniform int eye;in vec2 coord;uniform highp sampler2D atlas;uniform bool textured;"
        "void main(){if(eye>=0&&projected.w>0.){vec3 uv=projected.xyz/projected.w*.5+.5;"
        "if(all(greaterThanEqual(uv,vec3(0)))&&all(lessThan(uv,vec3(1)))){"
        "float value=texture(depthImage,vec3(uv.xy,float(eye))).r;"
        "if(value>0.&&value+.0005<uv.z)discard;}}pixel=vec4(color,1.);"
        "if(surfaceFactors.x>=0.){vec3 c=litSurface(color,1.);pixel.rgb=linearTarget?c:displayRGB(c);}"
        "else if(textured&&coord.x>=0.)pixel*=texelFetch(atlas,ivec2(coord),0);}"};
    GLuint program=glCreateProgram();
    for(int i=0;i<2;i++){
        GLuint shader=glCreateShader(i?GL_FRAGMENT_SHADER:GL_VERTEX_SHADER);
        glShaderSource(shader,1,&sources[i],NULL);
        glCompileShader(shader);
        glAttachShader(program,shader);glDeleteShader(shader);
    }
    glLinkProgram(program);
    GLint ok=0;glGetProgramiv(program,GL_LINK_STATUS,&ok);
    if(!ok){glDeleteProgram(program);return 0;}
    return program;
}
typedef struct {
    XrEnvironmentDepthProviderMETA provider;
    XrEnvironmentDepthSwapchainMETA swap;
    PFN_xrAcquireEnvironmentDepthImageMETA acquire;
    PFN_xrStopEnvironmentDepthProviderMETA stop;
    PFN_xrDestroyEnvironmentDepthProviderMETA destroy;
    PFN_xrDestroyEnvironmentDepthSwapchainMETA release;
    Image *images;
    uint32_t count;
    int running;
} DepthCamera;

static int start_depth(NexusOpenXrCore *core,DepthCamera *depth){
    PFN_xrCreateEnvironmentDepthProviderMETA create;
    PFN_xrCreateEnvironmentDepthSwapchainMETA swap;
    PFN_xrStartEnvironmentDepthProviderMETA start;
    PFN_xrEnumerateEnvironmentDepthSwapchainImagesMETA enumerate;
#define DEPTH_PROC(name,out) if(XR_FAILED(nexus_openxr_proc(core->instance,#name,(PFN_xrVoidFunction*)&out)))return 0
    DEPTH_PROC(xrCreateEnvironmentDepthProviderMETA,create);
    DEPTH_PROC(xrCreateEnvironmentDepthSwapchainMETA,swap);
    DEPTH_PROC(xrStartEnvironmentDepthProviderMETA,start);
    DEPTH_PROC(xrEnumerateEnvironmentDepthSwapchainImagesMETA,enumerate);
    DEPTH_PROC(xrAcquireEnvironmentDepthImageMETA,depth->acquire);
    DEPTH_PROC(xrStopEnvironmentDepthProviderMETA,depth->stop);
    DEPTH_PROC(xrDestroyEnvironmentDepthProviderMETA,depth->destroy);
    DEPTH_PROC(xrDestroyEnvironmentDepthSwapchainMETA,depth->release);
#undef DEPTH_PROC
    XrEnvironmentDepthProviderCreateInfoMETA info={XR_TYPE_ENVIRONMENT_DEPTH_PROVIDER_CREATE_INFO_META};
    XrEnvironmentDepthSwapchainCreateInfoMETA request={XR_TYPE_ENVIRONMENT_DEPTH_SWAPCHAIN_CREATE_INFO_META};
    if(XR_FAILED(create(core->session,&info,&depth->provider)) ||
       XR_FAILED(swap(depth->provider,&request,&depth->swap)) ||
       XR_FAILED(enumerate(depth->swap,0,&depth->count,NULL))||!depth->count||depth->count>64)return 0;
    depth->images=calloc(depth->count,sizeof(Image));
    if(!depth->images)return 0;
    for(uint32_t i=0;i<depth->count;i++)depth->images[i].type=IMAGE_TYPE;
    if(XR_FAILED(enumerate(depth->swap,depth->count,&depth->count,(XrSwapchainImageBaseHeader*)depth->images))||
       XR_FAILED(start(depth->provider)))return 0;
    return depth->running=1;
}
static void stop_depth(DepthCamera *d){
    if(d->running)d->stop(d->provider);
    if(d->swap)d->release(d->swap);
    if(d->provider)d->destroy(d->provider);
    free(d->images);
}
#else
#define GL_RENDERBUFFER 0x8D41
#define GL_DEPTH_ATTACHMENT 0x8D00
#define GL_DEPTH_COMPONENT24 0x81A6
#endif

static XrResult run_session(int ar){
    NexusOpenXrCore core={0};
    NexusOpenXrInput input={0};
    NexusOpenXrFrame frame={0};
    XrResult result=XR_ERROR_INITIALIZATION_FAILED;
    Image *images[2]={NULL,NULL};
    GLuint framebuffer=0,zbuffer=0;
    unsigned *ends=NULL;
    float *stream=NULL;
    double elapsed=-1;
#ifdef NEXUS_NATIVE_FRAME
    double *state=NULL;
    float *scene=NULL;
    int started=0,paused=0;
    XrTime previous_time=0;
    uint32_t resources[3]={initial_vertex_count,0,0};
    uint8_t *texture=NULL;
    size_t scene_capacity=NEXUS_VERTEX_FLOATS,texture_capacity=0;
    GLuint atlas=0;
    if(!nexus_openxr_contract_validate())return XR_ERROR_INITIALIZATION_FAILED;
#endif
#ifdef __ANDROID__
    DepthCamera depth={0};
    GLuint program=0,buffer=0;
    GLuint *maps=NULL;
#endif
    int quit=0;
    NexusStep step=NULL;
#ifdef __ANDROID__
    void *module=NULL;
    EGLDisplay display=eglGetDisplay(EGL_DEFAULT_DISPLAY);
    EGLConfig config;
    EGLint count;
    EGLSurface surface=EGL_NO_SURFACE;
    EGLContext context=EGL_NO_CONTEXT;
    const EGLint format[]={EGL_SURFACE_TYPE,EGL_PBUFFER_BIT,EGL_RENDERABLE_TYPE,EGL_OPENGL_ES3_BIT,
      EGL_RED_SIZE,8,EGL_GREEN_SIZE,8,EGL_BLUE_SIZE,8,EGL_ALPHA_SIZE,8,EGL_NONE};
    const EGLint attrs[]={EGL_CONTEXT_CLIENT_VERSION,3,EGL_NONE};
    const EGLint size[]={EGL_WIDTH,16,EGL_HEIGHT,16,EGL_NONE};
    if(!eglInitialize(display,NULL,NULL)||!eglChooseConfig(display,format,&config,1,&count)||!count)goto done;
    context=eglCreateContext(display,config,EGL_NO_CONTEXT,attrs);
    surface=eglCreatePbufferSurface(display,config,size);
    if(context==EGL_NO_CONTEXT||surface==EGL_NO_SURFACE||!eglMakeCurrent(display,surface,surface,context))goto done;
    module=dlopen("libnexus_generated_runtime.so",RTLD_NOW|RTLD_NOLOAD);
    if(module)step=(NexusStep)dlsym(module,"nexus_xr_scene");
#else
    HMODULE module=LoadLibraryW(L"nexus_generated_runtime.dll");
    if(module)step=(NexusStep)GetProcAddress(module,"nexus_xr_scene");
    HWND win=CreateWindowA("STATIC","NexusEngine",WS_POPUP,0,0,64,64,NULL,NULL,GetModuleHandle(NULL),NULL);
    HDC dc=win?GetDC(win):NULL;
    HGLRC context=NULL;
    PIXELFORMATDESCRIPTOR format={sizeof(format),1,PFD_DRAW_TO_WINDOW|PFD_SUPPORT_OPENGL|PFD_DOUBLEBUFFER,PFD_TYPE_RGBA,32};
    if(!dc||!SetPixelFormat(dc,ChoosePixelFormat(dc,&format),&format))goto done;
    context=wglCreateContext(dc);
    if(!context||!wglMakeCurrent(dc,context))goto done;
    EXT(void,glGenRenderbuffers,GLsizei,GLuint*);
    EXT(void,glBindRenderbuffer,GLenum,GLuint);
    EXT(void,glRenderbufferStorage,GLenum,GLenum,GLsizei,GLsizei);
    EXT(void,glFramebufferRenderbuffer,GLenum,GLenum,GLenum,GLuint);
    EXT(void,glDeleteRenderbuffers,GLsizei,const GLuint*);
    EXT(void,glGenFramebuffers,GLsizei,GLuint*);
    EXT(void,glBindFramebuffer,GLenum,GLuint);
    EXT(void,glFramebufferTexture2D,GLenum,GLenum,GLenum,GLuint,GLint);
    EXT(GLenum,glCheckFramebufferStatus,GLenum);
    EXT(void,glDeleteFramebuffers,GLsizei,const GLuint*);
#endif
#ifdef NEXUS_MIXED_FRAME
    if(!nexus_mixed_start(module))goto done;
    step=nexus_mixed_step;
#endif
    core.ar=ar;
    CHECK(nexus_openxr_create_instance(&core,"NexusEngine"));
#ifdef __ANDROID__
    PROC(xrGetOpenGLESGraphicsRequirementsKHR);
    XrGraphicsRequirementsOpenGLESKHR requirements={XR_TYPE_GRAPHICS_REQUIREMENTS_OPENGL_ES_KHR};
    CHECK(xrGetOpenGLESGraphicsRequirementsKHR(core.instance,core.system_id,&requirements));
    XrGraphicsBindingOpenGLESAndroidKHR binding={XR_TYPE_GRAPHICS_BINDING_OPENGL_ES_ANDROID_KHR,NULL,display,config,context};
#else
    PROC(xrGetOpenGLGraphicsRequirementsKHR);
    XrGraphicsRequirementsOpenGLKHR requirements={XR_TYPE_GRAPHICS_REQUIREMENTS_OPENGL_KHR};
    CHECK(xrGetOpenGLGraphicsRequirementsKHR(core.instance,core.system_id,&requirements));
    XrGraphicsBindingOpenGLWin32KHR binding={XR_TYPE_GRAPHICS_BINDING_OPENGL_WIN32_KHR,NULL,dc,context};
#endif
    PROC(xrEnumerateEnvironmentBlendModes);
    XrEnvironmentBlendMode modes[8];
    uint32_t n=0;
    CHECK(xrEnumerateEnvironmentBlendModes(core.instance,core.system_id,XR_VIEW_CONFIGURATION_TYPE_PRIMARY_STEREO,8,&n,modes));
    for(uint32_t i=0;i<n;i++)if((modes[i]!=XR_ENVIRONMENT_BLEND_MODE_OPAQUE)==!!ar){core.blend=modes[i];break;}
    if(!core.blend&&ar&&core.passthrough)
        for(uint32_t i=0;i<n;i++)if(modes[i]==XR_ENVIRONMENT_BLEND_MODE_OPAQUE)core.blend=modes[i];
    if(!core.blend){result=XR_ERROR_ENVIRONMENT_BLEND_MODE_UNSUPPORTED;goto done;}
    CHECK(nexus_openxr_create_session(&core,&binding));
    CHECK(nexus_openxr_create_local_space(&core));
    CHECK(nexus_openxr_create_actions(&core,&input));
    CHECK(nexus_openxr_attach_actions(&core,&input));
    XrPassthroughFB pass=XR_NULL_HANDLE;
    XrCompositionLayerPassthroughFB background={XR_TYPE_COMPOSITION_LAYER_PASSTHROUGH_FB};
    if(ar&&core.blend==XR_ENVIRONMENT_BLEND_MODE_OPAQUE){
        PROC(xrCreatePassthroughFB);
        PROC(xrCreatePassthroughLayerFB);
        XrPassthroughCreateInfoFB create={XR_TYPE_PASSTHROUGH_CREATE_INFO_FB,NULL,XR_PASSTHROUGH_IS_RUNNING_AT_CREATION_BIT_FB};
        CHECK(xrCreatePassthroughFB(core.session,&create,&pass));
        XrPassthroughLayerCreateInfoFB layer={XR_TYPE_PASSTHROUGH_LAYER_CREATE_INFO_FB};
        layer.passthrough=pass;layer.flags=XR_PASSTHROUGH_IS_RUNNING_AT_CREATION_BIT_FB;
        layer.purpose=XR_PASSTHROUGH_LAYER_PURPOSE_RECONSTRUCTION_FB;
        CHECK(xrCreatePassthroughLayerFB(core.session,&layer,&background.layerHandle));
    }
    XrHandTrackerEXT trackers[2]={0};
    PFN_xrLocateHandJointsEXT locateJoints=NULL;
    if(core.joints) {
        PFN_xrCreateHandTrackerEXT create=NULL;
        if(XR_SUCCEEDED(nexus_openxr_proc(core.instance,"xrCreateHandTrackerEXT",(PFN_xrVoidFunction*)&create)) &&
           XR_SUCCEEDED(nexus_openxr_proc(core.instance,"xrLocateHandJointsEXT",(PFN_xrVoidFunction*)&locateJoints))){
            for(int i=0;i<2;i++){
                XrHandTrackerCreateInfoEXT info={XR_TYPE_HAND_TRACKER_CREATE_INFO_EXT,NULL,
                    i?XR_HAND_RIGHT_EXT:XR_HAND_LEFT_EXT,XR_HAND_JOINT_SET_DEFAULT_EXT};
                if(XR_FAILED(create(core.session,&info,&trackers[i])))trackers[i]=XR_NULL_HANDLE;
            }
        }
    }
#ifdef __ANDROID__
    XrTrackableTrackerANDROID planes=XR_NULL_HANDLE;
    XrSpace anchor=XR_NULL_HANDLE;
    PFN_xrRaycastANDROID raycast=NULL;
    PFN_xrCreateAnchorSpaceANDROID place=NULL;
    PFN_xrDestroySpace destroy=NULL;
    if(core.planes){
        PFN_xrCreateTrackableTrackerANDROID create=NULL;
        XrTrackableTrackerCreateInfoANDROID info={XR_TYPE_TRACKABLE_TRACKER_CREATE_INFO_ANDROID,NULL,XR_TRACKABLE_TYPE_PLANE_ANDROID};
        if(XR_FAILED(nexus_openxr_proc(core.instance,"xrCreateTrackableTrackerANDROID",(PFN_xrVoidFunction*)&create))||
           XR_FAILED(nexus_openxr_proc(core.instance,"xrRaycastANDROID",(PFN_xrVoidFunction*)&raycast))||
           XR_FAILED(nexus_openxr_proc(core.instance,"xrCreateAnchorSpaceANDROID",(PFN_xrVoidFunction*)&place))||
           XR_FAILED(nexus_openxr_proc(core.instance,"xrDestroySpace",(PFN_xrVoidFunction*)&destroy))||
           XR_FAILED(create(core.session,&info,&planes)))planes=XR_NULL_HANDLE;
    }
    if(ar&&!planes)__android_log_print(ANDROID_LOG_WARN,"NexusEngine","Plane raycast and world anchoring unavailable");
#endif
    PROC(xrEnumerateViewConfigurationViews);
    XrViewConfigurationView views[2]={{XR_TYPE_VIEW_CONFIGURATION_VIEW},{XR_TYPE_VIEW_CONFIGURATION_VIEW}};
    CHECK(xrEnumerateViewConfigurationViews(core.instance,core.system_id,XR_VIEW_CONFIGURATION_TYPE_PRIMARY_STEREO,2,&n,views));
    if(n!=2){result=XR_ERROR_VIEW_CONFIGURATION_TYPE_UNSUPPORTED;goto done;}
    int width=views[0].recommendedImageRectWidth,height=views[0].recommendedImageRectHeight;
    PROC(xrEnumerateSwapchainFormats);
    int64_t formats[128],color=0;
    CHECK(xrEnumerateSwapchainFormats(core.session,128,&n,formats));
    for(uint32_t i=0;i<n;i++)if(formats[i]==0x8058||formats[i]==0x8C43){color=formats[i];break;}
    if(!color){result=XR_ERROR_SWAPCHAIN_FORMAT_UNSUPPORTED;goto done;}
    CHECK(nexus_openxr_create_stereo_swapchains(&core,&frame,color,width,height));
    PROC(xrEnumerateSwapchainImages);
    PROC(xrLocateSpace);
    for(int i=0;i<2;i++){
        CHECK(xrEnumerateSwapchainImages(frame.swapchains[i],0,&n,NULL));
        images[i]=calloc(n,sizeof(Image));
        if(!images[i]){result=XR_ERROR_OUT_OF_MEMORY;goto done;}
        for(uint32_t j=0;j<n;j++)images[i][j].type=IMAGE_TYPE;
        CHECK(xrEnumerateSwapchainImages(frame.swapchains[i],n,&n,(XrSwapchainImageBaseHeader*)images[i]));
    }
    if(NX_REQUIRED&&!step){result=XR_ERROR_RUNTIME_FAILURE;goto done;}
#ifdef NEXUS_NATIVE_FRAME
    state=calloc(NEXUS_STATE_COUNT,sizeof(*state));
    scene=calloc(scene_capacity,sizeof(*scene));
    if(!state||!scene){result=XR_ERROR_OUT_OF_MEMORY;goto done;}
    memcpy(scene,vertices,initial_vertex_count*8*sizeof(float));
    glGenTextures(1,&atlas);
    glBindTexture(GL_TEXTURE_2D,atlas);
    glTexParameteri(GL_TEXTURE_2D,GL_TEXTURE_MIN_FILTER,GL_NEAREST);
    glTexParameteri(GL_TEXTURE_2D,GL_TEXTURE_MAG_FILTER,GL_NEAREST);
#endif
    ends=calloc(NX_COMMANDS+1,sizeof(unsigned));
    stream=calloc((size_t)NX_CAPACITY,NX_STRIDE*sizeof(float));
    if(!stream||!ends){result=XR_ERROR_OUT_OF_MEMORY;goto done;}
    glGenFramebuffers(1,&framebuffer);
    glBindFramebuffer(GL_FRAMEBUFFER,framebuffer);
    glGenRenderbuffers(1,&zbuffer);glBindRenderbuffer(GL_RENDERBUFFER,zbuffer);
    glRenderbufferStorage(GL_RENDERBUFFER,GL_DEPTH_COMPONENT24,width,height);
    glFramebufferRenderbuffer(GL_FRAMEBUFFER,GL_DEPTH_ATTACHMENT,GL_RENDERBUFFER,zbuffer);
    glBindFramebuffer(GL_FRAMEBUFFER,0);
    glEnable(GL_DEPTH_TEST);
    // Resource colors are authored as display RGB. Decode before automatic
    // sRGB encoding on GLES swapchains. Desktop GL defaults to linear writes.
#ifdef __ANDROID__
    encode_srgb=0;
    if(color==0x8C43){
        for(unsigned i=0;i<256;i++){
            const float v=i/255.f;
            linear_rgb[i]=v<=.04045f?v/12.92f:powf((v+.055f)/1.055f,2.4f);
        }
        encode_srgb=1;
    }
    if(ar&&(!core.depth||!start_depth(&core,&depth)))
        __android_log_print(ANDROID_LOG_WARN,"NexusEngine","Environment depth unavailable");
    program=scene_program();
    if(!program){result=XR_ERROR_RUNTIME_FAILURE;goto done;}
    glUseProgram(program);glGenBuffers(1,&buffer);glBindBuffer(GL_ARRAY_BUFFER,buffer);
    glUniform1i(glGetUniformLocation(program,"atlas"),1);
    glUniform1i(glGetUniformLocation(program,"albedoMap"),2);
    glUniform1i(glGetUniformLocation(program,"normalMap"),3);
    glEnableVertexAttribArray(0);glEnableVertexAttribArray(1);
#ifdef NEXUS_NATIVE_FRAME
    glVertexAttrib3f(4,-1,0,0);
#else
    glUniform1i(glGetUniformLocation(program,"linearTarget"),encode_srgb);
    glUniform3fv(glGetUniformLocation(program,"lightVector"),1,nx_rig);
    glUniform3fv(glGetUniformLocation(program,"sunEnergy"),1,nx_rig+3);
    glUniform3fv(glGetUniformLocation(program,"colorGain"),1,nx_rig+6);
    glUniform2fv(glGetUniformLocation(program,"skyEnergy"),1,nx_rig+9);
    glUniform1f(glGetUniformLocation(program,"exposure"),nx_rig[11]);
    glUniform1i(glGetUniformLocation(program,"tone"),(int)nx_rig[12]);
    glVertexAttribPointer(0,3,GL_FLOAT,GL_FALSE,NX_STRIDE*sizeof(float),0);
    glVertexAttribPointer(1,3,GL_FLOAT,GL_FALSE,NX_STRIDE*sizeof(float),(void*)(3*sizeof(float)));
    glEnableVertexAttribArray(2);glEnableVertexAttribArray(3);glEnableVertexAttribArray(4);
    glVertexAttribPointer(2,2,GL_FLOAT,GL_FALSE,NX_STRIDE*sizeof(float),(void*)(9*sizeof(float)));
    glVertexAttribPointer(3,3,GL_FLOAT,GL_FALSE,NX_STRIDE*sizeof(float),(void*)(6*sizeof(float)));
    glVertexAttribPointer(4,3,GL_FLOAT,GL_FALSE,NX_STRIDE*sizeof(float),(void*)(11*sizeof(float)));
    glEnableVertexAttribArray(5);
    glVertexAttribPointer(5,3,GL_FLOAT,GL_FALSE,NX_STRIDE*sizeof(float),(void*)(14*sizeof(float)));
    maps=calloc(NX_IMAGES+1,sizeof(GLuint));
    if(!maps){result=XR_ERROR_OUT_OF_MEMORY;goto done;}
    glGenTextures(NX_IMAGES,maps+1);
    for(unsigned j=0;j<NX_IMAGES;j++){
        glBindTexture(GL_TEXTURE_2D,maps[j+1]);
        int filter=nx_textures[j].filter;
        glTexParameteri(GL_TEXTURE_2D,GL_TEXTURE_MAG_FILTER,filter?GL_LINEAR:GL_NEAREST);
        glTexParameteri(GL_TEXTURE_2D,GL_TEXTURE_MIN_FILTER,filter==2?GL_LINEAR_MIPMAP_LINEAR:filter?GL_LINEAR:GL_NEAREST);
        glTexImage2D(GL_TEXTURE_2D,0,nx_textures[j].normal?GL_RGBA8:GL_SRGB8_ALPHA8,
                     nx_textures[j].width,nx_textures[j].height,0,GL_RGBA,GL_UNSIGNED_BYTE,nx_textures[j].data);
        if(filter==2)glGenerateMipmap(GL_TEXTURE_2D);
    }
#endif
#else
    glEnableClientState(GL_VERTEX_ARRAY);glEnableClientState(GL_COLOR_ARRAY);
    glVertexPointer(3,GL_FLOAT,6*sizeof(float),stream);
    glColorPointer(3,GL_FLOAT,6*sizeof(float),stream+3);
    glMatrixMode(GL_PROJECTION);
#endif
    XrBool32 previous=0;
    float output[3*NX_OUTPUTS]={0,0,-1};
    while(!quit&&!stopped){
        result=nexus_openxr_poll_event(&core,&quit);
        if(XR_FAILED(result)||quit)break;
#ifdef NEXUS_NATIVE_FRAME
        int focused=core.session_state==XR_SESSION_STATE_FOCUSED;
        if(started && !paused && !focused){
            for(unsigned hand=0;hand<2;hand++)nexus_openxr_apply_haptic(&core,&input,hand,0,0);
            if(application_lifecycle(1,state,NEXUS_STATE_COUNT)){result=XR_ERROR_RUNTIME_FAILURE;break;}
            paused=1;previous_time=0;
        }
        if(focused&&(!started||paused)){
            if(application_lifecycle(started?2:0,state,NEXUS_STATE_COUNT)){result=XR_ERROR_RUNTIME_FAILURE;break;}
            started=1;paused=0;
        }
#endif
        if(result!=XR_EVENT_UNAVAILABLE)continue;
        if(core.session_state<XR_SESSION_STATE_READY||core.session_state>XR_SESSION_STATE_FOCUSED){
#ifdef __ANDROID__
            usleep(10000);
#else
            Sleep(10);
#endif
            continue;
        }
        CHECK(nexus_openxr_begin_frame(&core,&frame));
        XrCompositionLayerProjectionView eyes[2]={{XR_TYPE_COMPOSITION_LAYER_PROJECTION_VIEW},{XR_TYPE_COMPOSITION_LAYER_PROJECTION_VIEW}};
        XrCompositionLayerProjection layer={XR_TYPE_COMPOSITION_LAYER_PROJECTION};
        const XrCompositionLayerBaseHeader *layers[]={
            (XrCompositionLayerBaseHeader*)&background,(XrCompositionLayerBaseHeader*)&layer};
        layer.space=core.local_space;layer.viewCount=2;layer.views=eyes;
        if(ar)layer.layerFlags=XR_COMPOSITION_LAYER_BLEND_TEXTURE_SOURCE_ALPHA_BIT;
        result=frame.state.shouldRender?nexus_openxr_locate_views(&core,&frame):XR_SUCCESS;
        int draw=frame.state.shouldRender&&XR_SUCCEEDED(result)&&frame.tracked;
        XrBool32 selected=0;
        float point[3]={0};
        int tracked=0,visible=1;
        memset(input.sample,0,sizeof(input.sample));
        if(XR_SUCCEEDED(result) && core.session_state==XR_SESSION_STATE_FOCUSED){
            XrTime now=frame.state.predictedDisplayTime;
            result=nexus_openxr_sync_actions(&core,&input,now);
            int hand=-1;
            for(int i=1;i>=0 && XR_SUCCEEDED(result);i--){
                float *sample=input.sample[i];
                if(!sample[1]&&trackers[i]){
                    XrHandJointLocationEXT joints[XR_HAND_JOINT_COUNT_EXT];
                    XrHandJointLocationsEXT data={XR_TYPE_HAND_JOINT_LOCATIONS_EXT,NULL,0,XR_HAND_JOINT_COUNT_EXT,joints};
                    XrHandJointsLocateInfoEXT request={XR_TYPE_HAND_JOINTS_LOCATE_INFO_EXT,NULL,core.local_space,now};
                    if(XR_FAILED(locateJoints(trackers[i],&request,&data))||!data.isActive)continue;
                    const XrHandJointLocationEXT a=joints[XR_HAND_JOINT_INDEX_TIP_EXT],b=joints[XR_HAND_JOINT_THUMB_TIP_EXT];
                    if(!(a.locationFlags&b.locationFlags&XR_SPACE_LOCATION_POSITION_VALID_BIT))continue;
                    float dx=a.pose.position.x-b.pose.position.x,dy=a.pose.position.y-b.pose.position.y,dz=a.pose.position.z-b.pose.position.z;
                    sample[0]=sample[1]=1;sample[2]=a.pose.position.x;sample[3]=a.pose.position.y;sample[4]=a.pose.position.z;
                    if(a.locationFlags&XR_SPACE_LOCATION_ORIENTATION_VALID_BIT)memcpy(sample+5,&a.pose.orientation,4*sizeof(float));
                    else sample[8]=1;
                    sample[9]=dx*dx+dy*dy+dz*dz<.024f*.024f;
                }
                if(!sample[1]||(tracked&&(!sample[9]||selected)))continue;
                tracked=1;hand=i;selected=sample[9]!=0;memcpy(point,sample+2,sizeof(point));
            }
#ifdef NEXUS_NATIVE_FRAME
            float haptics[4]={0},controls[38];
            memcpy(controls,input.sample,sizeof(controls));
            const double delta=previous_time&&now>previous_time?(now-previous_time)*1e-9:0;
            previous_time=now;
            if(XR_SUCCEEDED(result)&&application_frame(delta,controls,state,NEXUS_STATE_COUNT,
#ifdef NEXUS_DYNAMIC_RESOURCES
                    &scene,&scene_capacity,haptics,resources,&texture,&texture_capacity,realloc
#else
                    scene,scene_capacity,haptics
#endif
            ))result=XR_ERROR_RUNTIME_FAILURE;
            if(resources[0]>scene_capacity/8||resources[0]%3||resources[1]>4096||resources[2]>4096||
               (!!resources[1]!=!!resources[2])||resources[1]*resources[2]>texture_capacity/4)
                result=XR_ERROR_VALIDATION_FAILURE;
            for(unsigned h=0;h<2&&XR_SUCCEEDED(result);h++){
                float amplitude=haptics[2*h],ms=haptics[2*h+1];
                if(!input.sample[h][1])nexus_openxr_apply_haptic(&core,&input,h,0,0);
                else if(ms>=1&&ms<=5000&&amplitude>=0&&amplitude<=1)
                    nexus_openxr_apply_haptic(&core,&input,h,amplitude,(XrDuration)(ms*1000000.0));
            }
#else
            if(selected&&!previous)nexus_openxr_apply_haptic(&core,&input,hand,.35f,30000000);
#endif
            if(XR_SUCCEEDED(result)&&step && !step(selected,point[0],point[1],point[2],frame.state.predictedDisplayPeriod*1.e-9f,output))
                result=XR_ERROR_RUNTIME_FAILURE;
#ifdef __ANDROID__
            // A released tracked tip casts down in local metres. Loss of
            // tracking never places an object or overwrites a previous anchor.
            if(planes && tracked && previous && !selected){
                XrRaycastInfoANDROID ray={XR_TYPE_RAYCAST_INFO_ANDROID,NULL,1,1,&planes,
                    {point[0],point[1],point[2]},{0,-1,0},core.local_space,frame.state.predictedDisplayTime};
                XrRaycastHitResultANDROID hit={0};
                XrRaycastHitResultsANDROID hits={XR_TYPE_RAYCAST_HIT_RESULTS_ANDROID,NULL,1,0,&hit};
                if(XR_SUCCEEDED(raycast(core.session,&ray,&hits))&&hits.resultsCountOutput>0){
                    XrSpace next=XR_NULL_HANDLE;
                    XrAnchorSpaceCreateInfoANDROID info={XR_TYPE_ANCHOR_SPACE_CREATE_INFO_ANDROID,NULL,
                        core.local_space,frame.state.predictedDisplayTime,hit.pose,hit.trackable};
                    if(XR_SUCCEEDED(place(core.session,&info,&next))){
                        if(anchor)destroy(anchor);
                        anchor=next;
                    }
                }
            }
            if(anchor&&!selected){
                XrSpaceLocation location={XR_TYPE_SPACE_LOCATION};
                visible=XR_SUCCEEDED(xrLocateSpace(anchor,core.local_space,frame.state.predictedDisplayTime,&location)) &&
                    (location.locationFlags&XR_SPACE_LOCATION_POSITION_VALID_BIT);
                if(visible){
                    output[0]=location.pose.position.x;
                    output[1]=location.pose.position.y;
                    output[2]=location.pose.position.z;
                }
            }
#endif
        }
        if(previous&&!selected&&tracked)elapsed=0;
        else if(elapsed>=0)elapsed+=frame.state.predictedDisplayPeriod*1.e-9;
        previous=selected;
        if(draw&&XR_SUCCEEDED(result)) {
            const unsigned tick=elapsed<0||elapsed>1000?UINT32_MAX:(unsigned)(elapsed*60);
#ifdef NEXUS_NATIVE_FRAME
            int vertices=(int)resources[0];
            for(int k=0;k<vertices*8;k+=8){
                if(scene[k+6]>=0&&resources[1]&&!(scene[k+6]<resources[1]&&scene[k+7]>=0&&scene[k+7]<resources[2])){
                    result=XR_ERROR_VALIDATION_FAILURE;break;
                }
            }
            if(XR_FAILED(result)){nexus_openxr_end_frame(&core,&frame,NULL,0);break;}
#ifdef __ANDROID__
            glActiveTexture(GL_TEXTURE1);
#else
            glVertexPointer(3,GL_FLOAT,8*sizeof(float),scene);
            glColorPointer(3,GL_FLOAT,8*sizeof(float),scene+3);
            glEnableClientState(GL_TEXTURE_COORD_ARRAY);
            glTexCoordPointer(2,GL_FLOAT,8*sizeof(float),scene+6);
            glMatrixMode(GL_TEXTURE);glLoadIdentity();
            if(resources[1]){
                glEnable(GL_TEXTURE_2D);
                glScalef(1.0f/resources[1],1.0f/resources[2],1);
                glTranslatef(.5f,.5f,0);
            }else glDisable(GL_TEXTURE_2D);
            glMatrixMode(GL_PROJECTION);
#endif
            glBindTexture(GL_TEXTURE_2D,atlas);
            if(resources[1])glTexImage2D(GL_TEXTURE_2D,0,GL_RGBA,resources[1],resources[2],0,GL_RGBA,GL_UNSIGNED_BYTE,texture);
#else
            int vertices=stream_scene(stream,output,ar,visible,tick,ends);
#endif
#ifdef __ANDROID__
#ifdef NEXUS_NATIVE_FRAME
            glUniform1i(glGetUniformLocation(program,"textured"),resources[1]!=0);
            glActiveTexture(GL_TEXTURE0);
            glBufferData(GL_ARRAY_BUFFER,vertices*8*sizeof(float),scene,GL_STREAM_DRAW);
            glEnableVertexAttribArray(2);
            glVertexAttribPointer(0,3,GL_FLOAT,GL_FALSE,8*sizeof(float),0);
            glVertexAttribPointer(1,3,GL_FLOAT,GL_FALSE,8*sizeof(float),(void*)(3*sizeof(float)));
            glVertexAttribPointer(2,2,GL_FLOAT,GL_FALSE,8*sizeof(float),(void*)(6*sizeof(float)));
#else
            glBufferData(GL_ARRAY_BUFFER,vertices*NX_STRIDE*sizeof(float),stream,GL_STREAM_DRAW);
#endif
            XrEnvironmentDepthImageMETA image={XR_TYPE_ENVIRONMENT_DEPTH_IMAGE_META};
            image.views[0].type=image.views[1].type=XR_TYPE_ENVIRONMENT_DEPTH_IMAGE_VIEW_META;
            XrEnvironmentDepthImageAcquireInfoMETA info={XR_TYPE_ENVIRONMENT_DEPTH_IMAGE_ACQUIRE_INFO_META,NULL,
                core.local_space,frame.state.predictedDisplayTime};
            int sensed=depth.running && depth.acquire(depth.provider,&info,&image)==XR_SUCCESS &&
              image.swapchainIndex<depth.count && image.nearZ>0;
            if(sensed)glBindTexture(GL_TEXTURE_2D_ARRAY,depth.images[image.swapchainIndex].image);
#endif
            result=nexus_openxr_acquire_images(&core,&frame);
            if(XR_SUCCEEDED(result)){
                for(int i=0;i<2;i++){
                    eyes[i].pose=frame.views[i].pose;eyes[i].fov=frame.views[i].fov;
                    eyes[i].subImage.swapchain=frame.swapchains[i];
                    eyes[i].subImage.imageRect.extent.width=width;eyes[i].subImage.imageRect.extent.height=height;
                    glBindFramebuffer(GL_FRAMEBUFFER,framebuffer);
                    glFramebufferTexture2D(GL_FRAMEBUFFER,GL_COLOR_ATTACHMENT0,GL_TEXTURE_2D,images[i][frame.image_indices[i]].image,0);
                    if(glCheckFramebufferStatus(GL_FRAMEBUFFER)!=GL_FRAMEBUFFER_COMPLETE){result=XR_ERROR_RUNTIME_FAILURE;break;}
                    glViewport(0,0,width,height);
                    if(ar)glClearColor(0,0,0,0);
                    else glClearColor(display_channel(nx_clear[0]),display_channel(nx_clear[1]),display_channel(nx_clear[2]),nx_clear[3]);
                    glClear(GL_COLOR_BUFFER_BIT|GL_DEPTH_BUFFER_BIT);
                    float clip[16];projection(clip,eyes[i].pose,eyes[i].fov,.01f,1000.f);
#ifdef __ANDROID__
                    glUniformMatrix4fv(glGetUniformLocation(program,"clip"),1,GL_FALSE,clip);
                    glUniform1i(glGetUniformLocation(program,"eye"),sensed?i:-1);
                    if(sensed){
                        projection(clip,image.views[i].pose,image.views[i].fov,image.nearZ,image.farZ);
                        glUniformMatrix4fv(glGetUniformLocation(program,"sensor"),1,GL_FALSE,clip);
                    }
#else
                    glLoadMatrixf(clip);
#endif
#if defined(__ANDROID__) && !defined(NEXUS_NATIVE_FRAME)
                    const XrVector3f eye=eyes[i].pose.position;
                    glUniform3f(glGetUniformLocation(program,"eyePosition"),eye.x,eye.y,eye.z);
#if NX_IMAGES
                    for(unsigned j=0;j<NX_COMMANDS;j++){
                        if(ends[j+1]==ends[j])continue;
                        const NxCommand *c=nx_commands+j;
                        glActiveTexture(GL_TEXTURE2);glBindTexture(GL_TEXTURE_2D,maps[c->albedo]);
                        glActiveTexture(GL_TEXTURE3);glBindTexture(GL_TEXTURE_2D,maps[c->normal]);
                        glUniform1i(glGetUniformLocation(program,"hasAlbedo"),c->albedo!=0);
                        glUniform1i(glGetUniformLocation(program,"hasNormal"),c->normal!=0);
                        glDrawArrays(GL_TRIANGLES,ends[j],ends[j+1]-ends[j]);
                    }
                    glActiveTexture(GL_TEXTURE0);
#else
                    glDrawArrays(GL_TRIANGLES,0,vertices);
#endif
#else
                    glDrawArrays(GL_TRIANGLES,0,vertices);
#endif
                    if(glGetError()!=GL_NO_ERROR){result=XR_ERROR_RUNTIME_FAILURE;break;}
                }
                glBindFramebuffer(GL_FRAMEBUFFER,0);glFlush();
                XrResult released=nexus_openxr_release_images(&core,&frame);
                if(XR_SUCCEEDED(result))result=released;
            }
        }
        XrResult end=nexus_openxr_end_frame(&core,&frame,pass?layers:layers+1,draw&&XR_SUCCEEDED(result)?(pass?2:1):0);
        if(XR_FAILED(result))break;
        result=end;
        if(XR_FAILED(result))break;
    }
done:
#ifdef NEXUS_MIXED_FRAME
    nexus_mixed_end();
#endif
#ifdef NEXUS_NATIVE_FRAME
    if(started&&application_lifecycle(3,state,NEXUS_STATE_COUNT)&&XR_SUCCEEDED(result))result=XR_ERROR_RUNTIME_FAILURE;
    if(atlas)glDeleteTextures(1,&atlas);
    free(texture);free(scene);free(state);
#endif
    free(stream);free(ends);
#ifdef __ANDROID__
    if(maps){glDeleteTextures(NX_IMAGES,maps+1);free(maps);}
    stop_depth(&depth);
    if(buffer)glDeleteBuffers(1,&buffer);
    if(program)glDeleteProgram(program);
#endif
    if(zbuffer)glDeleteRenderbuffers(1,&zbuffer);
    if(framebuffer)glDeleteFramebuffers(1,&framebuffer);
    free(images[0]);free(images[1]);
    nexus_openxr_shutdown(&core);
#ifdef __ANDROID__
    eglMakeCurrent(display,EGL_NO_SURFACE,EGL_NO_SURFACE,EGL_NO_CONTEXT);
    if(surface!=EGL_NO_SURFACE)eglDestroySurface(display,surface);
    if(context!=EGL_NO_CONTEXT)eglDestroyContext(display,context);
    eglTerminate(display);
    if(module)dlclose(module);
#else
    wglMakeCurrent(NULL,NULL);
    if(context)wglDeleteContext(context);
    if(dc)ReleaseDC(win,dc);
    if(win)DestroyWindow(win);
    if(module)FreeLibrary(module);
#endif
    return result;
}
#endif

#if defined(__ANDROID__)
JNIEXPORT void JNICALL Java_dev_luminarylabs_nexusengine_MainActivity_nativeStop(JNIEnv *env,jobject self){
    stopped=1;
}
JNIEXPORT jint JNICALL Java_dev_luminarylabs_nexusengine_MainActivity_nativeRun(JNIEnv *env,jobject self,jboolean ar){
    XrResult result=nexus_openxr_android_loader(env,self);
    if(XR_SUCCEEDED(result))result=run_session(ar);
    activity=NULL;
    return result;
}
JNIEXPORT void JNICALL Java_dev_luminarylabs_nexusengine_MainActivity_nativePrepare(JNIEnv *env,jobject self){stopped=0;}
JNIEXPORT jint JNICALL Java_dev_luminarylabs_nexusengine_MainActivity_nativeValidatePackage(JNIEnv *env, jclass type) {
    (void)env;
    (void)type;
    return nexus_openxr_contract_validate() && nexus_openxr_input_contract_validate() && nexus_openxr_render_contract_validate();
}
#endif

#if defined(NEXUS_OPENXR_STANDALONE)
int main(int argc, char **argv) {
    if (argc == 2 && strcmp(argv[1], "--validate-package") == 0) {
        const int valid = nexus_openxr_contract_validate() && nexus_openxr_input_contract_validate() && nexus_openxr_render_contract_validate();
        printf("{\"schema\":\"nexusengine.openxr-package-validation/1\",\"valid\":%s,\"hardware\":false}\n", valid ? "true" : "false");
        return valid ? 0 : 2;
    }
#ifdef NEXUS_PC_HOST
    XrResult result=run_session(argc==2 && strcmp(argv[1],"--ar")==0);
    if(XR_SUCCEEDED(result))return 0;
    fprintf(stderr,"OpenXR session failed: %d\\n",result);
#else
    fprintf(stderr,"An OpenXR graphics provider is required on this host.\\n");
#endif
    return 3;
}
#endif

#endif // NEXUS_XR_SURFACE
