import {emitFunctions, rustExpression, symbolFor} from "./functions.js";

const str = s => 'String::from_utf8(vec!['+Array.from(new TextEncoder().encode(s)).join(',')+']).unwrap()';
function object(entries) {
  return `V::Object(vec![${entries.map(([k,v])=>`(${str(k)},${v})`).join(",")}])`;
}
function literal(v) {
  if(v===null) return "V::Null";
  if(typeof v==="string") return `V::Text(${str(v)})`;
  if(typeof v==="number" && Number.isFinite(v)) return `number(${Object.is(v,-0)?"-0.0":v}_f64)`;
  if(typeof v==="boolean") return `V::Bool(${v})`;
  if(Array.isArray(v)) return `V::Array(vec![${v.map(literal)}])`;
  if(v && typeof v==="object") return object(Object.entries(v).map(([k,x])=>[k,literal(x)]));
  throw TypeError("Unsupported native data");
}

function expression(plan, arg, bindings, compiled) {
  const entry=bindings.get(plan.id);
  if(!entry||entry.owner!==plan.owner||entry.version!==plan.version||entry.support!=="native")
    throw Error("Runtime required for "+plan.id+" ("+(entry?.reason??"unresolved operation")+")");
  const get=k=>arg+".get(&"+str(k)+")";
  if(entry.intrinsic==="select")
    return "if "+get("condition")+".flag(){"+get("ifTrue")+".clone()}else{"+get("ifFalse")+".clone()}";
  if(entry.intrinsic==="read")return get("source")+".read("+get("path")+")";
  const graph=entry.graph, fn=graph.functions.at(-1);
  compiled.set(graph.key,graph);
  const decode={number:".num()",xyz:".vector()",xyzw:".quaternion()",boolean:".flag()",array:".numbers()"};
  const values=fn.params.map((p,i)=> {
    const port=entry.args[i];
    if(!Object.hasOwn(plan.inputs,port)) {
      if(!p.default)throw Error("Missing argument "+plan.id+"."+port);
      return rustExpression(p.default);
    }
    return get(port)+decode[p.type];
  });
  const encode={number:"number",xyz:"vector",xyzw:"quaternion",boolean:"V::Bool",array:"numbers"};
  return encode[fn.result]+"("+symbolFor(graph.key)+"("+values.join(",")+"))";
}

export function lowerDocument(root, bindings) {
  const compiled=new Map();
  let serial=0;
  function translate(plan,input) {
    if (!plan.waves) {
      return object([["value",expression(plan,input,bindings,compiled)]]);
    }
    if(!["Linear","All"].includes(plan.flow)||plan.interval!=null||plan.events?.length)
      throw Error("Runtime lifecycle required for "+plan.id);
    const names=new Map([["input",input]]);
    function binding(ref) {
      if(typeof ref==="string") {
        const [step,key]=ref.split(".");
        if(!names.has(step)) throw Error("Runtime reference "+ref);
        return `${names.get(step)}.get(&${str(key)}).clone()`;
      }
      if(ref.items) return `V::Array(vec![${ref.items.map(binding)}])`;
      if(ref.fields) return map(ref.fields);
      return literal(ref.value);
    }
    function map(bindings) {return object(Object.entries(bindings??{}).map(([k,b])=>[k,binding(b)]));}
    const lines=[];
    for(const {step,operation,repeat} of plan.waves.flat()) {
      if(step.config!=null)throw Error("Native step configuration not supported: "+step.id);
      const i=serial++,arg="a"+i,name="s"+i;
      let value=`{let ${arg}=${map(step.bind)};${translate(operation,arg)}}`;
      // Repetitions of pure operations have no effects or evolving input.
      if(repeat>1)value=`(0..${repeat}).map(|_|${value}).last().unwrap()`;
      if(step.when!==undefined)value=`if (${binding(step.when)}).flag(){${value}}else{${map(step.otherwise)}}`;
      lines.push(`let ${name}=${value};`);
      names.set(step.id,name);
    }
    return "{\n"+lines.join("\n")+"\n"+map(plan.publish)+"\n}";
  }
  const defaults=root.defaults??{};
  for(const [k,type] of Object.entries(root.inputs)) {
    if(!Object.hasOwn(defaults,k))throw Error("Native application requires default input "+k);
    if(!["number","integer","boolean","string","data","array","object","vector3"].includes(type))
      throw Error("Native application cannot decode "+type);
  }
  const body=translate(root,"input");
  return `${emitFunctions(compiled.values())}
fn compose(input:V)->V {${body}}
fn defaults()->V {${literal(defaults)}}
fn main(){
    let mut input=defaults();
    let schema=${literal(root.inputs)};
    for arg in std::env::args().skip(1) {
        let (key,s)=arg.split_once('=').expect("Expected port=value");
        input.set(key,s,schema.get(key));
    }
    let output=compose(input);
    println!("{}",output.json());
}`;
}

// A data-only bridge. The native compositor supplies a controller in metres
// and receives one projected point. Document port names remain author-owned.
export function xrFrame(manifest,bindings) {
  const sources={pressed:"V::Bool(pressed!=0)",x:"number(x as f64)",y:"number(y as f64)",z:"number(z as f64)",dt:"number(dt as f64)"};
  const lines=[];
  for(const [key,role] of Object.entries(bindings.inputs??{})){
    if(!Object.hasOwn(sources,role)||manifest.inputs[key]!== (role==="pressed"?"boolean":"number"))
      throw TypeError("Invalid XR scalar mapping "+key);
    lines.push(`*items.iter_mut().find(|(k,_)| k==&${str(key)}).map(|(_,v)|v).unwrap()=${sources[role]};`);
  }
  const names=[...new Set([bindings.position,...(manifest.graphics?.positions??[])].filter(Boolean))];
  if(!names.length && !manifest.graphics || names.some(k=>!Object.hasOwn(manifest.outputs,k)))
    throw Error("XR requires a position output");
  const vectors=names.map(key=>`values.extend_from_slice(&outputs.get(&${str(key)}).vector().map(|v|v as f32));`).join("\n");
  return `
#[no_mangle]
pub unsafe extern "C" fn nexus_xr_frame(pressed:i32,x:f32,y:f32,z:f32,dt:f32,out:*mut f32)->i32 {
    if out.is_null(){return 0}
    let mut points=[0.0f32;${Math.max(3,names.length*3)}];
    let ok=nexus_xr_scene(pressed,x,y,z,dt,points.as_mut_ptr());
    if ok!=0{std::ptr::copy_nonoverlapping(points.as_ptr(),out,3);}
    ok
}
#[no_mangle]
pub unsafe extern "C" fn nexus_xr_scene(pressed:i32,x:f32,y:f32,z:f32,dt:f32,out:*mut f32)->i32 {
    if out.is_null(){return 0}
    let point=std::panic::catch_unwind(||{
        let mut input=defaults();
        let V::Object(items)=&mut input else{panic!("Expected inputs")};
        ${lines.join("\n")}
        let outputs=compose(input);
        let mut values: Vec<f32>=Vec::new();
        ${vectors}
        values
    });
    match point {
        Ok(values) if values.iter().all(|n|n.is_finite())=>{std::ptr::copy_nonoverlapping(values.as_ptr(),out,values.len());1},
        _=>0
    }
}`;
}
