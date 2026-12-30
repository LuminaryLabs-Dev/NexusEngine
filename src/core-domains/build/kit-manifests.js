import registry from './toolchain/kits/toolchain-registry-kit/kit.manifest.js';
import resolution from './toolchain/kits/toolchain-resolution-kit/kit.manifest.js';
import compilerDriver from './compile/kits/compiler-driver-kit/kit.manifest.js';
import hostNative from "./target/host-native/kits/host-native-target-kit/kit.manifest.js";
import kit0 from "./source/kits/project-source-kit/kit.manifest.js";
import kit1 from "./source/kits/source-fingerprint-kit/kit.manifest.js";
import kit2 from "./source/kits/dependency-source-kit/kit.manifest.js";
import kit3 from "./source/kits/source-cache-kit/kit.manifest.js";
import kit4 from "./source/kits/module-graph-kit/kit.manifest.js";
import kit5 from "./analysis/kits/javascript-ast-kit/kit.manifest.js";
import kit6 from "./analysis/kits/type-analysis-kit/kit.manifest.js";
import kit7 from "./analysis/kits/effect-analysis-kit/kit.manifest.js";
import kit8 from "./analysis/kits/dependency-analysis-kit/kit.manifest.js";
import kit9 from "./ir/kits/kit-ir-kit/kit.manifest.js";
import kit10 from "./ir/kits/execution-ir-kit/kit.manifest.js";
import kit11 from "./ir/kits/ir-validation-kit/kit.manifest.js";
import kit12 from "./ir/kits/source-map-kit/kit.manifest.js";
import kit13 from "./classification/kits/portability-classifier-kit/kit.manifest.js";
import kit14 from "./classification/kits/capability-resolution-kit/kit.manifest.js";
import kit15 from "./classification/kits/fallback-selection-kit/kit.manifest.js";
import kit16 from "./orchestration/kits/build-request-kit/kit.manifest.js";
import kit17 from "./orchestration/kits/target-set-kit/kit.manifest.js";
import kit18 from "./orchestration/kits/build-plan-kit/kit.manifest.js";
import kit19 from "./orchestration/kits/build-approval-kit/kit.manifest.js";
import kit20 from "./orchestration/kits/build-execution-kit/kit.manifest.js";
import kit21 from "./orchestration/kits/build-receipt-kit/kit.manifest.js";
import kit22 from "./compile/kits/rust-lowering-kit/kit.manifest.js";
import kit23 from "./compile/kits/javascript-fallback-kit/kit.manifest.js";
import kit24 from "./compile/kits/runtime-abi-kit/kit.manifest.js";
import kit25 from "./compile/kits/native-runtime-link-kit/kit.manifest.js";
import kit26 from "./toolchain/kits/toolchain-source-kit/kit.manifest.js";
import kit27 from "./toolchain/kits/toolchain-discovery-kit/kit.manifest.js";
import kit28 from "./toolchain/kits/toolchain-provision-kit/kit.manifest.js";
import kit29 from "./toolchain/kits/isolated-stage-kit/kit.manifest.js";
import kit30 from "./toolchain/kits/process-execution-kit/kit.manifest.js";
import kit31 from "./target/kits/target-registry-kit/kit.manifest.js";
import kit32 from "./target/web-live/kits/web-live-target-kit/kit.manifest.js";
import kit33 from "./target/web-static/kits/web-static-target-kit/kit.manifest.js";
import kit34 from "./target/openxr/kits/openxr-runtime-kit/kit.manifest.js";
import kit35 from "./target/openxr/kits/openxr-input-kit/kit.manifest.js";
import kit36 from "./target/openxr/kits/openxr-render-kit/kit.manifest.js";
import android from "./target/android/kits/android-target-kit/kit.manifest.js";
import kit37 from "./target/android-xr/kits/android-xr-target-kit/kit.manifest.js";
import kit38 from "./target/pcvr/kits/pcvr-target-kit/kit.manifest.js";
import kit39 from "./artifact/kits/artifact-cache-kit/kit.manifest.js";
import kit40 from "./artifact/kits/artifact-manifest-kit/kit.manifest.js";
import kit41 from "./artifact/kits/artifact-integrity-kit/kit.manifest.js";
import kit42 from "./artifact/kits/artifact-output-kit/kit.manifest.js";
import kit43 from "./proof/kits/project-immutability-kit/kit.manifest.js";
import kit44 from "./proof/kits/cross-runtime-parity-kit/kit.manifest.js";
import kit45 from "./proof/kits/target-validation-kit/kit.manifest.js";
import kit46 from "./compile/kits/web-module-linker-kit/kit.manifest.js";

export const BUILD_ATOMIC_KIT_MANIFESTS = Object.freeze([
  registry,resolution,compilerDriver,
  hostNative,
  kit0,
  kit1,
  kit2,
  kit3,
  kit4,
  kit5,
  kit6,
  kit7,
  kit8,
  kit9,
  kit10,
  kit11,
  kit12,
  kit13,
  kit14,
  kit15,
  kit16,
  kit17,
  kit18,
  kit19,
  kit20,
  kit21,
  kit22,
  kit23,
  kit24,
  kit25,
  kit26,
  kit27,
  kit28,
  kit29,
  kit30,
  kit31,
  kit32,
  kit33,
  kit34,
  kit35,
  kit36,
  android,
  kit37,
  kit38,
  kit39,
  kit40,
  kit41,
  kit42,
  kit43,
  kit44,
  kit45,
  kit46
]);
