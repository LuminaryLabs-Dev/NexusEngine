import { defineBuildSubdomainManifest } from "../../manifest-input.js";

export const subdomainManifest = defineBuildSubdomainManifest({
  id: "target-android-build-domain",
  domainPath: "n:build:target:android",
  parentDomainPath: "n:build:target",
  label: "Android Target",
  responsibility: "Own offline Android application packaging and verified deployment.",
  owns: ["Own offline Android application packaging and verified deployment."],
  forbiddenResponsibilities: ["application runtime ownership", "project source mutation", "authored product behavior"],
  requires: ["n:build:target"],
  provides: ["n:build:target:android"],
  proofReferences: ["src/core-domains/build/tests/android-package.mjs","src/core-domains/build/tests/android-toolchain.mjs"]
});

export default subdomainManifest;
