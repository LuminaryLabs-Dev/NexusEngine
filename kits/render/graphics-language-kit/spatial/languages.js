// Emit ordinary library functions. A host supplies stage bindings and entry wrappers.
export function emitSpatial(ir, target) {
  const wg = target === "wgsl", gl = target === "glsl", d = ir.dimensions;
  const f = wg ? "f32" : "float", u = wg ? "u32" : "uint", i = wg ? "i32" : "int";
  const vec = d === 1 ? f : (gl ? "vec" : wg ? "vec" : "float") + d + (wg ? "f" : "");
  const prefix = "nx" + ir.hash.slice(0,16), mix = prefix+"Mix";
  const axes = Array.from({length:d},(_,j)=>j);
  const at = (v,j) => d === 1 ? v : v + "." + "xyzw"[j];
  const literal = value => {
    if (!Number.isFinite(value) || Math.abs(value) > 3.4e38) throw new RangeError("Invalid shader literal");
    const text = String(value);
    return /[.e]/.test(text) ? text : text+".0";
  };
  const vector = values => d === 1 ? values[0] : vec + "(" + values.join(", ") + ")";
  const constants = values => vector(values.map(literal));
  const choose = (test,a,b) => wg ? `select(${b}, ${a}, ${test})` : `((${test}) ? ${a} : ${b})`;
  const signature = (name,result,args) => wg ?
    `fn ${name}(${args.map(([t,n])=>n+": "+t).join(", ")}) -> ${result}` :
    `${result} ${name}(${args.map(([t,n])=>t+" "+n).join(", ")})`;
  const decl = (t,n,x) => (wg ? `var ${n}: ${t}` : t+" "+n)+" = "+x+";";
  const signed = (value,bit,h="h") => choose(`(${h} & ${1<<bit}u) != 0u`,"-"+value,value);
  const lines = [], sourceMap = {};
  function emit(line) { lines.push(...line.split("\n")); }
  function fn(name, result, args, body) {
    emit(signature(name,result,args)+" {");
    for (const line of body) emit("  "+line);
    emit("}");
  }
  fn(mix,u,[[u,"v"]],[decl(u,"x","(v ^ (v >> 16u)) * 0x7feb352du"),
    "x = (x ^ (x >> 15u)) * 0x846ca68bu;", "return x ^ (x >> 16u);"]);
  function grad(kind) {
    const values = axes.map(j=>at("delta",j));
    if (kind === "value") return `(${f}(h >> 8u) / 8388608.0 - 1.0)`;
    if (kind === "gradient") return "("+values.map((x,j)=>signed(x,j)).join(" + ")+") / "+literal(Math.sqrt(d));
    const [x,y,z] = values;
    if (d === 2) return choose("(h & 4u) != 0u", `( (${signed(x,0)} + ${signed(y,1)}) * 0.70710678118 )`,
      choose("(h & 2u) != 0u",signed(x,0),signed(y,0)));
    if (d === 3) {
      const a = choose("(h & 15u) < 8u",x,y);
      const b = choose("(h & 15u) < 4u",y,choose("(h & 15u) == 12u || (h & 15u) == 14u",x,z));
      return `((${signed(a,0)} + ${signed(b,1)}) * 0.70710678118)`;
    }
    return "("+values.map((x,j)=>choose(`(h & 3u) == ${j}u`,"0.0",signed(x,j+2))).join(" + ")+") / 1.73205080757";
  }
  function noise(kind,p,seed) {
    const cells = kind === "worley" || kind === "cellular";
    if (!["perlin","value","gradient","worley","cellular"].includes(kind) ||
        (cells && !["f1","f2","difference"].includes(p.output))) throw new TypeError("Unsupported shader noise "+kind+" "+(p.output??""));
    const body = [decl(vec,"q",`pos * ${literal(p.frequency)} + ${constants(p.offset)}`),
      decl(vec,"baseCell","floor(q)"), decl(vec,"t","q - baseCell")];
    if (cells) body.push(decl(f,"near1","1.0e12"),decl(f,"near2","1.0e12"));
    else body.push(decl(vec,"w",`t * t * t * (t * (t * 6.0 - ${constants(axes.map(()=>15))}) + ${constants(axes.map(()=>10))})`),decl(f,"total","0.0"));
    const count = (cells ? 5 : 2)**d;
    body.push(`for (${wg ? "var" : u} k = 0u; k < ${count}u; k = k + 1u) {`,
      decl(vec,"corner",vector(axes.map(j=>cells?`(${f}((k / ${5**j}u) % 5u) - 2.0)`:`${f}((k >> ${j}u) & 1u)`))),
      decl(vec,"cell","baseCell + corner"),decl(u,"h",`salt ^ ${seed}u ^ 0x9e3779b9u`));
    for (const j of axes) {
      const n = p.period?.[j];
      let x = i+"("+at("cell",j)+")";
      if (n) x = `(((${x} % ${n}) + ${n}) % ${n})`;
      body.push(`h = ${mix}(h ^ ${wg ? "bitcast<u32>" : u}(${x}));`);
    }
    if (cells) {
      body.push(decl(vec,"offsets",vector(axes.map(j=>`(0.5 + ${literal(p.jitter)} * (${f}(${mix}(h + ${j+1}u) >> 8u) / 16777216.0 - 0.5))`))),
        decl(vec,"dv","cell + offsets - q"),decl(f,"r","dot(dv, dv)"),
        "near2 = min(near2, max(near1, r));", "near1 = min(near1, r);","}",
        "return "+({f1:"sqrt(near1)",f2:"sqrt(near2)",difference:"sqrt(near2) - sqrt(near1)"})[p.output]+";");
    } else {
      const weights = axes.map(j=>choose(at("corner",j)+" > 0.0",at("w",j),"(1.0 - "+at("w",j)+")"));
      body.push(decl(vec,"delta","t - corner"),"total += "+weights.join(" * ")+" * ("+grad(kind)+");","}","return total;");
    }
    return body;
  }
  const outTypes = new Map();
  for (const op of ir.instructions) {
    const {symbol, parameters:p,operands,seed} = op;
    const [family,kind] = op.operation.split(".");
    const [src,other] = operands;
    let type = f, body = [];
    const call = (arg="pos") => `${src}(${arg}, salt)`;
    if (family === "noise") body = noise(kind,p,seed);
    else if (family === "fractal") {
      body.push(decl(f,"total","0.0"),decl(f,"feedback","1.0"),decl(f,"signal","0.0"));
      let norm = 0;
      for (let j = 0; j < p.octaves; j++) {
        const l = p.layers[j] ?? {}, angle = l.rotation ?? p.rotation*j;
        const q = axes.map(a => at("pos",a));
        if (angle) {
          const c = literal(Math.cos(angle)), s = literal(Math.sin(angle));
          [q[0],q[1]] = [`(pos.x * ${c} - pos.y * ${s})`,`(pos.x * ${s} + pos.y * ${c})`];
        }
        const scale = literal(l.frequency ?? p.frequency*p.lacunarity**j);
        const amp = (l.weight ?? 1)*(l.amplitude ?? p.amplitude*p.gain**j);
        const delta = constants(l.offset ?? axes.map(()=>0));
        norm += Math.abs(amp);
        body.push(`signal = ${src}(${vector(q)} * ${scale} + ${delta}, salt ^ ${l.seedOffset ?? (Math.imul(p.seedStep,j)>>>0)}u);`);
        if (kind === "turbulence") body.push("signal = abs(signal);");
        if (kind === "billow") body.push("signal = 2.0 * abs(signal) - 1.0;");
        if (kind === "ridged") body.push("signal = (1.0 - abs(signal)) * (1.0 - abs(signal)) * feedback;");
        if (kind === "hybrid") body.push("signal = (signal + 1.0) * 0.5 * feedback;");
        if (["ridged","hybrid"].includes(kind)) body.push("feedback = clamp(signal * 2.0, 0.0, 1.0);");
        body.push(`total += signal * ${literal(amp)};`);
      }
      body.push("return total / "+literal(p.normalize && norm ? norm : 1)+";");
    } else if (op.operation === "field.combine") {
      body.push("return "+call()+" * "+literal(p.weights[0])+" + "+other+"(pos, salt) * "+literal(p.weights[1])+" + "+literal(p.bias)+";");
    } else if (op.operation === "field.vector") {
      type = vec;
      body.push("return "+vector(operands.map(o=>o+"(pos, salt)"))+";");
    } else if (op.operation === "field.gradient") {
      type = vec;
      const eps = literal(p.epsilon);
      const values = axes.map(j=>{
        const dp = constants(axes.map(a => a===j ? p.epsilon : 0));
        return `((${call("pos + "+dp)} - ${call("pos - "+dp)}) / (2.0 * ${eps}))`;
      });
      body.push("return "+vector(values)+";");
    } else if (op.operation === "distortion.warp") {
      type = outTypes.get(src);
      body.push("return "+call(`pos + ${other}(pos, salt) * ${literal(p.strength)}`)+";");
    } else if (["distance.circle","distance.sphere"].includes(op.operation)) {
      body.push(`return length(pos - ${constants(p.center)}) - ${literal(p.radius)};`);
    } else throw new TypeError("Unsupported shader operation "+op.operation);
    outTypes.set(symbol,type);
    const start = lines.length+1;
    fn(symbol,type,[[vec,"pos"],[u,"salt"]],body);
    for (const [id,key] of Object.entries(ir.symbols)) if (key === symbol) sourceMap[id] = {symbol,start,end:lines.length};
  }
  const entryPoint = prefix+"Sample";
  fn(entryPoint,outTypes.get(ir.result),[[vec,"pos"]],[`return ${ir.result}(pos, 0u);`]);
  return {source:lines.join("\n"),entryPoint,sourceMap};
}
