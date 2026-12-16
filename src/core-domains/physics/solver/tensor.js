import { rotateVector, dotVector } from "../detection/detection-math.js";
import { normalizeDetectionQuaternion, normalizeDetectionVector } from "../detection/detection-contracts.js";
import { inverse, product } from "./coupled-joint.js";

export function rotateTensor(principal,rotation,vector) {
  const local=rotateVector(vector,inverse(rotation));
  return rotateVector(local.map((x,i)=>x*principal[i]),rotation);
}
export function bindInertia(body,input) {
  if (input.inversePrincipal===undefined) return;
  const principal=normalizeDetectionVector(input.inversePrincipal,"inverse principal inertia");
  if (principal.some(x=>x<0)) throw new RangeError("Negative inverse inertia");
  const orientation=normalizeDetectionQuaternion(input.inertiaOrientation);
  if (principal.every(x=>x===principal[0])) body.inverseInertia=principal[0];
  else {
    if (principal.includes(0)) throw new RangeError("Unsupported singular inertia");
    body.inversePrincipal=principal;
    body.inertiaOrientation=orientation;
    delete body.inverseInertia;
  }
}
export function applyInverse(body,value) {
  return rotateTensor(body.inversePrincipal,product(body.rotation,body.inertiaOrientation),value);
}
export function angularMass(body,a,b) {
  return body.inversePrincipal ? dotVector(a,applyInverse(body,b)) : body.inverseInertia*dotVector(a,b);
}
