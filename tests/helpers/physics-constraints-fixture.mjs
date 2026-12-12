import { createEngine } from "nexusengine";
import { createPhysicsContractsDomain } from "nexusengine/domains/physics/contracts";
import { createPhysicsBodyDomain } from "nexusengine/domains/physics/body";
import { createPhysicsConstraintsDomain } from "nexusengine/domains/physics/constraints";

export function createConstraintsFixture() {
  const engine = createEngine({ kits: [...createPhysicsContractsDomain(), ...createPhysicsBodyDomain(), ...createPhysicsConstraintsDomain()] });
  for (const id of ["a", "b"]) engine.n.physicsBodyRegistry.defineBody({ operationId: `body-${id}`, body: { identity: { id }, type: { kind: "dynamic" } } });
  return { engine, registry: engine.n.physicsConstraintRegistry };
}
export const descriptor = (type = "hinge", id = "joint", extra = {}) => ({ type, id, bodyA: "a", bodyB: "b", ...extra });
