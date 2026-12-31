// Translate HTML templates into UI nodes and compile supported CSS rules once.
// Android consumes drawing commands and hit rectangles, never a web document.
export const globals={document:'ui',HTMLElement:'element',HTMLCanvasElement:'element',getComputedStyle:'computed',MutationObserver:'observer'};
export function compile(html,css){
  const rules=[];
  function parse(source){
    const blocks=/([^{}]+)\{/g;
    let match;
    while((match=blocks.exec(source))){
      const name=match[1].trim(),start=blocks.lastIndex;
      let depth=1,i=start;
      for(;i<source.length&&depth;i++){
        if(source[i]==='{')depth++;if(source[i]==='}')depth--;
      }
      blocks.lastIndex=i;
      const body=source.slice(start,i-1);
      if(name.startsWith('@')){
        if(name.startsWith('@media')&&(/coarse|hover:\s*none/.test(name)||!/min-width|fine|hover:\s*hover/.test(name)))parse(body);
        continue;
      }
      const props={};
      for(const field of body.split(';')){
        const at=field.indexOf(':');if(at<1)continue;
        props[field.slice(0,at).trim()]=field.slice(at+1).replace(/!important/g,'').trim();
      }
      const names=name.replace(/:is\(([^)]+)\)/g,(_,items)=>':is('+items.replaceAll(',','|')+')');
      for(const sel of names.split(',')){
        if(/:hover|::|:focus|:active/.test(sel))continue;
        let selectors=[sel.trim()];
        for(let j=0;j<3;j++)selectors=selectors.flatMap(s=>{
          const list=s.match(/:is\(([^)]+)\)/);
          return list?list[1].split('|').map(v=>s.replace(list[0],v.trim())):[s];
        });
        for(const str of selectors){
          const parts=str.replace(/\s*>\s*/g,' > ').trim().split(/\s+/);
          rules.push([parts,props]);
        }
      }
    }
  }
  parse(css.replace(/\/\*[\s\S]*?\*\//g,''));
  const body=(html.match(/<body[^>]*>([\s\S]*?)<\/body>/i)?.[1]??html).replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'');
  return {body,rules};
}
export function install(N){
  const {body,rules}=JSON.parse(N.layout);
  const decode=s=>s.replace(/&(amp|gt|lt|quot|#39|nbsp);/g,(_,k)=>({amp:'&',gt:'>',lt:'<',quot:'"','#39':"'",nbsp:' '})[k]);
  const dataKey=k=>k.slice(5).replace(/-([a-z])/g,(_,c)=>c.toUpperCase());
  const voids=new Set(['input','meta','img','br','hr','link','source','wbr','path']);
  let dirty=true,serial=0;
  // Cache the selector, never its result. Class, attribute and ancestry changes
  // must be visible immediately without walking a stale query result.
  const matchers=new Map();
  function compileSelector(sel){
    if(sel==='*')return ()=>true;
    if(/^#[\w-]+$/.test(sel)){const id=sel.slice(1);return el=>el.id===id}
    if(/^\.[\w-]+$/.test(sel)){const k=sel.slice(1);return el=>el.classList.contains(k)}
    const nonempty=sel.includes(':not(:empty)');
    sel=sel.replace(/:not\(:empty\)/g,'');
    const excluded=Array.from(sel.matchAll(/:not\(([^)]+)\)/g),m=>compileSelector(m[1]));
    sel=sel.replace(/:not\([^)]+\)/g,'');
    const disabled=sel.includes(':disabled'),tag=sel.match(/^[a-z][\w-]*/i)?.[0].toLowerCase();
    const fields=Array.from(sel.matchAll(/([.#])([\w-]+)|\[([\w-]+)(\^?=)?["']?([^"'\]]*)["']?\]/g));
    return el=>{
      if(tag&&tag!==el.tag||nonempty&&!el.textContent||disabled&&!el.disabled)return false;
      for(const test of excluded)if(test(el))return false;
      for(const m of fields){
        if(m[1]==='#'&&el.id!==m[2])return false;
        if(m[1]==='.'&&!el.classList.contains(m[2]))return false;
        if(m[3]){
          const v=el.getAttribute(m[3]);
          if(v==null||m[4]==='='&&v!==m[5]||m[4]==='^='&&!v.startsWith(m[5]))return false;
        }
      }
      return true;
    };
  }
  function matches(el,sel){
    if(!el?.tag)return false;
    let test=matchers.get(sel);
    if(!test){
      if(matchers.size>=2048)matchers.clear();
      matchers.set(sel,test=compileSelector(sel));
    }
    return test(el);
  }
  function selector(el,parts){
    if(!matches(el,parts.at(-1)))return false;
    for(let i=parts.length-2;i>=0;i--){
      el=el.parentNode;
      if(parts[i]==='>'){if(!matches(el,parts[--i]))return false;}
      else {while(el&&!matches(el,parts[i]))el=el.parentNode;if(!el)return false;}
    }
    return true;
  }
  class Node {
    constructor(tag){
      this.tag=tag.toLowerCase();this.tagName=this.tag.toUpperCase();this.id='';this.className='';
      this.idNumber=++serial;this.attributes=Object.create(null);this.dataset=Object.create(null);this.children=[];
      this.parentNode=null;this.style={setProperty(k,v){this[k]=v}};this.relList={supports:k=>k==='modulepreload'};
      this.text='';this.value='';this.hidden=false;this.open=false;this.scrollTop=0;
      this.width=300;this.height=150;this.ownerDocument=N.ui;
      this.classList={contains:k=>this.className.split(/\s+/).includes(k),
        add:(...a)=>{for(const k of a)this.classList.toggle(k,true)},
        remove:(...a)=>{for(const k of a)this.classList.toggle(k,false)},
        toggle:(k,on=!this.classList.contains(k))=>{
          const keys=new Set(this.className.split(/\s+/).filter(Boolean));
          if(on)keys.add(k);else keys.delete(k);
          this.className=[...keys].join(' ');return on;
        }};
      N.target(this);
    }
    get parentElement(){return this.parentNode}
    get firstChild(){return this.children[0]??null}
    get childNodes(){return this.children}
    get clientWidth(){return this.bounds?.width??N.width}
    get clientHeight(){return this.bounds?.height??N.height}
    getContext(kind){return N.surface.prototype.getContext.call(this,kind)}
    getBoundingClientRect(){const b=this.bounds??{x:0,y:0,width:N.width,height:N.height};return {...b,left:b.x,top:b.y,right:b.x+b.width,bottom:b.y+b.height}}
    setPointerCapture(id){N.capture.set(id,this)}
    releasePointerCapture(id){N.capture.delete(id)}
    get textContent(){return this.text+this.children.map(n=>n.textContent).join(' ')}
    set textContent(s){this.text=String(s??'');this.children=[];dirty=true}
    set innerText(s){this.textContent=s}
    get innerText(){return this.textContent}
    get innerHTML(){return this._source??this.textContent}
    set innerHTML(template){
      this._source=String(template);this.textContent='';
      const stack=[this];
      for(const token of this._source.match(/<!--[\s\S]*?-->|<\/?[\w-]+(?:\s+[^>]*?)?\/?>|[^<]+/g)??[]){
        if(token.startsWith('<!--'))continue;
        if(token.startsWith('</')){if(stack.length>1)stack.pop();continue}
        const parent=stack.at(-1);
        if(!token.startsWith('<')){parent.text+=decode(token);continue}
        const [,tag]=token.match(/^<([\w-]+)/),child=new Node(tag);
        for(const m of token.slice(tag.length+1,-1).matchAll(/([:\w-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g))
          child.setAttribute(m[1],decode(m[2]??m[3]??m[4]??''));
        parent.append(child);
        if(!voids.has(child.tag)&&!token.endsWith('/>'))stack.push(child);
      }
    }
    setAttribute(k,v){
      v=String(v);this.attributes[k]=v;
      if(k==='class')this.className=v;
      else if(k.startsWith('data-'))this.dataset[dataKey(k)]=v;
      else if(['hidden','disabled','checked','open','selected'].includes(k))this[k]=true;
      else if(['id','name','value','type','min','max','step','href','role','src'].includes(k))this[k]=v;
      else if(k==='width'||k==='height')this[k]=Number(v);
      dirty=true;
    }
    getAttribute(k){return k.startsWith('data-')?this.dataset[dataKey(k)]:typeof this[k]==='boolean'?this[k]?'':null:this.attributes[k]??null}
    hasAttribute(k){return this.getAttribute(k)!=null}
    removeAttribute(k){delete this.attributes[k];if(typeof this[k]==='boolean')this[k]=false}
    append(...nodes){for(let node of nodes){
      if(typeof node==='string'){this.text+=node;continue}
      node.parentNode=this;this.children.push(node);
      if(node.tag==='link')N.enqueue(()=>node.dispatchEvent(new N.event('load')));
    }dirty=true}
    appendChild(n){this.append(n);return n}
    replaceChildren(...a){this.textContent='';this.append(...a)}
    before(n){const p=this.parentNode;n.parentNode=p;p.children.splice(p.children.indexOf(this),0,n)}
    remove(){if(this.parentNode?.children)this.parentNode.children=this.parentNode.children.filter(n=>n!==this);this.parentNode=null;dirty=true}
    contains(n){return n===this||this.children.some(k=>k.contains(n))}
    closest(q){for(let n=this;n?.tag;n=n.parentNode)if(matches(n,q))return n;return null}
    querySelectorAll(q){
      const parts=q.split(',').map(s=>s.trim().split(/\s+/));const found=[];
      function scan(n){for(const c of n.children){if(parts.some(p=>selector(c,p)))found.push(c);scan(c)}}
      scan(this);return found;
    }
    querySelector(q){
      if(!/^#[\w-]+$/.test(q))return this.querySelectorAll(q)[0]??null;
      const id=q.slice(1);
      function find(node){
        for(const child of node.children){
          if(child.id===id)return child;
          const match=find(child);if(match)return match;
        }
        return null;
      }
      return find(this);
    }
    getElementById(id){return this.querySelector('#'+id)}
    getElementsByTagName(tag){return this.querySelectorAll(tag)}
    showModal(){this.open=true;N.modal=this;dirty=true}
    close(){this.open=false;N.modal=null;dirty=true;this.dispatchEvent(new N.event('close'))}
    focus(){N.ui.activeElement=this}
    blur(){N.ui.activeElement=null}
    click(){this.dispatchEvent(new N.event('click',{bubbles:true}))}
  }
  N.element=Node;
  const doc=N.ui=new Node('document');
  doc.parentNode=N.app;doc.createElement=type=>new Node(type);
  doc.createElementNS=(_,type)=>new Node(type);
  doc.documentElement=new Node('html');doc.append(doc.documentElement);
  doc.body=new Node('body');doc.head=new Node('head');
  doc.documentElement.append(doc.head,doc.body);
  doc.body.innerHTML=body;doc.baseURI='asset:///index.html';doc.location=N.location;
  Object.assign(N.app,{document:doc,confirm:N.confirm});
  N.observer=class{observe(){} disconnect(){}};
  N.hits=[];
  const cache=new Map();
  N.computed=el=>{
    let key='';
    for(let p=el;p?.tag;p=p.parentNode)key+=p.tag+':'+p.id+'.'+p.className+';'+p.open+';';
    key+=el.hidden+';'+el.disabled+';'+!!el.textContent;
    if(cache.has(key))return cache.get(key);
    const style={};
    const parent=el.parentNode?.tag?N.computed(el.parentNode):null;
    if(parent)for(const key of Object.keys(parent))if(key.startsWith('--'))style[key]=parent[key];
    for(const [parts,props] of rules)if(selector(el,parts))Object.assign(style,props);
    for(const prop of Object.keys(style)){
      if(!style[prop].includes('var('))continue;
      style[prop]=style[prop].replace(/var\((--[\w-]+)(?:,\s*([^)]+))?\)/g,(m,k,f)=>style[k]??f??m);
    }
    if(['left','right','top','bottom'].every(side=>style[side]==='0'))style.inset='0';
    if(cache.size>2048)cache.clear();
    cache.set(key,style);return style;
  };
  N.readyView=()=>dirty;
  N.clearDirty=()=>{dirty=false};
}

export const compiledPanels={
  globals:{...globals,confirm:'confirm'},
  functions:{
    nxPresent:`
      extern "C"{fn nx_panels(text:*const u16,n:usize)->i32;}
      let units=to_text(heap,argument(args,0))?;
      if unsafe{nx_panels(units.as_ptr(),units.len())}==0{return Err(Value::string("UI submission failed"))}
      Ok(Value::Undefined)
    `,
    nxConfirm:`
      extern "C"{fn nx_confirm(text:*const u16,n:usize)->i32;}
      let units=to_text(heap,argument(args,0))?;
      match unsafe{nx_confirm(units.as_ptr(),units.len())}{0=>Ok(Value::Bool(false)),1=>Ok(Value::Bool(true)),_=>Err(Value::string("Dialog unavailable"))}
    `
  },
  source:`
    if(N.main){
      N.layout=nxRead('layout.json');
      if(N.layout){
        N.confirm=nxConfirm;N.presentPanels=nxPresent;
        (${install.toString()})(N);
      }
    }
  `
};
