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
      return Object.freeze({
        schema: "nexusengine.native-runtime-link/1",
        target,
        generatedRuntime,
        libraries: Object.freeze([openxrSource, ...(quickJsSource ? [quickJsSource] : [])]),
        arguments: Object.freeze([]),
        ready: Boolean(generatedRuntime && openxrSource)
      });
    }
  });
}

export default createNativeRuntimeLinkService;
