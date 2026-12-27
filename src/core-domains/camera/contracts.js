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
