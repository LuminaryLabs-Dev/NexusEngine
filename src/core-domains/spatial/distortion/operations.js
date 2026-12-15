import {add,check,dot,fill,integer,number,only,positive,unit,vector} from "../validation.js";

function mapping(name) {
  const warp = name === "warp" || name === "progressive";
  const inputs = warp ? {source:"any",distortion:"vector"} : {source:"any"};
  return {dimensions:["twist","bend","polar"].includes(name) ? [2,3,4] : [1,2,3,4], inputs, compile(d,p,{source,distortion}) {
    const {strength = 1, iterations = 3, period = fill(d,1), count = 6, axis = 0,
      normal = [1,...fill(d-1)], offset = fill(d), scale = fill(d,1)} = p;
    let parameters, transform, cost = source.cost+1;
    if (warp) {
      const steps = name === "progressive" ? integer(iterations,1,16) : 1;
      parameters = name === "progressive" ? {strength:number(strength),iterations} : {strength:number(strength)};
      cost += steps * distortion.cost;
      transform = (q,salt) => {
        for (let j = 0; j < steps; j++) q = add(q,distortion.evaluate(q,salt),strength);
        return q;
      };
    } else if (name === "repeat") {
      parameters = {period:vector(period,d,positive)};
      transform = q => q.map((x,i)=>x-period[i]*Math.floor(x/period[i]+0.5));
    } else if (name === "mirror") {
      parameters = {axis:integer(axis,0,d-1)};
      transform = q => q.map((x,i)=>i===axis ? Math.abs(x) : x);
    } else if (name === "fold") {
      parameters = {normal:vector(normal,d)};
      check(Math.hypot(...normal)>0, "Zero fold normal");
      const n = unit(normal);
      transform = q => add(q,n,-2*Math.min(0,dot(q,n)));
    } else if (name === "remap") {
      parameters = {offset:vector(offset,d),scale:vector(scale,d)};
      transform = q => q.map((x,i)=>x*scale[i]+offset[i]);
    } else {
      parameters = name === "polar" ? {count:integer(count,1,1024)} : {strength:number(strength)};
      transform = q => {
        const out = q.slice(), j = name === "twist" && d>=3 ? 2 : 1;
        const angle = name === "polar" ? -Math.round(Math.atan2(q[j],q[0])*count/(2*Math.PI))*2*Math.PI/count :
          strength*(name === "bend" ? q[0] : d===2 ? Math.hypot(...q) : q[1]);
        const c = Math.cos(angle), s = Math.sin(angle);
        out[0] = c*q[0]-s*q[j]; out[j] = s*q[0]+c*q[j];
        return out;
      };
    }
    only(p,Object.keys(parameters));
    const translation = name === "remap" && scale.every(x => Math.abs(x) === 1);
    const distance = !source.distance || translation ? source.distance :
      source.distance.includes("unsigned") ? "approximate-unsigned" : "approximate";
    return {parameters,cost,distance,output:source.output,evaluate:(q,salt)=>source.evaluate(transform(q,salt),salt)};
  }};
}
export const distortionOperations = Object.fromEntries(["warp","progressive","twist","bend","polar","repeat","mirror","fold","remap"]
  .map(name=>[name,mapping(name)]));
