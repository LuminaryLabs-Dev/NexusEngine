import {bindCalculations} from "../../../../compile/kits/runtime-abi-kit/services.js";
/** One lowering record generates both sides of the numeric synchronous contract. */
export function nativeBindings(exports) {
  const checked=exports.some(record=>record.errors==='checked-scalar-v1');
  const exceptionBridge=checked?`#include <vector>
extern "C" unsigned nexus_runtime_error_pending();
extern "C" double nexus_runtime_error_number();
extern "C" size_t nexus_runtime_error_message_utf16(char16_t*,size_t);
extern "C" void nexus_runtime_error_clear();
static bool throw_native_exception(napi_env env) {
 unsigned kind=nexus_runtime_error_pending(); if(!kind)return false;
 napi_value error;
 if(kind==1) { napi_create_double(env,nexus_runtime_error_number(),&error); }
 else { size_t length=nexus_runtime_error_message_utf16(nullptr,0);std::vector<char16_t> buffer(length?length:1);nexus_runtime_error_message_utf16(buffer.data(),length);napi_value message;napi_create_string_utf16(env,buffer.data(),length,&message);
 if(kind==2)error=message;else if(kind==4)napi_create_type_error(env,nullptr,message,&error);else if(kind==5)napi_create_range_error(env,nullptr,message,&error);else napi_create_error(env,nullptr,message,&error); }
 nexus_runtime_error_clear();napi_throw(env,error);return true;
}
`:'';
  const declarations = exports
    .map(
      (record) =>
        record.batch ? `extern "C" double ${record.symbol}(const double*,size_t);` :
        `extern "C" ${record.result==="xyz"?"void":"double"} ${record.symbol}(${record.parameters.map(() => "double").concat(record.result==="xyz"?["double*"]:[]).join(",")});`,
    )
    .join("\n");
  const callbacks = exports
    .map(
      (record, index) => record.batch ? `
static napi_value invoke_${index}(napi_env env,napi_callback_info info) {
  size_t argc=1, count=0; napi_value input,result,buffer; void* data=nullptr;
  napi_typedarray_type type; size_t offset;
  if(napi_get_cb_info(env,info,&argc,&input,nullptr,nullptr)!=napi_ok||argc!=1||
     napi_get_typedarray_info(env,input,&type,&count,&data,&buffer,&offset)!=napi_ok||
     type!=napi_float64_array||(!data&&count)||count>16777216){
    napi_throw_type_error(env,nullptr,"Expected bounded Float64Array");return nullptr;
  }
  napi_create_double(env,${record.symbol}(static_cast<const double*>(data),count),&result);
  return result;
}` : `
static napi_value invoke_${index}(napi_env env, napi_callback_info info) {
  size_t argc = ${record.parameters.length + 1}; napi_value args[${record.parameters.length + 1}];
  if(napi_get_cb_info(env,info,&argc,args,nullptr,nullptr)!=napi_ok || argc!=${record.parameters.length}) { napi_throw_type_error(env,nullptr,"Wrong native contract arity"); return nullptr; }
  double values[${Math.max(1, record.parameters.length)}];
  for(size_t i=0;i<argc;i++) if(napi_get_value_double(env,args[i],&values[i])!=napi_ok) { napi_throw_type_error(env,nullptr,"Native contract requires numbers"); return nullptr; }
  napi_value output;
  ${record.result==="xyz"?`double xyz[3]; ${record.symbol}(${record.parameters.map((_,i)=>"values["+i+"]").concat("xyz").join(",")});
  napi_create_object(env,&output);
  for(int i=0;i<3;i++){napi_value item; napi_create_double(env,xyz[i],&item); napi_set_named_property(env,output,i==0?"x":i==1?"y":"z",item);}`:
  `double value = ${record.symbol}(${record.parameters.map((_, i) => `values[${i}]`).join(",")});
  ${record.errors==='checked-scalar-v1'?'if(throw_native_exception(env))return nullptr;':''}
  napi_create_double(env,value,&output);`}
  return output;
}`,
    )
    .join("\n");
  const registrations = exports
    .map(
      (record, index) =>
        `{ napi_value fn; napi_create_function(env,${JSON.stringify(record.symbol)},NAPI_AUTO_LENGTH,invoke_${index},nullptr,&fn); napi_set_named_property(env,exports,${JSON.stringify(record.symbol)},fn); }`,
    )
    .join("\n");
  return `#include <node_api.h>\n${exceptionBridge}\n${declarations}\n${callbacks}\nNAPI_MODULE_INIT() { ${registrations} return exports; }\n`;
}

export function moduleFacade(modulePath, exports, addonRelative, original) {
  const selected = exports.filter((record) => record.modulePath === modulePath);
  if(original!==undefined){
    // Retain module scope, local calls, export bindings and all non-native bodies.
    const names=["__nexusRequire","__nexusBinding"];
    while(names.some(name=>original.includes(name)))names.forEach((n,i)=>names[i]=n+"_");
    const [load,api]=names;
    const prefix="import {createRequire as "+load+"} from 'node:module';\nconst "+api+"="+load+"(import.meta.url)("+JSON.stringify(addonRelative)+");\n";
    return prefix+bindCalculations(original,selected,api);
  }
  const header = `import { createRequire } from 'node:module';\nconst native = createRequire(import.meta.url)(${JSON.stringify(addonRelative)});\nexport const nexusBuildMode = 'native';\n`;
  return (
    header +
    selected
      .map(
        (record) =>
          `export function ${record.name}(${record.parameters.map((_, i) => `arg${i}`).join(",")}) { return native[${JSON.stringify(record.symbol)}](...arguments); }`,
      )
      .join("\n") +
    "\n"
  );
}
