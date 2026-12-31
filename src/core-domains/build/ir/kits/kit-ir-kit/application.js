import ts from '@typescript/typescript6';
import {contentIntegrity,stableJson} from '../../../contracts.js';

// The application front end needs syntax and identity only. Avoid retaining the
// general analysis tree a second time for large, already linked project inputs.
export function parseApplication(text,file){
 const sourceFile=ts.createSourceFile(file,text,ts.ScriptTarget.ESNext,true,ts.ScriptKind.JS);
 const diagnostics=sourceFile.parseDiagnostics.map(d=>{
  const {line,character}=sourceFile.getLineAndCharacterOfPosition(d.start??0);
  return {code:'application-syntax',line:line+1,column:character+1,message:ts.flattenDiagnosticMessageText(d.messageText,' ')};
 });
 return {sourceFile,record:{path:file,diagnostics,astHash:contentIntegrity(text)}};
}

// Application source becomes normalized IR here. The target receives emitted Rust
// functions, never AST nodes or a source interpreter.
export function createApplicationKitIr({parsed,entry=parsed.record.path,platformGlobals=[]}={}){
 const argumentScopes=[];
 const functions=[],diagnostics=[...parsed.record.diagnostics],source=parsed.sourceFile;
 let symbol=100,sequence=0,functionDepth=0,loopDepth=0,switchDepth=0;
 const globals=new Map([['Object',{id:2}],['undefined',{id:3,literal:'undefined'}],['NaN',{id:4,literal:'nan'}],['Infinity',{id:5,literal:'infinity'}],['Math',{id:6}],['Number',{id:7}],['String',{id:8}],['Boolean',{id:9}],['Array',{id:15}],['Error',{id:16}],['TypeError',{id:17}],['RangeError',{id:18}],['Map',{id:25}],['Set',{id:26}],['WeakMap',{id:27}],['WeakSet',{id:28}],['structuredClone',{id:24}],['Function',{id:20}],['JSON',{id:23}],['SyntaxError',{id:31}],['RegExp',{id:40}],['AggregateError',{id:42}],['BigInt',{id:43}],['ReferenceError',{id:44}],['ArrayBuffer',{id:45}],['Uint8Array',{id:46}],['Uint32Array',{id:47}],['DataView',{id:48}],['TextEncoder',{id:49}],['URL',{id:82}],['Date',{id:81}],['Promise',{id:87}]]);
 // Keep intrinsic slots distinct from user lexical identifiers and from one another.
 for(const [index,name] of ['Float32Array','Float64Array','Int32Array','Uint16Array','Uint8ClampedArray','Int8Array','Int16Array','parseInt','Symbol','parseFloat'].entries())
  globals.set(name,{id:0x100000+index});
 for(const [index,name] of platformGlobals.entries()){
  if(globals.has(name))throw new TypeError('Duplicate application global: '+name);
  globals.set(name,{id:0x110000+index});
 }
 const scopes=[globals],exports=[],imports=[],varFrames=[];
 const at=node=>{const location=source.getLineAndCharacterOfPosition(node.getStart(source));return {line:location.line+1,column:location.character+1};};
 const unsupported=(node,message)=>{diagnostics.push({code:'application-native-profile',category:'error',message,...at(node)});return {kind:'undefined'};};
 const declare=(scope,name,node)=>{if(scope.has(name)){unsupported(node,'Duplicate application lexical binding: '+name);return scope.get(name);}const binding={id:++symbol};scope.set(name,binding);return binding;};
 function find(name){for(let index=scopes.length-1;index>=0;index--)if(scopes[index].has(name))return scopes[index].get(name);return null;}
 function boundNames(node){if(ts.isIdentifier(node))return [node];if(ts.isObjectBindingPattern(node)||ts.isArrayBindingPattern(node))return node.elements.flatMap(element=>ts.isOmittedExpression(element)?[]:boundNames(element.name));unsupported(node,'Unsupported binding pattern');return [];}
 function bindingPattern(node){
  if(ts.isIdentifier(node)){const binding=find(node.text);return binding?{kind:'binding',id:binding.id}:unsupported(node,'Missing pattern binding: '+node.text);}
  if(ts.isObjectBindingPattern(node))return {kind:'object-pattern',properties:node.elements.map((element,index)=>{
   if(element.dotDotDotToken){if(index!==node.elements.length-1||element.initializer||!ts.isIdentifier(element.name))unsupported(element,'Object rest requires a final identifier');return {rest:bindingPattern(element.name)};}
   const name=element.propertyName??element.name;let key;
   if(ts.isComputedPropertyName(name))key=expression(name.expression);else if(ts.isIdentifier(name)||ts.isStringLiteral(name))key={kind:'string',units:Array.from({length:name.text.length},(_,index)=>name.text.charCodeAt(index))};else if(ts.isNumericLiteral(name))key=expression(name);else key=unsupported(name,'Unsupported object binding key');
   return {key,pattern:bindingPattern(element.name),default:element.initializer?expression(element.initializer):null};
  })};
  if(ts.isArrayBindingPattern(node))return {kind:'array-pattern',elements:node.elements.map((element,index)=>{
   if(ts.isOmittedExpression(element))return null;
   if(element.dotDotDotToken&&(index!==node.elements.length-1||element.initializer))unsupported(element,'Array rest must be final without an initializer');
   return {rest:!!element.dotDotDotToken,pattern:bindingPattern(element.name),default:element.initializer?expression(element.initializer):null};
  })};
  return unsupported(node,'Unsupported binding pattern');
 }
 // Assignment arrays reuse binding semantics without introducing a second writer.
 function assignmentPattern(node){
  if(ts.isParenthesizedExpression(node))return assignmentPattern(node.expression);
  if(ts.isIdentifier(node)){const value=expression(node);return value.kind==='binding'?value:unsupported(node,'Assignment pattern requires a mutable binding');}
  if(ts.isPropertyAccessExpression(node)||ts.isElementAccessExpression(node))return {kind:'assignment-target',target:expression(node)};
  if(ts.isArrayLiteralExpression(node))return {kind:'array-pattern',elements:node.elements.map((element,index)=>{
   if(ts.isOmittedExpression(element))return null;const rest=ts.isSpreadElement(element);let value=rest?element.expression:element;let fallback=null;
   if(rest&&index!==node.elements.length-1)unsupported(element,'Assignment rest element must be final');
   if(ts.isBinaryExpression(value)&&value.operatorToken.kind===ts.SyntaxKind.EqualsToken){if(rest)unsupported(value,'Assignment rest cannot have a default');fallback=expression(value.right);value=value.left;}
   return {rest,pattern:assignmentPattern(value),default:fallback};
  })};
  if(ts.isObjectLiteralExpression(node))return {kind:'object-pattern',properties:node.properties.map((property,index)=>{
   if(ts.isSpreadAssignment(property)){
    if(index!==node.properties.length-1)unsupported(property,'Object assignment rest must be final');
    return {rest:assignmentPattern(property.expression)};
   }
   if(!ts.isShorthandPropertyAssignment(property)&&!ts.isPropertyAssignment(property)){
    unsupported(property,'Invalid object assignment property');
    return {key:{kind:'undefined'},pattern:{kind:'undefined'}};
   }
   const name=property.name;
   const key=ts.isComputedPropertyName(name)?expression(name.expression):ts.isNumericLiteral(name)?expression(name):
    {kind:'string',units:Array.from({length:name.text.length},(_,i)=>name.text.charCodeAt(i))};
   let target=ts.isShorthandPropertyAssignment(property)?name:property.initializer;
   let fallback=property.objectAssignmentInitializer;
   if(ts.isBinaryExpression(target)&&target.operatorToken.kind===ts.SyntaxKind.EqualsToken){fallback=target.right;target=target.left;}
   return {key,pattern:assignmentPattern(target),default:fallback?expression(fallback):null};
  })};
  return unsupported(node,'Invalid assignment target');
 }
 function parameterExpressions(node){let found=false;function visit(current){if(ts.isComputedPropertyName(current)||ts.isBindingElement(current)&&current.initializer){found=true;return;}ts.forEachChild(current,visit);}visit(node);return found;}
 function collectVars(nodes,frame){
  function visit(node){if(ts.isFunctionLike(node)||ts.isClassLike(node))return;if(ts.isVariableDeclarationList(node)&&!(node.flags&(ts.NodeFlags.Let|ts.NodeFlags.Const))){for(const item of node.declarations)for(const name of boundNames(item.name)){if(!frame.scope.has(name.text)){const binding=declare(frame.scope,name.text,name),initialParameter=frame.parameters?.get(name.text)?.id;frame.declarations.push({id:binding.id,mutable:true,...(initialParameter===undefined?{initializeUndefined:true}:{initialParameter})});}}}ts.forEachChild(node,visit);}
  for(const node of nodes)visit(node);
 }
 function expression(node){
  if(node&&ts.isOptionalChain(node)){
   const steps=[];
   function chain(current){
    if(ts.isPropertyAccessExpression(current)||ts.isElementAccessExpression(current)){const base=chain(current.expression);steps.push({kind:'get',optional:!!current.questionDotToken,key:ts.isPropertyAccessExpression(current)?{kind:'string',units:Array.from({length:current.name.text.length},(_,index)=>current.name.text.charCodeAt(index))}:expression(current.argumentExpression)});return base;}
    if(ts.isCallExpression(current)){const base=chain(current.expression);steps.push({kind:'call',optional:!!current.questionDotToken,args:current.arguments.map(expression)});return base;}
    return expression(current);
   }
   const base=chain(node);return {kind:'chain',base,steps};
  }
  if(!node)return {kind:'undefined'};
  if(ts.isParenthesizedExpression(node))return expression(node.expression);
  if(ts.isRegularExpressionLiteral(node)){const end=node.text.lastIndexOf('/');const pattern=node.text.slice(1,end),flags=node.text.slice(end+1);try{new RegExp(pattern,flags);}catch{return unsupported(node,'Invalid regular expression literal');}return {kind:'regexp',pattern:Array.from({length:pattern.length},(_,index)=>pattern.charCodeAt(index)),flags:Array.from({length:flags.length},(_,index)=>flags.charCodeAt(index))};}
  if(ts.isBigIntLiteral(node)){const text=node.text.replace(/_/g,'').slice(0,-1);if(text.length>1000002)return unsupported(node,'BigInt literal exceeds the native value capacity');let value=BigInt(text);const words=[];while(value>0n){words.push(Number(value&0xffffffffn));value>>=32n;if(words.length>31250)return unsupported(node,'BigInt literal exceeds the native value capacity');}return {kind:'bigint',words};}
  if(ts.isNumericLiteral(node)){const value=Number(node.text);return Number.isFinite(value)?{kind:'number',value}:{kind:'infinity'};}
  if(ts.isStringLiteral(node)||ts.isNoSubstitutionTemplateLiteral(node))return {kind:'string',units:Array.from({length:node.text.length},(_,index)=>node.text.charCodeAt(index))};
  if(node.kind===ts.SyntaxKind.TrueKeyword||node.kind===ts.SyntaxKind.FalseKeyword)return {kind:'boolean',value:node.kind===ts.SyntaxKind.TrueKeyword};
  if(node.kind===ts.SyntaxKind.NullKeyword)return {kind:'null'};
  if(node.kind===ts.SyntaxKind.ThisKeyword)return {kind:'binding',id:0};
  if(ts.isIdentifier(node)){let binding=find(node.text);
   if(node.text==='arguments'&&argumentScopes.length){
    const owner=argumentScopes.at(-1);
    if(!binding||!scopes.slice(scopes.indexOf(owner.scope)).some(s=>s.has('arguments'))){
     owner.id??=++symbol;binding={id:owner.id};
    }
   }
   if(!binding)return unsupported(node,'Unresolved application global: '+node.text);if(binding.literal)return {kind:binding.literal};if(binding.intrinsic)return unsupported(node,'Intrinsic namespace cannot escape as a value');return {kind:'binding',id:binding.id};}
  if(ts.isClassExpression(node))return compileClass(node);
  if(ts.isArrowFunction(node)||ts.isFunctionExpression(node))return {kind:'function',id:compileFunction(node)};
  if(ts.isAwaitExpression(node)){
   let owner=node.parent;while(owner&&!ts.isFunctionLike(owner))owner=owner.parent;
   if(!owner?.modifiers?.some(modifier=>modifier.kind===ts.SyntaxKind.AsyncKeyword))return unsupported(node,'Await requires a compiled async function');
   let terminal=node;while(ts.isParenthesizedExpression(terminal.parent))terminal=terminal.parent;
   if(!(ts.isReturnStatement(terminal.parent)&&terminal.parent.expression===terminal)&&!(ts.isArrowFunction(owner)&&owner.body===terminal))return unsupported(node,'Nonterminal await requires a later continuation profile');
   for(let parent=node.parent;parent&&parent!==owner;parent=parent.parent){
    if(ts.isForStatement(parent)||ts.isForOfStatement(parent)||ts.isForInStatement(parent)||ts.isWhileStatement(parent)||ts.isDoStatement(parent)||ts.isSwitchStatement(parent))return unsupported(node,'Await in loop/switch requires a later continuation profile');
    if(ts.isCatchClause(parent)||ts.isBlock(parent)&&ts.isTryStatement(parent.parent)&&parent.parent.finallyBlock===parent)return unsupported(node,'Await in catch/finally requires a later continuation profile');
    if(ts.isTryStatement(parent)&&parent.catchClause)return unsupported(node,'Await within try/catch requires a later continuation profile');
   }
   return {kind:'await',value:expression(node.expression)};
  }
  if(ts.isObjectLiteralExpression(node)){
   const properties=[];for(const property of node.properties){
    if(ts.isSpreadAssignment(property)){properties.push({spread:expression(property.expression)});continue;}
    if(ts.isShorthandPropertyAssignment(property)){properties.push({key:{kind:'string',units:Array.from({length:property.name.text.length},(_,index)=>property.name.text.charCodeAt(index))},value:expression(property.name)});continue;}
    if(ts.isPropertyAssignment(property)||ts.isMethodDeclaration(property)||ts.isGetAccessorDeclaration(property)||ts.isSetAccessorDeclaration(property)){
     if(!ts.isIdentifier(property.name)&&!ts.isStringLiteral(property.name)&&!ts.isNumericLiteral(property.name)&&!ts.isComputedPropertyName(property.name)){unsupported(property,'Unsupported application object key');continue;}
     if(!ts.isComputedPropertyName(property.name)&&ts.isPropertyAssignment(property)&&property.name.text==='__proto__'){
     if(properties.some(item=>item.proto))unsupported(property,'Duplicate object prototype');
     properties.push({proto:expression(property.initializer)});continue;
    }
     properties.push({key:ts.isComputedPropertyName(property.name)?expression(property.name.expression):ts.isNumericLiteral(property.name)?expression(property.name):{kind:'string',units:Array.from({length:property.name.text.length},(_,index)=>property.name.text.charCodeAt(index))},accessor:ts.isGetAccessorDeclaration(property)?'get':ts.isSetAccessorDeclaration(property)?'set':null,value:!ts.isPropertyAssignment(property)?{kind:'function',id:compileFunction(property)}:expression(property.initializer)});continue;
    }
    unsupported(property,'Unsupported application object element');
   }return {kind:'object',properties};
  }
  if(ts.isSpreadElement(node))return {kind:'spread',value:expression(node.expression)};
  if(ts.isArrayLiteralExpression(node))return {kind:'array',elements:node.elements.map(item=>ts.isOmittedExpression(item)?{kind:'hole'}:expression(item))};
  if(ts.isPropertyAccessExpression(node))return {kind:'get',object:expression(node.expression),key:{kind:'string',units:Array.from({length:node.name.text.length},(_,index)=>node.name.text.charCodeAt(index))}};
  if(ts.isElementAccessExpression(node))return {kind:'get',object:expression(node.expression),key:expression(node.argumentExpression)};
  if(ts.isNewExpression(node))return {kind:'construct',callee:expression(node.expression),args:[...(node.arguments??[])].map(expression)};
  if(ts.isCallExpression(node)&&node.expression.kind===ts.SyntaxKind.ImportKeyword){
   if(node.arguments.length!==1)return unsupported(node,'Dynamic module name is not statically known');
   if(ts.isNewExpression(node.arguments[0])&&node.arguments[0].arguments?.length===2)
    return {kind:'packaged-import',url:expression(node.arguments[0])};
   if(!ts.isStringLiteralLike(node.arguments[0]))return unsupported(node,'Dynamic module name is not statically known');
   const specifier=node.arguments[0].text;
   imports.push({specifier,kind:'dynamic'});
   return {kind:'dynamic-import',specifier};
  }
  if(ts.isCallExpression(node)){
   const callee=expression(node.expression);return {kind:'call',callee,args:node.arguments.map(expression)};
  }
  if(ts.isTemplateExpression(node))return {kind:'template',head:{kind:'string',units:Array.from({length:node.head.text.length},(_,index)=>node.head.text.charCodeAt(index))},spans:node.templateSpans.map(span=>({value:expression(span.expression),tail:{kind:'string',units:Array.from({length:span.literal.text.length},(_,index)=>span.literal.text.charCodeAt(index))}}))};
  if(ts.isDeleteExpression(node)){
   if(ts.isIdentifier(node.expression))return unsupported(node,'Strict module code cannot delete a binding');
   const value=expression(node.expression);if(value.kind==='chain')return unsupported(node,'Optional delete requires reference-chain deletion');return {kind:'delete',value};
  }
  if(ts.isTypeOfExpression(node)){
   // typeof is the only read that tolerates an unresolvable identifier. A known
   // lexical binding still goes through the heap and retains its TDZ error.
   return {kind:'typeof',value:ts.isIdentifier(node.expression)&&!find(node.expression.text)?{kind:'undefined'}:expression(node.expression)};
  }
  if(ts.isVoidExpression(node))return {kind:'void',value:expression(node.expression)};
  if((ts.isPrefixUnaryExpression(node)||ts.isPostfixUnaryExpression(node))&&[ts.SyntaxKind.PlusPlusToken,ts.SyntaxKind.MinusMinusToken].includes(node.operator)){
   const target=expression(node.operand);if(!['binding','get'].includes(target.kind))return unsupported(node,'Application update requires a binding or property');
   return {kind:'update',target,increment:node.operator===ts.SyntaxKind.PlusPlusToken,prefix:ts.isPrefixUnaryExpression(node)};
  }
  if(ts.isConditionalExpression(node))return {kind:'conditional',condition:expression(node.condition),yes:expression(node.whenTrue),no:expression(node.whenFalse)};
  if(ts.isBinaryExpression(node)){
   const operator=ts.tokenToString(node.operatorToken.kind);
   if(node.operatorToken.kind===ts.SyntaxKind.CommaToken)return {kind:'sequence',left:expression(node.left),right:expression(node.right)};
   if(['==','!='].includes(operator)&&[node.left,node.right].some(value=>value.kind===ts.SyntaxKind.NullKeyword))return {kind:'nullish-equality',value:expression(node.left.kind===ts.SyntaxKind.NullKeyword?node.right:node.left),equal:operator==='=='};
   if(operator==='instanceof')return {kind:'instanceof',value:expression(node.left),constructor:expression(node.right)};
   if(operator==='in')return {kind:'has',key:expression(node.left),object:expression(node.right)};
   if(operator==='='&&(ts.isArrayLiteralExpression(node.left)||ts.isObjectLiteralExpression(node.left)))return {kind:'assign-pattern',pattern:assignmentPattern(node.left),right:expression(node.right)};
   if(['=','+=','-=','*=','/=','%=','**=','&=','|=','^=','<<=','>>=','>>>=','&&=','||=','??='].includes(operator)){
    const left=expression(node.left);if(!['binding','get'].includes(left.kind))return unsupported(node,'Application assignment requires a binding or property');return {kind:'assign',left,right:expression(node.right),operator};
   }
   if(['+','-','*','/','%','==','!=','===','!==','<','<=','>','>=','&&','||','??','**','&','|','^','<<','>>','>>>'].includes(operator))return {kind:'binary',left:expression(node.left),right:expression(node.right),operator};
  }
  if(ts.isPrefixUnaryExpression(node)&&[ts.SyntaxKind.ExclamationToken,ts.SyntaxKind.PlusToken,ts.SyntaxKind.MinusToken,ts.SyntaxKind.TildeToken].includes(node.operator))return {kind:'unary',operator:ts.tokenToString(node.operator),value:expression(node.operand)};
  return unsupported(node,'Unsupported application expression: '+ts.SyntaxKind[node.kind]);
 }
 function functionSource(node){let start=node.getStart(source);if(ts.isFunctionDeclaration(node)||ts.isClassDeclaration(node)){const keyword=ts.isClassDeclaration(node)?ts.SyntaxKind.ClassKeyword:ts.SyntaxKind.FunctionKeyword;const async=node.modifiers?.find(modifier=>modifier.kind===ts.SyntaxKind.AsyncKeyword);start=async?.getStart(source)??node.getChildren(source).find(child=>child.kind===keyword)?.getStart(source)??start;}return source.text.slice(start,node.end);}
 function compileClass(node){
  const scope=new Map();const selfBinding=node.name?declare(scope,node.name.text,node).id:null;scopes.push(scope);
  try{const extendsClause=node.heritageClauses?.find(clause=>clause.token===ts.SyntaxKind.ExtendsKeyword),derived=!!extendsClause,parent=derived?expression(extendsClause.types[0].expression):null;let constructor=null;const methods=[];
   for(const member of node.members){if(ts.isConstructorDeclaration(member)){if(derived){unsupported(member,'Explicit derived constructors require super initialization support');continue;}constructor=compileFunction(member);continue;}
    if(!ts.isMethodDeclaration(member)&&!ts.isGetAccessorDeclaration(member)&&!ts.isSetAccessorDeclaration(member)){unsupported(member,'Class fields/accessors/private names require a later class provider');continue;}
    const name=member.name;if(!ts.isIdentifier(name)&&!ts.isStringLiteral(name)&&!ts.isNumericLiteral(name)&&!ts.isComputedPropertyName(name)){unsupported(member,'Unsupported class member name');continue;}
    const key=ts.isComputedPropertyName(name)?expression(name.expression):ts.isNumericLiteral(name)?expression(name):{kind:'string',units:Array.from({length:name.text.length},(_,index)=>name.text.charCodeAt(index))};
    methods.push({key,accessor:ts.isGetAccessorDeclaration(member)?'get':ts.isSetAccessorDeclaration(member)?'set':null,static:!!member.modifiers?.some(modifier=>modifier.kind===ts.SyntaxKind.StaticKeyword),function:compileFunction(member)});
   }return {kind:'class',source:functionSource(node),name:node.name?.text??'',selfBinding,parent,derived,constructor,methods};
  }finally{scopes.pop();}
 }
 function compileFunction(node){
  const id=++sequence;const selfScope=ts.isFunctionExpression(node)&&node.name?new Map([[node.name.text,{id:++symbol}]]):null;if(selfScope)scopes.push(selfScope);const scope=new Map(),parentLoopDepth=loopDepth,parentSwitchDepth=switchDepth;loopDepth=0;switchDepth=0;scopes.push(scope);functionDepth++;
  const ownArguments=ts.isArrowFunction(node)?null:{scope};
  if(ownArguments)argumentScopes.push(ownArguments);
  const asynchronous=!!node.modifiers?.some(modifier=>modifier.kind===ts.SyntaxKind.AsyncKeyword);
  if(!node.body||node.asteriskToken)unsupported(node,'Generator functions and declarations without bodies require a later function provider');
  try{
   const parameters=node.parameters.map((parameter,index)=>{const names=boundNames(parameter.name);if(parameter.dotDotDotToken&&(index!==node.parameters.length-1||parameter.initializer))unsupported(parameter,'Rest parameter must be final without an initializer');const bindings=names.map(name=>declare(scope,name.text,name).id);return {id:ts.isIdentifier(parameter.name)?bindings[0]:++symbol,bindings:ts.isIdentifier(parameter.name)?[]:bindings,rest:!!parameter.dotDotDotToken,node:parameter};});
   // All parameter bindings exist before defaults execute, preserving TDZ.
   for(const parameter of parameters){if(parameter.node){parameter.default=parameter.node.initializer?expression(parameter.node.initializer):null;parameter.pattern=ts.isIdentifier(parameter.node.name)?null:bindingPattern(parameter.node.name);delete parameter.node;}}
   const separateParameterEnvironment=node.parameters.some(parameter=>!!parameter.initializer||parameterExpressions(parameter.name));
   const frame={scope:separateParameterEnvironment?new Map():scope,parameters:separateParameterEnvironment?scope:null,declarations:[]};varFrames.push(frame);if(node.body&&ts.isBlock(node.body)){
    collectVars(node.body.statements,frame);
    if(separateParameterEnvironment)for(const statement of node.body.statements)if(ts.isVariableStatement(statement)&&statement.declarationList.flags&(ts.NodeFlags.Let|ts.NodeFlags.Const))for(const item of statement.declarationList.declarations)for(const name of boundNames(item.name))if(scope.has(name.text))unsupported(item,'Function lexical binding conflicts with a parameter: '+name.text);
   }
   const body=!node.body?{declarations:[],functions:[],statements:[]}:ts.isBlock(node.body)?compileBlock(node.body.statements,frame.scope):{declarations:[],functions:[],statements:[{kind:'return',value:expression(node.body)}]};
   body.declarations.unshift(...frame.declarations);varFrames.pop();
   functions.push({id,source:functionSource(node),asynchronous,...(ownArguments?.id&&{argumentsId:ownArguments.id}),constructible:!asynchronous&&(ts.isFunctionDeclaration(node)||ts.isFunctionExpression(node)),selfBinding:selfScope?.get(node.name.text)?.id??null,name:node.name&&ts.isIdentifier(node.name)?node.name.text:'',length:node.parameters.findIndex(parameter=>parameter.initializer||parameter.dotDotDotToken)<0?node.parameters.length:node.parameters.findIndex(parameter=>parameter.initializer||parameter.dotDotDotToken),arrow:ts.isArrowFunction(node),separateParameterEnvironment,parameters,body,...at(node)});return id;
  }finally{if(ownArguments)argumentScopes.pop();loopDepth=parentLoopDepth;switchDepth=parentSwitchDepth;functionDepth--;scopes.pop();if(selfScope)scopes.pop();}
 }
 function branch(node){return ts.isBlock(node)?compileBlock(node.statements):compileBlock([node]);}
 function loop(node){
  const forIn=ts.isForInStatement(node),each=forIn||ts.isForOfStatement(node);
  const scope=new Map();scopes.push(scope);
  try{
   const declarations=[],initialize=[],iteration=[];let target=null;
   const list=node.initializer&&ts.isVariableDeclarationList(node.initializer)?node.initializer:null;
   if(list){const lexical=!!(list.flags&(ts.NodeFlags.Let|ts.NodeFlags.Const)),mutable=!(list.flags&ts.NodeFlags.Const);
    if(lexical)for(const item of list.declarations)for(const name of boundNames(item.name))declarations.push({id:declare(scope,name.text,name).id,mutable});
    for(const item of list.declarations){
     if(each){if(item.initializer||list.declarations.length!==1)unsupported(item,'For-of requires one uninitialized declaration');target={kind:'pattern',pattern:bindingPattern(item.name),initialize:lexical};}
     else{if((!mutable||!ts.isIdentifier(item.name))&&!item.initializer)unsupported(item,'Loop binding requires an initializer');if(lexical||item.initializer)initialize.push({kind:'destructure',pattern:bindingPattern(item.name),value:expression(item.initializer),initialize:lexical});if(list.flags&ts.NodeFlags.Let)iteration.push(...boundNames(item.name).map(name=>scope.get(name.text).id));}
    }
    if(lexical){const names=new Set(list.declarations.flatMap(item=>boundNames(item.name)).map(item=>item.text));function inspect(current){if(ts.isFunctionLike(current)||ts.isClassLike(current))return;if(ts.isVariableDeclarationList(current)&&!(current.flags&(ts.NodeFlags.Let|ts.NodeFlags.Const)))for(const item of current.declarations)for(const name of boundNames(item.name))if(names.has(name.text))unsupported(item,'Loop lexical binding conflicts with var: '+name.text);ts.forEachChild(current,inspect);}inspect(node.statement);}
   }else if(node.initializer){if(each){target=ts.isArrayLiteralExpression(node.initializer)?{kind:'pattern',pattern:assignmentPattern(node.initializer),initialize:false}:expression(node.initializer);if(!['binding','get','pattern'].includes(target.kind))unsupported(node.initializer,'For-of assignment requires a binding or property');}else initialize.push({kind:'expression',value:expression(node.initializer)});}
   const iterable=each?expression(node.expression):null;
   const condition=ts.isForStatement(node)?(node.condition?expression(node.condition):null):each?null:expression(node.expression);
   const update=ts.isForStatement(node)&&node.incrementor?expression(node.incrementor):null;
   loopDepth++;let body;try{body=branch(node.statement);}finally{loopDepth--;}
   if(ts.isForOfStatement(node)&&node.awaitModifier)unsupported(node,'Async iteration requires an async provider');
   return {kind:forIn?'for-in':ts.isForOfStatement(node)?'for-of':ts.isForStatement(node)?'for':ts.isDoStatement(node)?'do':'while',declarations,initialize,iteration,condition,update,iterable,target,body};
  }finally{scopes.pop();}
 }
 function compileBlock(nodes,scope=new Map(),groups=null){
  const pushed=scopes.at(-1)!==scope;if(pushed)scopes.push(scope);
  try{
   const declarations=[],hoisted=[];
   const nestedVars=new Set();
   function inspectVars(node){if(ts.isFunctionLike(node)||ts.isClassLike(node))return;if(ts.isVariableDeclarationList(node)&&!(node.flags&(ts.NodeFlags.Let|ts.NodeFlags.Const)))for(const item of node.declarations)for(const name of boundNames(item.name))nestedVars.add(name.text);ts.forEachChild(node,inspectVars);}
   for(const node of nodes)inspectVars(node);
   for(const node of nodes)if(ts.isVariableStatement(node)&&node.declarationList.flags&(ts.NodeFlags.Let|ts.NodeFlags.Const))for(const item of node.declarationList.declarations)for(const name of boundNames(item.name))if(nestedVars.has(name.text))unsupported(item,'Lexical binding conflicts with a var declaration: '+name.text);

   for(const node of nodes){
    if(ts.isImportDeclaration(node)){
     if(functionDepth||!ts.isStringLiteral(node.moduleSpecifier)){unsupported(node,'Application imports require a module literal');continue;}
     const specifier=node.moduleSpecifier.text;
     if(!node.importClause){imports.push({specifier,kind:'side-effect'});continue;}
     if(node.importClause.isTypeOnly)continue;
     if(node.importClause.name){const binding=declare(scope,node.importClause.name.text,node);declarations.push({id:binding.id,mutable:false});imports.push({specifier,kind:'named',imported:'default',id:binding.id});}
     const named=node.importClause.namedBindings;
     if(named&&ts.isNamedImports(named))for(const element of named.elements){if(element.isTypeOnly)continue;const binding=declare(scope,element.name.text,element);declarations.push({id:binding.id,mutable:false});imports.push({specifier,kind:'named',imported:element.propertyName?.text??element.name.text,id:binding.id});}
     else if(named){const binding=declare(scope,named.name.text,named);declarations.push({id:binding.id,mutable:false});imports.push({specifier,kind:'namespace',id:binding.id});}
    }
    if(ts.isVariableStatement(node)){if(!(node.declarationList.flags&(ts.NodeFlags.Let|ts.NodeFlags.Const)))continue;for(const item of node.declarationList.declarations)for(const name of boundNames(item.name))declarations.push({id:declare(scope,name.text,name).id,mutable:!(node.declarationList.flags&ts.NodeFlags.Const)});}
    if(ts.isClassDeclaration(node)&&node.name)declarations.push({id:declare(scope,node.name.text,node).id,mutable:true});
    if(ts.isFunctionDeclaration(node)&&node.name)declarations.push({id:declare(scope,node.name.text,node).id,mutable:true});
   }
   const statements=[];
   for(const node of nodes){const first=statements.length;try{
    if(ts.isImportDeclaration(node))continue;
    if(ts.isExportAssignment(node)){
     if(node.isExportEquals){unsupported(node,'CommonJS export assignment requires a provider');continue;}
     const id=++symbol;declarations.push({id,mutable:false});exports.push({name:'default',id});statements.push({kind:'initialize',id,value:expression(node.expression)});continue;
    }
    if(ts.isExportDeclaration(node)){
     if(node.isTypeOnly)continue;
     if(!node.exportClause||!ts.isNamedExports(node.exportClause)){unsupported(node,'Star and namespace re-exports require export resolution');continue;}
     for(const element of node.exportClause.elements){if(element.isTypeOnly)continue;const local=element.propertyName?.text??element.name.text;
      if(node.moduleSpecifier&&ts.isStringLiteral(node.moduleSpecifier)){const id=++symbol;declarations.push({id,mutable:false});imports.push({specifier:node.moduleSpecifier.text,kind:'named',imported:local,id});exports.push({name:element.name.text,id});}
      else{const binding=find(local);if(!binding)unsupported(element,'Unknown local export: '+local);else exports.push({name:element.name.text,id:binding.id});}
     }continue;
    }
    if(ts.isClassDeclaration(node)){let id;if(node.name){id=scope.get(node.name.text).id;}else{id=++symbol;declarations.push({id,mutable:false});}statements.push({kind:'initialize',id,value:compileClass(node)});if(node.modifiers?.some(modifier=>modifier.kind===ts.SyntaxKind.ExportKeyword))exports.push({name:node.modifiers.some(modifier=>modifier.kind===ts.SyntaxKind.DefaultKeyword)?'default':node.name?.text??'default',id});continue;}
    if(ts.isFunctionDeclaration(node)&&!node.name&&node.modifiers?.some(modifier=>modifier.kind===ts.SyntaxKind.DefaultKeyword)){const id=++symbol;declarations.push({id,mutable:false});hoisted.push({binding:id,function:compileFunction(node)});exports.push({name:'default',id});continue;}
    if(ts.isFunctionDeclaration(node)&&node.name){const binding=scope.get(node.name.text),id=compileFunction(node);hoisted.push({binding:binding.id,function:id});if(node.modifiers?.some(modifier=>modifier.kind===ts.SyntaxKind.ExportKeyword))exports.push({name:node.modifiers.some(modifier=>modifier.kind===ts.SyntaxKind.DefaultKeyword)?'default':node.name.text,id:binding.id});continue;}
    if(ts.isVariableStatement(node)){const isVar=!(node.declarationList.flags&(ts.NodeFlags.Let|ts.NodeFlags.Const));for(const item of node.declarationList.declarations){if(!item.initializer&&(!ts.isIdentifier(item.name)||node.declarationList.flags&ts.NodeFlags.Const))unsupported(item,'Binding requires an initializer');if(!isVar||item.initializer)statements.push({kind:'destructure',pattern:bindingPattern(item.name),value:expression(item.initializer),initialize:!isVar});if(node.modifiers?.some(modifier=>modifier.kind===ts.SyntaxKind.ExportKeyword))for(const name of boundNames(item.name)){const binding=find(name.text);exports.push({name:name.text,id:binding.id});}}continue;}
    if(ts.isReturnStatement(node)){if(!functionDepth)unsupported(node,'Module return is not valid application source');statements.push({kind:'return',value:expression(node.expression)});continue;}
    if(ts.isThrowStatement(node)){statements.push({kind:'throw',value:expression(node.expression)});continue;}
    if(ts.isExpressionStatement(node)){statements.push({kind:'expression',value:expression(node.expression)});continue;}
    if(ts.isBlock(node)){statements.push({kind:'block',body:compileBlock(node.statements)});continue;}
    if(ts.isIfStatement(node)){const branch=node=>ts.isBlock(node)?compileBlock(node.statements):compileBlock([node]);statements.push({kind:'if',condition:expression(node.expression),yes:branch(node.thenStatement),no:node.elseStatement?branch(node.elseStatement):null});continue;}
    if(ts.isLabeledStatement(node)){
     const inner=node.statement;
     if(!ts.isIterationStatement(inner,false)){unsupported(node,'Label must identify a loop');continue;}
     statements.push({...loop(inner),label:node.label.text});continue;
    }
    if(ts.isIterationStatement(node,false)){statements.push(loop(node));continue;}
    if(ts.isBreakStatement(node)||ts.isContinueStatement(node)){
     if(node.label){
      let owner=node.parent;
      while(owner&&!ts.isFunctionLike(owner)&&!(ts.isLabeledStatement(owner)&&owner.label.text===node.label.text)) owner=owner.parent;
      if(!owner||!ts.isLabeledStatement(owner))unsupported(node,'Unknown loop label');
     }else if(!(loopDepth||ts.isBreakStatement(node)&&switchDepth))unsupported(node,'Break/continue requires an enclosing statement');
     statements.push({kind:ts.isBreakStatement(node)?'break':'continue',label:node.label?.text??null});continue;
    }
    if(ts.isSwitchStatement(node)){
     const discriminant=expression(node.expression),scope=new Map(),groups=new Map(),nodes=node.caseBlock.clauses.flatMap((clause,index)=>{for(const statement of clause.statements)groups.set(statement,index);return [...clause.statements];});
     scopes.push(scope);switchDepth++;try{const body=compileBlock(nodes,scope,groups);const clauses=node.caseBlock.clauses.map(clause=>ts.isCaseClause(clause)?expression(clause.expression):null);if(clauses.filter(item=>item===null).length>1)unsupported(node,'Switch has multiple defaults');statements.push({kind:'switch',discriminant,clauses,body});}finally{switchDepth--;scopes.pop();}continue;
    }
    if(ts.isTryStatement(node)){
     const body=compileBlock(node.tryBlock.statements);let caught=null;
     if(node.catchClause){const scope=new Map();let binding=null;if(node.catchClause.variableDeclaration){const name=node.catchClause.variableDeclaration.name;for(const nameNode of boundNames(name))declare(scope,nameNode.text,nameNode);scopes.push(scope);try{binding={ids:boundNames(name).map(name=>scope.get(name.text).id),pattern:bindingPattern(name)};}finally{scopes.pop();}}caught={binding,body:compileBlock(node.catchClause.block.statements,scope)};}
     statements.push({kind:'try',body,caught,finally:node.finallyBlock?compileBlock(node.finallyBlock.statements):null});continue;
    }
    if(ts.isEmptyStatement(node))continue;
    unsupported(node,'Unsupported application statement: '+ts.SyntaxKind[node.kind]);
   }finally{if(groups)for(let index=first;index<statements.length;index++)statements[index].sourceGroup=groups.get(node);}}
   return {declarations,functions:hoisted,statements};
  }finally{if(pushed)scopes.pop();}
 }
 const moduleScope=new Map();scopes.push(moduleScope);const frame={scope:moduleScope,declarations:[]};varFrames.push(frame);collectVars(source.statements,frame);const body=compileBlock(source.statements,moduleScope);body.declarations.unshift(...frame.declarations);varFrames.pop();scopes.pop();if(new Set(exports.map(item=>item.name)).size!==exports.length)unsupported(source,'Duplicate application exports');
 const payload={schema:'nexusengine.application-kit-ir/1',entry,compiler:{package:'@typescript/typescript6',version:ts.version},sourceAstHash:parsed.record.astHash,body,imports,functions:functions.sort((a,b)=>a.id-b.id),exports,diagnostics};return Object.freeze({...payload,contentHash:contentIntegrity(stableJson(payload))});
}
