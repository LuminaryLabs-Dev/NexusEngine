import ts from '@typescript/typescript6';

const arithmetic=new Map([[ts.SyntaxKind.PlusToken,'+'],[ts.SyntaxKind.MinusToken,'-'],[ts.SyntaxKind.AsteriskToken,'*'],[ts.SyntaxKind.SlashToken,'/'],[ts.SyntaxKind.PercentToken,'%']]);
const comparison=new Map([[ts.SyntaxKind.LessThanToken,'<'],[ts.SyntaxKind.LessThanEqualsToken,'<='],[ts.SyntaxKind.GreaterThanToken,'>'],[ts.SyntaxKind.GreaterThanEqualsToken,'>='],[ts.SyntaxKind.EqualsEqualsEqualsToken,'=='],[ts.SyntaxKind.ExclamationEqualsEqualsToken,'!='],[ts.SyntaxKind.EqualsEqualsToken,'=='],[ts.SyntaxKind.ExclamationEqualsToken,'!=']]);
const compound=new Map([[ts.SyntaxKind.PlusEqualsToken,'+'],[ts.SyntaxKind.MinusEqualsToken,'-'],[ts.SyntaxKind.AsteriskEqualsToken,'*'],[ts.SyntaxKind.SlashEqualsToken,'/'],[ts.SyntaxKind.PercentEqualsToken,'%']]);
const fail=(node,message)=>{const error=new TypeError(message);error.node=node;throw error;};
const scalar=(value,type)=>Object.freeze({...value,type});

// A structured typed IR; generated native code executes it, not an interpreter.
export function parseNativeBody(sourceFile,declaration,parameters,functions){
 let serial=0,loopDepth=0;const captureFrames=[];const allBindings=new Map();
 const scopes=[new Map(parameters.map(name=>[name,{id:name,type:'number',kind:'parameter',mutable:true,initialized:true}]))];
 const lookup=node=>{for(let i=scopes.length-1;i>=0;i--){const binding=scopes[i].get(node.text);if(binding){if(!binding.initialized)fail(node,`Native binding used before initialization: ${node.text}`);for(const frame of captureFrames)if(frame.outer.has(binding.id))frame.captures.add(binding.id);return binding;}}return fail(node,`Undeclared native binding: ${node.text}`);};
 function bind(node,type,mutable){const scope=scopes.at(-1);if(scope.has(node.text))fail(node,`Duplicate native binding: ${node.text}`);const value={id:`@local:${++serial}:${node.text}`,type,kind:'local',mutable,initialized:false};scope.set(node.text,value);allBindings.set(value.id,value);return value;}
 function same(node,a,b){if(a.type!==b.type)fail(node,'Native scalar operands must have matching types');return a.type;}
 function number(node,value){if(value.type!=='number')fail(node,'Native arithmetic requires numeric operands');return value;}
 function expression(node){
  if(ts.isParenthesizedExpression(node))return expression(node.expression);
  if(ts.isNumericLiteral(node)){const value=Number(node.text);if(!Number.isFinite(value))fail(node,'Native numeric literals must be finite');return scalar({kind:'number',value},'number');}
  if(ts.isStringLiteral(node)||ts.isNoSubstitutionTemplateLiteral(node))return scalar({kind:'string',units:Array.from({length:node.text.length},(_,index)=>node.text.charCodeAt(index))},'string');
  if(node.kind===ts.SyntaxKind.TrueKeyword||node.kind===ts.SyntaxKind.FalseKeyword)return scalar({kind:'boolean',value:node.kind===ts.SyntaxKind.TrueKeyword},'boolean');
  if(ts.isIdentifier(node)){
   if(!scopes.some(scope=>scope.has(node.text))&&!functions.has(node.text)){
    if(node.text==='undefined')return scalar({kind:'undefined'},'optional-number');
    if(node.text==='NaN'||node.text==='Infinity')return scalar({kind:'special-number',value:node.text},'number');
   }
   if(!scopes.some(scope=>scope.has(node.text))&&functions.has(node.text)){if(functions.get(node.text).arity===null)fail(node,'Imported function values require resolved callback signatures');return scalar({kind:'function-reference',name:node.text,arity:functions.get(node.text).arity},'fn:'+functions.get(node.text).arity);}
   const b=lookup(node);return scalar({kind:b.kind,name:b.id},b.type);
  }
  if(ts.isArrowFunction(node)||ts.isFunctionExpression(node)){
   if(node.asteriskToken||node.modifiers?.some(modifier=>modifier.kind===ts.SyntaxKind.AsyncKeyword)||node.name)fail(node,'Named/async/generator function expressions require a later closure profile');
   const outer=new Set(scopes.flatMap(scope=>[...scope.values()].map(binding=>binding.id))),frame={outer,captures:new Set()},priorDepth=loopDepth;
   scopes.push(new Map());captureFrames.push(frame);loopDepth=0;
   try{
    const args=node.parameters.map(parameter=>{
     if(!ts.isIdentifier(parameter.name)||parameter.initializer||parameter.dotDotDotToken||parameter.questionToken||parameter.type&&parameter.type.kind!==ts.SyntaxKind.NumberKeyword)fail(parameter,'Native callback arguments must be plain numeric parameters');
     const binding=bind(parameter.name,'number',true);binding.initialized=true;return binding.id;
    });
    const body=ts.isBlock(node.body)?statements(node.body.statements):[{kind:'return',value:number(node.body,expression(node.body))}];
    if(!returns(body))fail(node,'Native callbacks must return on every reachable path');
    return scalar({kind:'closure',parameters:args,body,captures:[...frame.captures]},'fn:'+args.length);
   }finally{loopDepth=priorDepth;captureFrames.pop();scopes.pop();}
  }
  if(ts.isArrayLiteralExpression(node)){
   const items=node.elements.map(item=>number(item,expression(item)));return scalar({kind:'array',items},'array:'+items.length);
  }
  if(ts.isObjectLiteralExpression(node)){
   const fields=[];
   for(const property of node.properties){if(!ts.isPropertyAssignment(property)||(!ts.isIdentifier(property.name)&&!ts.isStringLiteral(property.name)))fail(property,'Native record fields require plain names and values');const name=property.name.text;if(name==='__proto__'||fields.some(field=>field.name===name))fail(property,'Native prototype and duplicate record fields are not supported');fields.push({name,value:number(property,expression(property.initializer))});}
   return scalar({kind:'record',fields},'record:'+JSON.stringify(fields.map(field=>field.name).sort()));
  }
  if(ts.isPropertyAccessExpression(node)||ts.isElementAccessExpression(node))return member(node);

  if(ts.isPrefixUnaryExpression(node)){
   const value=expression(node.operand);
   if(node.operator===ts.SyntaxKind.ExclamationToken)return scalar({kind:'not',value},'boolean');
   if([ts.SyntaxKind.PlusToken,ts.SyntaxKind.MinusToken].includes(node.operator))return scalar({kind:'unary',operator:node.operator===ts.SyntaxKind.MinusToken?'-':'+',value:number(node,value)},'number');
  }
  if(ts.isConditionalExpression(node)){const condition=expression(node.condition),yes=expression(node.whenTrue),no=expression(node.whenFalse);return scalar({kind:'conditional',condition,yes,no},same(node,yes,no));}
  if(ts.isNewExpression(node)&&ts.isIdentifier(node.expression)&&['Error','TypeError','RangeError'].includes(node.expression.text)&&!scopes.some(scope=>scope.has(node.expression.text))&&!functions.has(node.expression.text)){
   const args=node.arguments??[];if(args.length>1)fail(node,'Native Error constructors accept an optional string message');const message=args.length?expression(args[0]):scalar({kind:'string',units:[]},'string');if(message.type!=='string')fail(node,'Native Error messages require strings');return scalar({kind:'new-error',errorKind:{Error:3,TypeError:4,RangeError:5}[node.expression.text],message},'exception');
  }
  if(ts.isNewExpression(node)&&ts.isIdentifier(node.expression)&&['Map','Set'].includes(node.expression.text)&&!scopes.some(scope=>scope.has(node.expression.text))&&!functions.has(node.expression.text)){
   const argumentsList=node.arguments??[];if(argumentsList.length>1||argumentsList.length===1&&!ts.isArrayLiteralExpression(argumentsList[0]))fail(node,'Native numeric collections require an optional literal initializer');
   const kind=node.expression.text==='Map'?'map':'set',items=[];
   for(const item of argumentsList[0]?.elements??[]){
    if(kind==='map'){if(!ts.isArrayLiteralExpression(item)||item.elements.length!==2)fail(item,'Native numeric Map initializers require key/value pairs');items.push({key:number(item,expression(item.elements[0])),value:number(item,expression(item.elements[1]))});}
    else items.push(number(item,expression(item)));
   }
   return scalar({kind,items},kind+':number');
  }
  if(ts.isCallExpression(node)){
   if(ts.isPropertyAccessExpression(node.expression)){
    const object=expression(node.expression.expression),method=node.expression.name.text,args=node.arguments.map(value=>number(value,expression(value)));
    if(object.type==='map:number'||object.type==='set:number'){
     const methods=object.type==='map:number'?{get:[1,'optional-number'],has:[1,'boolean'],set:[2,'map:number'],delete:[1,'boolean'],clear:[0,'optional-number']}:{has:[1,'boolean'],add:[1,'set:number'],delete:[1,'boolean'],clear:[0,'optional-number']};
     const signature=methods[method];if(!signature||args.length!==signature[0])fail(node,'Unsupported native collection method or arity');return scalar({kind:'collection-call',object,method,args},signature[1]);
    }
    return fail(node,'Native member call requires a supported collection');
   }
   if(ts.isIdentifier(node.expression)&&functions.has(node.expression.text)&&!scopes.some(scope=>scope.has(node.expression.text))){
    const name=node.expression.text,signature=functions.get(name),args=node.arguments.map(value=>number(value,expression(value)));if(signature.arity!==null&&args.length!==signature.arity)fail(node,'Native call arity mismatch');return scalar({kind:'call',name,args},'number');
   }
   const callee=expression(node.expression);if(!callee.type.startsWith('fn:'))fail(node,'Native callback call requires a function value');
   const args=node.arguments.map(value=>number(value,expression(value)));if(args.length!==Number(callee.type.slice(3)))fail(node,'Native callback arity mismatch');return scalar({kind:'callback-call',callee,args},'number');
  }
  if(ts.isBinaryExpression(node)){
   const left=expression(node.left),right=expression(node.right),token=node.operatorToken.kind;
   if(token===ts.SyntaxKind.PlusToken&&left.type==='string'&&right.type==='string')return scalar({kind:'string-concat',left,right},'string');
   if(arithmetic.has(token))return scalar({kind:'binary',operator:arithmetic.get(token),left:number(node,left),right:number(node,right)},'number');
   if(token===ts.SyntaxKind.QuestionQuestionToken&&['optional-number','optional-string'].includes(left.type)){if(right.type!==left.type.slice(9))fail(node,'Native coalescing requires a matching scalar fallback');return scalar({kind:'coalesce',left,right},right.type);}
   if(comparison.has(token)){if([ts.SyntaxKind.EqualsEqualsToken,ts.SyntaxKind.ExclamationEqualsToken].includes(token)&&[left.type,right.type].includes('exception'))fail(node,'Native exception comparisons require strict equality');if([left.type,right.type].includes('exception')&&[left.type,right.type].every(type=>['number','string','exception'].includes(type))&&['==','!='].includes(comparison.get(token)))return scalar({kind:'exception-compare',operator:comparison.get(token),left,right},'boolean');if(left.type==='optional-string'&&right.kind==='undefined'&&['==','!='].includes(comparison.get(token)))return scalar({kind:'is-undefined',value:left,negated:comparison.get(token)==='!='},'boolean');if([left.type,right.type].includes('optional-number')&&[left.type,right.type].every(type=>['number','optional-number'].includes(type))&&['==','!='].includes(comparison.get(token)))return scalar({kind:'optional-compare',operator:comparison.get(token),left,right},'boolean');same(node,left,right);if(['<','<=','>','>='].includes(comparison.get(token))&&left.type!=='string')number(node,left);return scalar({kind:'compare',operator:comparison.get(token),left,right},'boolean');}
   if(token===ts.SyntaxKind.AmpersandAmpersandToken||token===ts.SyntaxKind.BarBarToken)return scalar({kind:'logical',operator:token===ts.SyntaxKind.AmpersandAmpersandToken?'and':'or',left,right},same(node,left,right));
  }
  return fail(node,`Unsupported native expression kind: ${ts.SyntaxKind[node.kind]}`);
 }
 function member(node){
  const object=expression(node.expression);
  if(object.type==='exception'&&ts.isPropertyAccessExpression(node)&&node.name.text==='message')return scalar({kind:'error-message',object},'optional-string');
  if(object.type==='string'&&ts.isPropertyAccessExpression(node)&&node.name.text==='length')return scalar({kind:'string-length',object},'number');
  if((object.type==='map:number'||object.type==='set:number')&&ts.isPropertyAccessExpression(node)&&node.name.text==='size')return scalar({kind:'length',object},'number');
  if(object.type.startsWith('array:')){
   if(ts.isPropertyAccessExpression(node)&&node.name.text==='length')return scalar({kind:'length',object},'number');
   if(!ts.isElementAccessExpression(node)||!node.argumentExpression||!ts.isNumericLiteral(node.argumentExpression))fail(node,'Native fixed arrays require a literal in-range index');
   const index=Number(node.argumentExpression.text),length=Number(object.type.slice(6));if(!Number.isInteger(index)||index<0||index>=length)fail(node,'Native array index is outside its proven bounds');
   return scalar({kind:'member',object,index},'number');
  }
  if(object.type.startsWith('record:')){
   const key=ts.isPropertyAccessExpression(node)?node.name.text:node.argumentExpression&&ts.isStringLiteral(node.argumentExpression)?node.argumentExpression.text:null;
   const names=JSON.parse(object.type.slice(7));if(key===null||!names.includes(key))fail(node,'Native record access requires an existing static field');return scalar({kind:'member',object,index:names.indexOf(key)},'number');
  }
  return fail(node,'Native member access requires a fixed record or array');
 }
 function dependencies(value){
  if(value.kind==='closure')return new Set(value.captures);
  if(value.type?.startsWith('fn:')&&value.kind==='local')return new Set(allBindings.get(value.name)?.dependencies??[]);
  if(value.kind==='conditional')return new Set([...dependencies(value.yes),...dependencies(value.no)]);
  if(value.kind==='logical')return new Set([...dependencies(value.left),...dependencies(value.right)]);
  return new Set();
 }
 function updateDependencies(binding,value){
  if(!binding.type?.startsWith('fn:'))return;
  const proposed=new Set([...(binding.dependencies??[]),...dependencies(value)]);
  const seen=new Set();function reaches(id){if(id===binding.id)return true;if(seen.has(id))return false;seen.add(id);return [...(allBindings.get(id)?.dependencies??[])].some(reaches);}
  if([...proposed].some(reaches))fail(declaration,'Native closure reference cycles require a tracing lifetime provider');binding.dependencies=proposed;
 }
 function write(node){
  if(ts.isBinaryExpression(node)&&(ts.isPropertyAccessExpression(node.left)||ts.isElementAccessExpression(node.left))){
   const target=member(node.left);if(target.kind!=='member')fail(node,'Native array length mutation is not supported');
   const right=number(node,expression(node.right)),token=node.operatorToken.kind;
   if(token===ts.SyntaxKind.EqualsToken)return {kind:'member-assign',target,value:right};
   if(compound.has(token))return {kind:'member-assign',target,value:right,operator:compound.get(token)};
   return fail(node,'Unsupported native member assignment');
  }
  if(ts.isBinaryExpression(node)&&ts.isIdentifier(node.left)){
   const binding=lookup(node.left);if(!binding.mutable)fail(node,'Cannot assign to a const binding');
   const right=expression(node.right);if(right.type!==binding.type)fail(node,'Native assignment changes binding type');
   if(node.operatorToken.kind===ts.SyntaxKind.EqualsToken){updateDependencies(binding,right);return {kind:'assign',name:binding.id,value:right};}
   if(compound.has(node.operatorToken.kind)){number(node,right);return {kind:'assign',name:binding.id,value:scalar({kind:'binary',operator:compound.get(node.operatorToken.kind),left:scalar({kind:binding.kind,name:binding.id},binding.type),right},binding.type)};}
  }
  if((ts.isPostfixUnaryExpression(node)||ts.isPrefixUnaryExpression(node))&&ts.isIdentifier(node.operand)&&[ts.SyntaxKind.PlusPlusToken,ts.SyntaxKind.MinusMinusToken].includes(node.operator)){
   const binding=lookup(node.operand);if(!binding.mutable||binding.type!=='number')fail(node,'Native updates require mutable numeric bindings');return {kind:'assign',name:binding.id,value:scalar({kind:'binary',operator:node.operator===ts.SyntaxKind.PlusPlusToken?'+':'-',left:scalar({kind:binding.kind,name:binding.id},'number'),right:scalar({kind:'number',value:1},'number')},'number')};
  }
  return fail(node,'Only native scalar assignment and increment/decrement statements are supported');
 }
 function predeclare(list){for(const declaration of list.declarations){if(!ts.isIdentifier(declaration.name))fail(declaration,'Native destructuring is not supported');bind(declaration.name,null,!(list.flags&ts.NodeFlags.Const));}}
 function variables(list){
  if(!(list.flags&(ts.NodeFlags.Let|ts.NodeFlags.Const)))fail(list,'Native var hoisting is not supported');
  const result=[];
  for(const declaration of list.declarations){
   if(!ts.isIdentifier(declaration.name)||!declaration.initializer)fail(declaration,'Native locals require an identifier and initializer');
   const value=expression(declaration.initializer);const annotation=declaration.type?.kind;if(annotation!==undefined&&annotation!==(value.type==='number'?ts.SyntaxKind.NumberKeyword:value.type==='string'?ts.SyntaxKind.StringKeyword:ts.SyntaxKind.BooleanKeyword))fail(declaration,'Native local annotation does not match its value');
   const binding=scopes.at(-1).get(declaration.name.text);binding.type=value.type;updateDependencies(binding,value);binding.initialized=true;result.push({kind:'declare',name:binding.id,type:binding.type,mutable:binding.mutable,value});
  }
  return result;
 }
 function nested(node){scopes.push(new Map());try{return ts.isBlock(node)?statements(node.statements):[statement(node)].flat();}finally{scopes.pop();}}
 function statement(node){
  if(ts.isThrowStatement(node)){const value=expression(node.expression);if(!['number','string','exception'].includes(value.type))fail(node,'Native thrown values require a number, string or Error');return {kind:'throw',value};}
  if(ts.isTryStatement(node)){
   const body=nested(node.tryBlock);let handler=null;
   if(node.catchClause){scopes.push(new Map());try{let binding=null;if(node.catchClause.variableDeclaration){const name=node.catchClause.variableDeclaration.name;if(!ts.isIdentifier(name))fail(name,'Native catch requires a plain binding');binding=bind(name,'exception',true);binding.initialized=true;}handler={binding:binding?.id??null,body:statements(node.catchClause.block.statements)};}finally{scopes.pop();}}
   return {kind:'try',body,handler,finally:node.finallyBlock?nested(node.finallyBlock):null};
  }
  if(ts.isReturnStatement(node)){if(!node.expression)fail(node,'Native functions require numeric return values');return {kind:'return',value:number(node,expression(node.expression))};}
  if(ts.isVariableStatement(node))return variables(node.declarationList);
  if(ts.isBlock(node))return {kind:'block',body:nested(node)};
  if(ts.isIfStatement(node))return {kind:'if',condition:expression(node.expression),yes:nested(node.thenStatement),no:node.elseStatement?nested(node.elseStatement):[]};
  if(ts.isWhileStatement(node)){const condition=expression(node.expression);loopDepth++;try{return {kind:'while',condition,body:nested(node.statement)};}finally{loopDepth--;}}
  if(ts.isForStatement(node)){
   scopes.push(new Map());loopDepth++;
   try{if(node.initializer&&ts.isVariableDeclarationList(node.initializer))predeclare(node.initializer);const initializer=!node.initializer?[]:ts.isVariableDeclarationList(node.initializer)?variables(node.initializer):[write(node.initializer)];const condition=node.condition?expression(node.condition):scalar({kind:'boolean',value:true},'boolean');if(node.incrementor){let captured=false;function scanUpdate(value){if(ts.isArrowFunction(value)||ts.isFunctionExpression(value))captured=true;ts.forEachChild(value,scanUpdate);}scanUpdate(node.incrementor);if(captured)fail(node.incrementor,'Closure creation in a native for-update requires a later environment profile');}const update=node.incrementor?[write(node.incrementor)]:[];return {kind:'for',initializer,condition,update,body:nested(node.statement)};}finally{loopDepth--;scopes.pop();}
  }
  if(ts.isBreakStatement(node)||ts.isContinueStatement(node)){if(!loopDepth||node.label)fail(node,'Native loop control requires an unlabeled enclosing loop');return {kind:ts.isBreakStatement(node)?'break':'continue'};}
  if(ts.isExpressionStatement(node))return ts.isCallExpression(node.expression)?{kind:'expression',value:expression(node.expression)}:write(node.expression);
  if(ts.isEmptyStatement(node))return {kind:'empty'};
  return fail(node,`Unsupported native statement kind: ${ts.SyntaxKind[node.kind]}`);
 }
 const statements=nodes=>{for(const node of nodes)if(ts.isVariableStatement(node))predeclare(node.declarationList);return nodes.flatMap(statement);};
 const body=statements(declaration.body.statements);
 function returns(nodes){return nodes.some(node=>node.kind==='return'||node.kind==='throw'||node.kind==='try'&&(node.finally&&returns(node.finally)||returns(node.body)&&(!node.handler||returns(node.handler.body)))||node.kind==='block'&&returns(node.body)||node.kind==='if'&&returns(node.yes)&&returns(node.no));}
 if(!returns(body))fail(declaration,'Native numeric functions must return on every reachable path');
 return Object.freeze(body);
}
