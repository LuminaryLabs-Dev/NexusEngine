import manifest0 from "./actor/domain.manifest.js";
import manifest1 from "./agent/domain.manifest.js";
import manifest2 from "./asset/domain.manifest.js";
import manifest3 from "./authoring/domain.manifest.js";
import manifest4 from "./build/domain.manifest.js";
import manifest5 from "./camel/domain.manifest.js";
import manifest6 from "./camera/domain.manifest.js";
import manifest7 from "./composition/domain.manifest.js";
import manifest8 from "./compute/domain.manifest.js";
import manifest9 from "./diagnostics/domain.manifest.js";
import manifest10 from "./factory/domain.manifest.js";
import manifest11 from "./harness/domain.manifest.js";
import manifest12 from "./host/domain.manifest.js";
import manifest13 from "./inference/domain.manifest.js";
import manifest14 from "./interaction/domain.manifest.js";
import manifest15 from "./lighting/domain.manifest.js";
import manifest16 from "./material/domain.manifest.js";
import manifest17 from "./mcp/domain.manifest.js";
import manifest18 from "./network/domain.manifest.js";
import manifest19 from "./object/domain.manifest.js";
import manifest20 from "./physics/domain.manifest.js";
import manifest21 from "./policy/domain.manifest.js";
import manifest22 from "./presentation/domain.manifest.js";
import manifest23 from "./render/domain.manifest.js";
import manifest24 from "./runtime/domain.manifest.js";
import manifest25 from "./simulation/domain.manifest.js";
import manifest26 from "./spatial/domain.manifest.js";
import manifest27 from "./world/domain.manifest.js";
import manifest28 from "./xr/domain.manifest.js";
import { flattenCoreDomainManifests } from "./domain-manifest.js";

export const CORE_REGISTRY_SHA256 = "8bf9c89173ae2c9880cc6d40c9e15ab28ba7acbbb3b4ed58f2609d21911f1c86";

export const CORE_DOMAIN_MANIFESTS = Object.freeze([
  manifest0,
  manifest1,
  manifest2,
  manifest3,
  manifest4,
  manifest5,
  manifest6,
  manifest7,
  manifest8,
  manifest9,
  manifest10,
  manifest11,
  manifest12,
  manifest13,
  manifest14,
  manifest15,
  manifest16,
  manifest17,
  manifest18,
  manifest19,
  manifest20,
  manifest21,
  manifest22,
  manifest23,
  manifest24,
  manifest25,
  manifest26,
  manifest27,
  manifest28
]);

export const CORE_DOMAIN_CATALOG = flattenCoreDomainManifests(CORE_DOMAIN_MANIFESTS);

export default CORE_DOMAIN_CATALOG;
