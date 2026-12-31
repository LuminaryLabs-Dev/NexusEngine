// Physical coordinates are shared with the input kit. Position docked surface
// children independently, then lay out flex rows, grids and scrollable dialogs.
export const globals={};
export function install(N){
  const css=N.computed;
  const color=(s,f)=>s?.match(/#[\da-fA-F]{3,8}\b/)?.[0]??f;
  const show=n=>!n.hidden&&css(n).display!=='none'&&css(n).visibility!=='hidden';
  const text=n=>n.textContent.replace(/\s+/g,' ').trim();
  let last='',W,H,scale;
  const length=(s,alt=0)=>{
    if(!s||s==='auto')return alt;
    if(s.includes('var(')||s.includes('clamp('))return 15;
    const m=s.match(/(-?[\d.]+)(d?vw|d?vh|px|%)/);
    return m?Number(m[1])*(m[2].endsWith('vw')?W/100:m[2].endsWith('vh')?H/100:m[2]==='%'?W/100:1):alt;
  };
  function rect(n,x,y,w,h,hit=false){
    n.bounds={x:x*scale,y:y*scale,width:w*scale,height:h*scale};
    if(hit)N.hits.push(n);
  }
  const styleText=(s,k,def)=>color(s[k],def);
  let cmds;
  function cmd(kind,x,y,w,h,fill='#ffffff',size=0,str='',bold=false){
    cmds.push([kind,x*scale,y*scale,w*scale,h*scale,fill,size*scale,str,bold]);
  }
  function panel(n,x,y,w,h,hit=true){
    const s=css(n);
    rect(n,x,y,w,h,hit);
    const curve=s['border-radius']?.includes('%')?Math.min(w,h)/2:length(s['border-radius'],8);
    const bg=color(s.background??s['background-color'],n.tag==='button'?'#10332eef':'#102e2add');
    cmd('box',x,y,w,h,bg,curve);
    const labels=n.children.filter(el=>show(el)&&text(el));
    const rows=labels.length>0&&labels.length<4&&!n.text.trim()?labels:[n];
    rows.forEach((l,i)=>{
      const style=css(l),small=l.tag==='small';
      const size=small?12:l.tag==='strong'?18:15;
      const str=text(l),left=n.tag==='button'&&rows.length===1?Math.max(8,(w-str.length*size*.53)/2):11;
      const tint=small?'#f9cb82':styleText(style,'color',styleText(s,'color','#fffae9'));
      cmd('text',x+left,y+3+i*(h-6)/rows.length,w-left-8,(h-6)/rows.length,tint,size,str,true);
    });
  }
  const preferred=n=>{
    const labels=n.children.filter(show).map(text);
    const length=labels.length&&!n.text.trim()?Math.max(...labels.map(l=>l.length)):text(n).length;
    return Math.min(W*.44,Math.max(64,length*8.4+26));
  };
  function row(n,x,y,w,h){
    const children=n.children.filter(show);
    if(!children.length)return;
    const gap=5;
    const widths=children.map(preferred),total=widths.reduce((a,b)=>a+b,0);
    const factor=Math.min(1,(w-gap*(children.length-1))/total);
    if(css(n)['justify-content']==='flex-end'||n.tag==='nav')x+=Math.max(0,w-total-gap*(children.length-1));
    children.forEach((child,i)=>{
      const cw=widths[i]*factor;panel(child,x,y,cw,h);x+=cw+gap;
    });
  }
  function grid(n,x,y,w,h){
    const children=n.children.filter(show);
    const cols=(css(n)['grid-template-columns']??'').split(/\s+/).length;
    if(cols<=1){
      panel(n,x,y,w,h);
      for(const item of children){
        const iw=length(css(item).width,32),ih=length(css(item).height,32);
        const [dx,dy]=item.style.transform?.match(/[-\d.]+/g)?.map(Number)??[0,0];
        cmd('box',x+(w-iw)/2+dx/scale,y+(h-ih)/2+dy/scale,iw,ih,color(css(item).background,'#ffeab6'),iw/2);
      }
    }else{
      const cw=w/cols,ch=h/Math.ceil(children.length/cols);
      children.forEach((el,i)=>panel(el,x+(i%cols)*cw,y+Math.floor(i/cols)*ch,cw-4,ch-4));
    }
  }
  function dock(n){
    if(!show(n)||n.tag==='canvas'||n.tag==='dialog')return;
    const s=css(n),children=n.children.filter(show);
    if(n.tag==='main'||s.position!=='absolute'&&s.position!=='fixed'||s.inset==='0'&&s.display!=='flex'){
      if(n.tag==='button'){panel(n,16,16,preferred(n),46);return}
      children.forEach(dock);return;
    }
    if(s.inset==='0'&&s['flex-direction']==='column'){
      const rows=children.filter(el=>text(el));
      const start=H-50-rows.length*29;
      cmd('box',0,start-14,W,H-start+14,'#0b211dbb');
      rows.forEach((el,i)=>cmd('text',W*.06,start+i*29,W*.88,29,el.tag==='small'?'#ffda84':'#ffffff',el.tag==='strong'?23:14,text(el),true));
      return;
    }
    if(s.display==='flex'&&s['justify-content']==='space-between'&&children.length>=2){
      const left=children[0],right=children.at(-1),pad=length(s.left,14);
      const h=length(css(left).height,54),y=s.bottom&&s.bottom!=='auto'?H-h-length(s.bottom,14):length(s.top,14);
      let lw=Math.min(W*.38,length(css(left).width,Math.max(160,preferred(left))));
      if(css(left).display==='grid')grid(left,pad,y,lw,h);
      else panel(left,pad,y,lw,h);
      if(css(right).display==='grid'){const rw=Math.min(178,W*.32);grid(right,W-pad-rw,y,rw,h+4)}
      else row(right,pad+lw+10,y,W-2*pad-lw-10,46);
      return;
    }
    if(s.inset==='0'||n.tag==='body'||!text(n)){children.forEach(dock);return}
    if(s.display==='grid'||s.display==='flex'&&children.length>1){row(n,14,14,W-28,44);return}
    const w=Math.min(s.left==='50%'?W*.41:W*.86,Math.max(84,preferred(n))),h=n.tag==='button'?44:40;
    const x=s.left==='50%'?(W-w)/2:s.right&&!s.left?W-w-length(s.right,12):length(s.left,12);
    const y=s.top&&s.top!=='auto'?length(s.top,70):H-length(s.bottom,14)-h;
    panel(n,x,y,w,h,n.tag==='button'||n.tag==='a');
  }
  function dialog(n){
    const w=Math.min(W*.94,length(css(n).width,620)),h=H*.91,x=(W-w)/2,y=(H-h)/2;
    cmd('box',0,0,W,H,'#001411b0');cmd('box',x,y,w,h,'#10332ffa',14);
    const header=n.querySelector('header');
    cmd('text',x+20,y,w-130,60,'#ffdf9a',21,text(header?.querySelector('h2')??header??n),true);
    const exit=header?.querySelector('button');
    if(exit)panel(exit,x+w-96,y+9,80,42);
    const section=n.querySelector('section')??n;
    N.scroll=section;
    const top=y+64,end=y+h-10;
    cmd('clip',x,top,w,end-top);
    let cy=top-section.scrollTop;
    function paragraph(s,size=15){
      let line='';
      for(const word of (s+' ').split(/\s+/)){
        if(!word||line.length+word.length>Math.floor((w-48)/(size*.54))){
          if(line)cmd('text',x+20,cy,w-40,21,'#fff6df',size,line);
          cy+=21;line='';
        }
        line+=(line?' ':'')+word;
      }
      cy+=7;
    }
    function item(el){
      if(!show(el)||el.tag==='header')return;
      if(['button','a','input','select'].includes(el.tag)){
        const label=el.tag==='input'?(el.name||el.type)+'  '+el.value:text(el);
        if(cy>=top-5&&cy+20<end){
          panel(el,x+16,cy,w-32,40,!el.disabled);
          if(el.tag==='input')cmd('text',x+30,cy,w-54,40,'#ffffff',15,label);
        }
        cy+=46;return;
      }
      if(el.children.some(k=>['a','button','input','select','div','p','article','li','section'].includes(k.tag)||k.querySelector('button,input,select'))){
        if(el.text.trim())paragraph(el.text.trim());
        el.children.forEach(item);
      }else if(text(el))paragraph(el.children.length&&!el.text.trim()?
        el.children.filter(show).map(text).join(' · '):text(el),el.tag.startsWith('h')?18:15);
    }
    section.children.forEach(item);
    N.scrollLimit=Math.max(0,cy+section.scrollTop-end);
    cmd('restore',0,0,0,0);
  }
  N.present=()=>{
    scale=Math.min(2.5,Math.max(1,Math.min(N.width/780,N.height/360)));
    W=N.width/scale;H=N.height/scale;
    N.scale=scale;cmds=[];N.hits=[];N.scroll=null;
    if(N.modal)dialog(N.modal);else dock(N.ui.body);
    if(N.cursor){
      cmd('box',N.cursor.x/scale-6,N.cursor.y/scale-6,12,12,'#122022',6);
      cmd('box',N.cursor.x/scale-4,N.cursor.y/scale-4,8,8,'#ffffff',4);
    }
    const data=JSON.stringify(cmds);
    if(last!==data){N.presentPanels(data);last=data}
  };
}

export const compiledLayout={source:`if(N.ui)(${install.toString()})(N);`};
