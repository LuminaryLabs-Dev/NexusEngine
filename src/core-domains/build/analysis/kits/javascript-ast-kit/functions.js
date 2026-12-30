import {specializeBuffers} from "./buffers.js";
import ts from "@typescript/typescript6";
import { contentIntegrity, stableJson } from "../../../contracts.js";
import { calculationType } from "../type-analysis-kit/services.js";
import { calculationEffects } from "../effect-analysis-kit/services.js";

const numeric = new Set(["+", "-", "*", "/", "%", "**"]);
const compare = new Set(["<", ">", "<=", ">=", "===", "!=="]);
const unaryMath = new Set(["abs","acos","asin","atan","ceil","cos","exp","expm1","floor",
  "log","log2","log10","round","sign","sin","sqrt","tan","trunc"]);
const binaryMath = new Set(["min","max","pow","atan2","hypot"]);
const fail = message => { throw new TypeError(message); };
const expect = (expr,type) => expr.type === type ? expr : fail("Expected "+type+", got "+expr.type);
const number = value => Number.isFinite(value) ? {kind:"number",type:"number",value} : fail("Nonfinite literal");
const exported = node => node.modifiers?.some(m => m.kind===ts.SyntaxKind.ExportKeyword);

// Only lexically resolved calls enter this graph. No source evaluation, name-based
// substitutions or traversal through user-owned getters.
export function functionGraph(files, resolveImport = () => undefined) {
  const modules = new Map(), compiled = new Map(), active = new Set();
  for (const file of files) {
    const scope = {file, entries:new Map(), imports:new Map(), diagnostics:[], explicit:false};
    modules.set(file.fileName,scope);
    const reject=(node,message)=>scope.diagnostics.push(diagnostic(node,message));
    for(const stmt of file.statements) {
      if(ts.isImportDeclaration(stmt)) {
        const clause=stmt.importClause;
        const target=resolveImport(file.fileName,stmt.moduleSpecifier.text);
        if (!target || !clause || clause.name || !ts.isNamedImports(clause.namedBindings ?? {})) {
          reject(stmt,"Only resolved static named imports are portable");
          continue;
        }
        for(const item of clause.namedBindings.elements){
          if(scope.entries.has(item.name.text)||scope.imports.has(item.name.text))
            reject(item,"Duplicate numeric import binding: "+item.name.text);
          else scope.imports.set(item.name.text,[target,(item.propertyName??item.name).text]);
        }
      } else if(ts.isFunctionDeclaration(stmt)&&stmt.body&&stmt.name&&!stmt.modifiers?.some(m=>m.kind===ts.SyntaxKind.DefaultKeyword)) {
        if(scope.entries.has(stmt.name.text)||scope.imports.has(stmt.name.text))
          reject(stmt,"Duplicate numeric function binding: "+stmt.name.text);
        else scope.entries.set(stmt.name.text,stmt);
      } else if(ts.isVariableStatement(stmt)&&exported(stmt)&&stmt.declarationList.declarations.length===1 &&
         stmt.declarationList.declarations[0].name.getText(file)==="nexusBuildMode" &&
         ts.isStringLiteral(stmt.declarationList.declarations[0].initializer??{})) {
        scope.explicit=stmt.declarationList.declarations[0].initializer.text==="native";
      } else if(!ts.isInterfaceDeclaration(stmt)&&!ts.isTypeAliasDeclaration(stmt)) {
        reject(stmt,"Module initialization or unbound exports require the original runtime");
      }
    }
  }

  function diagnostic(n,message) {
    const f=n.getSourceFile(), p=f.getLineAndCharacterOfPosition(n.getStart(f));
    return {code:"native-function-contract",category:"error",line:p.line+1,column:p.character+1,message};
  }

  function resolve(scope,name) {
    if(!scope)fail("Missing module for "+name);
    if(scope.entries.has(name))return [scope,scope.entries.get(name)];
    const [file,original]=scope.imports.get(name)??[], target=modules.get(file);
    const decl=target?.entries.get(original);
    if(!decl||!exported(decl))fail("Unresolved or dynamic call "+name);
    return [target,decl];
  }

  function compile(scope,decl,ports=[]) {
    // A helper specialized from its caller must not change the public export.
    const signature=JSON.stringify(ports);
    if(compiled.get(decl)?.has(signature))return compiled.get(decl).get(signature);
    if(active.has(decl)||active.size>=64)throw Object.assign(new TypeError("Recursive or excessively deep call "+decl.name.text),{code:"native-call-depth"});
    active.add(decl);
    try {
      const effects=calculationEffects(decl);
      const bodyStatements=decl.body.statements;
      // A private accumulator is a left fold. No writes to captured state.
      const [init,loop,ret]=bodyStatements;
      const fold=bodyStatements.length===3 && ts.isVariableStatement(init) &&
        init.declarationList.flags&ts.NodeFlags.Let && init.declarationList.declarations.length===1 &&
        ts.isForOfStatement(loop)&&!loop.awaitModifier&&ts.isVariableDeclarationList(loop.initializer)&&
        loop.initializer.flags&ts.NodeFlags.Const && ts.isReturnStatement(ret);
      if(effects.some(e=>e!=="write")&&!fold)fail("Runtime effects: "+effects.join(", "));
      const params=[], env=new Map(), calls=new Map(), locals=[];
      let slot=0;
      const bind=(name,type)=> {
        if(env.has(name)||name==="Math")fail("Shadowed binding "+name);
        const ref={kind:"local",index:slot++,type};env.set(name,ref);return ref;
      };
      for (const p of decl.parameters) {
        if(!ts.isIdentifier(p.name)||p.dotDotDotToken||p.questionToken)fail("Unsupported parameter binding");
        if(p.name.text==="arguments")fail("Reserved numeric argument");
        const type=calculationType(p.type??ts.getJSDocType(p),scope.explicit,ports[params.length]);
        if(!type)fail("Missing portable type for "+p.name.text);
        const arg={name:p.name.text,type};
        if(p.initializer){
          if(!ts.isNumericLiteral(p.initializer)||type!=="number")fail("Dynamic parameter default");
          arg.default=number(Number(p.initializer.text.replaceAll("_","")));
        }
        params.push(arg); bind(p.name.text,type);
      }
      let result=calculationType(decl.type??ts.getJSDocReturnType(decl),scope.explicit);

      function expr(node,bindings=env) {
        const read=x=>expr(x,bindings),num=x=>expect(read(x),"number");
        if(ts.isParenthesizedExpression(node))return read(node.expression);
        if(ts.isNumericLiteral(node))return number(Number(node.text.replaceAll("_","")));
        if(ts.isIdentifier(node))return bindings.get(node.text)??fail("Unbound calculation value "+node.text);
        if(node.kind===ts.SyntaxKind.TrueKeyword||node.kind===ts.SyntaxKind.FalseKeyword)
          return {kind:"boolean",type:"boolean",value:node.kind===ts.SyntaxKind.TrueKeyword};
        if(ts.isPrefixUnaryExpression(node)) {
          const op=ts.tokenToString(node.operator);
          if(!["+","-","!"].includes(op))fail("Unsupported mutation");
          const type=op==="!"?"boolean":"number";
          return {kind:"unary",type,operator:op,value:expect(read(node.operand),type)};
        }
        if(ts.isBinaryExpression(node)) {
          const op=node.operatorToken.getText();
          const bool=["&&","||"].includes(op);
          if(!numeric.has(op)&&!compare.has(op)&&!bool)fail("Unsupported operator "+op);
          const type=bool?"boolean":"number";
          return {kind:"binary",operator:op,type:compare.has(op)?"boolean":type,
            left:expect(read(node.left),type),right:expect(read(node.right),type)};
        }
        if(ts.isConditionalExpression(node)) {
          const yes=read(node.whenTrue);
          return {kind:"choice",type:yes.type,condition:expect(read(node.condition),"boolean"),
            yes,no:expect(read(node.whenFalse),yes.type)};
        }
        if(ts.isElementAccessExpression(node)&&!node.questionDotToken&&ts.isNumericLiteral(node.argumentExpression)){
          const index=Number(node.argumentExpression.text.replaceAll("_",""));
          if(!Number.isSafeInteger(index)||index<0||index>65535)fail("Invalid numeric index");
          const item=expect(read(node.expression),"array");
          const literal=item.kind==="local"?locals.find(local=>local.index===item.index)?.value:item;
          if(literal?.kind==="array"&&index>=literal.items.length)fail("Array index outside literal bounds");
          return {kind:"index",type:"number",item,index};
        }
        if(ts.isPropertyAccessExpression(node)&&!node.questionDotToken) {
          const item=read(node.expression),field=node.name.text;
          if(item.type==="array"&&field==="length")return {kind:"size",type:"number",item};
          if(!(item.type==="xyz"&&["x","y","z"].includes(field)||item.type==="xyzw"&&["x","y","z","w"].includes(field)))fail("Unsupported field "+field);
          return {kind:"field",type:"number",item,index:"xyzw".indexOf(field)};
        }
        if(ts.isObjectLiteralExpression(node)) {
          const layout=node.properties.map(p=>p.name?.getText()).join();
          if(!["x,y,z","x,y,z,w"].includes(layout))fail("Unknown record layout");
          return {kind:"vector",type:layout.replaceAll(",",""),items:node.properties.map(p=>
            ts.isShorthandPropertyAssignment(p)?num(p.name):ts.isPropertyAssignment(p)?num(p.initializer):fail("Dynamic field"))};
        }
        if(ts.isArrayLiteralExpression(node))return {kind:"array",type:"array",items:node.elements.map(num)};
        if(ts.isCallExpression(node)&&!node.questionDotToken) {
          const callee=node.expression,args=node.arguments;
          if(ts.isPropertyAccessExpression(callee)&&!callee.questionDotToken) {
            const op=callee.name.text;
            if(ts.isIdentifier(callee.expression)&&callee.expression.text==="Math" &&
               !scope.entries.has("Math")&&!scope.imports.has("Math")&&
               !scope.file.statements.some(s=>ts.isVariableStatement(s)&&s.declarationList.declarations.some(d=>d.name.getText()==="Math"))) {
              if(!(args.length===1&&unaryMath.has(op)||args.length===2&&binaryMath.has(op)))fail("Unsupported Math."+op);
              return {kind:"math",type:"number",op,args:args.map(num)};
            }
            if(["map","filter","reduce"].includes(op)&&args.length===(op==="reduce"?2:1)&&ts.isArrowFunction(args[0])) {
              const fn=args[0], scopeVars=new Map(bindings), indexes=[];
              if(fn.parameters.length!==args.length||fn.modifiers?.length)fail("Unsupported array callback");
              for(const p of fn.parameters) {
                if(!ts.isIdentifier(p.name)||p.initializer||p.dotDotDotToken||scopeVars.has(p.name.text)||p.name.text==="Math")
                  fail("Unsupported callback parameter");
                const index=slot+indexes.length;indexes.push(index);scopeVars.set(p.name.text,{kind:"local",type:"number",index});
              }
              return {kind:"collection",op,indexes,type:op==="reduce"?"number":"array",
                source:expect(read(callee.expression),"array"),initial:args[1]?num(args[1]):null,
                body:expect(expr(fn.body,scopeVars),op==="filter"?"boolean":"number")};
            }
          }
          if(!ts.isIdentifier(callee)||bindings.has(callee.text))fail("Indirect call");
          const values=args.map(read);
          const dep=compile(...resolve(scope,callee.text),values.map(v=>v.type==="xyz"?"vector3":v.type));
          calls.set(dep.key,dep);
          if(args.length>dep.params.length)fail("Unexpected arguments for "+callee.text);
          return {kind:"call",key:dep.key,type:dep.result,args:dep.params.map((p,i)=>
            args[i]?expect(values[i],p.type):p.default??fail("Missing "+p.name))};
        }
        fail("Unsupported expression "+ts.SyntaxKind[node.kind]);
      }
      const statements=[...bodyStatements], last=statements.pop();
      if(fold){
        const acc=init.declarationList.declarations[0], item=loop.initializer.declarations[0];
        const stmt=ts.isBlock(loop.statement)&&loop.statement.statements.length===1?loop.statement.statements[0]:loop.statement;
        if(!ts.isIdentifier(acc.name)||!acc.initializer||!ts.isIdentifier(item.name)||item.initializer||
           !ts.isIdentifier(ret.expression??{})||ret.expression.text!==acc.name.text||
           !ts.isExpressionStatement(stmt)||!ts.isBinaryExpression(stmt.expression)||
           stmt.expression.operatorToken.kind!==ts.SyntaxKind.PlusEqualsToken||
           stmt.expression.left.getText()!==acc.name.text||env.has(acc.name.text)||env.has(item.name.text)||
           item.name.text===acc.name.text||item.name.text==="Math"||acc.name.text==="Math")fail("Unsupported loop mutation");
        const vars=new Map(env), indexes=[env.size,env.size+1];
        const ref={kind:"local",index:indexes[0],type:"number"};
        vars.set(item.name.text,{...ref,index:indexes[1]});
        const value={kind:"collection",op:"reduce",indexes,type:"number",
          initial:expect(expr(acc.initializer),"number"),source:expect(expr(loop.expression),"array"),
          body:{kind:"binary",operator:"+",type:"number",left:ref,right:expect(expr(stmt.expression.right,vars),"number")}};
        locals.push({index:bind(acc.name.text,"number").index,value});
        statements.length=0;
      }
      if(!last||!ts.isReturnStatement(last)||!last.expression)fail("Expected value return");
      const privateLocals=new Set();
      for(const s of statements){
        if(ts.isExpressionStatement(s)&&ts.isBinaryExpression(s.expression)){
          const {left,right,operatorToken}=s.expression, op=operatorToken.getText();
          if(!ts.isIdentifier(left)||!privateLocals.has(left.text)||!["=","+=","-=","*=","/=","%="].includes(op))fail("Observable assignment");
          const prior=expect(env.get(left.text),"number"), rhs=expect(expr(right),"number");
          const value=op==="="?rhs:{kind:"binary",operator:op[0],type:"number",left:prior,right:rhs};
          const index=slot++;
          locals.push({index,value});
          env.set(left.text,{kind:"local",index,type:"number"});
          continue;
        }
        if(!ts.isVariableStatement(s)||!(s.declarationList.flags&(ts.NodeFlags.Const|ts.NodeFlags.Let)))fail("Expected private locals");
        for(const local of s.declarationList.declarations){
          if(!ts.isIdentifier(local.name)||!local.initializer)fail("Dynamic local");
          const value=expr(local.initializer);
          if(s.declarationList.flags&ts.NodeFlags.Let)privateLocals.add(local.name.text);
          locals.push({index:bind(local.name.text,value.type).index,value});
        }
      }
      const expression=expr(last.expression);
      if(result)expect(expression,result);
      else result=expression.type;
      const ir={params:params.map(({type,...p})=>({type,...(p.default?{default:p.default}:{})})),result,locals,expression};
      const key=contentIntegrity(stableJson(ir));
      const row={key,params,result,locals,expression,calls:[...calls.values()]};
      if(!compiled.has(decl))compiled.set(decl,new Map());
      compiled.get(decl).set(signature,row);return row;
    } finally {active.delete(decl);}
  }
  function root(file,name,ports) {
    const row=compile(...resolve(modules.get(file),name),ports), body=new Map();
    function add(f) {
      if(body.has(f.key))return;
      for(const v of f.calls)add(v);
      const {calls,...ir}=f;
      body.set(f.key,{...ir,dependencies:calls.map(c=>c.key)});
    }
    add(row);
    return {key:row.key,parameters:row.params.map(p=>p.name),functions:[...body.values()]};
  }

  function surface(file) {
    const scope=modules.get(file), diagnostics=[...scope.diagnostics], functions=[];
    // Reject an export-only facade if an imported module initializes state.
    for(const [path] of scope.imports.values()) {
      const foreign=modules.get(path);
      if(!foreign||foreign.diagnostics.length||[...foreign.entries.values()].some(fn=>calculationEffects(fn).includes("write")))
        diagnostics.push(diagnostic(scope.file,"Imported module needs its original runtime"));
    }
    for(const [name,fn] of scope.entries) {
      if(!exported(fn))continue;
      try {
        const graph=root(file,name), row=graph.functions.at(-1);
        if(!scope.explicit&&row.result==="number"&&row.params.length===1&&row.params[0].type==="array"&&
           !row.params[0].default&&row.expression.type==="number"&&
           (row.expression.kind==="collection"&&row.expression.op==="reduce"||row.locals.some(l=>l.value.kind==="collection"&&l.value.op==="reduce"))){
          functions.push({name,...graph,start:fn.body.getStart(),end:fn.body.end,batch:true,expression:row.expression});
          diagnostics.push(diagnostic(fn,"Batch input requires a typed host buffer"));
          continue;
        }
        if(row.result!=="number"||row.params.some(p=>p.type!=="number"||p.default))
          fail("Host exports require the numeric ABI");
        const {line,column}=diagnostic(fn,"");
        functions.push({name,...graph,line,column,start:fn.body.getStart(),end:fn.body.end,expression:row.expression});
      }catch(error){
        diagnostics.push({...diagnostic(fn,name+": "+error.message),...(error.code==="native-call-depth" && {code:error.code})});
      }
    }
    // If a helper binding could change, keep the call in JS. Local calculations
    // in that same function are still eligible, as are independent siblings.
    if(!scope.explicit&&diagnostics.length&&(scope.diagnostics.length||
       [...scope.entries.values()].some(fn=>calculationEffects(fn).includes("write")))){
      for(let i=functions.length-1;i>=0;i--)
        if(functions[i].functions.length>1)functions.splice(i,1);
    }
    // Traverse retained code too, including private helpers, closures and methods.
    // Never emit overlapping edits inside an already lowered body.
    if(!scope.explicit && (diagnostics.length||functions.length===0)){
      const regions=calculationRegions(scope.file, functions);
      functions.push(...regions);
      if(regions.length&&!diagnostics.length)diagnostics.push(diagnostic(scope.file,"Guarded arithmetic retains the module"));
    }
    const ordered=functions.sort((a,b)=>a.name.localeCompare(b.name));
    const split=!scope.file.text.startsWith("#!")&&ordered.length>0&&diagnostics.length>0;
    return {functions:ordered,diagnostics,split};
  }
  return {root,surface};
}

// A region may read arguments and record fields, but cannot span a call,
// assignment, branch, suspension or getter-dependent short circuit.
export function calculationRegions(owner, excluded=[]) {
  const file=owner.getSourceFile(), found=[];
  const declarations=new Set();
  function declare(n){
    if(ts.isIdentifier(n))declarations.add(n.text);
    else if(ts.isBindingPattern(n))for(const e of n.elements)if(e.name)declare(e.name);
  }
  function collect(n){
    if(ts.isVariableDeclaration(n)||ts.isParameter(n)||ts.isImportSpecifier(n))declare(n.name);
    ts.forEachChild(n,collect);
  }
  collect(owner);
  for(let parent=owner.parent;parent;parent=parent.parent){
    if(ts.isFunctionLike(parent))for(const p of parent.parameters)declare(p.name);
    if(ts.isBlock(parent)||ts.isSourceFile(parent))for(const stmt of parent.statements)
      if(ts.isVariableStatement(stmt))for(const d of stmt.declarationList.declarations)declare(d.name);
  }
  function extract(node) {
    const captures=[], names=new Map();
    let cost=0,fields=false;
    function value(n) {
      if(ts.isParenthesizedExpression(n))return value(n.expression);
      if(ts.isNumericLiteral(n))return number(Number(n.text.replaceAll("_","")));
      if(ts.isPrefixUnaryExpression(n)&&[ts.SyntaxKind.MinusToken,ts.SyntaxKind.PlusToken].includes(n.operator))
        return {kind:"unary",type:"number",operator:ts.tokenToString(n.operator),value:value(n.operand)};
      if(ts.isBinaryExpression(n)&&numeric.has(n.operatorToken.getText())){
        cost++;
        return {kind:"binary",operator:n.operatorToken.getText(),type:"number",left:value(n.left),right:value(n.right)};
      }
      let base=n;
      while((ts.isPropertyAccessExpression(base)||ts.isElementAccessExpression(base))&&!base.questionDotToken){
        if(ts.isElementAccessExpression(base)&&!ts.isNumericLiteral(base.argumentExpression)&&!ts.isIdentifier(base.argumentExpression))return null;
        base=base.expression;
      }
      if(!ts.isIdentifier(base)||!declarations.has(base.text)||base.text==="eval")return null;
      const name=n.getText(file);
      // Lexical reads can be shared until the first observable property access.
      if(base!==n)fields=true;
      const index=!fields&&names.has(name)?names.get(name):captures.length;
      if(index===captures.length){
        captures.push({start:n.getStart(file),end:n.end});
        names.set(name,index);
      }
      return {kind:"local",type:"number",index};
    }
    const expression=value(node);
    function complete(e){
      if(!e)return false;
      if(e.kind==="binary")return complete(e.left)&&complete(e.right);
      if(e.kind==="unary")return complete(e.value);
      return true;
    }
    if(!complete(expression)||cost<2||!captures.length||captures.length>256)return;
    // Repeated field access may have side effects. Keep each occurrence and
    // guard in evaluation order. Bound fallback source growth for large trees.
    if(fields){
      if(captures.length>32||node.end-node.getStart()>1024)return;
      const ordered=[];
      function visit(n,e){
        if(ts.isParenthesizedExpression(n))return visit(n.expression,e);
        if(e.kind==="local"){
          e.index=ordered.length;
          ordered.push({start:n.getStart(file),end:n.end});
        }else if(e.kind==="binary"){visit(n.left,e.left);visit(n.right,e.right);}
        else if(e.kind==="unary")visit(n.operand,e.value);
      }
      visit(node,expression);
      if(ordered.length>32)return;
      captures.splice(0,captures.length,...ordered);
    }
    const start=node.getStart(file);
    const parameters=captures.map((c,i)=>fields?"p"+i:file.text.slice(c.start,c.end));
    const ir={params:parameters.map(()=>({type:"number"})),result:"number",locals:[],expression};
    const key=contentIntegrity(stableJson(ir));
    return {name:"region_"+start,key,parameters,expression,start,end:node.end,region:true,cost,
      ...(fields&&{captures}),functions:[{...ir,key,dependencies:[]}]};
  }
  function inspect(n) {
    if(ts.isBlock(n)&&excluded.some(f=>f.start===n.getStart(file)))return;
    if(ts.isBinaryExpression(n)&&numeric.has(n.operatorToken.getText())){
      let region;
      try{region=extract(n);}catch(error){if(!(error instanceof TypeError))throw error;}
      if(region){found.push(region);return;}
    }
    ts.forEachChild(n,inspect);
  }
  inspect(owner);
  return found;
}

// Reuse the module AST and its lexical bindings. Only straight-line numeric
// functions are eligible. All other calls keep the original function body.
export function specializeArithmetic(source, ambient, emit) {
  const edits=[], top=new Map(), changed=new Set(), math=new Set(['imul','floor','ceil','abs','sqrt','trunc','min','max']);
  let count=0, folded=0;
  if(source.text.includes('__nxIntrinsics')||source.text.includes('__nxNumber')||source.text.includes('__nxValue') || /\beval\s*\(/.test(source.text))return {edits,count,folded};
  function scan(n){
    if(ts.isBinaryExpression(n)&&n.operatorToken.kind>=ts.SyntaxKind.FirstAssignment&&n.operatorToken.kind<=ts.SyntaxKind.LastAssignment){
      if(ts.isIdentifier(n.left))changed.add(n.left.text);
      else if(ts.isArrayLiteralExpression(n.left)||ts.isObjectLiteralExpression(n.left))
        for(const token of n.left.getText(source).matchAll(/[A-Za-z_$][\w$]*/g))changed.add(token[0]);
    }
    if((ts.isPostfixUnaryExpression(n)||ts.isPrefixUnaryExpression(n))&&ts.isIdentifier(n.operand)&&
      [ts.SyntaxKind.PlusPlusToken,ts.SyntaxKind.MinusMinusToken].includes(n.operator))changed.add(n.operand.text);
    ts.forEachChild(n,scan);
  }
  scan(source);
  for(const n of source.statements) {
    if(ts.isFunctionDeclaration(n)&&n.name&&!changed.has(n.name.text))top.set(n.name.text,{fn:n});
    if(!ts.isVariableStatement(n)||!(n.declarationList.flags&ts.NodeFlags.Const))continue;
    for(const d of n.declarationList.declarations){
      const v=d.initializer;
      if(!v)continue;
      if(ts.isIdentifier(d.name)&&ts.isArrowFunction(v))top.set(d.name.text,{fn:v});
      if(ts.isObjectBindingPattern(d.name)&&ts.isIdentifier(v)&&v.text==='Math'&&ambient(v))
        for(const b of d.name.elements){
          const method=(b.propertyName??b.name).text;
          if(math.has(method)&&ts.isIdentifier(b.name)&&!b.initializer)top.set(b.name.text,{math:method});
        }
    }
  }
  const bits=new Set(['|','&','^','<<','>>','>>>']);
  function compile(fn){
    let cost=0, uid=0;
    const lines=[], stack=new Set(), guards=new Set();
    const no=()=>{throw unsupported};
    const unsupported=Symbol();
    function call(f,values,parent){
      if(stack.has(f)||f.asteriskToken||f.modifiers?.some(m=>m.kind===ts.SyntaxKind.AsyncKeyword)||
        values.length!==f.parameters.length||!f.body||stack.size>=10)no();
      stack.add(f);
      const here=new Map(parent);
      f.parameters.forEach(({name,initializer,dotDotDotToken},i)=>{
        if(!ts.isIdentifier(name)||initializer||dotDotDotToken)no();
        here.set(name.text,{value:values[i]});
      });
      const slot=expr=>{
        if(++uid>160)no();
        const id='v'+uid;lines.push('const double '+id+'='+expr+';');return id;
      };
      function expr(n){
        if(++cost>400)no();
        if(ts.isParenthesizedExpression(n))return expr(n.expression);
        if(ts.isIdentifier(n))return here.get(n.text)?.value??no();
        if(ts.isNumericLiteral(n)){
          const v=Number(n.text.replaceAll('_',''));if(!Number.isFinite(v))no();
          return 'double('+v.toExponential()+')';
        }
        if(ts.isPrefixUnaryExpression(n)){
          const op=ts.tokenToString(n.operator);
          if(op==='-'||op==='+')return '('+op+expr(n.operand)+')';
          if(op==='~')return slot('nxSigned(~nxU32('+expr(n.operand)+'))');
          no();
        }
        if(ts.isBinaryExpression(n)){
          const op=n.operatorToken.getText(source);
          if(op===','){expr(n.left);return expr(n.right)}
          if(op==='='&&ts.isIdentifier(n.left)&&here.get(n.left.text)?.mutable){
            const val=expr(n.right);here.set(n.left.text,{value:val,mutable:true});return val;
          }
          if(!numeric.has(op)&&!bits.has(op))no();
          const l=expr(n.left),r=expr(n.right);
          if(bits.has(op)){
            const a='nxU32('+l+')',b='nxU32('+r+')';
            if(op==='>>>')return slot('double('+a+'>>('+b+'&31))');
            if(op==='>>')return slot('double(int32_t('+a+')>>('+b+'&31))');
            return slot('nxSigned('+a+op+(op==='<<'?'('+b+'&31)':b)+')');
          }
          if(op==='**')no();
          return slot(op==='%'?'std::fmod('+l+','+r+')':'('+l+op+r+')');
        }
        if(!ts.isCallExpression(n)||n.questionDotToken)no();
        const callee=n.expression;
        let ref;
        if(ts.isIdentifier(callee))ref=here.get(callee.text);
        else if(ts.isPropertyAccessExpression(callee)&&!callee.questionDotToken&&ts.isIdentifier(callee.expression)&&
           callee.expression.text==='Math'&&ambient(callee.expression)&&math.has(callee.name.text))ref={math:callee.name.text};
        if(!ref)no();
        const args=n.arguments.map(expr);
        if(ref.fn)return call(ref.fn,args,ref.scope??top);
        const m=ref.math;
        if(!m)no();
        if(ts.isIdentifier(callee)){
          if(f!==fn && !top.has(callee.text))no();
          guards.add(callee.text+'===__nxIntrinsics.'+m);
        }else guards.add('Math.'+m+'===__nxIntrinsics.'+m);
        if(args.length===2&&m==='imul')return slot('nxSigned(nxU32('+args[0]+')*nxU32('+args[1]+'))');
        if(args.length===2&&(m==='max'||m==='min'))return slot((m==='min'?'nxMin':'nxMax')+'('+args.join(',')+')');
        if(args.length===1&&unaryMath.has(m))return slot('std::'+m+'('+args[0]+')');
        no();
      }
      let out;
      if(!ts.isBlock(f.body))out=expr(f.body);
      else {
        // Reject shadowing and temporal dead zones before evaluating the body.
        const locals=new Set();
        for(const st of f.body.statements)if(ts.isVariableStatement(st)){
          for(const d of st.declarationList.declarations){
            if(!ts.isIdentifier(d.name)||d.name.text==='Math'||d.name.text.startsWith('__nx')||locals.has(d.name.text)||f.parameters.some(p=>p.name.text===d.name.text))no();
            locals.add(d.name.text);here.set(d.name.text,{});
          }
        }
        for(const st of f.body.statements){
          if(ts.isReturnStatement(st)&&st.expression){out=expr(st.expression);break}
          if(ts.isExpressionStatement(st)){expr(st.expression);continue}
          if(!ts.isVariableStatement(st))no();
          for(const d of st.declarationList.declarations){
            if(!d.initializer)no();
            const value=ts.isArrowFunction(d.initializer)?{fn:d.initializer,scope:new Map([...here].filter(([,ref])=>!ref.mutable))}:
              {value:expr(d.initializer),mutable:!(st.declarationList.flags&ts.NodeFlags.Const)};
            here.set(d.name.text,value);
          }
        }
      }
      stack.delete(f);return out??no();
    }
    try{
      if(fn.parameters.some(p=>!ts.isIdentifier(p.name))||!fn.parameters.length||fn.parameters.length>8)return;
      const args=fn.parameters.map(p=>p.name.text);
      const result=call(fn,args.map((a,i)=>'x['+i+']'),top);
      if([...guards].some(g=>fn.body.statements?.some(st=>ts.isVariableStatement(st)&&st.declarationList.declarations.some(d=>g.startsWith(d.name.text+'===')))))return;
      if(lines.length<4||args.includes('Math')||args.some(a=>typeof a!=='string'||a.startsWith('__nx'))||
        [...guards].some(g=>args.includes(g.split('===')[0])))return;
      const id=emit({arity:args.length,lines,result});
      if(id===null)return;
      const valid=[...args.map(a=>'typeof '+a+'==="number"'),...guards].join('&&');
      const run='__nxNumber('+id+','+args.join(',')+')';
      const block=ts.isBlock(fn.body);
      if(block)edits.push({start:fn.body.getStart(source)+1,text:'if('+valid+')return '+run+';'});
      else {
        edits.push({start:fn.body.getStart(source),text:'('+valid+'?'+run+':('});
        edits.push({start:fn.body.end,text:'))'});
      }
      count++;
    }catch(error){if(error!==unsupported)throw error}
  }
  for(const {fn} of top.values())if(fn)compile(fn);
  count+=specializeBuffers(source,ambient,top,emit,edits);
  // Fold only closed literal arithmetic. Never evaluate project code, getters,
  // platform math, random values or expressions containing user input.
  function constant(n){
    if(!n)return;
    if(ts.isNumericLiteral(n))return Number(n.text.replaceAll('_',''));
    if(ts.isParenthesizedExpression(n))return constant(n.expression);
    if(!ts.isBinaryExpression(n))return;
    const op=n.operatorToken.getText(source);
    if(!numeric.has(op)||op==='**')return;
    const a=constant(n.left),b=constant(n.right);
    if(!Number.isFinite(a)||!Number.isFinite(b))return;
    return op==='+'?a+b:op==='-'?a-b:op==='*'?a*b:op==='/'?a/b:a%b;
  }
  for(const n of source.statements)if(ts.isVariableStatement(n))
    for(const d of n.declarationList.declarations){
      const v=d.initializer;
      if(!v||!ts.isBinaryExpression(v))continue;
      const val=constant(v);
      if(!Number.isFinite(val))continue;
      edits.push({start:v.getStart(source),end:v.end,text:'('+(Object.is(val,-0)?'-0':val)+')'});folded++;
    }
  return {edits,count,folded};
}
