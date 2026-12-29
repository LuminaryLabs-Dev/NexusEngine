// Column-major world-to-eye transform. Eye offsets are camera-local.
function viewMatrix({position,orientation}, offset) {
  const [x,y,z,w] = orientation;
  const rows = [
    [1-2*(y*y+z*z),2*(x*y+z*w),2*(x*z-y*w)],
    [2*(x*y-z*w),1-2*(x*x+z*z),2*(y*z+x*w)],
    [2*(x*z+y*w),2*(y*z-x*w),1-2*(x*x+y*y)]
  ];
  const translation = rows.map(row=>-row.reduce((sum,v,i)=>sum+v*position[i],0));
  translation[0] -= offset;
  return [0,1,2].flatMap(i=>[...rows.map(row=>row[i]),0]).concat(translation,1);
}

function projectionMatrix(p, sign, shift, dx, dy) {
  const {near,far,left,right,top,bottom} = p;
  const range = far-near;
  if (p.projection === "orthographic") {
    return [2/(right-left),0,0,0, 0,2/(top-bottom),0,0, 0,0,sign*2/range,0,
      dx-(right+left)/(right-left),dy-(top+bottom)/(top-bottom),-(far+near)/range,1];
  }
  const y = 1/Math.tan(p.fov/2), x = y/p.aspect;
  return [x,0,0,0, 0,y,0,0, sign*(dx+x*shift),sign*dy,sign*(far+near)/range,sign, 0,0,-2*far*near/range,0];
}

function partition(viewport, layout, index, count) {
  const result = {...viewport};
  if (layout === "array") return result;
  const [coord,extent] = layout === "side-by-side" ? ["x","width"] : ["y","height"];
  const start = Math.floor(viewport[extent]*index/count);
  result[coord] += start;
  result[extent] = Math.floor(viewport[extent]*(index+1)/count)-start;
  if (!result[extent]) throw new RangeError("Empty camera viewport");
  return result;
}

export function buildCameraFrame(n, {time=0, reset=false} = {}) {
  if (!Number.isFinite(time) || typeof reset !== "boolean") throw new TypeError("Invalid frame options");
  const binding = n.renderCameraBinding.getRecord();
  if (!binding.enabled) return [];
  const view = n.renderCameraView.getRecord();
  const projection = n.renderCameraProjection.getRecord();
  const stereo = n.renderStereoCamera.getRecord();
  const {layout,views,viewMask} = n.renderMultiviewCamera.getRecord();
  const viewport = n.renderCameraViewport.getRecord();
  const jitter = n.renderCameraJitter.getRecord();
  const history = n.renderCameraReprojection.getRecord();
  const phase = 2*Math.PI*time*jitter.frequency + jitter.seed;
  const amplitude = jitter.enabled ? 2*jitter.amplitude : 0;
  if (views.length>32) throw new RangeError("Camera view mask exceeds 32 bits");
  const frames = [];
  for (const [i,id] of views.entries()) {
    if (viewMask && !(viewMask & (1<<i))) continue;
    const region = partition(viewport,layout,i,views.length);
    const offset = stereo.enabled && views.length===2 ? (i ? stereo.rightOffset : stereo.leftOffset) : 0;
    const eye = viewMatrix(view,offset);
    const lens = projectionMatrix(projection,view.handedness==="right"?-1:1,offset/stereo.convergence,
      amplitude*Math.sin(phase)/region.width,amplitude*Math.cos(phase)/region.height);
    if (![...eye,...lens].every(Number.isFinite)) throw new RangeError("Camera transform overflow");
    frames.push({id, cameraId:binding.cameraId,targetId:binding.targetId,viewport:region,layer:layout==="array" ? i : 0,
      view:eye,projection:lens,reprojection:reset || history.mode==="none" ? null : structuredClone(history)});
  }
  return frames;
}
