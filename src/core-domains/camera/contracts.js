export const CAMERA_PROJECTIONS = Object.freeze(["perspective", "orthographic"]);

export const DEFAULT_CAMERA_FRAMING_POLICY = Object.freeze({
  padding: 1.18,
  smoothTime: 0.18,
  minimumDistance: 0.1,
  maximumDistance: 1000,
  teleportThreshold: 50,
  nearPadding: 0.5,
  farPadding: 4,
  preferredDirection: [0.72, 0.32, 1]
});

export function describeSceneCamera(settings={}) {
  const {view=[.27,.55,1.45],center,radius,fov=36,near=.02,far=100,distance,
    controller="main"} = {...settings,...settings.camera};
  const vector=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
  if (!vector(view)||Math.hypot(...view)===0||(center!=null&&!vector(center))||
      ![fov,near,far,radius??1,distance??1].every(v=>Number.isFinite(v)&&v>0)||
      far<=near||fov>=180) throw RangeError("Invalid scene camera");
  return {view,center,radius,fov,near,far,distance,controller};
}

// Fit the sphere to the narrower dimension. Explicit framing and clipping
// planes always win; a tiny prop and a terrain tile need different ranges.
export function frameSceneCamera(camera, boundsRadius, aspect, authored = {}) {
  if(!Number.isFinite(aspect)||aspect<=0||!Number.isFinite(boundsRadius)||boundsRadius<0)
    throw RangeError("Invalid scene bounds or viewport");
  const radius=camera.radius ?? (boundsRadius || 0.4);
  const angle=Math.atan(Math.tan(camera.fov*Math.PI/360)*Math.min(1,aspect));
  const distance=camera.distance ?? (camera.radius!=null
    ? radius*4.16/Math.min(1,aspect) : radius*DEFAULT_CAMERA_FRAMING_POLICY.padding/Math.sin(angle));
  const near=authored.near ?? Math.min(camera.near,distance/100);
  const far=authored.far ?? Math.max(camera.far,distance+radius*8);
  if(!(far>near))throw RangeError("Invalid scene clipping planes");
  return {distance,near,far};
}
