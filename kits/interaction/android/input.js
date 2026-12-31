export const globals={PointerEvent:'event',KeyboardEvent:'event'};
export function install(N){
  N.capture=new Map();
  const touch=new Map();
  function at(x,y){
    for(let i=N.hits.length-1;i>=0;i--){
      const el=N.hits[i],b=el.bounds;
      if(x>=b.x&&x<=b.x+b.width&&y>=b.y&&y<=b.y+b.height)return el;
    }
    return N.modal??N.ui.querySelector('canvas[id]')??N.ui.querySelector('canvas')??N.ui.body;
  }
  // A conventional canvas receives normal pointer and keyboard events. Left
  // stick moves, right stick steers the cursor, and the trigger presses it.
  const buttons=new Set();
  let previous=0,pressed=false;
  function key(code,down){
    if(buttons.has(code)===down)return;
    if(down)buttons.add(code);else buttons.delete(code);
    globalThis.nxSignal(down?'keydown':'keyup',0,0,0,code);
  }
  globalThis.nxControllers=(lx,ly,rx,ry,trigger,a,b,x,y,tracked)=>{
    const now=nxNow(),scale=Math.min(50,Math.max(0,now-previous))*N.width/1150;
    previous=now;
    key(29,lx<-.35);key(32,lx>.35);key(47,ly<-.35);key(51,ly>.35);
    key(62,a>.5);key(111,b>.5);key(33,x>.5);key(66,y>.5);
    const pt=N.cursor??={x:N.width/2,y:N.height/2};
    if(Math.abs(rx)>.12)pt.x=Math.max(0,Math.min(N.width-1,pt.x+rx*scale));
    if(Math.abs(ry)>.12)pt.y=Math.max(0,Math.min(N.height-1,pt.y-ry*scale));
    const down=trigger>.5&&!!tracked;
    if(down||pressed)globalThis.nxSignal(!tracked?'pointercancel':!pressed?'pointerdown':down?'pointermove':'pointerup',8001,pt.x,pt.y,0);
    pressed=down;
  };

  globalThis.nxSignal=(type,id,x,y,k)=>{
    if(type==='resize'){N.width=N.app.innerWidth=x;N.height=N.app.innerHeight=y;N.emit(new N.event(type));return}
    if(type==='pause'||type==='resume'){
      N.ui.hidden=type==='pause';N.ui.visibilityState=N.ui.hidden?'hidden':'visible';
      if(N.ui.hidden){touch.clear();N.capture.clear();N.emit(new N.event('blur'));N.emit(new N.event('pagehide'))}
      N.ui.dispatchEvent(new N.event('visibilitychange'));return;
    }
    if(k){
      const code=k>=29&&k<=54?'Key'+String.fromCharCode(k+36):({19:'ArrowUp',20:'ArrowDown',21:'ArrowLeft',22:'ArrowRight',62:'Space',66:'Enter',59:'ShiftLeft',111:'Escape'})[k];
      N.emit(new N.event(type,{code,key:code?.replace('Key','')}));return;
    }
    const start=type==='pointerdown';
    if(start)touch.set(id,{x,y,el:at(x,y),scroll:N.scroll?.scrollTop??0});
    const first=touch.get(id);if(!first)return;
    const el=N.capture.get(id)??first.el;
    const data={bubbles:true,clientX:x,clientY:y,pointerId:id,pointerType:'touch',button:0,buttons:type==='pointerup'?0:1};
    el.dispatchEvent(new N.event(type,data));
    if(type==='pointermove'&&N.scroll)N.scroll.scrollTop=Math.min(N.scrollLimit,Math.max(0,first.scroll+(first.y-y)/N.scale));
    if(type==='pointerup'||type==='pointercancel'){
      N.capture.delete(id);touch.delete(id);
      if(type==='pointerup'&&Math.hypot(x-first.x,y-first.y)<22&&el===at(x,y)&&!el.disabled){
        if(el.tag==='input'&&el.type==='range'){
          const t=(x-el.bounds.x)/el.bounds.width;el.value=String(Number(el.min)+(Number(el.max)-Number(el.min))*t);
          el.dispatchEvent(new N.event('input',data));
        }
        el.dispatchEvent(new N.event('click',data));
      }
    }
  };
}

export const compiledInput={
  globals,
  source:`
    if(N.ui)(${install.toString()})(N);
    export function event(type,pointerId,x,y,keyCode){
      if(N.ui)return globalThis.nxSignal(type,pointerId,x,y,keyCode);
      if(type==='resize'){N.width=x;N.height=y}
      N.emit(new N.event(type,{pointerId,x,y,clientX:x,clientY:y,keyCode}))
    }
    export function controllers(lx,ly,rx,ry,trigger,a,b,x,y,tracked){
      if(N.ui)return globalThis.nxControllers(lx,ly,rx,ry,trigger,a,b,x,y,tracked);
      N.emit(new N.event('controllers',{lx,ly,rx,ry,trigger,a,b,x,y,tracked}));
    }
  `
};
