import { resolveWorldContact } from "./contracts.js";

// Project an existing contact (or authored production data) into effect inputs.
// impactForce from the ground solver is a response metric, not energy in joules.
export const impactOperation = {
  id: "physics.impact", version: "1",
  inputs: { position: "vector3" },
  optionalInputs: { force: "number", distance: "number", energy: "number", mass: "number",
    velocity: "vector3", radius: "number", normal: "vector3" },
  outputs: { position: "vector3", velocity: "vector3", energy: "number", region: "object" },
  execute({ position, force, ...settings }, { context }) {
    const { normal = [0, 1, 0], mass, distance, energy, velocity, radius } = { ...context.impact, ...settings };
    if (!Array.isArray(normal) || normal.length !== 3 || !normal.every(Number.isFinite) ||
        !Math.hypot(...normal) || !Number.isFinite(radius) || radius <= 0 || force < 0)
      throw RangeError("Expected a positive impact radius, nonzero normal and nonnegative force");
    const axis = normal.map(v => v / Math.hypot(...normal));
    // Production can supply measured energy directly or work over the stopping distance.
    const work = energy ?? (Number.isFinite(distance) ? force * distance : NaN);
    if (!Number.isFinite(work) || work < 0 || (!velocity && !(Number.isFinite(mass) && mass > 0)))
      throw RangeError("Impact requires energy or work distance, and ejection velocity or effective mass");
    return { position, energy: work, region: { center: position, normal: axis, radius },
      velocity: velocity ?? axis.map(n => n * Math.sqrt(2 * work / mass)) };
  },
};

export function createWorldContactServices(baseApi, config, realtimeEvents) {
  return {
    resolve(command = {}) {
      let impact;
      const receipt = baseApi.applyCommand(command, (state, request) => {
        const result = resolveWorldContact(state, request, config);
        if (result.transitions.includes("impact")) {
          const { x, z } = result.correction.position;
          impact = { result, position: [x, result.contact.groundHeight, z], force: result.contact.impactForce };
        }
        return {
          patch: { bounds: request.bounds ?? state.bounds, grounded: result.contact.grounded, stability: result.contact.stability, contact: result.contact, correction: result.correction, recoveryRequired: result.recoveryRequired, sequence: result.sequence, lastResult: result },
          result,
          events: result.transitions.map((transition) => ({ name: transition.replaceAll("-", ""), payload: { result } }))
        };
      });
      if (impact) realtimeEvents?.dispatch("physics.impact", impact);
      return receipt;
    },
    getContact: () => baseApi.getState().contact,
    getCorrection: () => baseApi.getState().correction
  };
}
