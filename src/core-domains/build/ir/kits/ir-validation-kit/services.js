export function createIrValidationService() {
  function validate(kitIr, executionIr) {
    const errors = [...(executionIr.linkDiagnostics??[])];
    if (kitIr.schema !== "nexusengine.kit-ir/1") errors.push({ code: "invalid-kit-ir-schema" });
    if (executionIr.schema !== "nexusengine.execution-ir/1") errors.push({ code: "invalid-execution-ir-schema" });
    if (executionIr.sourceKitIrHash !== kitIr.contentHash) errors.push({ code: "ir-lineage-mismatch" });
    if (executionIr.cycles.length) errors.push({ code: "module-cycle", cycles: executionIr.cycles });
    const available = new Set();
    for(const fn of executionIr.functions??[]) {
      if(available.has(fn.key)||fn.dependencies.some(key=>!available.has(key)))
        errors.push({code:"invalid-function-dependency",key:fn.key});
      available.add(fn.key);
    }
    for (const module of kitIr.modules) {
      if (module.diagnostics.some((diagnostic) => diagnostic.category === "error")) {
        errors.push({ code: "parse-error", path: module.path, diagnostics: module.diagnostics });
      }
      if (module.unsupported.length) {
        errors.push({ code: "unsupported-effect", path: module.path, effects: module.unsupported });
      }
      if (module.explicitBuildMode === "native" && module.nativeDiagnostics.length) {
        errors.push({ code: "unsupported-native-surface", path: module.path, diagnostics: module.nativeDiagnostics });
      }
    }
    if (!kitIr.dependencies.ok) {
      errors.push({
        code: "dependency-closure-incomplete",
        unresolved: kitIr.dependencies.unresolved,
        missingRelativeImports: kitIr.dependencies.missingRelativeImports
      });
    }
    return Object.freeze({ ok: errors.length === 0, errors: Object.freeze(errors) });
  }

  function application(kitIr,executionIr){const errors=[...(kitIr.diagnostics??[])];if(kitIr.schema!=='nexusengine.application-kit-ir/1'||executionIr.schema!=='nexusengine.application-execution-ir/1'||executionIr.sourceKitIrHash!==kitIr.contentHash)errors.push({code:'application-ir-lineage'});if(new Set(executionIr.functions.map(item=>item.id)).size!==executionIr.functions.length)errors.push({code:'application-function-identity'});return Object.freeze({ok:errors.length===0,errors});}
  function applicationBundle(bundle){const errors=[...bundle.diagnostics];if(bundle.schema!=='nexusengine.application-bundle-ir/1')errors.push({code:'application-bundle-schema'});if(new Set(bundle.modules.map(module=>module.entry)).size!==bundle.modules.length)errors.push({code:'application-module-identity'});return Object.freeze({ok:errors.length===0,errors});}
  return Object.freeze({ validate,application,applicationBundle });
}

export default createIrValidationService;
