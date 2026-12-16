import { createDomainKit } from "../../../domain-kit.js";

export function createSpatialKit(config = {}) {
  return createDomainKit({
    ...config,
    manifestId: "spatial-contract-kit",
    id: config.id ?? "spatial-contract-kit",
    domain: "spatial",
    domainPath: config.domainPath ?? "n:spatial",
    apiName: config.apiName ?? "spatial",
    purpose: "Transforms, bounds, zones, coordinate spaces, distance checks, and spatial query descriptors.",
    owns: ["transforms", "bounds", "zones", "coordinate spaces", "distance descriptors", "ray/volume query descriptors"],
    doesNotOwn: ["scene graph identity", "physics resolution"],
    createApi(context) {
      const {readState,commitStream}=context;
      return {
        ...config.createApi?.(context),
        descriptorRevision:()=>readState().sequence,
        commitTransforms(group,id,transforms) {
          const state=readState(), records=Object.create(null);
          if (![group,id].every(key=>typeof key==="string" && key.trim())) throw new TypeError("Invalid transform group");
          for(const key of Object.keys(transforms)) {
            const {position,rotation,scale}=transforms[key];
            if (!key || !Array.isArray(position) || position.length!==3 || !Array.isArray(scale) || scale.length!==3 ||
              !Array.isArray(rotation) || rotation.length!==4 || ![...position,...rotation,...scale].every(Number.isFinite) ||
              Math.abs(Math.hypot(...rotation)-1)>1e-8) throw new TypeError("Invalid Spatial transform");
            records[key]={position:position.slice(),rotation:rotation.slice(),scale:scale.slice()};
          }
          const descriptors={...state.descriptors,[group]:{...state.descriptors?.[group],[id]:records}};
          commitStream(state,{descriptors},{group,id,count:Object.keys(records).length});
          return readState().sequence;
        }
      };
    },
    metadata: { ...(config.metadata ?? {}), piecesFirst: true }
  });
}
