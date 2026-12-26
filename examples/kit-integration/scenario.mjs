import { createEngine } from "nexusengine";
import { createDataKit } from "nexusengine/domains/runtime/data";
import { createScheduleKit } from "nexusengine/domains/runtime/schedule";
import { createAuthoringDomain } from "nexusengine/domains/authoring";
import * as interaction from "nexusengine/domains/interaction";
import { createSimulationKit, createParticleSystemKit, createWorldContactKit } from "nexusengine/domains/simulation";
import { createSimulationPhysicsContractKit } from "nexusengine/domains/simulation/physics";
import { createProceduralSpatialDomain, createVectorMathKit } from "nexusengine/domains/spatial";
import { createCameraKit } from "nexusengine/domains/camera";
import { createRenderDomain } from "nexusengine/domains/render";
import { createMaterialContractKit } from "nexusengine/domains/material";
import * as physics from "nexusengine/domains/physics";

export function createReferenceEngine({ sequence } = {}) {
  const entry = interaction.interactionDomainManifest.publicKits.find(kit => kit.id === "interaction-kit");
  return createEngine({ sequence, kits: [
    createDataKit(), createScheduleKit({ frameReceiptPrefix: "clock-" }),
    ...createAuthoringDomain(), ...createRenderDomain(), createMaterialContractKit(),
    ...physics.createPhysicsContractsDomain(), ...physics.createPhysicsBodyDomain(),
    ...physics.createPhysicsShapeDomain(), ...physics.createPhysicsMaterialDomain(),
    ...physics.createPhysicsColliderDomain(), ...physics.createPhysicsDetectionDomain(),
    ...physics.createPhysicsContactDomain(), createSimulationKit(),
    createSimulationPhysicsContractKit(), createWorldContactKit(),
    ...createProceduralSpatialDomain(), createVectorMathKit(),
    createParticleSystemKit({ seed: 218, tickSeconds: 1/30, maxParticles: 1200 }),
    interaction[entry.source.exportName](), createCameraKit({ smoothing: { controllers: [{ id: "main" }] } }),
  ] });
}

// A tapered, closed rock in local coordinates. The top face is the impact plane.
function prism(n, radius, depth) {
  const vertices = [], faces = [];
  const ring = (level, i) => "p" + level + "-" + (i % n);
  for (const level of [0,1]) {
    const ids = [];
    for (let i = 0; i < n; i++) {
      const a = i * Math.PI * 2 / n, r = radius * (1 + 0.08 * level);
      ids.push(ring(level,i));
      vertices.push({ id: ring(level,i), position: [r*Math.cos(a), -level*depth, r*Math.sin(a)] });
    }
    faces.push({ id: "end" + level, vertices: level ? ids : ids.reverse() });
  }
  for (let i = 0; i < n; i++)
    faces.push({ id: "wall" + i, vertices: [ring(0,i), ring(0,i+1), ring(1,i+1), ring(1,i)] });
  return { vertices, faces, attributes: [] };
}

export function impactSettings() {
  return {
    impact: { radius: 2.3, mass: 1.5, distance: 0.2 },
    geometry: { source: prism(12, 2.6, 0.46), separation: 0.065, fragments: 17, toughness: 1.1 },
    particles: { velocityScale: 0.86, definition: { id: "embers", emitters: [{
      id: "sparks", count: 85, lifetimeTicks: 38, layer: 2,
      velocity: { min: [-2.7,-1,-2.7], max: [2.7,2,2.7] }, acceleration: [0,-9,0],
    }] } },
  };
}
export const impactInputs = { position: [0,0,0], force: 104, temperature: 1380, seed: 371 };

export function eruptionInputs() {
  return {
    player: { id: "player" }, crater: { id: "crater", position: [0,0.06,0], emissive: [1,0.14,0.015] },
    valve: { id: "valve" }, shakeDuration: 1.25, escapeWindow: 5,
    steamEffect: { kind: "particles", definition: { id: "steam", emitters: [{
      id: "mist", layer: 1, count: 8, bursts: 24, intervalTicks: 2, lifetimeTicks: 70,
      position: { min: [-0.8,0,-0.8], max: [0.8,0,0.8] },
      velocity: { min: [-0.55,1.4,-0.55], max: [0.55,2.4,0.55] }, acceleration: [0.22,0,0],
    }] } },
    eruptionEffect: { kind: "particles", definition: { id: "ejecta", emitters: [{
      id: "lava", layer: 3, count: 18, bursts: 20, intervalTicks: 3, lifetimeTicks: 65,
      velocity: { min: [-3.6,3.2,-3.6], max: [3.6,8.4,3.6] }, acceleration: [0,-9.8,0],
    }] } },
  };
}

// The host supplies spatial samples. Physics owns contact detection and transitions.
export function enterCrater(n, { player, crater }) {
  const pair = { proxyAId: "a", proxyBId: "b", colliderAId: player.id, colliderBId: crater.id };
  const hit = physics.detectNarrowPhase({
    shapeA: { id: "a", type: "sphere", radius: 0.35 }, poseA: { position: [0,0,1.6] },
    shapeB: { id: "b", type: "sphere", radius: 2 }, poseB: { position: crater.position },
  });
  const contact = n.physicsContactManifold.build(pair, [hit], true);
  n.interaction.routeContacts(n.physicsContactPersistence.diff([], [contact]));
}

export function activateValve(n, { player, valve }, frame) {
  const action = { id: player.id, targetId: valve.id, intent: "select" };
  n.interaction.stepInteractor({ ...action, frame, pressed: true });
  n.interaction.stepInteractor({ ...action, frame: frame + 1, pressed: false });
}
