// Device samples in metres, seconds, right-handed XYZ and XYZW rotations.
// No browser globals or device handles retained by the rig.
const xyz = p => [p.x,p.y,p.z];
const poseOf = t => ({tracked:true,position:xyz(t.position),rotation:[...xyz(t.orientation), t.orientation.w]});
const button = (pad,index) => !!pad?.buttons?.[index]?.pressed;
const stick = n => Math.abs(n || 0) < .14 ? 0 : Math.max(-1, Math.min(1,n));
const sideNames = ["left","right"];

export function sampleWebXR(xrFrame, space, {frame,dt,targets,resolve} = {}) {
  const viewer = xrFrame.getViewerPose(space);
  const hands = {left:{tracked:false}, right:{tracked:false}};
  const move = [0,0,0];
  if (viewer) for (const source of xrFrame.session.inputSources) {
    const side = source.handedness;
    if (!sideNames.includes(side)) continue;
    const ray = source.targetRaySpace && xrFrame.getPose(source.targetRaySpace, space);
    const grip = source.gripSpace && xrFrame.getPose(source.gripSpace, space);
    const joints = {};
    if (source.hand) for (const [name,joint] of source.hand) {
      const sample = xrFrame.getJointPose(joint,space);
      if (sample) joints[name] = poseOf(sample.transform);
    }
    const pose = joints.wrist ?? ((grip || ray) && poseOf((grip || ray).transform));
    if (!pose) continue;
    const index = joints["index-finger-tip"], thumb = joints["thumb-tip"];
    if (source.hand && !(index && thumb && joints.wrist)) continue;
    const pinch = index && thumb && Math.hypot(...index.position.map((n,i) => n-thumb.position[i])) < .024;
    const grab = !!pinch || button(source.gamepad,1);
    const hand = {...pose,tracked:true,joints,ray:ray ? poseOf(ray.transform) : null,
      pressed:grab || button(source.gamepad,0), intent:grab ? "grab" : "select"};
    hands[side] = {...hand,targetId:resolve?.(side,hand) ?? null};
    const axes = source.gamepad?.axes;
    if (axes && side === "left") {
      move[0] = stick(axes.at(-2)); move[2] = stick(axes.at(-1));
    }
  }
  return {frame,dt,targets,hands,move,head:viewer ? poseOf(viewer.transform) : {tracked:false}};
}

// OpenXR host supplies poses already located relative to its chosen play space.
export function sampleOpenXR({frame,dt,targets,head,hands={},move,resolve}) {
  const output = {};
  for (const side of sideNames) {
    const pose = hands[side];
    if (!pose || pose.active === false || pose.tracked === false || !head || head.tracked === false) {
      output[side] = {tracked:false};
      continue;
    }
    const grab = pose.squeeze >= .5;
    output[side] = {...pose, tracked:true, intent:pose.intent ?? (grab ? "grab" : "select"),
      pressed:pose.pressed ?? (grab || !!pose.select), targetId:resolve ? resolve(side,pose) : pose.targetId ?? null};
  }
  return {frame,dt,targets,head:head ?? {tracked:false},hands:output,move};
}

export function sampleDesktop({frame,dt,keys=[],hand="right",targetId=null,grab=false,use=false,point,targets,head}={}) {
  const down = new Set(keys);
  const axis = (a,b) => Number(down.has(a))-Number(down.has(b));
  return {frame,dt,targets,head,move:[axis("KeyD","KeyA"),axis("Space","ControlLeft"),axis("KeyS","KeyW")],
    hands:{[hand]:{position:point,targetId,tracked:true,intent:grab?"grab":"select",pressed:!!(grab || use || down.has("KeyF"))}}};
}

export function sampleTouch({move=[0,0,0],contact=false,grip=false,...options}={}) {
  return {...sampleDesktop({...options,use:contact,grab:grip && contact}),move};
}

export function sampleGamepad(pad, options={}) {
  if (!pad || pad.connected === false) return {frame:options.frame, dt:options.dt,hands:{},move:[0,0,0]};
  return {...sampleDesktop({...options,grab:button(pad,7),use:button(pad,2)}),
    move:[stick(pad.axes[0]),Number(button(pad,0))-Number(button(pad,1)),stick(pad.axes[1])]};
}

export function createSimulatedXR(frames) {
  const samples = structuredClone(frames);
  let index = 0;
  return {next:()=>structuredClone(samples[index++]),reset:()=>{index=0;}};
}

export async function pulse(source, intensity=.3, milliseconds=30) {
  const actuator = source?.gamepad?.hapticActuators?.[0];
  if (!actuator?.pulse) return false;
  try {
    return !!(await actuator.pulse(Math.min(1, Math.max(0,intensity)), Math.min(1000, Math.max(0,milliseconds))));
  } catch { return false; }
}
