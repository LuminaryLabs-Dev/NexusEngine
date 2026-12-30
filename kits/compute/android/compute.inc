// ECMAScript number conversions. Do bit operations unsigned, including imul.
static uint32_t nxU32(double d){
  if(d>=0&&d<=4294967295.)return uint32_t(d);
  if(d<0&&d>=-2147483648.)return uint32_t(int32_t(d));
  if(!isfinite(d))return 0;
  return uint32_t(int64_t(fmod(trunc(d),4294967296.0)));
}
static double nxSigned(uint32_t i){return double(int32_t(i));}
static double nxMin(double a,double b){
  if(isnan(a)||isnan(b))return NAN;
  if(a==0&&b==0)return signbit(a)||signbit(b)?-0.0:0.0;
  return a<b?a:b;
}
static double nxMax(double a,double b){
  if(isnan(a)||isnan(b))return NAN;
  if(a==0&&b==0)return signbit(a)&&signbit(b)?-0.0:0.0;
  return a>b?a:b;
}
// Bounds or type misses return undefined, so the authored body can run.
// No mapped input is changed until all iterations have succeeded.
struct NxBuffer {
  vector<uint8_t> bytes;
  vector<float> working;
  uint8_t* destination=nullptr;
  double first=0,extent=0;
  bool valid=true;
  bool allocate(double count){
    if(!(count>=0&&count<=32*1024*1024&&trunc(count)==count))return false;
    bytes.resize(size_t(count));return true;
  }
  bool attach(JSContext*c,JSValueConst value,double begin=0,double end=INFINITY){
    if(JS_GetTypedArrayType(value)!=JS_TYPED_ARRAY_FLOAT32)return false;
    const auto length=JS_NewAtom(c,"length");
    int overrideLength=JS_GetOwnProperty(c,nullptr,value,length);JS_FreeAtom(c,length);
    if(overrideLength!=0)return false;
    size_t offset=0,n=0,element=0,cap=0;
    JSValue buffer=JS_GetTypedArrayBuffer(c,value,&offset,&n,&element);
    if(JS_IsException(buffer)){JS_FreeValue(c,JS_GetException(c));return false;}
    uint8_t* ptr=JS_GetArrayBuffer(c,&cap,buffer);
    const bool writable=JS_IsImmutableArrayBuffer(buffer)==0;
    JS_FreeValue(c,buffer);
    if(!ptr){if(JS_HasException(c))JS_FreeValue(c,JS_GetException(c));return false;}
    if(!writable||element!=sizeof(float)||n%element||n>32*1024*1024||offset>cap||n>cap-offset)return false;
    extent=double(n/element);
    if(end==INFINITY)end=extent;
    if(!(begin>=0&&begin<=end&&end<=extent&&begin==trunc(begin)&&end==trunc(end)))return false;
    first=begin;destination=ptr+offset+size_t(begin)*element;
    working.resize(size_t(end-begin));
    if(!working.empty())memcpy(working.data(),destination,working.size()*element);
    return true;
  }
  double length() const {return destination?extent:double(bytes.size());}
  bool check(double i){
    valid=valid&&i>=0&&i<double(destination?working.size():bytes.size())&&i==trunc(i);
    return valid;
  }
  double read(double i){
    i-=first;
    if(!check(i))return NAN;
    return destination?double(working[size_t(i)]):double(bytes[size_t(i)]);
  }
  void write(double i,double value){
    i-=first;
    if(!check(i))return;
    if(destination)working[size_t(i)]=float(value);
    else bytes[size_t(i)]=uint8_t(nxU32(value));
  }
  void commit(){if(!working.empty())memcpy(destination,working.data(),working.size()*sizeof(float));}
  JSValue result(JSContext*c) const {return JS_NewUint8ArrayCopy(c,bytes.data(),bytes.size());}
};
static bool nxNumber(JSContext*c,JSValueConst v,double& out){
  return JS_IsNumber(v)&&JS_ToFloat64(c,&out,v)==0;
}
static bool nxField(JSContext*c,JSValueConst v,const char* key,double& out){
  // Only ordinary records with data properties. Never invoke getters, proxies or coercions.
  auto plain=JS_NewObject(c);
  if(JS_IsException(plain))return false;
  const bool record=JS_GetClassID(plain)==JS_GetClassID(v);
  JS_FreeValue(c,plain);
  if(!record)return false;
  auto atom=JS_NewAtom(c,key);
  JSPropertyDescriptor descriptor{};
  int found=JS_GetOwnProperty(c,&descriptor,v,atom);
  JS_FreeAtom(c,atom);
  if(found!=1)return false;
  bool ok=nxNumber(c,descriptor.value,out);
  JS_FreeValue(c,descriptor.value);JS_FreeValue(c,descriptor.getter);JS_FreeValue(c,descriptor.setter);
  return ok;
}
static bool nxTruth(double x){return x!=0&&!isnan(x);}


static bool nxOutput(JSContext*c,JSValue record,const char* key,JSValue data){
  return !JS_IsException(data)&&JS_DefinePropertyValueStr(c,record,key,data,JS_PROP_C_W_E)>=0;
}
static JSValue scalar(JSContext*c,JSValueConst,int argc,JSValueConst*argv){
  int32_t code;
  if(argc<2||argc>25||!JS_IsNumber(argv[0])||JS_ToInt32(c,&code,argv[0])<0)return JS_ThrowTypeError(c,"Invalid kernel");
  switch(code){
#include "numeric.inc"
  }
  return JS_ThrowTypeError(c,"Invalid kernel signature");
}

// Native message queues serialize typed data using the same structured-clone
// representation as the interpreter. Each machine drains messages in send order.
struct Queue {
  struct Packet {
    vector<uint8_t> bytes;
    vector<unique_ptr<vector<uint8_t>>> storage;
    JSValue read(JSContext*c){
      if(bytes.empty())return JS_UNDEFINED;
      JSValue value=JS_ReadObject(c,bytes.data(),bytes.size(),JS_READ_OBJ_REFERENCE);
      if(JS_IsException(value))return value;
      auto envelope=JS_NewArray(c),buffers=JS_NewArray(c);
      for(size_t i=0;i<storage.size();i++){
        auto* owned=storage[i].release();
        auto v=JS_NewArrayBuffer(c,owned->data(),owned->size(),
          [](JSRuntime*,void* opaque,void*){delete static_cast<vector<uint8_t>*>(opaque);},owned,false);
        if(JS_IsException(v)){
          JS_FreeValue(c,buffers);JS_FreeValue(c,value);JS_FreeValue(c,envelope);
          return JS_EXCEPTION;
        }
        JS_SetPropertyUint32(c,buffers,i,v);
      }
      JS_SetPropertyUint32(c,envelope,0,value);JS_SetPropertyUint32(c,envelope,1,buffers);
      return envelope;
    }
  };
  Player* player;
  mutex lock;
  condition_variable wake;
  atomic<bool> stop{false};
  deque<Packet> in,out;
  thread worker;
  bool failed=false;
  void cancel(){stop=true;wake.notify_one();}
  ~Queue(){cancel();if(worker.joinable())worker.join();}
  Queue(Player*root,string name):player(root){
    worker=thread([this,name](){
      Machine m{player,this};
      if(!m.init(name)){lock_guard g(lock);failed=true;return;}
      while(!stop){
        Packet msg;
        {
          unique_lock g(lock);
          wake.wait(g,[this](){return stop||!in.empty();});if(stop)return;
          msg=std::move(in.front());in.pop_front();
        }
        JSContext*c=m.context;
        JSValue value=msg.read(c);
        bool ok=checked(c,JS_IsException(value)?value:invoke(c,"nxReceive",1,&value));JS_FreeValue(c,value);
        if(!ok){lock_guard g(lock);failed=true;return;}
        jobs(c);
      }
    });
  }
  void deliver(JSContext*c,int index){
    deque<Packet> messages;bool fault;
    {lock_guard g(lock);out.swap(messages);fault=failed;failed=false;}
    if(fault)messages.emplace_back();
    for(auto&msg:messages){
      JSValue a[]={JS_NewInt32(c,index),msg.read(c)};
      if(!JS_IsException(a[1]))checked(c,invoke(c,"nxResult",2,a));else checked(c,JS_EXCEPTION);
      JS_FreeValue(c,a[1]);JS_FreeValue(c,a[0]);
    }
  }
};
static JSValue launchWorker(JSContext*c,JSValueConst,int argc,JSValueConst*a){
  auto p=machine(c)->root;
  if(!argc||p->workers.size()>=32)return JS_ThrowRangeError(c,"Worker limit");
  const string name=stringOf(c,a[0]);
  if(name.size()<3||name.substr(name.size()-3)!=".js")return JS_ThrowTypeError(c,"Worker entry must be a local module");
  auto id=p->workers.size();
  p->workers.push_back(make_unique<Queue>(p,name));return JS_NewInt32(c,id);
}
static JSValue sendMessage(JSContext*c,JSValueConst,int argc,JSValueConst*a){
  auto m=machine(c);Queue*q=m->queue;
  int id=0;
  if(!argc)return JS_ThrowTypeError(c,"Expected worker");
  if(!q){
    if(JS_ToInt32(c,&id,a[0])<0 || id<0 || (size_t)id>=m->root->workers.size())return JS_ThrowRangeError(c,"Unknown worker");
    q=m->root->workers[id].get();
    if(argc==1){q->cancel();return JS_UNDEFINED;}
  }
  if(q->stop||argc<2)return JS_UNDEFINED;
  Queue::Packet packet;
  size_t total=0;
  for(int i=2;i<argc;i++){
    size_t len=0;auto data=JS_GetArrayBuffer(c,&len,a[i]);
    if(!data)return JS_ThrowTypeError(c,"Detached worker buffer");
    if(len>(64u<<20)-total)return JS_ThrowRangeError(c,"Worker transfer too large");
    total+=len;
    packet.storage.emplace_back(make_unique<vector<uint8_t>>(data,data+len));
  }
  size_t size;auto bytes=JS_WriteObject(c,&size,a[1],JS_WRITE_OBJ_REFERENCE);
  if(!bytes)return JS_EXCEPTION;
  {
    lock_guard g(q->lock);auto& dst=m->queue?q->out:q->in;
    if(dst.size()>=128||size>(64u<<20)-total){js_free(c,bytes);return JS_ThrowRangeError(c,"Worker queue exceeded");}
    packet.bytes.assign(bytes,bytes+size);
    dst.push_back(std::move(packet));
    for(int i=2;i<argc;i++)JS_DetachArrayBuffer(c,a[i]);
  }
  js_free(c,bytes);q->wake.notify_one();return JS_UNDEFINED;
}
