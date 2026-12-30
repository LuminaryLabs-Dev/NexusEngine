import ts from '@typescript/typescript6';

// Lower a closed buffer generator or one counted transform of an existing
// stream. The backend only receives numeric instructions, generated identifiers
// and checked field keys. The JS body remains authoritative on a type miss.
export function specializeBuffers(source,ambient,top,emit,edits) {
  const skip=Symbol(),reject=()=>{throw skip};
  const literal=n=>{
    if(!n||!ts.isNumericLiteral(n)||!Number.isFinite(+n.text))reject();
    return 'double('+(+n.text).toExponential()+')';
  };
  const key=n=>{
    if(!ts.isIdentifier(n)||!/^[a-zA-Z_$][\w$]*$/.test(n.text)||n.text==='__proto__')reject();
    return n.text;
  };
  const operations=new Set(['+','-','*','/','<','<=','>','>=','===','!==']);
  const intrinsics=new Set(['sin','cos','abs','sqrt','floor','ceil','trunc']);
  const argsOf=f=>f.parameters.map(p=>{
    if(p.dotDotDotToken||(p.initializer&&!ts.isNumericLiteral(p.initializer)))reject();
    return key(p.name);
  });
  let count=0;
  function lower(fn,loop){
    const params=argsOf(fn),available=new Set(params),bindings=new Map(),guards=new Set();
    if(params.some(k=>['Math','Number','Array','Uint8Array'].includes(k)||k.startsWith('__nx')))reject();
    if(fn.asteriskToken||fn.modifiers?.some(m=>m.kind===ts.SyntaxKind.AsyncKeyword))reject();
    const captures=new Map(),preamble=[],buffers=[],helpers=new Map(),stack=new Set();
    const fields=new Map();
    let serial=0,work=0,external,window='';
    const slot=()=>'v'+(++serial);
    const scope=new Map();
    function capture(name){
      if(!available.has(name))reject();
      if(!captures.has(name))captures.set(name,'argv['+(captures.size+1)+']');
      return captures.get(name);
    }
    function put(env,name,item){
      if(env.has(name)||['Math','Number','Array','Uint8Array'].includes(name)||name.startsWith('__nx'))reject();
      env.set(name,item);
    }
    function scalar(name){
      const id=slot();
      preamble.push('double '+id+';if(!nxNumber(c,'+capture(name)+','+id+'))return JS_UNDEFINED;');
      return {id};
    }
    function field(name,member){
      const k=name+'.'+member;
      if(!fields.has(k)){
        const id=slot();
        preamble.push('double '+id+';if(!nxField(c,'+capture(name)+',"'+member+'",'+id+'))return JS_UNDEFINED;');
        fields.set(k,id);
      }
      return fields.get(k);
    }
    function buffer(n,env){
      const name=key(n),known=env.get(name);
      if(known?.buffer)return known.id;
      if(known||!loop||stack.size)reject();
      const origin=bindings.get(name)??name;
      if(external&&external.name!==origin)reject();
      if(!external){
        const id=slot();
        external={name:origin,id};
        preamble.push('NxBuffer '+id+';if(!'+id+'.attach(c,'+capture(origin)+window+'))return JS_UNDEFINED;');
        buffers.push(id);
      }
      return external.id;
    }
    function helper(f){
      if(helpers.has(f))return helpers.get(f);
      if(stack.has(f)||stack.size>4||f.asteriskToken||f.modifiers?.some(m=>m.kind===ts.SyntaxKind.AsyncKeyword))reject();
      stack.add(f);
      const env=new Map(),args=argsOf(f);
      const sig=args.map(name=>{const id=slot();put(env,name,{id});return 'double '+id});
      const id=slot();
      let body='';
      if(ts.isBlock(f.body)){
        if(!f.body.statements.length)reject();
        for(const st of f.body.statements){
          if(ts.isVariableStatement(st))body+=declarations(st.declarationList,env);
          else if(ts.isReturnStatement(st)&&st===f.body.statements.at(-1)){
            let result=st.expression;
            if(ts.isBinaryExpression(result)&&result.operatorToken.kind===ts.SyntaxKind.CommaToken){
              body+=write(result.left,env);result=result.right;
            }
            body+='return '+expression(result,env)+';';
          }else reject();
        }
        if(!ts.isReturnStatement(f.body.statements.at(-1)))reject();
      }else body='return '+expression(f.body,env)+';';
      stack.delete(f);
      preamble.push('auto '+id+'=[&]('+sig.join(',')+')->double{'+body+'};');
      helpers.set(f,id);
      return id;
    }
    function expression(n,env){
      if(!n||++work>2048)reject();
      if(ts.isNumericLiteral(n))return literal(n);
      if(ts.isParenthesizedExpression(n))return expression(n.expression,env);
      if(ts.isIdentifier(n)){
        const name=key(n);
        if(!env.has(name)&&loop&&!stack.size)env.set(name,scalar(name));
        const ref=env.get(name);
        if(!ref?.id||ref.buffer)reject();
        return ref.id;
      }
      if(ts.isPropertyAccessExpression(n)&&!n.questionDotToken){
        const m=key(n.name),obj=key(n.expression);
        if(m==='length')return buffer(n.expression,env)+'.length()';
        if(obj==='Math'&&m==='PI'&&ambient(n.expression))return '3.141592653589793';
        if(loop&&!stack.size&&!env.has(obj))return field(obj,m);
        reject();
      }
      if(ts.isElementAccessExpression(n)&&!n.questionDotToken)
        return buffer(n.expression,env)+'.read('+expression(n.argumentExpression,env)+')';
      if(ts.isPrefixUnaryExpression(n)){
        const op=ts.tokenToString(n.operator);
        if(!['-','+','!'].includes(op))reject();
        const v=expression(n.operand,env);
        return op==='!'?'(!nxTruth('+v+'))':'('+op+'('+v+'))';
      }
      if(ts.isConditionalExpression(n))
        return '(nxTruth('+expression(n.condition,env)+')?double('+expression(n.whenTrue,env)+'):double('+expression(n.whenFalse,env)+'))';
      if(ts.isBinaryExpression(n)){
        const a=expression(n.left,env),b=expression(n.right,env),op=n.operatorToken.getText(source);
        if(operations.has(op))return '(double('+a+')'+(op==='==='?'==':op==='!=='?'!=':op)+'double('+b+'))';
        if(op==='%')return 'std::fmod('+a+','+b+')';
        if(op==='**'&&ts.isNumericLiteral(n.right))return 'std::pow('+a+','+b+')';
        if(['|','^','&'].includes(op))return 'nxSigned(nxU32('+a+')'+op+'nxU32('+b+'))';
        if(op==='>>>')return 'double(nxU32('+a+')>>(nxU32('+b+')&31))';
        reject();
      }
      if(!ts.isCallExpression(n)||n.questionDotToken)reject();
      const target=n.expression,args=n.arguments.map(a=>expression(a,env));
      if(ts.isIdentifier(target)){
        const name=key(target),ref=env.get(name)??top.get(name);
        if(!ref?.fn||ref.fn===fn||args.length>ref.fn.parameters.length||loop&&!env.has(name))reject();
        if(!env.has(name)&&!ts.isFunctionDeclaration(ref.fn)&&ref.fn.pos>=fn.pos)reject();
        if(!env.has(name)&&!ts.isFunctionDeclaration(ref.fn)&&!ts.isArrowFunction(ref.fn))reject();
        for(const p of ref.fn.parameters.slice(args.length))args.push(literal(p.initializer));
        return helper(ref.fn)+'('+args.join(',')+')';
      }
      if(!ts.isPropertyAccessExpression(target)||target.questionDotToken||!ambient(target.expression))reject();
      const object=key(target.expression),m=key(target.name);
      if(object==='Number'&&m==='isInteger'&&args.length===1){
        guards.add('Number.isInteger===__nxIntrinsics.integer');
        return '(isfinite('+args[0]+')&&trunc('+args[0]+')=='+args[0]+')';
      }
      if(object!=='Math')reject();
      guards.add('Math.'+m+'===__nxIntrinsics.'+m);
      if(intrinsics.has(m)&&args.length===1)return 'std::'+m+'('+args[0]+')';
      if(m==='hypot'&&args.length>=2)return args.reduce((a,b)=>'std::hypot('+a+','+b+')');
      if(args.length!==2)reject();
      if(m==='pow')return 'std::pow('+args.join(',')+')';
      if(m==='imul')return 'nxSigned(nxU32('+args[0]+')*nxU32('+args[1]+'))';
      if(m==='min'||m==='max')return (m==='min'?'nxMin':'nxMax')+'('+args.join(',')+')';
      reject();
    }
    function declarations(list,env){
      if(!(list.flags&ts.NodeFlags.BlockScoped))reject();
      let code='';
      for(const d of list.declarations){
        const name=key(d.name),v=d.initializer,id=slot(),mutable=!(list.flags&ts.NodeFlags.Const);
        if(v&&ts.isArrowFunction(v)&&!mutable&&!stack.size){
          put(env,name,{fn:v});
        }else if(v&&ts.isNewExpression(v)&&!stack.size&&!loop&&env===scope&&key(v.expression)==='Uint8Array'&&ambient(v.expression)&&v.arguments?.length===1){
          guards.add('Uint8Array===__nxIntrinsics.u8');
          code+='NxBuffer '+id+';if(!'+id+'.allocate('+expression(v.arguments[0],env)+'))return JS_UNDEFINED;\n';
          put(env,name,{id,buffer:true});buffers.push(id);
        }else{
          code+='double '+id+'='+(v?expression(v,env):'NAN')+';\n';
          put(env,name,{id,mutable});
        }
      }
      return code;
    }
    function write(n,env){
      if(ts.isParenthesizedExpression(n))return write(n.expression,env);
      if(ts.isConditionalExpression(n))return 'if(nxTruth('+expression(n.condition,env)+')){'+write(n.whenTrue,env)+'}else{'+write(n.whenFalse,env)+'}';
      if(!ts.isBinaryExpression(n))reject();
      const op=n.operatorToken.getText(source);
      if(op===',')return write(n.left,env)+write(n.right,env);
      if(op==='&&')return 'if(nxTruth('+expression(n.left,env)+')){'+write(n.right,env)+'}';
      if(!['=','+=','-=','*=','/='].includes(op))reject();
      const rhs=expression(n.right,env);
      if(op==='='&&ts.isElementAccessExpression(n.left)&&!n.left.questionDotToken){
        const id=buffer(n.left.expression,env);
        return id+'.write('+expression(n.left.argumentExpression,env)+','+rhs+');\n';
      }
      const ref=env.get(key(n.left));
      if(!ref?.mutable)reject();
      return ref.id+op+rhs+';\n';
    }
    function condition(n,env){
      if(ts.isBinaryExpression(n)&&n.operatorToken.kind===ts.SyntaxKind.BarBarToken)
        return '('+condition(n.left,env)+'||'+condition(n.right,env)+')';
      return 'nxTruth('+expression(n,env)+')';
    }
    function statement(st,env){
      if(ts.isBlock(st)){
        const here=new Map(env);
        return '{\n'+st.statements.map(s=>statement(s,here)).join('')+'}\n';
      }
      if(ts.isVariableStatement(st))return declarations(st.declarationList,env);
      if(ts.isExpressionStatement(st))return write(st.expression,env);
      if(ts.isIfStatement(st))
        return 'if('+condition(st.expression,env)+'){'+statement(st.thenStatement,new Map(env))+'}'+
          (st.elseStatement?'else{'+statement(st.elseStatement,new Map(env))+'}':'')+'\n';
      if(ts.isThrowStatement(st))return 'return JS_UNDEFINED;\n';
      if(!ts.isForStatement(st)&&!ts.isForOfStatement(st))reject();
      const here=new Map(env),list=st.initializer;
      if(!list||!ts.isVariableDeclarationList(list)||list.declarations.length!==1)reject();
      const decl=list.declarations[0];
      if(ts.isForOfStatement(st)){
        const iter=st.expression;
        if(!(list.flags&ts.NodeFlags.Const)||st.awaitModifier)reject();
        if(!ts.isCallExpression(iter)||iter.arguments.length||
           !ts.isPropertyAccessExpression(iter.expression)||key(iter.expression.name)!=='entries'||
           !ts.isArrayLiteralExpression(iter.expression.expression)||!ts.isArrayBindingPattern(decl.name)||
           decl.name.elements.length!==2||!iter.expression.expression.elements.length)reject();
        guards.add('Array.prototype.entries===__nxIntrinsics.entries');
        const [i,v]=decl.name.elements.map(d=>{
          if(d.dotDotDotToken||d.initializer||!d.name)reject();
          const id=slot();put(here,key(d.name),{id});return id;
        });
        return '{double '+i+'=-1;for(double '+v+':{'+iter.expression.expression.elements.map(literal).join(',')+'}){++'+i+';'+statement(st.statement,here)+'}}\n';
      }
      const inc=st.incrementor,name=key(decl.name),id=slot();
      if(!inc||!decl.initializer||!st.condition||!(list.flags&ts.NodeFlags.Let))reject();
      const initial=expression(decl.initializer,env);
      let step;
      if(ts.isPostfixUnaryExpression(inc)&&inc.operator===ts.SyntaxKind.PlusPlusToken&&key(inc.operand)===name)step='1';
      else if(ts.isBinaryExpression(inc)&&inc.operatorToken.kind===ts.SyntaxKind.PlusEqualsToken&&key(inc.left)===name)step=literal(inc.right);
      else reject();
      put(here,name,{id});
      return 'for(double '+id+'='+initial+';'+condition(st.condition,here)+';'+id+'+='+step+'){if(!--budget)return JS_UNDEFINED;\n'+statement(st.statement,here)+'}\n';
    }

    let body='',result='';
    if(loop){
      // Only hoist plain captures that have already been initialized.
      for(const st of fn.body.statements){
        if(st===loop)break;
        if(!ts.isVariableStatement(st))reject();
        for(const d of st.declarationList.declarations){
          const k=key(d.name);
          if(['Math','Number','Array','Uint8Array'].includes(k)||k.startsWith('__nx'))reject();
          if(d.initializer&&ts.isIdentifier(d.initializer)&&params.includes(d.initializer.text)&&
              st.declarationList.flags&ts.NodeFlags.Const)bindings.set(k,d.initializer.text);
          available.add(k);
        }
      }
      // A caller may transform adjacent spans of a much larger shared stream.
      // Stage only the declared [first, end) interval. An access outside it
      // discards the staged writes and falls back to the authored loop.
      const test=loop.condition,init=loop.initializer;
      if(ts.isBinaryExpression(test)&&test.operatorToken.kind===ts.SyntaxKind.LessThanToken&&
         ts.isIdentifier(test.right)&&init&&ts.isVariableDeclarationList(init)&&init.declarations.length===1){
        const decl=init.declarations[0];
        if(!decl.initializer||key(decl.name)!==key(test.left))reject();
        window=','+expression(decl.initializer,scope)+','+expression(test.right,scope);
      }
      body=statement(loop,scope);
      if(!external||!body.includes('.write('))reject();
      for(const [alias,origin] of bindings)if(origin===external.name)
        guards.add(alias+'==='+origin);
      result=external.id+'.commit();return JS_TRUE;';
    }else{
      for(const p of params)put(scope,p,scalar(p));
      const last=fn.body.statements.at(-1);
      if(!last||!ts.isReturnStatement(last)||!last.expression)reject();
      body=fn.body.statements.slice(0,-1).map(st=>statement(st,scope)).join('');
      if(!buffers.length||buffers.length>3||!body.includes('.write('))reject();
      const output=n=>{
        const ref=scope.get(key(n));
        if(!ref?.buffer)reject();
        return ref.id+'.result(c)';
      };
      if(ts.isObjectLiteralExpression(last.expression)){
        result='auto record=JS_NewObject(c);if(JS_IsException(record))return record;\n';
        const used=new Set();
        for(const prop of last.expression.properties){
          if(!ts.isPropertyAssignment(prop)&&!ts.isShorthandPropertyAssignment(prop))reject();
          const value=output(prop.initializer??prop.name);
          if(used.has(value))reject();
          used.add(value);
          result+='if(!nxOutput(c,record,"'+key(prop.name)+'",'+value+')){JS_FreeValue(c,record);return JS_EXCEPTION;}\n';
        }
        result+='return record;';
      }else result='return '+output(last.expression)+';';
    }
    if(!captures.size||captures.size>24||serial>180||body.length>32768)reject();
    const native=preamble.join('\n')+'\nunsigned budget=100000000;\n'+body+
      'if(!('+buffers.map(b=>b+'.valid').join('&&')+'))return JS_UNDEFINED;\n'+result;
    const id=emit({arity:captures.size,native});
    if(id==null)return;
    const guard=guards.size?'('+[...guards].join('&&')+')':'true';
    const run='__nxNumber('+id+','+[...captures.keys()].join(',')+')';
    if(loop){
      edits.push({start:loop.getStart(source),text:'if(!('+guard+'&&'+run+'===true)){'});
      edits.push({start:loop.end,text:'}'});
    }else{
      edits.push({start:fn.body.getStart(source)+1,text:'if('+guard+'){const __nxValue='+run+';if(__nxValue!==void 0)return __nxValue;}'});
    }
    count++;
  }
  for(const {fn} of top.values()){
    if(!fn?.body||!ts.isBlock(fn.body))continue;
    const statements=fn.body.statements;
    const loop=statements.find(s=>ts.isForStatement(s)&&s.condition&&
      (s.condition.getText(source).includes('.length')||
       (ts.isBinaryExpression(s.condition)&&ts.isIdentifier(s.condition.right)&&
        s.condition.operatorToken.kind===ts.SyntaxKind.LessThanToken)));
    const generator=statements.some(s=>ts.isVariableStatement(s)&&s.declarationList.declarations.some(d=>d.initializer&&ts.isNewExpression(d.initializer)));
    if(!loop&&!generator)continue;
    try{lower(fn,generator?null:loop)}catch(error){if(error!==skip)throw error}
  }
  return count;
}
