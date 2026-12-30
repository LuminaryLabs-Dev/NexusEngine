export const globals={AudioContext:'audio'};
export function install(N){
  let next=0;
  function parameter(value,op){
    const points=[];
    return {value,points,setValueAtTime(x,t){points.push([x,t]);this.value=x;return this},
      exponentialRampToValueAtTime(x,t){return this.setValueAtTime(x,t)},
      linearRampToValueAtTime(x,t){return this.setValueAtTime(x,t)},
      setTargetAtTime(x){this.value=x;if(this.id)nxAudio(op,this.id,x);return this}};
  }
  function node(ctx,kind){
    const source=kind==='osc'||kind==='buffer';
    const part={kind,type:'sine',frequency:parameter(kind==='osc'?440:0,'pitch'),gain:parameter(1,'level'),Q:parameter(1,'res'),
      connect(next){this.next=next;return next},disconnect(){if(this.id)nxAudio('stop',this.id,0)}};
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
        nxAudio('start',this.id,this.type==='triangle'?1:0,gain.value,tone.frequency.points[0]?.[0]??tone.frequency.value,tone.Q.value,
          time-ctx.currentTime,peak[0],peak[1]-time,(points.at(-1)?.[1]??time)-peak[1],this.buffer?.getChannelData(0)??null,offset);
      },stop(time=0){nxAudio('stop',this.id,time-ctx.currentTime)}});
    return part;
  }
  N.audio=class{
    sampleRate=48000;destination={};state='suspended';
    get currentTime(){return nxNow()/1000}
    async resume(){nxAudio('open',0);this.state='running'}
    async close(){this.state='closed'}
    createBuffer(n,size){if(n!==1)throw Error('Only mono PCM is supported');const data=new Float32Array(size);return {getChannelData:()=>data}}
    createGain(){return node(this,'gain')}
    createBiquadFilter(){return node(this,'filter')}
    createOscillator(){return node(this,'osc')}
    createBufferSource(){return node(this,'buffer')}
  };
}
