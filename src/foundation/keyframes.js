// Ordered keys use the caller's time unit. Handles scalar and vector tracks.
export function trackSegment(keys,time) {
  let lo=0,hi=keys.length-1;
  while(hi-lo>1){
    const mid=(lo+hi)>>1;
    if(keys[mid].time>time)hi=mid;
    else lo=mid;
  }
  const a=keys[lo],b=keys[hi],dt=b.time-a.time;
  return {a,b,dt,u:dt?Math.max(0,Math.min(1,(time-a.time)/dt)):0};
}
export function linearValues(a,b,u) {
  return Array.isArray(a)?a.map((x,i)=>x*(1-u)+b[i]*u):a*(1-u)+b*u;
}
