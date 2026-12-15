import { evaluateConstraintBreak, normalizeConstraintDescriptor } from "../constraints/constraints-contracts.js";

// Solve one generalized coordinate. The caller projects the two body velocities
// and inverse masses (inverse inertias for rotations) into the joint frame.
export function solveJointRow(input, { position, velocityA, velocityB, inverseA, inverseB, step, tickId }) {
  const { type, parameters: p, breakPolicy } = normalizeConstraintDescriptor(input);
  const inverse = inverseA + inverseB;
  const speed = velocityB - velocityA;
  if (![position, velocityA, velocityB, inverseA, inverseB, step, inverse, speed].every(Number.isFinite)
      || inverseA < 0 || inverseB < 0 || step <= 0) throw new RangeError("Invalid projected joint state");
  const angular = p.mode === "angular";
  const impulse = projectJointImpulse(type, p, position, speed, inverse, step);
  const measurement = { [angular ? "torque" : "force"]: jointEffort(p, impulse, step), tickId: tickId ?? 0 };
  const evaluation = evaluateConstraintBreak(breakPolicy, measurement);
  const nextA = velocityA - inverseA * impulse;
  const nextB = velocityB + inverseB * impulse;
  if (![nextA, nextB].every(Number.isFinite)) throw new RangeError("Joint velocity overflow");
  return { velocityA: nextA, velocityB: nextB, impulse, evaluation };
}

// Speed excludes this row's accumulated impulse. Return the new total.
export function projectJointImpulse(type, p, position, speed, inverse, step) {
  const angular = p.mode === "angular";
  const cap = (angular ? p.maxTorque : p.maxForce) * step;
  let requested;
  switch (type) {
    case "motor":
      requested = inverse ? (p.targetVelocity - speed) / inverse : 0;
      break;
    case "spring":
    case "drive": {
      // Backward Euler damps stiff springs without substepping.
      const target = type === "drive" ? p.targetPosition : p.rest;
      const force = p.stiffness * (target - position - step * speed) + p.damping * ((p.targetVelocity ?? 0) - speed);
      requested = step * force / (1 + step * inverse * (p.damping + step * p.stiffness));
      break;
    }
    case "limit":
    case "distance": {
      if (type === "distance" && position < 0) throw new RangeError("Negative distance");
      const predicted = position + step * speed;
      const bound = Math.max(p.minimum ?? p.minimumDistance, Math.min(p.maximum ?? p.maximumDistance, predicted));
      requested = inverse ? (bound - predicted) / step / inverse : 0;
      break;
    }
    default:
      throw new RangeError("Multi-axis joint requires a coupled solver: " + type);
  }
  if (!Number.isFinite(requested)) throw new RangeError("Joint impulse overflow");
  const bounded = type === "motor" || type === "drive";
  return !inverse ? 0 : bounded ? Math.max(-cap, Math.min(cap, requested)) : requested;
}

// Preserve exact equality at a saturated drive or motor limit. Dividing
// the impulse by dt a second time can round below the configured threshold.
export function jointEffort(p, impulse, step) {
  const cap = p.mode === "angular" ? p.maxTorque : p.maxForce;
  const applied = Math.abs(impulse);
  return applied > 0 && applied === cap * step ? cap : applied / step;
}
