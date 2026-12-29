import {contentIntegrity} from '../../../contracts.js';
import {rustIdentifier,rustString} from './identifiers.js';
import {nativeErrorRuntime} from './native-errors.js';
export const checkedRuntime=`${nativeErrorRuntime}\nthread_local! { static NEXUS_FUNCTION_REFERENCES: std::cell::RefCell<std::collections::HashMap<&'static str,std::rc::Rc<dyn Fn(Vec<f64>)->NexusResult>>> = std::cell::RefCell::new(std::collections::HashMap::new()); }\nfn nexus_function_reference(id:&'static str, factory:fn(Vec<f64>)->NexusResult)->std::rc::Rc<dyn Fn(Vec<f64>)->NexusResult>{NEXUS_FUNCTION_REFERENCES.with(|items|items.borrow_mut().entry(id).or_insert_with(||std::rc::Rc::new(factory)).clone())}\nfn nexus_map_key(value:f64)->u64 { if value.is_nan(){f64::NAN.to_bits()}else if value==0.0{0}else{value.to_bits()} }\n\n`;
function referenceType(type){return type?.startsWith('array:')||type?.startsWith('record:')||type?.startsWith('fn:')||type==='map:number'||type==='set:number';}
function rustType(type){return type==='exception'?'NexusException':type==='optional-string'?'Option<std::rc::Rc<Vec<u16>>>':type==='string'?'std::rc::Rc<Vec<u16>>':type==='boolean'?'bool':type?.startsWith('array:')||type?.startsWith('record:')?'std::rc::Rc<std::cell::RefCell<Vec<f64>>>':type?.startsWith('fn:')?'std::rc::Rc<dyn Fn(Vec<f64>) -> NexusResult>':type==='map:number'?'std::rc::Rc<std::cell::RefCell<std::collections::BTreeMap<u64,f64>>>':type==='set:number'?'std::rc::Rc<std::cell::RefCell<std::collections::BTreeSet<u64>>>':type==='optional-number'?'Option<f64>':'f64';}

function scalarTruth(type,value){
 if(referenceType(type))return 'true';
 if(type==='boolean')return value;
 if(type==='string')return `!${value}.is_empty()`;
 if(type==='exception')return `${value}.truthy()`;
 if(type==='optional-string')return `${value}.as_ref().map(|item|!item.is_empty()).unwrap_or(false)`;
 if(type==='optional-number')return `${value}.map(|item|item!=0.0&&!item.is_nan()).unwrap_or(false)`;
 return `${value} != 0.0 && !${value}.is_nan()`;
}
function truthy(expression,context){
 const type=expression.type??(['boolean','compare','not'].includes(expression.kind)?'boolean':'number');
 return `{ let nexus_truth = ${rustExpression(expression,context)}; ${scalarTruth(type,'nexus_truth')} }`;
}

function rustExpression(expression, context) {
  const {bindings,functions}=context;
  if (expression.kind === "number") {
    if (!Number.isFinite(expression.value)) throw new TypeError("Native numeric literals must be finite.");
    const literal=String(expression.value);
    return Number.isInteger(expression.value) && !/[eE]/.test(literal) ? `${literal}.0_f64` : `${literal}_f64`;
  }
  if(expression.kind==='new-error')return `NexusException::Error { kind:${expression.errorKind}, message:${rustExpression(expression.message,context)} }`;
  if(expression.kind==='error-message')return `(${rustExpression(expression.object,context)}).message()`;
  if(expression.kind==='is-undefined')return `${expression.negated?'!':''}(${rustExpression(expression.value,context)}).is_none()`;
  if(expression.kind==='exception-compare')return `${expression.operator==='!='?'!':''}(${exceptionValue(expression.left,context)}).equals(&${exceptionValue(expression.right,context)})`;
  if(expression.kind==='string')return `std::rc::Rc::new(vec![${expression.units.map(unit=>unit+'_u16').join(',')}])`;
  if(expression.kind==='string-length')return `(${rustExpression(expression.object,context)}).len() as f64`;
  if(expression.kind==='string-concat')return `{let nexus_left = ${rustExpression(expression.left,context)};let nexus_right = ${rustExpression(expression.right,context)};let mut nexus_string = (*nexus_left).clone();nexus_string.extend(nexus_right.iter().copied());std::rc::Rc::new(nexus_string)}`;
  if(expression.kind==='undefined')return 'None::<f64>';
  if(expression.kind==='special-number')return expression.value==='NaN'?'f64::NAN':'f64::INFINITY';
  if(expression.kind==='coalesce')return `(${rustExpression(expression.left,context)}).unwrap_or_else(||${rustExpression(expression.right,context)})`;
  if(expression.kind==='optional-compare'){
    const left=rustExpression(expression.left,context),right=rustExpression(expression.right,context);
    return `(${expression.left.type==='number'?`Some(${left})`:left} ${expression.operator} ${expression.right.type==='number'?`Some(${right})`:right})`;
  }
  if(expression.kind==='map'||expression.kind==='set'){
    const entries=expression.items.map(item=>expression.kind==='map'?`{ let nexus_key = ${rustExpression(item.key,context)}; let nexus_value = ${rustExpression(item.value,context)}; nexus_collection.insert(nexus_map_key(nexus_key),nexus_value); }`:`nexus_collection.insert(nexus_map_key(${rustExpression(item,context)}));`).join(' ');
    return `{ let mut nexus_collection = ${expression.kind==='map'?'std::collections::BTreeMap::<u64,f64>':'std::collections::BTreeSet::<u64>'}::new(); ${entries} std::rc::Rc::new(std::cell::RefCell::new(nexus_collection)) }`;
  }
  if(expression.kind==='collection-call'){
    const object=rustExpression(expression.object,context),args=expression.args.map((arg,index)=>`let nexus_arg_${index} = ${rustExpression(arg,context)};`).join(' '),key='nexus_map_key(nexus_arg_0)',map=expression.object.type==='map:number';
    const method={get:`nexus_collection.borrow().get(&${key}).copied()`,has:`nexus_collection.borrow().${map?'contains_key':'contains'}(&${key})`,delete:`nexus_collection.borrow_mut().remove(&${key})${map?'.is_some()':''}`}[expression.method];
    if(method)return `{ let nexus_collection = ${object}; ${args} let nexus_result = ${method}; nexus_result }`;
    if(expression.method==='clear')return `{let nexus_collection = ${object};nexus_collection.borrow_mut().clear();None::<f64>}`;
    return `{ let nexus_collection = ${object}; ${args} nexus_collection.borrow_mut().insert(${key}${map?',nexus_arg_1':''}); nexus_collection }`;
  }
  if(expression.kind==='boolean')return expression.value?'true':'false';
  if(expression.kind==='array')return `std::rc::Rc::<std::cell::RefCell<Vec<f64>>>::new(std::cell::RefCell::new(vec![${expression.items.map(item=>rustExpression(item,context)).join(',')}]))`;
  if(expression.kind==='record'){
    const keys=JSON.parse(expression.type.slice(7));
    const initializers=expression.fields.map((field,index)=>`let nexus_field_${index}: f64 = ${rustExpression(field.value,context)};`).join(' ');
    return `{ ${initializers} std::rc::Rc::<std::cell::RefCell<Vec<f64>>>::new(std::cell::RefCell::new(vec![${keys.map(key=>'nexus_field_'+expression.fields.findIndex(field=>field.name===key)).join(',')}])) }`;
  }
  if(expression.kind==='length')return `{ let nexus_object = ${rustExpression(expression.object,context)}; let nexus_value = nexus_object.borrow().len() as f64; nexus_value }`;
  if(expression.kind==='member')return `{ let nexus_object = ${rustExpression(expression.object,context)}; let nexus_value = nexus_object.borrow()[${expression.index}]; nexus_value }`;
  if (["parameter","local"].includes(expression.kind)) {
    const symbol = bindings.get(expression.name);
    if (!symbol) throw new TypeError(`Native IR references an undeclared binding: ${expression.name}.`);
    return `{ let nexus_read = ${symbol}.borrow().clone(); nexus_read }`;
  }
  if (expression.kind === "unary") return expression.operator === '+' ? rustExpression(expression.value,context) : `(-${rustExpression(expression.value, context)})`;
  if(expression.kind==='not')return `(!${truthy(expression.value,context)})`;
  if(expression.kind==='compare'&&referenceType(expression.left.type)){const equal=`std::rc::Rc::ptr_eq(&${rustExpression(expression.left,context)}, &${rustExpression(expression.right,context)})`;return expression.operator==='=='?equal:`(!${equal})`;}
  if (["binary","compare"].includes(expression.kind)) return `(${rustExpression(expression.left,context)} ${expression.operator} ${rustExpression(expression.right,context)})`;
  if(expression.kind==='conditional')return `(if ${truthy(expression.condition,context)} { ${rustExpression(expression.yes,context)} } else { ${rustExpression(expression.no,context)} })`;
  if(expression.kind==='logical'){
    const value=rustExpression(expression.left,context),right=rustExpression(expression.right,context);
    const condition=scalarTruth(expression.type,'nexus_left');
    return expression.operator==='and'?`{ let nexus_left = ${value}; if ${condition} { ${right} } else { nexus_left } }`:`{ let nexus_left = ${value}; if ${condition} { nexus_left } else { ${right} } }`;
  }
  if(expression.kind==='closure'){
    const local={bindings:new Map(bindings),functions};
    const captured=expression.captures.map(id=>{const symbol=bindings.get(id);if(!symbol)throw new TypeError('Missing native capture');return `let ${symbol} = ${symbol}.clone();`;}).join('\n');
    const args=expression.parameters.map((id,index)=>{const symbol=`nexus_callback_${rustIdentifier(id)}`;local.bindings.set(id,symbol);return `let ${symbol} = std::rc::Rc::new(std::cell::RefCell::new(nexus_callback_args[${index}]));`;}).join('\n');
    return `{ ${captured} std::rc::Rc::new(move |nexus_callback_args: Vec<f64>| -> NexusResult { ${args} ${rustStatements(expression.body,local)} unreachable!("Native callback control-flow proof violated"); }) as std::rc::Rc<dyn Fn(Vec<f64>) -> NexusResult> }`;
  }
  if(expression.kind==='function-reference'){
    const symbol=functions.get(expression.name);if(!symbol)throw new TypeError('Missing native function reference');return `nexus_function_reference(${rustString(symbol)}, |nexus_args:Vec<f64>| ${symbol}(${Array.from({length:expression.arity},(_,index)=>`nexus_args[${index}]`).join(',')}))`;
  }
  if(expression.kind==='callback-call')return checked(`(${rustExpression(expression.callee,context)})(vec![${expression.args.map(arg=>rustExpression(arg,context)).join(',')}])`,context);
  if(expression.kind==='call'){
    const symbol=functions.get(expression.name);if(!symbol)throw new TypeError(`Missing native function: ${expression.name}`);
    return checked(`${symbol}(${expression.args.map(value=>rustExpression(value,context)).join(', ')})`,context);
  }
  throw new TypeError(`Unsupported native IR expression: ${expression.kind}.`);
}

function exceptionValue(value,context){const expression=rustExpression(value,context);return value.type==='exception'?expression:`NexusException::${value.type==='number'?'Number':'String'}(${expression})`;}
function throwControl(value,context){return context.completion==='flow'?`return NexusFlow::Throw(${value});`:`return Err(${value});`;}
function checked(expression,context){return `(match ${expression} {Ok(nexus_value)=>nexus_value,Err(nexus_error)=>{${throwControl('nexus_error',context)}}})`;}
function loopControl(kind,context,loopUpdates){
 if(loopUpdates.length){if(kind==='break')return 'break;';const frame=loopUpdates.at(-1);return `${frame.copy??''}\n${rustStatements(frame.statements,frame.context,loopUpdates.slice(0,-1))}\ncontinue;`;}
 return context.completion==='flow'?`return NexusFlow::${kind==='break'?'Break':'Continue'};`:'unreachable!("Native loop control escaped its loop");';
}
function protectedBody(body,context,prefix=''){return `(|| -> NexusFlow {${prefix} ${rustStatements(body,{...context,bindings:new Map(context.bindings),completion:'flow'},[])} NexusFlow::Normal})()`;}
function rustStatements(body,context,loopUpdates=[]){
  return body.map(statement=>{
    const expr=value=>rustExpression(value,context),nested=(nodes,updates=loopUpdates)=>rustStatements(nodes,context,updates);
    switch(statement.kind){
      case 'return':return `return ${context.completion==='flow'?'NexusFlow::Return':'Ok'}(${expr(statement.value)});`;
      case 'throw':return throwControl(exceptionValue(statement.value,context),context);
      case 'declare':{
        const symbol=`nexus_binding_${context.bindings.size}_${rustIdentifier(statement.name)}`;
        const value=expr(statement.value);context.bindings.set(statement.name,symbol);
        return `let ${statement.mutable?'mut ':''}${symbol}: ${`std::rc::Rc<std::cell::RefCell<${rustType(statement.type)}>>`} = std::rc::Rc::new(std::cell::RefCell::new(${value}));`;
      }
      case 'member-assign':return `{ let nexus_object = ${expr(statement.target.object)}; ${statement.operator?`let nexus_old = nexus_object.borrow()[${statement.target.index}];`:''} let nexus_right: f64 = ${expr(statement.value)}; let nexus_value = ${statement.operator?`nexus_old ${statement.operator} nexus_right`:'nexus_right'}; nexus_object.borrow_mut()[${statement.target.index}] = nexus_value; }`;
      case 'assign':{
        const symbol=context.bindings.get(statement.name);if(!symbol)throw new TypeError('Unknown assignment binding');return `{let nexus_value = ${expr(statement.value)}; *${symbol}.borrow_mut() = nexus_value;}`;
      }
      case 'block':return `{\n${nested(statement.body)}\n}`;
      case 'if':return `if ${truthy(statement.condition,context)} {\n${nested(statement.yes)}\n} else {\n${nested(statement.no)}\n}`;
      case 'while':return `while ${truthy(statement.condition,context)} {\n${nested(statement.body,[...loopUpdates,{statements:[],context}])}\n}`;
      case 'for':{
        const initializer=nested(statement.initializer),updateContext={...context,bindings:new Map(context.bindings)};
        const drivers=statement.initializer.filter(item=>item.kind==='declare').map(item=>{
          const symbol=context.bindings.get(item.name),driver=`${symbol}_driver`;updateContext.bindings.set(item.name,driver);return {symbol,driver};
        });
        const prepare=drivers.map(({symbol,driver})=>`let ${driver} = std::rc::Rc::new(std::cell::RefCell::new(${symbol}.borrow().clone()));`).join('\n');
        const iteration=drivers.map(({symbol,driver})=>`let ${symbol} = std::rc::Rc::new(std::cell::RefCell::new(${driver}.borrow().clone()));`).join('\n');
        const copy=drivers.map(({symbol,driver})=>`{let nexus_value=${symbol}.borrow().clone();*${driver}.borrow_mut()=nexus_value;}`).join('\n');
        const frame={statements:statement.update,context:updateContext,copy};
        const condition=truthy(statement.condition,updateContext),body=nested(statement.body,[...loopUpdates,frame]),tail=copy+'\n'+rustStatements(statement.update,updateContext,loopUpdates);
        return `{\n${initializer}\n${prepare}\nwhile ${condition} {\n${iteration}\n${body}\n${tail}\n}\n}`;
      }
      case 'try':{
        let value=protectedBody(statement.body,context);
        if(statement.handler){const catchContext={...context,bindings:new Map(context.bindings)};let prefix='';if(statement.handler.binding){const symbol=`nexus_catch_${rustIdentifier(statement.handler.binding)}`;catchContext.bindings.set(statement.handler.binding,symbol);prefix=`let ${symbol}=std::rc::Rc::new(std::cell::RefCell::new(nexus_error));`;}value=`match ${value} {NexusFlow::Throw(nexus_error)=>${protectedBody(statement.handler.body,catchContext,prefix)},nexus_other=>nexus_other}`;}
        if(statement.finally)value=`{let nexus_pending=${value};match ${protectedBody(statement.finally,context)} {NexusFlow::Normal=>nexus_pending,nexus_other=>nexus_other}}`;
        return `match ${value} {NexusFlow::Normal=>{},NexusFlow::Return(nexus_value)=>{return ${context.completion==='flow'?'NexusFlow::Return':'Ok'}(nexus_value);},NexusFlow::Throw(nexus_error)=>{${throwControl('nexus_error',context)}},NexusFlow::Break=>{${loopControl('break',context,loopUpdates)}},NexusFlow::Continue=>{${loopControl('continue',context,loopUpdates)}}}`;
      }
      case 'break':return loopControl('break',context,loopUpdates);
      case 'continue':return loopControl('continue',context,loopUpdates);
      case 'expression':return `let _ = ${expr(statement.value)};`;
      case 'empty':return ';';
      default:throw new TypeError(`Unsupported native statement: ${statement.kind}`);
    }
  }).join('\n');
}

export function checkedFunctions(executionIr, classification) {
  const invalid=new Set((executionIr.linkDiagnostics??[]).map(item=>item.path));
  const allowed=new Set(classification.modules.filter(module=>['native','native-adapter'].includes(module.mode)&&!invalid.has(module.modulePath)).map(module=>module.modulePath));
  return executionIr.operations.filter(operation=>allowed.has(operation.modulePath)).flatMap(operation=>{
    const definitions=operation.nativeFunctions??[];
    const symbols=new Map(definitions.map(definition=>{
      const identity=`${operation.modulePath}\0${definition.name}`;
      const suffix=contentIntegrity(identity).slice('sha256:'.length,'sha256:'.length+12);
      return [definition.name,`${rustIdentifier(`nexus_${operation.modulePath}_${definition.name}`)}_${suffix}`];
    }));
    for(const binding of operation.nativeImports??[]){
      const identity=`${binding.modulePath}\0${binding.imported}`,suffix=contentIntegrity(identity).slice('sha256:'.length,'sha256:'.length+12);
      symbols.set(binding.name,`${rustIdentifier(`nexus_${binding.modulePath}_${binding.imported}`)}_${suffix}`);
    }
    return definitions.map(definition=>{
      const symbol=symbols.get(definition.name),checkedSymbol=symbol+'_checked',bindings=new Map(definition.parameters.map((name,index)=>[name,`nexus_arg_${index}_${rustIdentifier(name)}`]));
      const parameters=definition.parameters.map(name=>`mut ${bindings.get(name)}: f64`).join(', '),context={bindings,functions:new Map([...symbols].map(([name,symbol])=>[name,symbol+'_checked'])),completion:'result'};
      const initialized=definition.parameters.map(name=>`let ${bindings.get(name)} = std::rc::Rc::new(std::cell::RefCell::new(${bindings.get(name)}));`).join('\n');
      const body=initialized+'\n'+(definition.body?rustStatements(definition.body,context):`return Ok(${rustExpression(definition.expression,context)});`);
      return Object.freeze({modulePath:operation.modulePath,name:definition.name,symbol,checkedSymbol,errors:'checked-scalar-v1',parameters:definition.parameters,exported:definition.exported!==false,
        source:`#[allow(unused_mut, unused_parens, unreachable_code, unused_variables)]\npub fn ${checkedSymbol}(${parameters}) -> NexusResult {\n${body}\nunreachable!("Native function control-flow proof violated");\n}\n${definition.exported===false?'':`#[no_mangle]\npub extern "C" fn ${symbol}(${definition.parameters.map((name,index)=>`nexus_arg_${index}:f64`).join(',')}) -> f64 { nexus_runtime_error_clear(); match ${checkedSymbol}(${definition.parameters.map((_,index)=>`nexus_arg_${index}`).join(',')}) { Ok(value)=>value, Err(error)=>{NEXUS_LAST_EXCEPTION.with(|value|*value.borrow_mut()=Some(error));f64::NAN} } }`}`});
    });
  }).sort((left,right)=>`${left.modulePath}:${left.name}`.localeCompare(`${right.modulePath}:${right.name}`));
}
