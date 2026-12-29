import { functionGraph } from "./functions.js";
import { frameSurface } from "./frame.js";
import path from "node:path";
import {parseNativeBody} from "./native-body.js";
import ts from "@typescript/typescript6";

import { contentIntegrity } from "../../../contracts.js";

const SCRIPT_KINDS = new Map([
  [".js", ts.ScriptKind.JS],
  [".jsx", ts.ScriptKind.JSX],
  [".mjs", ts.ScriptKind.JS],
  [".cjs", ts.ScriptKind.JS],
  [".ts", ts.ScriptKind.TS],
  [".mts", ts.ScriptKind.TS],
  [".cts", ts.ScriptKind.TS],
  [".tsx", ts.ScriptKind.TSX]
]);

function diagnosticRecord(diagnostic, sourceFile) {
  const start = Number(diagnostic.start ?? 0);
  const location = sourceFile?.getLineAndCharacterOfPosition(start);
  return Object.freeze({
    code: Number(diagnostic.code),
    category: ts.DiagnosticCategory[diagnostic.category]?.toLowerCase() ?? "unknown",
    message: ts.flattenDiagnosticMessageText(diagnostic.messageText, "\n"),
    line: location ? location.line + 1 : null,
    column: location ? location.character + 1 : null
  });
}

function exportedNames(sourceFile) {
  const names = [];
  for (const statement of sourceFile.statements) {
    const modifiers = ts.canHaveModifiers(statement) ? ts.getModifiers(statement) ?? [] : [];
    if (!modifiers.some((modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword)) continue;
    if (statement.name?.text) names.push(statement.name.text);
    if (ts.isVariableStatement(statement)) {
      for (const declaration of statement.declarationList.declarations) {
        if (ts.isIdentifier(declaration.name)) names.push(declaration.name.text);
      }
    }
  }
  return [...new Set(names)].sort();
}

function explicitBuildMode(sourceFile) {
  for (const statement of sourceFile.statements) {
    if (!ts.isVariableStatement(statement)) continue;
    const modifiers = ts.canHaveModifiers(statement) ? ts.getModifiers(statement) ?? [] : [];
    if (!modifiers.some((modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword)) continue;
    for (const declaration of statement.declarationList.declarations) {
      if (!ts.isIdentifier(declaration.name) || declaration.name.text !== "nexusBuildMode") continue;
      if (declaration.initializer && ts.isStringLiteral(declaration.initializer)) {
        return declaration.initializer.text;
      }
    }
  }
  return null;
}

function sourceLocation(sourceFile, node) {
  const location = sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile));
  return Object.freeze({ line: location.line + 1, column: location.character + 1 });
}

function nativeSurface(sourceFile, mode, requireTypes = false) {
  if (mode !== "native") return Object.freeze({ functions: Object.freeze([]), diagnostics: Object.freeze([]) });
  const functions = [];
  const diagnostics = [];
  const addDiagnostic = (code, statement, message) => diagnostics.push(Object.freeze({
    code,
    category: "error",
    message,
    ...sourceLocation(sourceFile, statement)
  }));

  const signatures=new Map();
  for(const statement of sourceFile.statements)if(ts.isImportDeclaration(statement)&&!statement.importClause?.isTypeOnly){
    if(!statement.importClause||!ts.isStringLiteral(statement.moduleSpecifier)||!statement.moduleSpecifier.text.startsWith('.')||statement.importClause?.name||statement.importClause?.namedBindings&&!ts.isNamedImports(statement.importClause.namedBindings)){addDiagnostic('native-import-profile',statement,'Native imports currently require relative named numeric functions');continue;}
    for(const element of statement.importClause?.namedBindings?.elements??[]){if(!element.isTypeOnly)signatures.set(element.name.text,{arity:null,imported:true});}
  }
  for(const statement of sourceFile.statements)if(ts.isFunctionDeclaration(statement)&&statement.name){if(signatures.has(statement.name.text))addDiagnostic('native-function-duplicate',statement,'Duplicate native function declarations are not supported');signatures.set(statement.name.text,{arity:statement.parameters.length});}
  for (const statement of sourceFile.statements) {
    const modifiers = ts.canHaveModifiers(statement) ? ts.getModifiers(statement) ?? [] : [];
    const exported = modifiers.some((modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword);
    if(ts.isImportDeclaration(statement))continue;
    if (ts.isVariableStatement(statement)) {
      const declarations = statement.declarationList.declarations;
      const onlyMode = declarations.length === 1
        && ts.isIdentifier(declarations[0].name)
        && declarations[0].name.text === "nexusBuildMode";
      if (!exported || !onlyMode) addDiagnostic("native-top-level-variable", statement, "Native modules only allow the exported nexusBuildMode variable.");
      continue;
    }
    if (!ts.isFunctionDeclaration(statement) || !statement.name || !statement.body) {
      addDiagnostic("native-top-level-statement", statement, "Native modules require numeric function declarations and the optional exported nexusBuildMode marker.");
      continue;
    }
    if(modifiers.some(modifier=>modifier.kind===ts.SyntaxKind.DefaultKeyword)){addDiagnostic('native-default-export',statement,'Native default exports require an explicit module-value ABI');continue;}
    if (statement.asteriskToken || modifiers.some((modifier) => modifier.kind === ts.SyntaxKind.AsyncKeyword)) {
      addDiagnostic("native-function-control-flow", statement, `Native function ${statement.name.text} cannot be async or a generator.`);
      continue;
    }
    if(requireTypes && ((statement.type??ts.getJSDocReturnType(statement))?.kind!==ts.SyntaxKind.NumberKeyword || statement.parameters.some(parameter=>(parameter.type??ts.getJSDocType(parameter))?.kind!==ts.SyntaxKind.NumberKeyword))) {
      addDiagnostic('native-type-contract-required',statement,`Automatic native lowering requires explicit numeric parameter and return types for ${statement.name.text}.`);
      continue;
    }
    const parameters = [];
    let invalidParameter = false;
    for (const parameter of statement.parameters) {
      if (!ts.isIdentifier(parameter.name) || parameter.dotDotDotToken || parameter.initializer || parameter.questionToken) {
        invalidParameter = true;
        break;
      }
      const type = parameter.type?.getText(sourceFile);
      if (type && type !== "number") {
        invalidParameter = true;
        break;
      }
      parameters.push(parameter.name.text);
    }
    if (invalidParameter || new Set(parameters).size !== parameters.length) {
      addDiagnostic("native-function-parameter", statement, `Native function ${statement.name.text} requires unique numeric parameters without defaults.`);
      continue;
    }
    try {
      const body=parseNativeBody(sourceFile,statement,parameters,signatures);
      functions.push(Object.freeze({
        name: statement.name.text,
        exported,
        parameters: Object.freeze(parameters),
        ...(body.length===1&&body[0].kind==='return'?{expression:body[0].value}:{}),
        body,
        ...sourceLocation(sourceFile, statement)
      }));
    } catch (error) {
      addDiagnostic("native-function-expression", error.node??statement, `${statement.name.text}: ${error.message}`);
    }
  }
  return Object.freeze({
    functions: Object.freeze(functions.sort((left, right) => left.name.localeCompare(right.name))),
    diagnostics: Object.freeze(diagnostics)
  });
}

export function createJavascriptAstService() {
  function parse(file) {
    const text = file.bytes.toString("utf8");
    const extension = path.extname(file.path).toLowerCase();
    const sourceFile = ts.createSourceFile(
      file.path,
      text,
      ts.ScriptTarget.ESNext,
      true,
      SCRIPT_KINDS.get(extension) ?? ts.ScriptKind.Unknown
    );
    const diagnostics = sourceFile.parseDiagnostics.map((diagnostic) => diagnosticRecord(diagnostic, sourceFile));
    const buildMode = explicitBuildMode(sourceFile);
    const typed = buildMode === "native" || buildMode === null;
    const graph = typed ? functionGraph([sourceFile]).surface(file.path) : {functions:[],diagnostics:[]};
    const checked = typed ? nativeSurface(sourceFile, "native", buildMode === null) : null;
    const checkedFunctions = checked && checked.diagnostics.length===0 &&
      !graph.diagnostics.some(d=>d.code==="native-call-depth")
      ? checked.functions.map(fn=>({...fn,checked:true})) : [];
    const frameEntry = buildMode === "native" && sourceFile.statements.some(s=>ts.isFunctionDeclaration(s)&&s.name?.text==="nexusFrame");
    const frame = buildMode === "native" ? frameSurface(sourceFile, "native") : null;
    const native = frameEntry ? frame : graph.diagnostics.length && checkedFunctions.length
      ? {functions:checkedFunctions,diagnostics:[]} : graph;
    const record = Object.freeze({
      path: file.path,
      language: [".ts", ".tsx", ".mts", ".cts"].includes(extension) ? "typescript" : "javascript",
      scriptKind: ts.ScriptKind[sourceFile.scriptKind] ?? String(sourceFile.scriptKind),
      statementCount: sourceFile.statements.length,
      exportedNames: Object.freeze(exportedNames(sourceFile)),
      explicitBuildMode: buildMode,
      nativeFunctions: native.functions,
      checkedFunctions,frameEntry,
      frameFunctions:frame?.functions.map(fn=>({...fn,frameFunction:true}))??[],
      frameDiagnostics:frame?.diagnostics??[],
      nativeImports:Object.freeze(sourceFile.statements.filter(statement=>ts.isImportDeclaration(statement)&&ts.isStringLiteral(statement.moduleSpecifier)&&!statement.importClause?.isTypeOnly&&statement.importClause?.namedBindings&&ts.isNamedImports(statement.importClause.namedBindings)).flatMap(statement=>statement.importClause.namedBindings.elements.filter(element=>!element.isTypeOnly).map(element=>({name:element.name.text,imported:element.propertyName?.text??element.name.text,specifier:statement.moduleSpecifier.text,...sourceLocation(sourceFile,element)})))) ,
      nativeDiagnostics: native.diagnostics,
      diagnostics: Object.freeze(diagnostics),
      astHash: contentIntegrity(JSON.stringify({
        path: file.path,
        kinds: sourceFile.statements.map((statement) => statement.kind),
        text
      }))
    });
    return Object.freeze({ sourceFile, record });
  }

  return Object.freeze({ parse, ts });
}

export default createJavascriptAstService;
