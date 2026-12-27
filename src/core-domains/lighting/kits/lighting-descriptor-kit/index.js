import {createLightingDescriptor} from "../../descriptors.js";
import { createDomainKit } from "../../../domain-kit.js";
export function createLightingDescriptorKit(config = {}) {
  return createDomainKit({
    ...config,
    operations:[{id:"lighting.describe",version:"1",pure:true,inputs:{light:"object"},outputs:{light:"object"},
      execute:({light})=>({light:createLightingDescriptor(light)})},...config.operations??[]],
    manifestId: "lighting-descriptor-kit",
    id: config.id ?? "lighting-descriptor-kit",
    domain: "lighting-description",
    domainPath: "n:lighting",
    parentDomainPath: null,
    apiName: "lightingDescriptions",
    purpose: "Own portable lighting descriptions.",
    owns: ["lighting descriptions"],
    doesNotOwn: ["provider execution"]
  });
}
