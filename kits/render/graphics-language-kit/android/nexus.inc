// Share the graphics kit's checked ABI and renderer with desktop. No addresses
// leave this call. Resource IDs cross the JS boundary as 64-bit integers.
#include "runtime/bridge.cpp"
static JSValue nexusGraphics(JSContext*c,JSValueConst,int n,JSValueConst*a){
  try{
    if(!n||!JS_IsString(a[0]))throw invalid_argument("Missing graphics method");
    const string op=stringOf(c,a[0]);
    auto arg=[&](int i){if(i>=n)throw invalid_argument("Missing graphics input");return a[i];};
    auto integer=[&](int i,uint64_t limit=9007199254740991ULL)->uint64_t{
      double v;
      if(!JS_IsNumber(arg(i))||JS_ToFloat64(c,&v,a[i])||!isfinite(v)||floor(v)!=v||v<0||v>double(limit))
        throw invalid_argument("Expected nonnegative integer");
      return static_cast<uint64_t>(v);
    };
    auto id=[&](int i)->nx_handle{
      uint64_t value;
      if(!JS_IsBigInt(arg(i))||JS_ToBigUint64(c,&value,a[i]))throw invalid_argument("Expected handle");
      return value;
    };
    auto data=[&](int i,int kind,size_t minimum,size_t*len=nullptr)->void*{
      if(JS_GetTypedArrayType(arg(i))!=kind)throw invalid_argument("Incorrect graphics buffer type");
      View v(c,a[i]);
      if(v.size<minimum||(v.size&&!v.data))throw invalid_argument("Short graphics buffer");
      if(len)*len=v.size;
      return v.data;
    };
    auto floats=[&](int i,size_t count){return static_cast<double*>(data(i,JS_TYPED_ARRAY_FLOAT64,count*sizeof(double)));};
    auto handle=[&](nx_handle h){return h?JS_NewBigUint64(c,h):JS_ThrowInternalError(c,"%s",ng_last_error());};
    auto ok=[&](int result){return result?JS_TRUE:JS_ThrowInternalError(c,"%s",ng_last_error());};
    bridge_error.clear();
    if(op=="abi")return JS_NewInt32(c,nx_get_abi_version());
    if(op=="defaults"){
      int kind=integer(1,2);
      ng_defaults(kind,floats(2,kind==0?21:kind==1?45:9));return JS_TRUE;
    }
    if(op=="deviceCreate")return handle(nx_device_create());
    const auto d=id(1);
    if(op=="deviceDestroy")return ok(ng_device_destroy(d));
    if(op=="limits")return ok(nx_device_set_limits(d,integer(2),integer(3)));
    if(op=="shadowCacheLimit")return ok(nx_device_set_shadow_cache_limit(d,integer(2)));
    if(op=="sceneCreate")return handle(nx_scene_create(d));
    const auto s=id(2);
    if(op=="sceneDestroy")return ok(nx_scene_destroy(d,s));
    if(op=="sceneRevision")return JS_NewBigUint64(c,nx_scene_revision(d,s));
    if(op=="beginUpdate")return ok(nx_scene_begin(d,s,id(3)));
    if(op=="commitUpdate")return ok(nx_scene_commit(d,s));
    if(op=="abortUpdate")return ok(nx_scene_abort(d,s));
    if(op=="clearGeometry")return ok(nx_scene_clear_geometry(d,s));
    if(op=="view")return ok(ng_view(d,s,floats(3,45)));
    if(op=="light")return ok(ng_light(d,s,floats(3,9)));
    if(op=="statistics")return ok(ng_statistics(d,s,floats(3,17)));
    if(op=="background")return ok(nx_scene_set_background(d,s,integer(3,255),integer(4,255),integer(5,255),integer(6,255)));
    if(op=="mesh"){
      size_t vb,ib;
      auto v=static_cast<double*>(data(4,JS_TYPED_ARRAY_FLOAT64,0,&vb));
      auto indices=static_cast<uint32_t*>(data(5,JS_TYPED_ARRAY_UINT32,0,&ib));
      if(vb%(12*sizeof(double)))throw invalid_argument("Truncated mesh");
      return handle(ng_mesh(d,s,id(3),v,vb/(12*sizeof(double)),indices,ib/4));
    }
    if(op=="instance")return handle(ng_instance(d,s,id(3),id(4),id(5),floats(6,16),integer(7,UINT32_MAX),integer(8,1),integer(9,1)));
    if(op=="instanceOrder"){
      size_t bytes;
      auto ids=static_cast<nx_handle*>(data(3,JS_TYPED_ARRAY_BIG_UINT64,0,&bytes));
      return ok(nx_instance_order(d,s,ids,bytes/sizeof(nx_handle)));
    }
    if(op=="materialResource")return handle(ng_material_update(d,s,id(3),floats(4,21),id(5),id(6)));
    if(op=="textureResource"){
      const auto h=id(3),w=integer(4,8192),height=integer(5,8192);
      if(!w||!height)throw invalid_argument("Missing texture extent");
      auto bytes=static_cast<uint8_t*>(data(6,JS_TYPED_ARRAY_UINT8,w*height*4));
      if(!h)return handle(nx_texture_create(d,s,w,height,bytes,w*4,integer(7,2),integer(8,1)));
      return handle(nx_texture_update(d,s,h,w,height,bytes,w*4,integer(7,2),integer(8,1))?h:0);
    }
    if(op=="releaseMesh")return ok(nx_mesh_release(d,s,id(3)));
    if(op=="releaseMaterial")return ok(nx_material_release(d,s,id(3)));
    if(op=="releaseTexture")return ok(nx_texture_release(d,s,id(3)));
    if(op=="releaseInstance")return ok(nx_instance_release(d,s,id(3)));
    if(op=="draw"){
      auto count=integer(4,UINT32_MAX);
      return ok(ng_draw(d,s,floats(3,count*36),count,integer(5,UINT32_MAX),id(6),integer(7,1),integer(8,1)));
    }
    if(op=="renderInto"){
      auto w=integer(3,4096),h=integer(4,4096);
      if(!w||!h)throw invalid_argument("Missing frame extent");
      return ok(ng_render_into(d,s,w,h,integer(5,2),static_cast<uint8_t*>(data(6,JS_TYPED_ARRAY_UINT8C,w*h*4)),w*h*4));
    }
    throw invalid_argument("Unknown graphics method");
  }catch(const std::exception&e){return JS_ThrowTypeError(c,"%s",e.what());}
}
