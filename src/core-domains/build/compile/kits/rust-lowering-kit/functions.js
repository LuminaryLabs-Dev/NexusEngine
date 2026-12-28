// Both numeric host exports and document steps call the same typed functions.
// Symbol identity includes the normalized body and all transitive callees.
const rustType={number:"f64",xyz:"[f64;3]",xyzw:"[f64;4]",boolean:"bool",array:"Vec<f64>"};
export const symbolFor=key=>"calc_"+key.slice("sha256:".length);
const local=i=>"v"+i;

export function rustExpression(e) {
  const emit=rustExpression;
  switch(e.kind) {
    case "number":return (Object.is(e.value,-0)?"-0.0":String(e.value))+"_f64";
    case "boolean":return String(e.value);
    case "local":return local(e.index)+(e.type==="array"?".clone()":"");
    case "index":return "("+(e.item.kind==="local"?local(e.item.index):emit(e.item))+").get("+e.index+").copied().unwrap_or(f64::NAN)";
    case "field":return "("+emit(e.item)+")["+e.index+"]";
    case "size":return "("+emit(e.item)+".len() as f64)";
    case "array":case "vector":return (e.kind==="array"?"vec!":"")+"["+e.items.map(emit).join(",")+"]";
    case "unary":return "("+(e.operator==="+"?"":e.operator)+emit(e.value)+")";
    case "binary":{
      const l=emit(e.left),r=emit(e.right);
      if(e.operator==="**")return "("+l+").powf("+r+")";
      const op=({"===":"==","!==":"!="})[e.operator]??e.operator;
      return "("+l+" "+op+" "+r+")";
    }
    case "choice":return "(if "+emit(e.condition)+" {"+emit(e.yes)+"} else {"+emit(e.no)+"})";
    case "call":return symbolFor(e.key)+"("+e.args.map(emit).join(",")+")";
    case "collection":{
      const a=e.source.kind==="local"?local(e.source.index)+".iter().copied()":"("+emit(e.source)+").into_iter()", f="|"+(e.op==="filter"?"&":"")+e.indexes.map(local).join(",")+"| "+emit(e.body);
      if(e.op==="reduce")return a+".fold("+emit(e.initial)+","+f+")";
      return a+"."+e.op+"("+f+").collect::<Vec<f64>>()";
    }
    case "math":{
      const [a,b]=e.args.map(emit);
      if(e.op==="sign")return "{let x="+a+"; if x==0.0 {x} else {x.signum()} }";
      if(e.op==="round")return "{let x="+a+";let y=x.floor();if x-y<0.5 {y} else {(y+1.0).copysign(x)}}";
      if(e.op==="min"||e.op==="max") {
        // JS propagates NaN and distinguishes positive and negative zero.
        const order=e.op==="min"?"lt":"gt";
        return "{let x="+a+";let y="+b+";if x.is_nan()||y.is_nan(){f64::NAN}else if x.total_cmp(&y).is_"+order+"(){x}else{y}}";
      }
      const method=({pow:"powf",expm1:"exp_m1"})[e.op]??e.op;
      return "("+a+")."+method+"("+(b??"")+")";
    }
    default:throw TypeError("No Rust translation for "+e.kind);
  }
}

export function emitFunctions(graphs) {
  const compiled = new Map();
  for(const graph of graphs) for(const fn of graph.functions){
    if(compiled.has(fn.key))continue;
    if(fn.dependencies.some(key=>!compiled.has(key)))throw Error("Unresolved native dependency "+fn.key);
    const args=fn.params.map((p,i)=>local(i)+":"+rustType[p.type]);
    const body=fn.locals.map(p=>"let "+local(p.index)+"="+rustExpression(p.value)+";").join("\n");
    compiled.set(fn.key,"fn "+symbolFor(fn.key)+"("+args.join(",")+")->"+rustType[fn.result]+" {\n"+
      body+"\n"+rustExpression(fn.expression)+"\n}");
  }
  return [...compiled.values()].join("\n");
}
