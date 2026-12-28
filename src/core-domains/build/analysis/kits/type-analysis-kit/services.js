import path from "node:path";
import ts from "@typescript/typescript6";

function diagnosticRecord(diagnostic, projectRoot) {
  const sourceFile = diagnostic.file;
  const location = sourceFile && diagnostic.start != null
    ? sourceFile.getLineAndCharacterOfPosition(diagnostic.start)
    : null;
  return Object.freeze({
    code: Number(diagnostic.code),
    category: ts.DiagnosticCategory[diagnostic.category]?.toLowerCase() ?? "unknown",
    message: ts.flattenDiagnosticMessageText(diagnostic.messageText, "\n"),
    path: sourceFile ? path.relative(projectRoot, sourceFile.fileName).split(path.sep).join("/") : null,
    line: location ? location.line + 1 : null,
    column: location ? location.character + 1 : null
  });
}

export function createTypeAnalysisService() {
  function analyze(projectSource) {
    const rootNames = projectSource.sourceFiles.map((file) => file.absolutePath);
    const options = {
      allowJs: true,
      checkJs: false,
      jsx: ts.JsxEmit.Preserve,
      module: ts.ModuleKind.ESNext,
      moduleResolution: ts.ModuleResolutionKind.Bundler,
      noEmit: true,
      noLib: false,
      skipLibCheck: true,
      strict: false,
      target: ts.ScriptTarget.ES2022
    };
    const program = ts.createProgram({ rootNames, options });
    const diagnostics = [
      ...program.getConfigFileParsingDiagnostics(),
      ...program.getSyntacticDiagnostics(),
      ...program.getOptionsDiagnostics(),
      ...program.getSemanticDiagnostics().filter((diagnostic) => {
        const extension = diagnostic.file ? path.extname(diagnostic.file.fileName).toLowerCase() : "";
        return [".ts", ".tsx", ".mts", ".cts"].includes(extension);
      })
    ].map((diagnostic) => diagnosticRecord(diagnostic, projectSource.root));
    diagnostics.sort((left, right) => `${left.path}:${left.line}:${left.column}:${left.code}`.localeCompare(`${right.path}:${right.line}:${right.column}:${right.code}`));
    return Object.freeze({
      compiler: Object.freeze({ package: "@typescript/typescript6", version: ts.version }),
      checkedFiles: rootNames.length,
      diagnostics: Object.freeze(diagnostics),
      ok: diagnostics.every((diagnostic) => diagnostic.category !== "error")
    });
  }

  return Object.freeze({ analyze });
}

export default createTypeAnalysisService;

// Port contracts supply types for trusted installed functions. Untyped JS
// only specializes at guarded use sites, never by guessing from a name.
export function calculationType(node, explicit=false, port) {
  if(!node)return explicit?"number":({number:"number",integer:"number",vector3:"xyz",boolean:"boolean"})[port];
  if(node.kind===ts.SyntaxKind.NumberKeyword)return "number";
  if(node.kind===ts.SyntaxKind.BooleanKeyword)return "boolean";
  if(ts.isArrayTypeNode(node)&&node.elementType.kind===ts.SyntaxKind.NumberKeyword)return "array";
  if(ts.isTupleTypeNode(node)&&node.elements.every(e=>e.kind===ts.SyntaxKind.NumberKeyword))return "array";
  if(ts.isTypeReferenceNode(node)){
    const name=node.typeName.getText();
    if(name==="Float64Array"||(["Array","ReadonlyArray"].includes(name)&&node.typeArguments?.[0]?.kind===ts.SyntaxKind.NumberKeyword))return "array";
    const file=node.getSourceFile();
    for(const stmt of file.statements){
      for(const tag of ts.getJSDocTags(stmt)){
        if(ts.isJSDocTypedefTag(tag)&&tag.name?.getText()===name){
          const def=tag.typeExpression?.type;
          if(def&&ts.isTypeLiteralNode(def))return calculationType(def);
        }
      }
      if(ts.isTypeAliasDeclaration(stmt)&&stmt.name.text===name&&ts.isTypeLiteralNode(stmt.type))
        return calculationType(stmt.type);
    }
    if(["XYZ","XYZW"].includes(name)&&file.text.includes("@typedef {{x:number, y:number, z:number"+(name==="XYZW"?", w:number":"")+"}} "+name))return name.toLowerCase();
  }
  if(ts.isTypeLiteralNode(node)&&node.members.every(m=>ts.isPropertySignature(m)&&!m.questionToken&&m.type?.kind===ts.SyntaxKind.NumberKeyword)){
    const keys=node.members.map(m=>m.name.getText()).sort().join();
    if(keys==="x,y,z")return "xyz";
    if(keys==="w,x,y,z")return "xyzw";
  }
}
