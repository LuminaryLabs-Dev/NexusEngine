import { frameContract } from "../runtime-abi-kit/services.js";
import { contentIntegrity, stableJson } from "../../../contracts.js";

import { rustIdentifier } from "./identifiers.js";
function rustExpression(expression, parameters) {
  if (expression.kind === "bind") {
    const value = rustExpression(expression.expression, parameters);
    const symbol = "nexus_local_" + parameters.size;
    parameters.set(expression.name, symbol);
    const body = rustExpression(expression.body, parameters);
    parameters.delete(expression.name);
    return `{ let ${symbol}: f64 = ${value}; ${body} }`;
  }
  if (expression.kind === "field" || expression.kind === "body") {
    const local = parameters.get(expression.name);
    if (!expression.body) return local + (expression.field === "impulse" ? ".2" : ".3");
    const body = local + (expression.body === "a" ? ".0" : ".1");
    if (expression.kind === "body") return body;
    return body + (expression.field === "position" ? ".0" : ".1") + `[${expression.axis}]`;
  }
  if (expression.kind === "vector" || expression.kind === "record") {
    const values = expression.values.map(value => rustExpression(value,parameters)).join(", ");
    return expression.kind === "vector" ? `[${values}]` : `(${values})`;
  }
  if (expression.kind === "solver") {
    const [first,second,args] = expression.operands;
    const values = args.values.map(value => rustExpression(value,parameters));
    const sphere = expression.solver === "advanceSpherePair";
    const constraint = expression.solver === "constraintSolver";
    const impulse = expression.solver === "impulseSolver";
    const [friction,restitution,threshold] = values.slice(-3);
    const statements = [`let mut a = ${rustExpression(first,parameters)};
        let mut b = ${rustExpression(second,parameters)};
        let mass = a.2 + b.2;
        if !mass.is_finite() || a.2 < 0.0 || b.2 < 0.0 { return -3; }
        let mut impulse = 0.0_f64;
        let mut drag = 0.0_f64;`];
    if (impulse) statements.push(`let change = ${values[0]};
        for i in 0..3 { a.1[i] -= a.2*change[i]; b.1[i] += b.2*change[i]; }`);
    else {
      if (sphere) statements.push(`let (ra,rb,step) = (${values.slice(0,3).join(", ")});
        if ![ra,rb,step].iter().all(|x| x.is_finite() && *x > 0.0) { return -3; }
        let radius = ra + rb;
        let mut distance2 = 0.0_f64;
        let mut speed2 = 0.0_f64;
        let mut approach = 0.0_f64;
        for i in 0..3 {
            let p = b.0[i]-a.0[i];
            let v = (if b.2 > 0.0 { b.1[i] } else { 0.0 }) - (if a.2 > 0.0 { a.1[i] } else { 0.0 });
            distance2 += p*p;
            speed2 += v*v;
            approach += p*v;
        }
        let separation = distance2.sqrt()-ra-rb;
        let disc = approach*approach-speed2*(distance2-radius*radius);
        let time = if separation <= 1e-7 { 0.0 } else if speed2 > 1e-12 && disc >= 0.0 {
            (-approach-disc.sqrt())/speed2
        } else { -1.0 };
        let hit = time >= 0.0 && time <= step;
        let elapsed = if hit { time } else { step };
        for i in 0..3 {
            if a.2 > 0.0 { a.0[i] += elapsed*a.1[i]; }
            if b.2 > 0.0 { b.0[i] += elapsed*b.1[i]; }
        }`);
      statements.push(`let mut n = ${sphere || constraint ? "std::array::from_fn::<_,3,_>(|i| b.0[i]-a.0[i])" : values[0]};
        let length = n[0].hypot(n[1]).hypot(n[2]);
        if !length.is_finite() { return -3; }
        if length <= ${sphere ? "1e-12" : "0.0"} { ${sphere || constraint ? "n = [1.0,0.0,0.0];" : "return -3;"} }
        else { for x in &mut n { *x /= length; } }`);
      if (constraint) statements.push(`let distance = ${values[0]};
        if !distance.is_finite() || distance < 0.0 { return -3; }
        if mass > 0.0 {
            for i in 0..3 {
                let correction = n[i]*(distance-length)/mass;
                a.0[i] -= correction*a.2;
                b.0[i] += correction*b.2;
            }
        }`);
      else statements.push(`let (friction,restitution,threshold) = (${friction},${restitution},${threshold});
        if ![friction,restitution,threshold].iter().all(|x| x.is_finite() && *x >= 0.0) || restitution > 1.0 { return -3; }
        if ${sphere ? "hit && " : ""}mass > 0.0 {
            let closing = (0..3).map(|i| n[i]*(a.1[i]-b.1[i])).sum::<f64>().max(0.0);
            impulse = (closing + if closing > threshold { closing*restitution } else { 0.0 })/mass;
            for i in 0..3 {
                a.1[i] -= a.2*(n[i]*impulse);
                b.1[i] += b.2*(n[i]*impulse);
            }
            if friction > 0.0 && impulse > 0.0 {
                let normal = (0..3).map(|i| n[i]*(b.1[i]-a.1[i])).sum::<f64>();
                let t = std::array::from_fn::<_,3,_>(|i| b.1[i]-a.1[i]-normal*n[i]);
                let speed = t[0].hypot(t[1]).hypot(t[2]);
                drag = (speed/mass).min(friction*impulse);
                if drag > 0.0 {
                    for i in 0..3 {
                        let change = t[i]/speed*drag;
                        a.1[i] += a.2*change;
                        b.1[i] -= b.2*change;
                    }
                }
            }
        }`);
      if (sphere) statements.push(`for i in 0..3 {
            let correction = if separation < -1e-7 && mass > 0.0 { -separation*n[i]/mass } else { 0.0 };
            if a.2 > 0.0 { a.0[i] -= correction*a.2; a.0[i] += (step-elapsed)*a.1[i]; }
            if b.2 > 0.0 { b.0[i] += correction*b.2; b.0[i] += (step-elapsed)*b.1[i]; }
        }`);
    }
    return `{ ${statements.join("\n        ")}
        if !a.0.iter().chain(&a.1).chain(&b.0).chain(&b.1).all(|v| v.is_finite()) { return -3; }
        (a,b,impulse,drag) }`;
  }
  if (expression.kind === "call") {
    const modulePath = expression.specifier
      ? parameters.operation.imports.find(entry => entry.specifier === expression.specifier)?.resolved
      : parameters.operation.modulePath;
    const target = parameters.functions.find(fn => fn.modulePath === modulePath && fn.name === expression.name);
    if (!target || target.parameters.length !== expression.values.length)
      throw new TypeError("Invalid native call to " + expression.name);
    return `${target.symbol}(${expression.values.map(value => rustExpression(value, parameters)).join(", ")})`;
  }
  if (parameters.dynamic && ["vertices","pixels"].includes(expression.kind)) {
    const {kind,index,subscript} = expression;
    const bound = kind === "vertices" ? 8000000 : 16777216;
    return `{ let index = ${subscript ? rustExpression(subscript, parameters) : index + ".0_f64"};
        if index.fract() != 0.0 || index < 0.0 || index >= ${bound}.0 { return -4; }
        let index = index as usize;
        if index < *${kind}_len { (*${kind}).add(index).read() as f64 } else { 0.0 } }`;
  }
  if (["state","vertices","input","haptics","resources","pixels"].includes(expression.kind))
    return `(${expression.kind}[${expression.index}] as f64)`;
  if (expression.kind === "restitution") {
    const [speed, coefficient, threshold = "0.0_f64"] = expression.values.map(value => rustExpression(value, parameters));
    return `{ let speed = ${speed}; let coefficient = ${coefficient}; let threshold = ${threshold};
        if !speed.is_finite() || speed < 0.0 || !(0.0..=1.0).contains(&coefficient)
            || !threshold.is_finite() || threshold < 0.0 { return -3; }
        if speed > threshold { speed * coefficient } else { 0.0_f64 } }`;
  }
  if (expression.kind === "abs") return `(${rustExpression(expression.value,parameters)}).abs()`;
  if (expression.kind === "condition") {
    const [a,b,yes,no] = expression.values.map(value => rustExpression(value,parameters));
    return `(if ${a} ${expression.op === "===" ? "==" : expression.op === "!==" ? "!=" : expression.op} ${b} { ${yes} } else { ${no} })`;
  }
  if (expression.kind === "number") {
    if (!Number.isFinite(expression.value)) throw new TypeError("Native numeric literals must be finite.");
    const literal=String(expression.value);
    return Number.isInteger(expression.value) && !/[eE]/.test(literal) ? `${literal}.0_f64` : `${literal}_f64`;
  }
  if (expression.kind === "parameter") {
    const symbol = parameters.get(expression.name);
    if (!symbol) throw new TypeError(`Native IR references an undeclared parameter: ${expression.name}.`);
    return symbol;
  }
  if (expression.kind === "unary") return expression.operator === '+' ? rustExpression(expression.value,parameters) : `(-${rustExpression(expression.value, parameters)})`;
  if (expression.kind === "binary") {
    return `(${rustExpression(expression.left, parameters)} ${expression.operator} ${rustExpression(expression.right, parameters)})`;
  }
  throw new TypeError(`Unsupported native IR expression: ${expression.kind}.`);
}

export function frameFunctions(executionIr) {
  const functions = executionIr.operations.flatMap((operation) => (operation.nativeFunctions ?? []).filter(fn => !fn.writes).map((definition) => {
    const identity = `${operation.modulePath}\0${definition.name}`;
    const suffix = contentIntegrity(identity).slice("sha256:".length, "sha256:".length + 12);
    const symbol = `${rustIdentifier(`nexus_${operation.modulePath}_${definition.name}`)}_${suffix}`;
    const parameterSymbols = new Map(definition.parameters.map((name, index) => [name, `nexus_arg_${index}_${rustIdentifier(name)}`]));
    const parameters = definition.parameters.map((name) => `${parameterSymbols.get(name)}: f64`).join(", ");
    return {modulePath:operation.modulePath, name:definition.name, symbol, parameters:definition.parameters,
      operation, parameterSymbols, expression:definition.expression, signature:parameters};
  })).sort((a,b) => a.symbol.localeCompare(b.symbol));
  return functions.map(({operation,parameterSymbols,expression,signature,...record}) => {
    Object.assign(parameterSymbols, {operation,functions});
    return Object.freeze({...record,
      source: `#[no_mangle]\npub extern "C" fn ${record.symbol}(${signature}) -> f64 {\n    ${rustExpression(expression, parameterSymbols)}\n}`
    });
  });
}

export function lowerFrames(executionIr,functions,functionModules) {
    const callbacks = executionIr.operations.flatMap(op => (op.nativeFunctions ?? []).filter(fn => fn.writes)
      .map(fn => ({...fn,modulePath:op.modulePath,operation:op})));
    const frames = callbacks.filter(fn => fn.name === "nexusFrame");
    const frame = frames.length === 1 ? frames[0] : null;
    const sizes = frame && {...frame.sizes, state:Math.max(...callbacks.map(fn => fn.sizes.state))};
    const symbol = sizes?.resources ? frameContract.resourceSymbol : frameContract.symbol;
    let application = "";
    if (frame) {
      functionModules.add(frame.modulePath);
      const growth = {};
      if (sizes.resources) {
        for (const [name,type,limit] of [["vertices","f32",8000000],["pixels","u8",16777216]]) {
          growth[name] = `if needed > *${name}_len {
            let capacity = needed.max((*${name}_len * 2).min(${limit}));
            let data = resize((*${name}).cast(), capacity * std::mem::size_of::<${type}>()).cast::<${type}>();
            if data.is_null() { return -5; }
            data.add(*${name}_len).write_bytes(0, capacity - *${name}_len);
            *${name} = data;
            *${name}_len = capacity;
          }`;
        }
      }
      const bodies = new Map();
      for (const callback of callbacks) {
        if (callback.modulePath !== frame.modulePath || bodies.has(callback.name))
          throw new TypeError("Lifecycle exports must be unique and belong to the frame module");
        const names = Object.assign(new Map([["dt","dt"]]), {operation:callback.operation,functions,dynamic:!!sizes.resources});
        const statements = callback.writes.map(({target,expression,branch,values,op,name,start,bound}) => {
          if (branch === "loop") {
            const symbol = "counter_" + names.size;
            names.set(name,symbol);
            return `{ let mut ${symbol} = ${start}.0_f64;
              let mut steps = 0;
              while ${symbol} < ${rustExpression(bound,names)} {
                if steps == 1024 { return -4; }
                steps += 1;`;
          }
          if (branch === "loopEnd") {
            const symbol = names.get(name);
            names.delete(name);
            return `${symbol} += 1.0; } }`;
          }
          if (branch === "end") return "}";
          if (branch === "else") return "} else {";
          if (branch === "if") {
            const [a,b] = values.map(value => rustExpression(value,names));
            return `if ${a} ${op === "===" ? "==" : op === "!==" ? "!=" : op} ${b} {`;
          }
          const value = rustExpression(expression,names);
          if (target.kind === "localAssignment") return `${names.get(target.name)} = ${value};`;
          if (target.kind === "local") {
            const symbol = "local_" + names.size;
            names.set(target.name,symbol);
            return `let ${target.mutable ? "mut " : ""}${symbol}${expression.kind === "solver" ? "" : ": f64"} = ${value};`;
          }
          if (sizes.resources && ["vertices","pixels"].includes(target.kind)) {
            const {kind,index,subscript} = target;
            const bound = kind === "vertices" ? 8000000 : 16777216;
            const type = kind === "vertices" ? "f32" : "u8";
            return `{ let index = ${subscript ? rustExpression(subscript,names) : index + ".0_f64"};
              if index.fract() != 0.0 || index < 0.0 || index >= ${bound}.0 { return -4; }
              let v = ${value};
              ${kind === "pixels" ?
                "if v.fract() != 0.0 || v < 0.0 || v > 255.0 { return -4; }" :
                "if !(v as f32).is_finite() { return -2; }"}
              let needed = index as usize + 1;
              ${growth[kind]}
              (*${kind}).add(needed - 1).write(v as ${type}); }`;
          }
          if (["pixels","resources"].includes(target.kind)) {
            const type = target.kind === "pixels" ? "u8" : "u32";
            return `{ let v = ${value}; if v.fract() != 0.0 || v < 0.0 || v > ${type}::MAX as f64 { return -4; }
                ${target.kind}[${target.index}] = v as ${type}; }`;
          }
          return `${target.kind}[${target.index}] = (${value}) as ${target.kind === "state" ? "f64" : "f32"};`;
        });
        bodies.set(callback.name, statements.join("\n    "));
      }
      application = `
#[no_mangle]
pub unsafe extern "C" fn ${frameContract.lifecycleSymbol}(event: u32, state: *mut f64, len: usize) -> i32 {
    if state.is_null() || len < ${sizes.state} { return -1; }
    let state = std::slice::from_raw_parts_mut(state, len);
    match event {
        ${frameContract.lifecycle.map((name,index) => `${index} => { ${bodies.get(name) ?? ""} },`).join("\n        ")}
        _ => return -1,
    }
    if state.iter().all(|v| v.is_finite()) { 0 } else { -2 }
}

#[no_mangle]
pub unsafe extern "C" fn ${symbol}(dt: f64, input: *const f32, state: *mut f64,
    state_len: usize, ${sizes.resources
      ? "vertices: *mut *mut f32, vertices_len: *mut usize, haptics: *mut f32, resources: *mut u32, pixels: *mut *mut u8, pixels_len: *mut usize, resize: Option<unsafe extern \"C\" fn(*mut std::ffi::c_void, usize) -> *mut std::ffi::c_void>"
      : "vertices: *mut f32, vertex_len: usize, haptics: *mut f32"}) -> i32 {
    if input.is_null() || state.is_null() || vertices.is_null() || haptics.is_null()
        || !dt.is_finite() || dt < 0.0 || state_len < ${sizes.state}${sizes.resources ? "" : ` || vertex_len < ${frame.sizes.vertices}`} { return -1; }
    let input = std::slice::from_raw_parts(input, 38);
    let state = std::slice::from_raw_parts_mut(state, state_len);
    ${sizes.resources ? "" : "let vertices = std::slice::from_raw_parts_mut(vertices, vertex_len);"}
    let haptics = std::slice::from_raw_parts_mut(haptics, 4);
    ${sizes.resources ? `let Some(resize) = resize else { return -1; };
    if resources.is_null() || pixels.is_null() || vertices_len.is_null() || pixels_len.is_null()
        || (*vertices).is_null() != (*vertices_len == 0) || (*pixels).is_null() != (*pixels_len == 0)
        || *vertices_len > 8000000 || *pixels_len > 16777216 { return -1; }
    let resources = std::slice::from_raw_parts_mut(resources, 3);` : ""}
    ${bodies.get("nexusFrame")}
    ${sizes.resources ? `let [count,w,h] = [resources[0] as usize, resources[1] as usize, resources[2] as usize];
    if count % 3 != 0 || count > 1000000 || (w == 0) != (h == 0)
        || w > 4096 || h > 4096 { return -4; }
    { let needed = count * 8; ${growth.vertices} }
    { let needed = w * h * 4; ${growth.pixels} }` : ""}
    if !state.iter().all(|v| v.is_finite()) ${sizes.resources ?
      "|| (count != 0 && !std::slice::from_raw_parts(*vertices, count * 8).iter().all(|v| v.is_finite()))" :
      "|| !vertices.iter().all(|v| v.is_finite())"}
        || !haptics.iter().all(|v| v.is_finite()) { return -2; }
    0
}
`;
    }
    return {source:application,frame:frame && {...frameContract,modulePath:frame.modulePath,sizes,symbol}};
}
