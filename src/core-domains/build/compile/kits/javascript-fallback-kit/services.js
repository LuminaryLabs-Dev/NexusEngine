import { mkdir, writeFile, readFile } from "node:fs/promises";
import path from "node:path";

const QUICKJS_SOURCE_ID = "git:quickjs-ng@v0.15.0";

function byteArray(text) {
  return [...Buffer.from(String(text), "utf8"), 0].join(", ");
}

function sandboxBootstrap() {
  return `globalThis.eval = undefined;
globalThis.Function = undefined;
globalThis.NexusBridge = (() => {
  const resources = new Map();
  const allowed = new Set(["capability.call", "event.emit", "resource.get", "resource.set"]);
  function dispatch(batch) {
    if (!Array.isArray(batch)) throw new TypeError("Nexus bridge batch must be an array");
    return batch.map((operation) => {
      if (!operation || !allowed.has(operation.kind)) throw new TypeError("Denied Nexus bridge operation");
      const handle = Number(operation.handle ?? 0);
      if (!Number.isSafeInteger(handle) || handle < 0) throw new TypeError("Invalid Nexus bridge handle");
      if (operation.kind === "resource.set") resources.set(handle, operation.value);
      if (operation.kind === "resource.get") return resources.get(handle);
      return { kind: operation.kind, handle };
    });
  }
  return Object.freeze({ dispatch });
})();
`;
}

function hostSource(program) {
  return `#include <stdio.h>
#include <string.h>
#include "quickjs.h"

static const unsigned char NEXUS_BOOTSTRAP[] = { ${byteArray(sandboxBootstrap())} };
static const unsigned char NEXUS_PROGRAM[] = { ${byteArray(program)} };

static int eval_script(JSContext *context, const unsigned char *source, const char *name) {
    const size_t length = strlen((const char *)source);
    JSValue result = JS_Eval(context, (const char *)source, length, name, JS_EVAL_TYPE_GLOBAL | JS_EVAL_FLAG_STRICT);
    if (JS_IsException(result)) {
        JSValue exception = JS_GetException(context);
        const char *message = JS_ToCString(context, exception);
        fprintf(stderr, "%s\\n", message ? message : "QuickJS evaluation failed");
        if (message) JS_FreeCString(context, message);
        JS_FreeValue(context, exception);
        JS_FreeValue(context, result);
        return 0;
    }
    JS_FreeValue(context, result);
    return 1;
}

static int nexus_quickjs_run(int validate_only) {
    JSRuntime *runtime = JS_NewRuntime();
    if (!runtime) return 20;
    JS_SetMemoryLimit(runtime, 64u * 1024u * 1024u);
    JS_SetMaxStackSize(runtime, 1024u * 1024u);
    JSContext *context = JS_NewContext(runtime);
    if (!context) { JS_FreeRuntime(runtime); return 21; }
    int ok = eval_script(context, NEXUS_BOOTSTRAP, "nexus-sandbox-bootstrap.js");
    if (ok && validate_only) {
        static const unsigned char validation[] = "if (typeof process !== 'undefined' || typeof require !== 'undefined' || typeof fetch !== 'undefined' || typeof document !== 'undefined' || typeof window !== 'undefined' || typeof eval !== 'undefined' || typeof Function !== 'undefined') throw new Error('ambient API exposed'); NexusBridge.dispatch([{kind:'resource.set',handle:1,value:42},{kind:'resource.get',handle:1}]);";
        ok = eval_script(context, validation, "nexus-sandbox-validation.js");
    } else if (ok) {
        ok = eval_script(context, NEXUS_PROGRAM, "nexus-kit-bundle.js");
    }
    JS_FreeContext(context);
    JS_FreeRuntime(runtime);
    return ok ? 0 : 22;
}

#if defined(__ANDROID__)
#include <jni.h>
JNIEXPORT jint JNICALL Java_dev_luminarylabs_nexusengine_MainActivity_nativeValidateQuickJs(JNIEnv *env, jclass type) {
    (void)env;
    (void)type;
    return nexus_quickjs_run(1) == 0;
}
#endif

#if !defined(NEXUS_QUICKJS_LIBRARY)
int main(int argc, char **argv) {
    return nexus_quickjs_run(argc > 1 && strcmp(argv[1], "--validate-package") == 0);
}
#endif
`;
}

export function createJavascriptFallbackService(config = {}) {
  const sourceRecord = config.sourceRecord;
  const toolchainProvision = config.toolchainProvision;

  function describe(classification) {
    return Object.freeze({
      schema: "nexusengine.javascript-fallback/1",
      engine: "quickjs-ng",
      source: sourceRecord ?? QUICKJS_SOURCE_ID,
      ambientCapabilities: Object.freeze([]),
      bridge: "stable-handles-batched-operations",
      available: config.available === true && sourceRecord?.resolutionStatus === "resolved",
      modules: Object.freeze(classification.modules.filter((module) => module.mode === "javascript").map((module) => module.modulePath))
    });
  }

  async function materialize(options = {}) {
    if (!sourceRecord || !toolchainProvision) throw new Error("QuickJS-NG source provisioning is unavailable.");
    return toolchainProvision.materialize(sourceRecord, {
      allowNetwork: options.allowNetwork === true,
      acceptedLicenses: options.acceptedLicenses ?? ["MIT"],
      destination: options.destination
    });
  }

  async function writeHost(stage, options = {}) {
    const root = path.join(stage, "quickjs-host");
    await mkdir(root, { recursive: true });
    await writeFile(path.join(root, "nexus_quickjs_host.c"), hostSource(options.program ?? ""));
    await writeFile(path.join(root, "CMakeLists.txt"), `cmake_minimum_required(VERSION 3.20)\nproject(nexus_quickjs_host C)\nif(NOT DEFINED QUICKJS_ROOT)\n  message(FATAL_ERROR "QUICKJS_ROOT is required")\nendif()\nset(BUILD_SHARED_LIBS OFF CACHE BOOL "" FORCE)\nset(QJS_ENABLE_INSTALL OFF CACHE BOOL "" FORCE)\nset(QJS_BUILD_EXAMPLES OFF CACHE BOOL "" FORCE)\nset(QJS_BUILD_CLI_STATIC OFF CACHE BOOL "" FORCE)\nset(QJS_BUILD_LIBC OFF CACHE BOOL "" FORCE)\nadd_subdirectory("\${QUICKJS_ROOT}" quickjs EXCLUDE_FROM_ALL)\nadd_executable(nexus_quickjs_host nexus_quickjs_host.c)\ntarget_link_libraries(nexus_quickjs_host PRIVATE qjs)\n`);
    await writeFile(path.join(root, "sandbox.json"), `${JSON.stringify({
      schema: "nexusengine.quickjs-sandbox/1",
      source: sourceRecord,
      ambientCapabilities: [],
      bridge: "stable-handles-batched-operations"
    }, null, 2)}\n`);
    return Object.freeze({ root, sourceRecord });
  }

  return Object.freeze({ describe, materialize, writeHost });
}

export default createJavascriptFallbackService;

// Only the existing compiled Sequence runtime and installed services run here.
// The compositor supplies five scalar inputs and receives packed positions.
export async function writeMixedFrame(config,context,directory){
  const {bundle}=context;
  const lowering=config.webModuleLinker.selectedCalculations(context);
  const source=config.toolchainSource.get(QUICKJS_SOURCE_ID);
  const qjs=await config.javascriptFallback.materialize({allowNetwork:true,
    destination:path.join(config.stateRoot,"toolchains","quickjs-ng",source.exactVersion)});
  if(!["cached","provisioned"].includes(qjs.status))throw Error("Unavailable QuickJS source "+qjs.status);
  const program=await config.webModuleLinker.nodeLauncher(bundle,undefined,lowering.exports,true);
  const {positions,inputs}=bundle.mixedFrame;
  if(!positions.length||positions.length>128)throw RangeError("Invalid XR output count");
  const invoke=`
    globalThis.__frame=async(pressed,x,y,z,dt)=>{
      await globalThis.__nexusReady;
      const values={pressed,x,y,z,dt};
      const data=Object.fromEntries(Object.entries(${JSON.stringify(inputs)}).map(([k,v])=>[k,values[v]]));
      const result=await globalThis.nexus.run(data);
      return ${JSON.stringify(positions)}.flatMap(key=>{
        const {x,y,z}=result[key];return [x,y,z];
      });
    };`;
  await writeFile(path.join(directory,"nexus_mixed.c"),mixedSource(program+"\n"+invoke,lowering.exports,positions.length));
  return {lowering,source,path:qjs.path};
}

// Runtime facilities used by the installed scheduler. No browser or Node access.
function portableGlobals(){
  globalThis.TextEncoder??=class{
    encode(text=""){
      const out=[];
      for(const c of String(text)){
        let n=c.codePointAt(0);
        if(n>=55296&&n<=57343)n=65533;
        if(n<128)out.push(n);
        else if(n<2048)out.push(192|(n>>6),128|(n&63));
        else if(n<65536)out.push(224|(n>>12),128|((n>>6)&63),128|(n&63));
        else out.push(240|(n>>18),128|((n>>12)&63),128|((n>>6)&63),128|(n&63));
      }
      return Uint8Array.from(out);
    }
  };
  globalThis.AbortController??=class{
    constructor(){
      const records=new Set();
      this.signal={aborted:false,reason:undefined,
        throwIfAborted(){if(this.aborted)throw this.reason;},
        addEventListener(type,fn){if(type==="abort"&&!this.aborted)records.add(fn);},
        removeEventListener(type,fn){if(type==="abort")records.delete(fn);}};
      this.abort=(reason=new Error("Aborted"))=>{
        if(this.signal.aborted)return;
        Object.assign(this.signal,{aborted:true,reason});
        for(const fn of records)fn.call(this.signal,{type:"abort",target:this.signal});
        records.clear();
      };
    }
  };
}

function mixedSource(program,bindings,count){
  const bootstrap="globalThis.__nexusFunctionText=Function.prototype.toString;"+sandboxBootstrap()+"("+portableGlobals.toString()+")();";
  const stubs=bindings.map(({symbol,parameters,result},i)=>{
    const vector=result==="xyz";
    const args=parameters.map(()=>"double").concat(vector?["double*"]:[]).join(",")||"void";
    const values=parameters.map((_,k)=>"v["+k+"]").concat(vector?["out"]:[]).join(",");
    return `
static NX_LOCAL ${vector?"void":"double"} (*fn${i})(${args});
static JSValue call${i}(JSContext *c,JSValueConst self,int argc,JSValueConst *argv){
  double v[${parameters.length||1}],out[3];
  if(argc!=${parameters.length})return JS_ThrowTypeError(c,"Invalid calculation arity");
  for(int k=0;k<argc;k++)if(!JS_IsNumber(argv[k])||JS_ToFloat64(c,&v[k],argv[k]))return JS_ThrowTypeError(c,"Invalid number");
  ${vector?`fn${i}(${values}); JSValue obj=JS_NewObject(c);
  for(int k=0;k<3;k++) JS_SetPropertyStr(c,obj,k==0?"x":k==1?"y":"z",JS_NewFloat64(c,out[k]));
  return obj;`:`return JS_NewFloat64(c,fn${i}(${values}));`}
}`;
  });
  const link=bindings.map(({symbol,parameters},i)=>`
    *(void**)(&fn${i})=(void*)NX_LOOKUP(module,"${symbol}");
    if(!fn${i})return 0;
    JS_SetPropertyStr(c,api,"${symbol}",JS_NewCFunction(c,call${i},"${symbol}",${parameters.length}));`);
  return `
#include <math.h>
#include <stdio.h>
#include "quickjs.h"
#ifdef _WIN32
#include <windows.h>
#define NX_LOCAL __declspec(thread)
#define NX_LOOKUP GetProcAddress
#else
#include <dlfcn.h>
#define NX_LOCAL _Thread_local
#define NX_LOOKUP dlsym
#endif
static NX_LOCAL JSRuntime *rt;
static NX_LOCAL JSContext *c;
static NX_LOCAL int budget;
static int stop(JSRuntime *runtime,void *p){return --budget<=0;}
static const unsigned char source[]={${byteArray(bootstrap+"\n"+program)}};
${stubs.join("\n")}
static JSValue copy_value(JSContext *ctx,JSValueConst self,int argc,JSValueConst *argv){
  if(!argc)return JS_UNDEFINED;
  size_t size=0;
  uint8_t *bytes=JS_WriteObject(ctx,&size,argv[0],JS_WRITE_OBJ_REFERENCE);
  if(!bytes)return JS_EXCEPTION;
  JSValue v=JS_ReadObject(ctx,bytes,size,JS_READ_OBJ_REFERENCE);
  js_free(ctx,bytes);return v;
}
static int report(JSValue v){
  const char *msg=JS_ToCString(c,v);
  if(msg){fprintf(stderr,"QuickJS XR: %s\\n",msg);JS_FreeCString(c,msg);}
  if(JS_IsObject(v)){
    JSValue stack=JS_GetPropertyStr(c,v,"stack");
    const char *trace=JS_ToCString(c,stack);
    if(trace){fprintf(stderr,"%.1600s\\n",trace);JS_FreeCString(c,trace);}
    JS_FreeValue(c,stack);
  }
  JS_FreeValue(c,v);return 0;
}
void nexus_mixed_end(void){
  if(c)JS_FreeContext(c);
  if(rt)JS_FreeRuntime(rt);
  rt=NULL;c=NULL;
}
int nexus_mixed_start(void *module){
  if(!module||rt)return 0;
  rt=JS_NewRuntime();
  if(!rt)return 0;
  JS_SetMemoryLimit(rt,128u*1024u*1024u);
  JS_SetMaxStackSize(rt,1024u*1024u);
  budget=100000;JS_SetInterruptHandler(rt,stop,NULL);
  c=JS_NewContext(rt);
  if(!c)return 0;
  JSValue g=JS_GetGlobalObject(c),api=JS_NewObject(c);
  JS_SetPropertyStr(c,g,"__native",api);
  JS_SetPropertyStr(c,g,"structuredClone",JS_NewCFunction(c,copy_value,"structuredClone",1));
  JS_FreeValue(c,g);
  ${link.join("\n")}
  JSValue v=JS_Eval(c,(const char*)source,sizeof(source)-1,"nexus-frame.js",JS_EVAL_TYPE_GLOBAL|JS_EVAL_FLAG_STRICT);
  if(JS_IsException(v))return report(JS_GetException(c));
  JS_FreeValue(c,v);return 1;
}
int nexus_mixed_step(int active,float x,float y,float z,float dt,float *out){
  if(!c||!out)return 0;
  JS_UpdateStackTop(rt);
  budget=5000;
  JSValue args[]={JS_NewBool(c,active),JS_NewFloat64(c,x),JS_NewFloat64(c,y),JS_NewFloat64(c,z),JS_NewFloat64(c,dt)};
  JSValue g=JS_GetGlobalObject(c),fn=JS_GetPropertyStr(c,g,"__frame");
  JSValue task=JS_Call(c,fn,JS_UNDEFINED,5,args);
  JS_FreeValue(c,g);JS_FreeValue(c,fn);
  if(JS_IsException(task))return report(JS_GetException(c));
  JSContext *pending=NULL;
  for(int i=0;i<10000&&JS_IsJobPending(rt);i++){
    if(JS_ExecutePendingJob(rt,&pending)<0){JS_FreeValue(c,task);return report(JS_GetException(c));}
  }
  const int state=JS_PromiseState(c,task);
  if(state!=JS_PROMISE_FULFILLED){
    if(state==JS_PROMISE_REJECTED)report(JS_PromiseResult(c,task));
    JS_FreeValue(c,task);return 0;
  }
  JSValue data=JS_PromiseResult(c,task);JS_FreeValue(c,task);
  float values[${count*3}];
  for(int i=0;i<${count*3};i++){
    JSValue v=JS_GetPropertyUint32(c,data,i);
    double n;
    int ok=JS_IsNumber(v)&&!JS_ToFloat64(c,&n,v)&&isfinite((float)n);
    JS_FreeValue(c,v);
    if(!ok){JS_FreeValue(c,data);return 0;}
    values[i]=(float)n;
  }
  JS_FreeValue(c,data);
  for(int i=0;i<${count*3};i++)out[i]=values[i];
  return 1;
}
`;
}

export const bytecodeSource=String.raw`// Compile locally with the exact QuickJS sources used by the player. No project
// module is executed here. Import resolution happens in the Android VM.
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include "quickjs.h"
static int stub(JSContext *c,JSModuleDef*m){return 0;}
static JSModuleDef *dependency(JSContext *c,const char *name,void *p){
    return JS_NewCModule(c,name,stub);
}
int main(int argc,char **argv){
    if(argc!=5)return 1;
    FILE *in=fopen(argv[1],"rb");
    if(!in || fseek(in,0,SEEK_END))return 2;
    long n=ftell(in);
    if(n<0||n>128*1024*1024)return 3;
    rewind(in);
    char *text=malloc((size_t)n+1);
    if(!text||fread(text,1,n,in)!=(size_t)n)return 4;
    text[n]=0;fclose(in);
    JSRuntime *rt=JS_NewRuntime();
    if(!rt)return 5;
    JS_SetMemoryLimit(rt,512u<<20);
    JS_SetMaxStackSize(rt,768*1024);
    JS_SetModuleLoaderFunc(rt,NULL,dependency,NULL);
    JSContext *c=JS_NewContext(rt);
    if(!c)return 6;
    int mode=strcmp(argv[4],"module")?JS_EVAL_TYPE_GLOBAL:JS_EVAL_TYPE_MODULE;
    JSValue v=JS_Eval(c,text,n,argv[3],mode|JS_EVAL_FLAG_COMPILE_ONLY);
    free(text);
    if(JS_IsException(v)){
        JSValue err=JS_GetException(c);
        const char *s=JS_ToCString(c,err);fprintf(stderr,"%s: %s\n",argv[3],s?s:"unavailable");
        return 7;
    }
    size_t size=0;
    uint8_t *data=JS_WriteObject(c,&size,v,JS_WRITE_OBJ_BYTECODE);
    if(!data)return 8;
    FILE *out=fopen(argv[2],"wb");
    if(!out||fwrite(data,1,size,out)!=size||fclose(out))return 9;
    js_free(c,data);JS_FreeValue(c,v);JS_FreeContext(c);JS_FreeRuntime(rt);
    return 0;
}
`;

// The bytecode ABI belongs to the pinned provider. Only our compiler writes this
// directory, outside application assets. Unsupported build hosts retain source.
export async function precompileModules({work,site,quickjs,modules,run}){
  if(!['arm64','x64'].includes(process.arch)||process.platform==='win32')
    return {modules:[],fallback:'host architecture'};
  const compiler=path.join(work,'nexus-qjsc');
  const input=path.join(work,'compile.c');
  await writeFile(input,bytecodeSource);
  try {
    await run('cc',['-O1','-D_GNU_SOURCE','-std=gnu11','-I',quickjs,input,
      ...['quickjs.c','libregexp.c','libunicode.c','dtoa.c'].map(f=>path.join(quickjs,f)),
      '-o',compiler,'-lm','-lpthread'],work);
  }catch(error){
    if(/ENOENT|not found|unable to find utility|no developer tools/i.test(error.message))
      return {modules:[],fallback:'host compiler unavailable'};
    throw error;
  }
  const output=path.join(site,'..','bytecode');
  await mkdir(output);
  const result={modules:[],sourceBytes:0,bytecodeBytes:0};
  for(const name of [...new Set(modules)].sort()){
    if(!name||name.startsWith('/')||name.split('/').some(s=>!s||s==='.'||s==='..')||name.includes('\\'))
      throw Error('Unsafe module name');
    const file=path.join(site,name),out=path.join(output,name+'.qbc');
    await mkdir(path.dirname(out),{recursive:true});
    await run(compiler,[file,out,name,['host.js','worker.js'].includes(name)?'global':'module'],work);
    result.modules.push(name);
    result.sourceBytes+=(await readFile(file)).length;
    result.bytecodeBytes+=(await readFile(out)).length;
  }
  return result;
}
