export const globals={AudioContext:'audio'};
export function install(N){
  let next=0;
  function parameter(value,op){
    const points=[];
    return {value,points,setValueAtTime(x,t){points.push([x,t]);this.value=x;return this},
      exponentialRampToValueAtTime(x,t){return this.setValueAtTime(x,t)},
      linearRampToValueAtTime(x,t){return this.setValueAtTime(x,t)},
      setTargetAtTime(x){this.value=x;if(this.id)N.audioPorts[op](this.id,x);return this}};
  }
  function node(ctx,kind){
    const source=kind==='osc'||kind==='buffer';
    const part={kind,type:'sine',frequency:parameter(kind==='osc'?440:0,'pitch'),gain:parameter(1,'level'),Q:parameter(1,'res'),
      connect(next){this.next=next;return next},disconnect(){if(this.id)N.audioPorts.stop(this.id,0)}};
    if(source)Object.assign(part,{
      start(time=ctx.currentTime,offset=0){
        this.id=++next;
        let tone=this,vol=this;
        const visited=new Set();
        for(let p=this.next;p&&p!==ctx.destination;p=p.next){
          if(visited.has(p))throw Error('Cyclic audio graph');visited.add(p);
          if(p.kind==='gain')vol=p;else if(p.kind==='filter')tone=p;
        }
        const gain=vol.gain,points=gain.points;
        const peak=points.reduce((best,p)=>p[0]>best[0]?p:best,[0,time]);
        gain.id=tone.frequency.id=tone.Q.id=this.id;
        N.audioPorts.start(this.id,this.type==='triangle'?1:0,gain.value,tone.frequency.points[0]?.[0]??tone.frequency.value,tone.Q.value,
          time-ctx.currentTime,peak[0],peak[1]-time,(points.at(-1)?.[1]??time)-peak[1],this.buffer?.getChannelData(0)??null,offset);
      },stop(time=0){N.audioPorts.stop(this.id,time-ctx.currentTime)}});
    return part;
  }
  N.audio=class{
    constructor(){this.sampleRate=48000;this.destination={};this.state='suspended'}
    get currentTime(){return nxNow()/1000}
    async resume(){N.audioPorts.open();this.state='running'}
    async close(){this.state='closed'}
    createBuffer(n,size){if(n!==1)throw Error('Only mono PCM is supported');const data=new Float32Array(size);return {getChannelData:()=>data}}
    createGain(){return node(this,'gain')}
    createBiquadFilter(){return node(this,'filter')}
    createOscillator(){return node(this,'osc')}
    createBufferSource(){return node(this,'buffer')}
  };
}

export const compiledAudio={
  globals,
  functions:{
    nxAudioOpen:`extern "C"{fn nx_audio_open()->i32;}
      if unsafe{nx_audio_open()}==0{return Err(Value::string("Audio device unavailable"))}
      Ok(Value::Undefined)`,
    nxAudioStart:`extern "C"{fn nx_audio_start(params:*const f32,data:*const u8,count:usize,offset:f32);}
      let params=android_vector::<9>(heap,args)?.map(|n|if n.is_finite(){n as f32}else{0.});
      let offset=to_number(heap,argument(args,10))? as f32;
      let offset=if offset.is_finite(){offset}else{0.};
      if matches!(argument(args,9),Value::Null|Value::Undefined){
        unsafe{nx_audio_start(params.as_ptr(),std::ptr::null(),0,offset)}
      }else{
        let payload=view_payload(heap,argument(args,9),true)?;
        let view=payload.as_any().downcast_ref::<ViewPayload>().ok_or_else(||Value::string("PCM samples"))?;
        if view.kind!=ViewKind::F32{return Err(Value::string("Expected floating point PCM"))}
        let bytes=view.bytes.borrow();
        unsafe{nx_audio_start(params.as_ptr(),bytes[view.offset..].as_ptr(),view.length,offset)}
      }
      Ok(Value::Undefined)`,
    ...Object.fromEntries(['Stop','Level','Pitch','Res'].map((kind,i)=>['nxAudio'+kind,
      `extern "C"{fn nx_audio_adjust(op:i32,id:i32,value:f32);}
       let [id,v]=android_vector(heap,args)?;
       unsafe{nx_audio_adjust(${i},id as i32,if v.is_finite(){v as f32}else{0.})}
       Ok(Value::Undefined)`]))
  },
  source:`if(N.main){
    N.audioPorts={open:nxAudioOpen,start:nxAudioStart,stop:nxAudioStop,level:nxAudioLevel,pitch:nxAudioPitch,res:nxAudioRes};
    (${install.toString()})(N);
  }`
};
