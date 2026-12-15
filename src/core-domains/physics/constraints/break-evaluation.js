// Internal only. The descriptor owner validates thresholds and the caller
// supplies a safe tick and nonnegative, finite reaction magnitudes.
export function evaluateNormalizedBreak(policy,measurement) {
  const {enabled,force,schema,torque} = policy;
  const forceExceeded = enabled && force !== null && measurement.force >= force;
  const torqueExceeded = enabled && torque !== null && measurement.torque >= torque;
  return {
    forceExceeded,
    measurement: {force:measurement.force,schema:measurement.schema,tickId:measurement.tickId,torque:measurement.torque},
    policy: {enabled,force,schema,torque},
    shouldBreak: forceExceeded || torqueExceeded,
    torqueExceeded
  };
}
