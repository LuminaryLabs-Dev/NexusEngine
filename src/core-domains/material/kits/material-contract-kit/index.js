import { createDomainKit } from "../../../domain-kit.js";
import {
  MATERIAL_BINDING_KINDS,
  MATERIAL_PARAMETER_TYPES,
  MATERIAL_TEXTURE_VIEW_TYPES,
  materialContract,
  normalizeMaterialContractSnapshot
} from "./contracts.js";

export {
  MATERIAL_BINDING_KINDS,
  MATERIAL_PARAMETER_TYPES,
  MATERIAL_TEXTURE_VIEW_TYPES,
  RENDER_MATERIAL_CONTRACT_SCHEMA,
  materialContract
} from "./contracts.js";

function illuminate(effect, target, run) {
  const id = target.materialId ?? target.id;
  const emissive = effect.emissive ?? target.emissive ?? run.context.emissive;
  if (typeof id !== "string" || !id || !Array.isArray(emissive) || emissive.length !== 3 ||
      !Array.from(emissive).every(v => Number.isFinite(v) && v >= 0))
    throw TypeError("Expected a material target and linear RGB emission");
  const api = run.engine.n.renderMaterialContract;
  const previous = api.getDescriptors("appearance")[id];
  api.setDescriptor("appearance", id, { ...previous, emissive });
  return { kind: "emission", id, emissive };
}

export function createMaterialContractKit(config = {}) {
  return createDomainKit({
    ...config,
    manifestId: "material-contract-kit",
    operations: [{
      id: "material.illuminate", version: "1", effect: "emission", play: illuminate,
      inputs: { target: "object" },
      optionalInputs: { trigger: "object", emissive: "vector3" }, outputs: { started: "object" },
      execute: ({ target, emissive }, run) => ({ started: illuminate({ emissive }, target, run) }),
    }, ...(config.operations ?? [])],
    id: config.id ?? "material-contract-kit",
    domain: "render-material-contract",
    domainPath: "n:material",
    parentDomainPath: null,
    apiName: config.apiName ?? "renderMaterialContract",
    requires: ["n:render"],
    provides: ["n:material", "render:material-contract"],
    purpose: "Define the canonical backend-neutral Render Material execution boundary.",
    owns: ["portable Material execution contract", "binding and parameter vocabulary", "provider ownership boundary"],
    doesNotOwn: ["authored visual meaning", "physical material meaning", "GPU objects", "Shader compilation", "Pipeline execution"],
    initialState: { contractRevision: 1 },
    createApi({ baseApi }) {
      return {
        ...baseApi,
        getContract: materialContract,
        listBindingKinds() {
          return [...MATERIAL_BINDING_KINDS];
        },
        listParameterTypes() {
          return [...MATERIAL_PARAMETER_TYPES];
        },
        listTextureViewTypes() {
          return [...MATERIAL_TEXTURE_VIEW_TYPES];
        },
        loadSnapshot(snapshot) {
          return baseApi.loadSnapshot(normalizeMaterialContractSnapshot(snapshot));
        }
      };
    }
  });
}

export default createMaterialContractKit;
