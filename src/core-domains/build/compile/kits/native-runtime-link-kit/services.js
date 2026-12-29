import { frameContract } from "../runtime-abi-kit/services.js";
export function createNativeRuntimeLinkService() {
  return Object.freeze({
    resolve(target, capabilities) {
      const selected=capabilities.resolved;
      const required=new Set(selected.map(b=>b.capability));
      const ready=capabilities.ok&&selected.every(b=>b.contract===b.capability+"/1"&&
        b.requires.every(dep=>required.has(dep)));
      return Object.freeze({target,ready,fingerprint:capabilities.fingerprint,
        libraries:[...new Set(selected.map(b=>b.provider))]});
    },
    plan({ target, generatedRuntime, openxrSource, quickJsSource = null }) {
      const frame = generatedRuntime?.frame;
      const library = target === "android-xr" ? "libnexus_generated_runtime.so" : "nexus_generated_runtime.dll";

      return Object.freeze({
        schema: "nexusengine.native-runtime-link/1",
        target,
        generatedRuntime,
        ...(frame ? {library, symbols: Object.freeze(["nexus_validate_package", frame.symbol, frameContract.lifecycleSymbol])} : {}),
        libraries: Object.freeze([openxrSource, ...(quickJsSource ? [quickJsSource] : [])]),
        arguments: Object.freeze([]),
        ready: Boolean(generatedRuntime && openxrSource && (!frame || (frame.version === frameContract.version && frame.symbol === (frame.sizes?.resources ? frameContract.resourceSymbol : frameContract.symbol))))
      });
    }
  });
}

export default createNativeRuntimeLinkService;
