import { nativeSolvers } from "../../../source/kits/module-graph-kit/services.js";
import { frameContract } from "../../../compile/kits/runtime-abi-kit/services.js";
import ts from "@typescript/typescript6";

const NATIVE_BINARY_OPERATORS = new Map([
  [ts.SyntaxKind.PlusToken, "+"],
  [ts.SyntaxKind.MinusToken, "-"],
  [ts.SyntaxKind.AsteriskToken, "*"],
  [ts.SyntaxKind.SlashToken, "/"],
  [ts.SyntaxKind.PercentToken, "%"]
]);

function sourceLocation(sourceFile, node) {
  const location = sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile));
  return Object.freeze({ line: location.line + 1, column: location.character + 1 });
}

function nativeExpression(node, parameters, sizes) {
  if (sizes && (ts.isElementAccessExpression(node) || ts.isPropertyAccessExpression(node))) {
    const field = /^([a-zA-Z_$][a-zA-Z0-9_$]*)\.(?:([ab])\.(position|velocity)\[([012])\]|(impulse|drag))$/.exec(node.getText());
    if (field && parameters.pairs.has(field[1])) {
      const solver = parameters.pairs.get(field[1]);
      if (field[5] && solver !== "contactResolution" && !(solver === "advanceSpherePair" && field[5] === "impulse"))
        throw new TypeError("Invalid solver result field");
      return {kind:"field",name:field[1],body:field[2],field:field[3] ?? field[5],axis:Number(field[4] ?? 0)};
    }
  }
  if (sizes && !sizes.lifecycle && ts.isPropertyAccessExpression(node) && ts.isPropertyAccessExpression(node.expression)) {
    const side = node.expression.name.text;
    const index = frameContract.controls.indexOf(node.name.text);
    if (node.expression.expression.getText() === "input" && ["left","right"].includes(side) && index >= 0)
      return {kind:"input", index:index + (side === "right" ? 19 : 0)};
  }
  if (sizes && ts.isElementAccessExpression(node) && ts.isIdentifier(node.expression)) {
    const kind = node.expression.text;
    if ((sizes.lifecycle && kind !== "state") ||
        !["vertices","state","haptics",...(sizes.resources ? ["resources","pixels"] : [])].includes(kind))
      throw new TypeError("Invalid frame array");
    const limit = ({vertices:8000000,state:65536,haptics:4,resources:3,pixels:16777216})[kind];
    const subscript = nativeExpression(node.argumentExpression, parameters, sizes);
    if (subscript.kind === "number") {
      const index = subscript.value;
      if (!Number.isSafeInteger(index) || index < 0 || index >= limit) throw new TypeError("Invalid frame index");
      if (kind !== "haptics") sizes[kind] = Math.max(sizes[kind], index+1);
      return {kind,index};
    }
    if (!sizes.resources || !["vertices","pixels"].includes(kind)) throw new TypeError("Expected a constant frame index");
    return {kind,subscript};
  }
  if (ts.isConditionalExpression(node) && ts.isBinaryExpression(node.condition)) {
    const op = node.condition.operatorToken.getText();
    if (!["<",">","<=",">=","===","!=="].includes(op)) throw new TypeError("Expected numeric comparison");
    return {kind:"condition",op,values:[node.condition.left,node.condition.right,node.whenTrue,node.whenFalse]
      .map(value => nativeExpression(value,parameters,sizes))};
  }
  if (ts.isCallExpression(node) && !node.questionDotToken) {
    const name = node.expression.getText();
    const callee = parameters.calls?.get(name);
    if (callee && !parameters.has(name) && (callee.arity == null || callee.arity === node.arguments.length))
      return {kind:"call", ...callee, values:node.arguments.map(arg => nativeExpression(arg,parameters,sizes))};
    if (name === "restitutionSolver" && parameters.solvers?.has(name) && [2,3].includes(node.arguments.length))
      return {kind:"restitution", values:node.arguments.map(arg => nativeExpression(arg,parameters,sizes))};
    if (name === "Math.abs" && node.arguments.length === 1)
      return {kind:"abs", value:nativeExpression(node.arguments[0],parameters,sizes)};
  }
  if (ts.isParenthesizedExpression(node)) return nativeExpression(node.expression, parameters, sizes);
  if (ts.isIdentifier(node) && parameters.indices?.has(node.text))
    return {kind:"number",value:parameters.indices.get(node.text)};
  if (ts.isNumericLiteral(node)) return Object.freeze({ kind: "number", value: Number(node.text) });
  if (ts.isIdentifier(node) && parameters.has(node.text) && !parameters.pairs?.has(node.text)) {
    return Object.freeze({ kind: "parameter", name: node.text });
  }
  if (ts.isPrefixUnaryExpression(node) && [ts.SyntaxKind.PlusToken, ts.SyntaxKind.MinusToken].includes(node.operator)) {
    return Object.freeze({
      kind: "unary",
      operator: node.operator === ts.SyntaxKind.MinusToken ? "-" : "+",
      value: nativeExpression(node.operand, parameters, sizes)
    });
  }
  if (ts.isBinaryExpression(node) && NATIVE_BINARY_OPERATORS.has(node.operatorToken.kind)) {
    return Object.freeze({
      kind: "binary",
      operator: NATIVE_BINARY_OPERATORS.get(node.operatorToken.kind),
      left: nativeExpression(node.left, parameters, sizes),
      right: nativeExpression(node.right, parameters, sizes)
    });
  }
  throw new TypeError(`Unsupported native expression kind: ${ts.SyntaxKind[node.kind] ?? node.kind}.`);
}

export function frameSurface(sourceFile, mode, requireTypes = false) {
  if (mode !== "native") return Object.freeze({ functions: Object.freeze([]), diagnostics: Object.freeze([]) });
  const functions = [];
  const calls = new Map();
  for (const item of sourceFile.statements) {
    if (ts.isFunctionDeclaration(item) && item.name && item.name.text !== "nexusFrame")
      calls.set(item.name.text, {name:item.name.text, arity:item.parameters.length});
    if (!requireTypes && ts.isImportDeclaration(item) && item.moduleSpecifier.text.startsWith(".")) {
      const bindings = item.importClause?.namedBindings;
      if (!item.importClause?.name && !item.importClause?.isTypeOnly && bindings && ts.isNamedImports(bindings))
        for (const binding of bindings.elements) if (!binding.isTypeOnly)
          calls.set(binding.name.text, {name:(binding.propertyName ?? binding.name).text, specifier:item.moduleSpecifier.text});
    }
  }
  const solvers = new Set();
  const diagnostics = [];
  const addDiagnostic = (code, statement, message) => diagnostics.push(Object.freeze({
    code,
    category: "error",
    message,
    ...sourceLocation(sourceFile, statement)
  }));

  for (const statement of sourceFile.statements) {
    const modifiers = ts.canHaveModifiers(statement) ? ts.getModifiers(statement) ?? [] : [];
    const exported = modifiers.some((modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword);
    if (!requireTypes && ts.isImportDeclaration(statement) && statement.moduleSpecifier.text.startsWith(".") &&
        !statement.importClause?.name && statement.importClause?.namedBindings &&
        ts.isNamedImports(statement.importClause.namedBindings) &&
        statement.importClause.namedBindings.elements.every(binding => calls.has(binding.name.text))) continue;
    if (!requireTypes && ts.isImportDeclaration(statement) &&
        Object.hasOwn(nativeSolvers,statement.moduleSpecifier.text)) {
      const solver = nativeSolvers[statement.moduleSpecifier.text];
      const names = statement.importClause?.namedBindings;
      if (statement.importClause?.name || !names || !ts.isNamedImports(names) || names.elements.length !== 1 ||
          names.elements[0].propertyName || names.elements[0].name.text !== solver ||
          statement.importClause.isTypeOnly || names.elements[0].isTypeOnly || solvers.has(solver))
        addDiagnostic("native-import",statement,"Expected named import " + solver);
      else solvers.add(solver);
      continue;
    }
    if (ts.isVariableStatement(statement)) {
      const declarations = statement.declarationList.declarations;
      const onlyMode = declarations.length === 1
        && ts.isIdentifier(declarations[0].name)
        && declarations[0].name.text === "nexusBuildMode";
      if (!exported || !onlyMode) addDiagnostic("native-top-level-variable", statement, "Native modules only allow the exported nexusBuildMode variable.");
      continue;
    }
    if (!ts.isFunctionDeclaration(statement) || !exported || !statement.name || !statement.body) {
      addDiagnostic("native-top-level-statement", statement, "Native modules only allow exported numeric function declarations.");
      continue;
    }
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
    const lifecycle = frameContract.lifecycle.includes(statement.name.text) && parameters.join() === "state";
    if (!requireTypes && (statement.name.text === "nexusFrame" || lifecycle)) {
      try {
        const resources = parameters.join() === "dt,input,state,vertices,haptics,resources,pixels";
        if (!lifecycle && !resources && parameters.join(",") !== "dt,input,state,vertices,haptics")
          throw new TypeError("Expected nexusFrame(dt, input, state, vertices, haptics)");
        const locals = new Set(lifecycle ? [] : ["dt"]);
        locals.calls = calls;
        locals.solvers = solvers;
        locals.pairs = new Map();
        const sizes = { state: 0, vertices: 0 };
        if (resources) Object.assign(sizes, {resources:3,pixels:0});
        if (lifecycle) sizes.lifecycle = true;
        const writes = [];
        locals.indices = new Map();
        locals.mutable = new Set();
        let runtimeLoop = false;
        const pending = [...statement.body.statements].reverse();
        while (pending.length) {
          const line = pending.pop();
          if (line.endLoop) {
            writes.push({branch:"loopEnd",name:line.endLoop});
            locals.delete(line.endLoop);
            runtimeLoop = false;
            continue;
          }
          if (line.iteration != null) {
            if (line.iteration < 0) locals.indices.delete(line.counter);
            else locals.indices.set(line.counter,line.iteration);
            continue;
          }
          if (ts.isForStatement(line)) {
            const init = line.initializer, test = line.condition, step = line.incrementor;
            const binding = init && ts.isVariableDeclarationList(init) && init.declarations[0];
            const counter = binding && binding.name.getText();
            if (!binding || !ts.isIdentifier(binding.name) || !(init.flags & ts.NodeFlags.Let) ||
                init.declarations.length !== 1 || !binding.initializer || !ts.isNumericLiteral(binding.initializer) ||
                !test || !ts.isBinaryExpression(test) || test.left.getText() !== counter ||
                test.operatorToken.kind !== ts.SyntaxKind.LessThanToken || runtimeLoop ||
                !step || !ts.isPostfixUnaryExpression(step) || step.operand.getText() !== counter ||
                step.operator !== ts.SyntaxKind.PlusPlusToken || locals.indices.size || locals.has(counter) ||
                parameters.includes(counter) || calls.has(counter) || ["Math","restitutionSolver"].includes(counter))
              throw new TypeError("Expected a bounded numeric for loop");
            const start = Number(binding.initializer.text);
            if (!Number.isSafeInteger(start) || start < 0) throw new TypeError("Invalid native loop start");
            if (!ts.isNumericLiteral(test.right)) {
              locals.add(counter);
              const bound = nativeExpression(test.right, locals, sizes);
              writes.push({branch:"loop",name:counter,start,bound});
              runtimeLoop = true;
              pending.push({endLoop:counter},line.statement);
              continue;
            }
            const end = Number(test.right.text);
            if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || end-start > 1024)
              throw new TypeError("Invalid native loop bounds");
            pending.push({counter,iteration:-1});
            for (let iteration=end-1; iteration>=start; iteration--)
              pending.push(line.statement,{counter,iteration});
            continue;
          }
          if (typeof line === "string") { writes.push({branch:line}); continue; }
          if (ts.isBlock(line)) { pending.push(...[...line.statements].reverse()); continue; }
          if (ts.isIfStatement(line) && ts.isBinaryExpression(line.expression)) {
            const op = line.expression.operatorToken.getText();
            if (!["<",">","<=",">=","===","!=="].includes(op)) throw new TypeError("Expected numeric comparison");
            writes.push({branch:"if",op, values:[line.expression.left,line.expression.right].map(v => nativeExpression(v,locals,sizes))});
            pending.push("end");
            if (line.elseStatement) pending.push(line.elseStatement,"else");
            pending.push(line.thenStatement);
            continue;
          }
          let target, value;
          if (ts.isVariableStatement(line) && line.declarationList.declarations.length === 1 &&
              (line.declarationList.flags & (ts.NodeFlags.Const | ts.NodeFlags.Let))) {
            const binding = line.declarationList.declarations[0];
            if (line.parent !== statement.body || !ts.isIdentifier(binding.name) || !binding.initializer || locals.has(binding.name.text) ||
                parameters.includes(binding.name.text) || (binding.name.text === "Math" || solvers.has(binding.name.text) || calls.has(binding.name.text)))
              throw new TypeError("Expected a unique initialized numeric constant");
            const mutable = !!(line.declarationList.flags & ts.NodeFlags.Let);
            target = { kind: "local", name: binding.name.text, ...(mutable ? {mutable:true} : {}) };
            value = binding.initializer;
          } else if (ts.isExpressionStatement(line) && ts.isBinaryExpression(line.expression) &&
                     line.expression.operatorToken.kind === ts.SyntaxKind.EqualsToken) {
            target = nativeExpression(line.expression.left, locals, sizes);
            if (target.kind === "parameter" && locals.mutable.has(target.name)) target = {...target,kind:"localAssignment"};
            if (!["state","vertices","haptics","resources","pixels","localAssignment"].includes(target.kind)) throw new TypeError("Invalid frame destination");
            value = line.expression.right;
          } else throw new TypeError("Unsupported native frame statement");
          if (target.kind === "local" && !target.mutable && ts.isCallExpression(value) && !value.questionDotToken &&
              solvers.has(value.expression.getText()) && value.expression.getText() !== "restitutionSolver") {
            const solver = value.expression.getText();
            if (value.arguments.length !== 3) throw new TypeError("Expected two bodies and a solver input");
            const operands = [];
            for (const [index,arg] of value.arguments.entries()) {
              if (index < 2 && ts.isPropertyAccessExpression(arg) && locals.pairs.has(arg.expression.getText()) &&
                  ["a","b"].includes(arg.name.text)) {
                operands.push({kind:"body",name:arg.expression.getText(),body:arg.name.text});
                continue;
              }
              const keys = index < 2 ? ["position","velocity","inverseMass"] :
                solver === "advanceSpherePair" ? ["shapeA","shapeB","step","friction","restitution","threshold"] :
                solver === "contactResolution" ? ["normal","friction","restitution","threshold"] : [];
              const fields = new Map();
              if (keys.length) {
                if (!ts.isObjectLiteralExpression(arg)) throw new TypeError("Expected a solver record");
                for (const prop of arg.properties) {
                  if (!ts.isPropertyAssignment(prop) || !keys.includes(prop.name.getText()) || fields.has(prop.name.getText()))
                    throw new TypeError("Unsupported solver field");
                  fields.set(prop.name.getText(),prop.initializer);
                }
              } else fields.set(solver === "impulseSolver" ? "impulse" : "distance",arg);
              const values = [];
              for (const key of keys.length ? keys : fields.keys()) {
                let item = fields.get(key);
                if (!item && ["friction","restitution","threshold"].includes(key)) { values.push({kind:"number",value:0}); continue; }
                if (!item) throw new TypeError("Missing solver field " + key);
                if (key === "shapeA" || key === "shapeB") {
                  if (!ts.isObjectLiteralExpression(item) || item.properties.length !== 2 ||
                      !item.properties.every(p => ts.isPropertyAssignment(p))) throw new TypeError("Expected sphere id and radius");
                  const id = item.properties.find(p => p.name.getText() === "id")?.initializer;
                  item = item.properties.find(p => p.name.getText() === "radius")?.initializer;
                  if (!id || !ts.isStringLiteral(id) || !id.text.trim() || !item) throw new TypeError("Invalid sphere");
                }
                if (["position","velocity","normal","impulse"].includes(key)) {
                  if (!ts.isArrayLiteralExpression(item) || item.elements.length !== 3) throw new TypeError("Expected three components");
                  values.push({kind:"vector",values:item.elements.map(v => nativeExpression(v,locals,sizes))});
                } else values.push(nativeExpression(item,locals,sizes));
              }
              operands.push({kind:index < 2 ? "record" : "arguments",values});
            }
            locals.add(target.name);
            locals.pairs.set(target.name,solver);
            writes.push({target,expression:{kind:"solver",solver,operands}});
            continue;
          }
          const expression = nativeExpression(value, locals, sizes);
          if (target.kind === "local") {
            locals.add(target.name);
            if (target.mutable) locals.mutable.add(target.name);
          }
          writes.push({target, expression, ...sourceLocation(sourceFile,line)});
        }
        if (!writes.length) throw new TypeError("Empty native frame");
        functions.push({name:statement.name.text, parameters, writes, sizes, ...sourceLocation(sourceFile,statement)});
      } catch (error) { addDiagnostic("native-frame", statement, error.message); }
      continue;
    }
    const body = [...statement.body.statements];
    try {
      const locals = Object.assign(new Set(parameters), {calls});
      const prefix = [];
      const last = body.pop();
      if (!last || !ts.isReturnStatement(last) || !last.expression)
        throw new TypeError("Expected a final numeric return");
      for (const line of body) {
        if (ts.isVariableStatement(line) && (line.declarationList.flags & ts.NodeFlags.Const)) {
          for (const binding of line.declarationList.declarations) {
            if (!ts.isIdentifier(binding.name) || !binding.initializer ||
                locals.has(binding.name.text) || calls.has(binding.name.text) || binding.name.text === "Math")
              throw new TypeError("Expected a unique initialized numeric constant");
            const expression = nativeExpression(binding.initializer, locals);
            locals.add(binding.name.text);
            prefix.push({kind:"bind",name:binding.name.text,expression});
          }
          continue;
        }
        if (ts.isIfStatement(line) && !line.elseStatement && ts.isBinaryExpression(line.expression)) {
          const {left,right,operatorToken} = line.expression;
          const op = operatorToken.getText();
          const block = ts.isBlock(line.thenStatement) ? line.thenStatement.statements : [line.thenStatement];
          if (["<",">","<=",">=","===","!=="].includes(op) && block.length === 1 &&
              ts.isReturnStatement(block[0]) && block[0].expression) {
            prefix.push({kind:"condition",op,values:[left,right,block[0].expression].map(value => nativeExpression(value,locals))});
            continue;
          }
        }
        throw new TypeError("Expected a numeric constant or conditional return");
      }
      let expression = nativeExpression(last.expression,locals);
      for (const item of prefix.reverse())
        expression = item.kind === "bind" ? {...item,body:expression} : {...item,values:[...item.values,expression]};
      functions.push(Object.freeze({
        name: statement.name.text,
        parameters: Object.freeze(parameters),
        expression,
        ...sourceLocation(sourceFile, statement)
      }));
    } catch (error) {
      addDiagnostic("native-function-expression", statement, `${statement.name.text}: ${error.message}`);
    }
  }
  return Object.freeze({
    functions: Object.freeze(functions.sort((left, right) => left.name.localeCompare(right.name))),
    diagnostics: Object.freeze(diagnostics)
  });
}
