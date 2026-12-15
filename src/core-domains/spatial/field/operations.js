import {add,fill,number,only,positive,unit,vector} from "../validation.js";
const all = [1,2,3,4];
const scalar = {dimensions:all,compile(d,p) {
  only(p,["bias","linear","quadratic"]);
  const {bias=0,linear=fill(d),quadratic=fill(d)} = p;
  return {parameters:{bias:number(bias),linear:vector(linear,d),quadratic:vector(quadratic,d)},
    evaluate:q => q.reduce((sum,x,i)=>sum+x*(linear[i]+quadratic[i]*x),bias)};
}};
const components = {dimensions:all, inputs:{components:"scalar"},compile(d,p,inputs) {
  only(p,[]);
  return {parameters:{},output:"vector",evaluate:(q,salt)=>inputs.components.map(x=>x.evaluate(q,salt))};
}};
function derivative(name) {
  const gradient = name === "gradient", curl = name === "curl";
  return {dimensions:curl ? [2,3] : all,inputs:{source:gradient ? "scalar" : "vector"},compile(d,p,{source}) {
    only(p,["epsilon"]);
    const {epsilon=0.001} = p;
    return {parameters:{epsilon:positive(epsilon)},cost:2*d*source.cost+1,
      output:gradient || (curl && d===3) ? "vector" : "scalar",
      evaluate(q,salt) {
        const partials = q.map((_,j)=>{
          const step = fill(d); step[j] = epsilon;
          const hi = source.evaluate(add(q,step),salt), lo = source.evaluate(add(q,step,-1),salt);
          return gradient ? (hi-lo)/(2*epsilon) : hi.map((x,i)=>(x-lo[i])/(2*epsilon));
        });
        if (gradient) return partials;
        if (!curl) return partials.reduce((v,row,j)=>v+row[j],0);
        const [x,y,z] = partials;
        return d === 2 ? x[1]-y[0] : [y[2]-z[1],z[0]-x[2],x[1]-y[0]];
      }};
  }};
}
function transform(kind) {
  const flow = kind === "flow";
  return {dimensions:all,inputs:{source:"vector"},compile(d,p,{source}) {
    only(p,flow ? ["step"] : []);
    const {step=1/60}=p;
    return {parameters:flow ? {step:number(step)} : {},output:kind==="magnitude" ? "scalar" : "vector",
      cost:source.cost*(flow?2:1)+1, evaluate(q,salt) {
        const v = source.evaluate(q,salt);
        if (flow) return add(q,source.evaluate(add(q,v,step/2),salt),step);
        return kind === "magnitude" ? Math.hypot(...v) : unit(v);
      }};
  }};
}
const combine = {dimensions:all,inputs:{source:"scalar",other:"scalar"},compile(d,p,{source,other}) {
  only(p,["weights","bias"]);
  const {weights=[1,1],bias=0}=p;
  return {parameters:{weights:vector(weights,2),bias:number(bias)},evaluate:(q,salt) =>
    source.evaluate(q,salt)*weights[0]+other.evaluate(q,salt)*weights[1]+bias};
}};
export const fieldOperations = {scalar, combine, vector:components, gradient:derivative("gradient"), curl:derivative("curl"),
  divergence:derivative("divergence"), direction:transform("direction"),normalize:transform("normalize"),
  magnitude:transform("magnitude"),flow:transform("flow")};
