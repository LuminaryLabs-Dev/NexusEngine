import { resolveCalculations } from "../../../analysis/kits/dependency-analysis-kit/services.js";
import {createApplicationKitIr,parseApplication} from "./application.js";
import {
  KIT_IR_SCHEMA,
  contentIntegrity,
  stableJson
} from "../../../contracts.js";

export function createKitIrService() {
  function create({ projectFingerprint, parsedModules, effects, moduleGraph, typeAnalysis, dependencyAnalysis, document }) {
    const effectsByPath = new Map(effects.map((record) => [record.path, record]));
    const graphByPath = new Map(moduleGraph.modules.map((record) => [record.path, record]));
    const functions=resolveCalculations(parsedModules,moduleGraph);
    // Keep a linked program on one compatible calling convention. Numeric
    // expression graphs remain the first choice for independent calculations.
    const byPath = new Map(parsedModules.map(({record}) => [record.path,record]));
    const frameProgram = parsedModules.some(({record})=>record.frameEntry);
    const bodies = !frameProgram && parsedModules.some(({record}) =>
      record.checkedFunctions?.length && functions.surface(record.path).diagnostics.length);
    const modules = parsedModules.map(({ record }) => {
      const effect = effectsByPath.get(record.path);
      const graph = graphByPath.get(record.path);
      const useFrames = frameProgram && record.explicitBuildMode === "native";
      const useBodies = bodies && !useFrames && !!record.checkedFunctions?.length;
      let native = record.explicitBuildMode && record.explicitBuildMode!=="native"
        ? {functions:[],diagnostics:[],split:false} : functions.surface(record.path);
      if (useBodies && !native.diagnostics.some(d=>d.code==="native-call-depth")) native={functions:record.checkedFunctions,diagnostics:[],split:false};
      if (useFrames) {
        const diagnostics = [...record.frameDiagnostics];
        const pending = new Map();
        for (const fn of record.frameFunctions) {
          if (pending.has(fn.name)) diagnostics.push({code:"duplicate-native-function",name:fn.name});
          const dependencies = new Set();
          pending.set(fn.name, dependencies);
          const expressions = fn.writes ? [...fn.writes] : [fn.expression];
          while (expressions.length) {
            const expr = expressions.pop();
            if (!expr || typeof expr !== "object") continue;
            if (expr.kind === "call") {
              const path = expr.specifier ? graph?.imports.find(item => item.specifier === expr.specifier)?.resolved : record.path;
              const target = byPath.get(path)?.frameFunctions.find(item => item.name === expr.name);
              if (!target || target.writes || target.parameters.length !== expr.values.length)
                diagnostics.push({code:"invalid-native-call",name:expr.name});
              if (path === record.path) dependencies.add(expr.name);
            }
            expressions.push(...Object.values(expr));
          }
        }
        while (pending.size) {
          const remaining = pending.size;
          for (const [name,deps] of pending) if (![...deps].some(dep => pending.has(dep))) pending.delete(name);
          if (pending.size === remaining) {
            diagnostics.push({code:"recursive-native-call",names:[...pending.keys()]});
            break;
          }
        }
        native={functions:diagnostics.length?[]:record.frameFunctions,diagnostics,split:false};
      }
      return Object.freeze({
        id: `module:${record.path}`,
        path: record.path,
        language: record.language,
        astHash: record.astHash,
        statementCount: record.statementCount,
        exports: record.exportedNames,
        explicitBuildMode: record.explicitBuildMode,
        nativeFunctions: native.functions,
        split: native.split,
        nativeDiagnostics: native.diagnostics,
        nativeImports: useBodies ? record.nativeImports : [],
        imports: Object.freeze((graph?.imports ?? []).map(({ position, ...entry }) => entry)),
        sites:effect?.sites??[],
        effects: effect?.effects ?? Object.freeze([]),
        unsupported: effect?.unsupported ?? Object.freeze([]),
        diagnostics: record.diagnostics
      });
    }).sort((left, right) => left.path.localeCompare(right.path));
    const payload = {
      schema: KIT_IR_SCHEMA, ...(document&&{document}),
      projectFingerprint: projectFingerprint.contentHash,
      modules,
      compiler: typeAnalysis.compiler,
      typeDiagnostics: typeAnalysis.diagnostics,
      dependencies: dependencyAnalysis
    };
    return Object.freeze({
      ...payload,
      contentHash: contentIntegrity(stableJson(payload))
    });
  }

  return Object.freeze({ create,parseApplication,application:createApplicationKitIr });
}

export default createKitIrService;
