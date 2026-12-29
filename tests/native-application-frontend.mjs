import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {nativeLibraryManifest} from '../src/core-domains/build/compile/kits/rust-lowering-kit/native-library-manifest.js';
import {writeNativeApplication,questCollationReference,questDateReference,questMathReference} from './native-application-support.mjs';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,rm,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {createBuildDomain} from '../src/core-domains/build/index.js';
const ReferencePromise=globalThis.Promise;
let source=`export function createCounter(initial=0){let value=initial;function increment(amount=1){value+=amount;return value;}return Object.freeze({increment,read:()=>value,set(next){value=next;return value;},self(){return this;}});}
export function hoisted(){var before=value;{var value=7;}var value;return before===undefined&&value===7;}
export function parameterVar(value){var value;return value;}
export function defaultVarCapture(read=()=>value,value=2){var value=9;return read()*10+value;}
export function defaultVarCopy(value=2){var value;return value;}
export function largeNumber(){return 1e21;}
export function smallNumber(){return 1e-7;}
export function shadowVar(){var value=3;{let value=8;value++;}return value;}
export function capturedVar(){var value=2;let read=()=>value;{var value=5;}return read();}
export function updates(){let count=0;let object={value:3};let read=()=>{count++;return object;};let before=read().value++;let after=++read().value;return before*100+after*10+count;}
export function postfixNegativeZero(){let value=-0;return value++;}
export function sequence(){let value=0;let result=(value=2,value+=3,value*4);return result+value;}
export function voidSideEffect(){let value=0;let result=void(value=7);return result===undefined&&value===7;}
export function types(){return typeof missingName==='undefined'&&typeof null==='object'&&typeof true==='boolean'&&typeof 2==='number'&&typeof 'x'==='string'&&typeof (()=>0)==='function'&&typeof {}==='object';}
export function optionalSkipped(){let count=0;let absent=null;let value=absent?.[(count++, 'missing')].method(count++);return value===undefined&&count===0;}
export function optionalThis(){let object={value:7,read(){return this.value;}};return object?.read()+object.read?.();}
export function optionalFunction(){let fn=null;let value=0;let result=fn?.(value++);return value===0&&result===undefined;}
export function optionalNonNull(){let object={nested:{value:9}};return object?.nested.value;}
export function optionalGroupedThis(){let object={value:8,read(){return this.value;}};return (object.read)?.()+(object?.read)()+((object?.read))?.();}
export function optionalGroupedBoundary(){let object=null;return (object?.read)();}
export function optionalConditionalReference(){let object={value:8,read(){return this.value;}};return (true?object.read:object.read)();}
export let failures=0;
export function optionalNonCallable(){let object={missing:5};return object.missing?.(failures++);}
export function readFailures(){return failures;}
export function optionalGrouping(){let object=null;return (object?.nested).value;}
export function optionalMissingCall(){let object={};return object?.missing();}
export function spreadArray(){let a=[,2];let b=[0,...a,3];return b.length===4&&b[1]===undefined&&b[2]===2&&b[3]===3;}
export function spreadObject(){let source={a:1,b:2};let copy={a:0,...source,b:3,c:4};return copy.a*100+copy.b*10+copy.c;}
export function computedKeys(){let calls=0;let name=()=>{calls++;return 'answer';};let object={[name()]:calls+2,[7]:4};return object.answer*10+object[7]+calls;}
export function computedMethod(){let name='read';let object={value:7,[name](){return this.value;}};return object.read();}
export function spreadPrimitives(){let object={...null,...undefined,...3,...false,...'ab'};return object[0]==='a'&&object[1]==='b';}
export function spreadUnicode(){let text='😀x';let array=[...text];let object={...text};return array.length===2&&array[0].length===2&&array[1]==='x'&&object[0].length===1&&object[0]===text[0]&&object[2]==='x';}
export function spreadArguments(){let object={value:2,add(a,b){return this.value+a+b;}};let args=[3,4];return object.add(...args)+object.add?.(...args);}
export function spreadSkip(){let absent=null;let count=0;let value=absent?.(...(count++,2));return value===undefined&&count===0;}
export function spreadFrozen(){let source=Object.freeze({value:2});let copy={...source};copy.value=5;return source.value*10+copy.value;}
export function computedProto(){let object={['__proto__']:3};return object['__proto__'];}
export function spreadInvalid(){return [...2];}
export function forLoop(){let sum=0;for(let i=0;i<5;i++){if(i===1)continue;if(i===4)break;sum+=i;}return sum;}
export function whileLoop(){let sum=0;let i=0;while(i<4){i++;if(i===2)continue;sum+=i;}return sum;}
export function doLoop(){let sum=0;let i=0;do{i++;if(i===2)continue;sum+=i;}while(i<3);return sum;}
export function forCaptures(){let reads=[];for(let i=0;i<3;i++){reads[i]=()=>i;}return reads[0]()*100+reads[1]()*10+reads[2]();}
export function forVarCaptures(){let reads=[];for(var i=0;i<3;i++){reads[i]=()=>i;}return reads[0]()*100+reads[1]()*10+reads[2]();}
export function forUpdateCapture(){let initial;let reads=[];for(let i=(initial=()=>i,0);i<2;reads[i]=()=>i,i++){}return initial()*100+reads[0]()*10+reads[1]();}
export function forOf(){let sum=0;for(const value of [1,,3]){if(value===undefined)continue;sum+=value;}return sum;}
export function forOfCaptures(){let reads=[];let i=0;for(const value of [2,4,6]){reads[i++]=()=>value;}return reads[0]()*100+reads[1]()*10+reads[2]();}
export function forOfLive(){let values=[1];let sum=0;for(const value of values){sum+=value;if(value===1)values[1]=2;}return sum;}
export function forOfUnicode(){let result=0;for(const value of '😀x'){result+=value.length;}return result;}
export function forOfVar(){for(var value of [2,4]){}return value;}
export function forOfAssignment(){let object={};for(object.value of [2,4]){}return object.value;}
export function finallyLoop(){let sum=0;for(let i=0;i<4;i++){try{if(i===1)continue;if(i===3)break;sum+=i;}finally{sum+=10;}}return sum;}
export function finallyReturn(){try{return 1;}finally{return 2;}}
export function finallyThrow(){try{try{throw {value:2};}finally{throw 3;}}catch(error){return error+1;}}
export function caughtIdentity(){let error={value:2};try{throw error;}catch(caught){return caught===error;}}
export function caughtFault(){try{let value=null;return value.x;}catch{return 5;}}
export function finallyContinue(){let i=0;while(i<3){try{break;}finally{i++;continue;}}return i;}
export function forOfTdz(){let value=[1];try{for(let value of value){}}catch{return 1;}return 0;}
export function catchVar(){try{throw 2;}catch(error){var error=3;if(error!==3)return 9;}return error===undefined;}
export function objectPattern(){const {a:renamed=3,...rest}={b:4};return renamed*10+rest.b;}
export function patternDefaults(){let {a=2,b=a+1}={};return a*10+b;}
export function nestedPattern(){let {inner:{value},items:[first,,...rest]}={inner:{value:2},items:[3,4,5,6]};return value*100+first*10+rest[0]+rest.length;}
export function patternParameters(){let read=({value=3}={},[a,b]=[2,4])=>value*100+a*10+b;return read();}
export function restParameters(){let read=(first,...rest)=>first*100+rest.length*10+rest[1];return read(1,2,3);}
export function restPatternParameters(){let read=(...[a,b])=>a*10+b;return read(2,4);}
export function catchPattern(){try{throw {code:7};}catch({code}){return code;}}
export function forOfPattern(){let sum=0;for(const [a,b] of [[1,2],[3,4]]){sum+=a*10+b;}return sum;}
export function forPattern(){let sum=0;for(let [a,b]=[0,2];a<2;a++){sum+=a+b;}return sum;}
export function varPattern(){let read=()=>a;{var {a}={a:7};}return read();}
export function parameterPatternCapture(){let read=({a=()=>b,b=2}={})=>{var b=9;return a()*10+b;};return read();}
export function emptyPatternNull(){try{const {}=null;}catch{return 1;}return 0;}
export function patternTdz(){try{let [a=b,b=1]=[];return a;}catch{return 2;}}
export function iteratorDone(){let source=[];let [a=(source[0]=2,1),b]=source;return a===1&&b===undefined;}
export function iteratorLive(){let source=[undefined];let [a=(source[1]=2,1),b]=source;return a===1&&b===2;}
export function patternUnicode(){let [first,second]='😀x';return first.length===2&&second==='x';}
export function patternRestMutation(){let source={a:undefined,b:2};let {a=(source.b=3,1),...rest}=source;return a*10+rest.b;}
export function patternComputed(){let calls=0;let {[((calls++),'a')]:value,...rest}={a:3,b:4};return value*100+rest.b*10+calls;}
export function patternNullDefault(){let {value=3}={value:null};return value===null;}
export function switchFallthrough(){let sum=0;switch(2){case 1:sum=10;break;case 2:sum+=2;default:sum+=3;}return sum;}
export function switchDefaultOrder(){let sum=0;switch(2){default:sum=10;break;case 2:sum=2;}return sum;}
export function switchCaseEffects(){let calls=0;switch(2){case (calls++,1):break;default:calls+=10;break;case (calls++,2):calls+=3;break;case (calls++,3):break;}return calls;}
export function switchTdz(){let value=2;try{switch(value){case value:let value=3;return value;}}catch{return 7;}return 0;}
export function switchContinue(){let sum=0;for(let i=0;i<3;i++){switch(i){case 1:continue;default:sum+=i;break;}sum+=10;}return sum;}
export function switchHoisting(){switch(1){case 1:return helper();case 2:function helper(){return 7;}}return 0;}
export function template(){let value=2;return \`value=\${value}; \${true}; \${null}; 😀\`==='value=2; true; null; 😀';}
export function shifts(){return (-1>>>0)===4294967295&&(4294967297|0)===1&&(-8>>1)===-4&&(1<<33)===2;}
export function bitwise(){let value=3;value<<=2;value|=1;value^=2;value&=15;return value+(~0);}
export function powers(){let value=2;value**=3;return value===8&&1/((-0)**3)===-Infinity&&1/((-Infinity)**-3)===-Infinity&&(-0)**-3===-Infinity;}
export function powerNan(){let a=1**NaN;let b=1**Infinity;let c=(-2)**0.5;return a!==a&&b!==b&&c!==c&&NaN**0===1;}
export function nullishEquality(){let values=[null,undefined,0,{},false];return values[0]==null&&null==values[1]&&values[2]!=null&&values[3]!=null&&values[4]!=null;}
export function propertyPresence(){let object={present:undefined};return 'present' in object&&!('missing' in object);}
export function deleteArray(){let value=[1,2,3];let result=delete value[1];return result&&value.length===3&&!(1 in value)&&(0 in value);}
export function deleteObject(){let value={a:1};return delete value.a&&delete value.missing&&!('a' in value);}
export function deleteFrozen(){let value=Object.freeze({a:2});try{delete value.a;}catch{return value.a;}return 0;}
export function deleteString(){try{delete 'abc'[0];}catch{return 1;}return 0;}
export function logicalAssignments(){let calls=0;let object={a:2,b:0,c:null};let get=()=>{calls++;return object;};get().a||=(calls+=10);get().b&&=(calls+=10);get().c??=7;return calls*100+object.a*10+object.c;}
export function logicalConst(){const a=1;const b=0;a||=2;b&&=3;return a+b;}
export function formatNumber(value){return ''+value;}
export function parseNumber(value){return Number(value);}
export function mathHypotValue(...values){return Math.hypot(...values);}
export function mathValues(){return Math.max(2,4,3)+Math.min(4,3,2)+Math.hypot(3,4)+Math.imul(0xffffffff,5)+Math.clz32(1);}
export function mathZeros(){return 1/Math.max(-0,0)===Infinity&&1/Math.min(0,-0)===-Infinity&&1/Math.round(-0.5)===-Infinity&&Math.round(-1.5)===-1&&1/Math.sign(-0)===-Infinity;}
export function mathBounds(){return Math.max()===-Infinity&&Math.min()===Infinity&&Math.hypot()===0&&Math.hypot(NaN,Infinity)===Infinity&&Number.isNaN(Math.max(NaN,1));}
export function mathReadability(){return Math.PI>3&&Math.PI<4&&Math.max.name==='max'&&Math.max.length===2;}
export function numberPredicates(){return Number.isFinite(2)&&!Number.isFinite('2')&&Number.isInteger(-0)&&Number.isSafeInteger(Number.MAX_SAFE_INTEGER)&&!Number.isSafeInteger(9007199254740992)&&Number.isNaN(NaN)&&!Number.isNaN('NaN');}
export function scalarConstructors(){return Number()===0&&Boolean({})&&!Boolean('')&&!Boolean(NaN)&&String(-0)==='0'&&String()===''&&String(null)==='null';}
export function mathOverride(){let previous=Math.max;Math.max=(a,b)=>a-b;let value=Math.max(7,2);Math.max=previous;return value;}
export function mathShadow(){let Math={max:()=>12};return Math.max();}
export function mathConstant(){try{Math.PI=2;}catch{return 1;}return 0;}
export function nativeEntropy(){let a=Math.random();let b=Math.random();return a>=0&&a<1&&b>=0&&b<1;}
export function fromCharCode(){return String.fromCharCode(55357,56832,65536,-1,NaN);}
export function namedRecursion(){let outer=3;let factorial=function fact(n){return n<2?outer: n*fact(n-1);};let saved=factorial;factorial=null;return saved(5);}
export function namedParameter(){return (function self(self=4){return self;} )();}
export function namedBodyVar(){return (function self(){var self=8;return self;})();}
export function namedPrivate(){let fn=function secret(){return secret===fn;};return fn()&&typeof secret==='undefined';}
export function namedConstant(){let fn=function self(){try{self=2;}catch{return 4;}return 0;};return fn();}
export function functionMetadata(){return (function named(a,b=2,c){}).length===1&&(function named(){}).name==='named';}
export function objectPrototype(){let proto={answer:7};let object=Object.create(proto);return object.answer===7&&!Object.hasOwn(object,'answer')&&'answer' in object&&Object.getPrototypeOf(object)===proto&&Object.getPrototypeOf({})===Object.prototype;}
export function objectKeys(){let object={b:3,2:4,1:5,a:6};let keys=Object.keys(object);let entries=Object.entries(object);return keys.length===4&&keys[0]==='1'&&keys[1]==='2'&&keys[2]==='b'&&entries[0][1]===5&&Object.values(object)[3]===6;}
export function objectStringKeys(){return Object.keys('😀').length===2&&Object.getOwnPropertyNames('abc')[3]==='length'&&Object.values('abc')[1]==='b';}
export function objectCopy(){let target={a:2};return Object.assign(target,null,{b:3},{a:4})===target&&target.a===4&&target.b===3;}
export function objectStaticIdentity(){let freeze=Object.freeze;let object={a:3};return freeze(object)===object&&Object.isFrozen(object)&&Object.freeze(3)===3;}
export function objectFrozenArray(){let array=Object.freeze([1,2]);let errors=0;try{array[0]=4;}catch{errors++;}try{delete array[1];}catch{errors++;}try{array.length=0;}catch{errors++;}return errors===3&&array[0]===1&&array.length===2&&Object.isFrozen(array);}
export function objectSetPrototype(){let proto={answer:9};let object={};return Object.setPrototypeOf(object,proto)===object&&object.answer===9&&Object.getPrototypeOf(object)===proto;}
export function objectPrototypeCycle(){let first={};let second=Object.create(first);try{Object.setPrototypeOf(first,second);}catch{return Object.getPrototypeOf(first)===Object.prototype;}return false;}
export function objectOwnMethods(){let proto={a:2};let object=Object.create(proto);object.b=3;return Object.prototype.hasOwnProperty.call(object,'b')&&!object.hasOwnProperty('a')&&object.propertyIsEnumerable('b')&&!object.propertyIsEnumerable('toString');}
export function objectSame(){return Object.is(NaN,NaN)&&!Object.is(-0,0)&&Object.is(2,2)&&!Object.is({},{});}
export function objectDescriptors(){let object={};Object.defineProperty(object,'answer',{value:7});let descriptor=Object.getOwnPropertyDescriptor(object,'answer');let errors=0;try{object.answer=8;}catch{errors++;}try{delete object.answer;}catch{errors++;}Object.defineProperty(object,'answer',{value:7});return descriptor.value===7&&!descriptor.writable&&!descriptor.enumerable&&!descriptor.configurable&&errors===2&&Object.keys(object).length===0;}
export function objectDefineCollection(){let object=Object.create(null,{a:{value:3,enumerable:true},b:{value:7}});Object.defineProperties(object,{c:{value:4,enumerable:true}});return object.a+object.b+object.c;}
export function objectReadonlyPrototype(){let proto={};Object.defineProperty(proto,'value',{value:4});let object=Object.create(proto);try{object.value=8;}catch{return object.value===4&&!Object.hasOwn(object,'value');}return false;}
export function objectExtensibility(){let object={a:3};Object.preventExtensions(object);object.a=4;try{object.b=5;}catch{return object.a===4&&!Object.isExtensible(object)&&!Object.isFrozen(object);}return false;}
export function objectEntriesBack(){let object=Object.fromEntries([['a',2],['b',4],['a',7],['__proto__',9]]);return object.a===7&&object.b===4&&Object.hasOwn(object,'__proto__')&&object.__proto__===9;}
export function functionCalls(){let context={value:3};let fn=function named(a,b){return this.value+a+b;};return fn.call(context,4,5)===12&&fn.apply(context,[4,5])===12&&fn.apply(context,{0:4,1:5,length:2})===12;}
export function functionBinding(){let context={value:3};let fn=function named(a,b){return this.value+a+b;};let bound=fn.bind(context,4);let again=bound.bind({value:100},5);return bound(5)===12&&again()===12&&bound.name==='bound named'&&bound.length===1;}
export function functionPrototype(){let fn=function(){};return typeof Object.getPrototypeOf(fn)==='function'&&Object.getPrototypeOf(Object.getPrototypeOf(fn))===Object.prototype;}
export function objectMethodIdentity(){let object={};return object.hasOwnProperty===Object.prototype.hasOwnProperty&&object.toString()==='[object Object]'&&Object.prototype.toString.call([1])==='[object Array]';}
export function arrayResize(){let array=[1,2,3];array.length=1;array.length=3;return array[0]===1&&!(1 in array)&&array.length===3;}
export function arrayFactory(){let array=Array(3);return Array.isArray(array)&&array.length===3&&!(0 in array)&&Array.of(3)[0]===3&&Array(1,2).length===2&&Object.getPrototypeOf(array)===Array.prototype;}
export function arrayMap(){let seen=0;let array=[2,,4];let mapped=array.map((value,index)=>{seen++;return value+index;});return mapped[0]===2&&mapped[2]===6&&!(1 in mapped)&&seen===2&&mapped.length===3;}
export function arrayCallbackContext(){let context={scale:3};return [2,4].map(function(value){return this.scale*value;},context)[1];}
export function arrayCallbackGrowth(){let array=[1,2];let count=0;let output=array.map((value,index)=>{count++;if(index===0){array.push(3);array[1]=7;}return value;});return output[1]===7&&output.length===2&&count===2;}
export function arrayCallbackDeletion(){let array=[1,2,3];let count=0;let mapped=array.map((value,index)=>{count++;if(index===0)delete array[1];return value;});return count===2&&!(1 in mapped)&&mapped[2]===3;}
export function arrayFilter(){return [1,,2,3,4].filter(value=>value%2===0).join('-');}
export function arraySomeEvery(){let count=0;let found=[1,2,3].some(value=>{count++;return value===2;});return found&&count===2&&[].every(()=>false)&&!Array(3).some(()=>true);}
export function arrayFindHoles(){let count=0;let index=Array(3).findIndex(value=>{count++;return value===undefined;});return index===0&&count===1&&[1,3,5].findLast(value=>value<5)===3&&[1,3,5].findLastIndex(value=>value<5)===1;}
export function arrayReduce(){return [1,,2,3].reduce((total,value)=>total+value,0)*10+[1,2,3].reduceRight((total,value)=>total-value);}
export function arrayReduceEmpty(){try{Array(3).reduce((a,b)=>a+b);}catch{return [].reduce(()=>9,4);}return 0;}
export function arrayEach(){let total=0;let result=[1,,2].forEach((value,index)=>total+=value+index);return total===5&&result===undefined;}
export function arrayPushPop(){let array=[1];return array.push(2,3)===3&&array.pop()===3&&array.length===2&&array[1]===2;}
export function arrayShiftUnshift(){let array=[1,,3];let shifted=array.shift();let length=array.unshift(4,5);return shifted===1&&length===4&&array[0]===4&&array[1]===5&&!(2 in array)&&array[3]===3;}
export function arraySliceHoles(){let array=[1,,3,4];let sliced=array.slice(1,-1);return sliced.length===2&&!(0 in sliced)&&sliced[1]===3&&array.slice(3,1).length===0;}
export function arrayIncludes(){return [NaN,,3].includes(NaN)&&[NaN,,3].includes(undefined)&&![NaN,,3].includes(3,Infinity)&&[1,2,3].includes(2,-2)&&[1,2,3].indexOf(2,-2)===1&&Array(2).indexOf(undefined)===-1;}
export function arrayLastIndex(){return [2,,2].lastIndexOf(2)===2&&[2,,2].lastIndexOf(2,undefined)===0&&[2,,2].lastIndexOf(2,-2)===0&&[2].lastIndexOf(2,-Infinity)===-1;}
export function arrayAt(){return [1,2,3].at(-1)===3&&[1,2].at(-3)===undefined&&[1,2].at(Infinity)===undefined;}
export function arrayReverseHoles(){let array=[1,,3,4];let result=array.reverse();return result===array&&array[0]===4&&array[1]===3&&!(2 in array)&&array[3]===1;}
export function arrayFill(){let array=[1,2,3,4];return array.fill(7,-3,-1)===array&&array.join(',')==='1,7,7,4';}
export function arrayCopyWithin(){let array=[1,2,,4];array.copyWithin(1,0,3);return array[0]===1&&array[1]===1&&array[2]===2&&!(3 in array);}
export function arrayJoin(){return [1,null,undefined,,5].join(':');}
export function arrayToString(){let array=[1,2];let normal=array.toString();array.join=()=> 'custom';return normal==='1,2'&&array.toString()==='custom';}
export function arrayFrom(){let source=[1,,3];let output=Array.from(source,(value,index)=>value===undefined?index:value*2);return output.join(',')==='2,1,6'&&Array.from('😀a').length===2&&Array.from({0:4,1:7,length:2})[1]===7;}
export function arrayGeneric(){let object={0:2,2:4,length:3};let mapped=Array.prototype.map.call(object,value=>value*3);Array.prototype.push.call(object,5);return mapped[0]===6&&!(1 in mapped)&&mapped[2]===12&&object.length===4&&object[3]===5;}
export function arrayInherited(){let proto=Object.create(Array.prototype);proto[1]=9;let array=[1,,3];Object.setPrototypeOf(array,proto);let values=array.map(value=>value*2);return values[1]===18&&array.slice()[1]===9;}
export function arrayCallbackFailure(){let calls=0;try{[1,2,3].map(value=>{calls++;if(value===2)throw 7;return value;});}catch(value){return calls===2&&value===7;}return false;}
export function arrayCallbackRequired(){try{[].map(null);}catch{return true;}return false;}
export function constructOrdinary(){function Widget(value){this.value=value;}Widget.prototype.read=function(){return this.value;};let value=new Widget(7);return value.read()===7&&Object.getPrototypeOf(value)===Widget.prototype&&Widget.prototype.constructor===Widget;}
export function constructReturns(){function One(){this.value=3;return 8;}function Two(){return {value:7};}return new One().value*10+new Two().value;}
export function constructSpreads(){function Pair(a,b){this.value=a+b;}return new Pair(...[3,4]).value;}
export function constructBinding(){function Widget(a,b){this.value=a+b;}let Bound=Widget.bind({value:100},4);let value=new Bound(5);return value.value===9&&Object.getPrototypeOf(value)===Widget.prototype&&Object.hasOwn(Bound,'prototype')===false;}
export function constructNestedBinding(){function Widget(a,b,c){this.value=a+b+c;}let Bound=Widget.bind(null,1).bind(null,2);return new Bound(3).value;}
export function constructArrow(){let arrow=()=>3;try{new arrow();}catch{return true;}return false;}
export function constructMethod(){let object={method(){}};try{new object.method();}catch{return true;}return false;}
export function constructArray(){let array=new Array(3);return Array.isArray(array)&&array.length===3&&!(0 in array)&&new Object().constructor===Object;}
export function constructFallback(){function Widget(){this.value=9;}Widget.prototype=null;let value=new Widget();return value.value===9&&Object.getPrototypeOf(value)===Object.prototype;}
export function classBase(){class Counter{constructor(value){this.value=value;}increment(){this.value++;return this.value;}static type(){return 'counter';}}let counter=new Counter(3);return counter.increment()===4&&counter instanceof Counter&&Counter.type()==='counter'&&Counter.name==='Counter'&&Counter.length===1;}
export function classDerived(){class Base{constructor(value){this.value=value;}read(){return this.value;}static type(){return 7;}}class Derived extends Base{double(){return this.value*2;}}let value=new Derived(4);return value.read()===4&&value.double()===8&&value instanceof Base&&value instanceof Derived&&Derived.type()===7&&Object.getPrototypeOf(Derived)===Base&&Object.getPrototypeOf(Derived.prototype)===Base.prototype;}
export function classThreeLevels(){class Base{constructor(a,b){this.value=a+b;}}class Middle extends Base{}class Child extends Middle{}let child=new Child(3,4);return child.value===7&&Object.getPrototypeOf(child)===Child.prototype;}
export function classDynamicBase(){class First{constructor(){this.value=3;}}class Second{constructor(){this.value=7;}}class Child extends First{}Object.setPrototypeOf(Child,Second);let child=new Child();return child.value===7&&Object.getPrototypeOf(child)===Child.prototype;}
export function classNoCall(){let C=class{};try{C();}catch{return true;}return false;}
export function classPrivateName(){let C=class Private{read(){return Private;}};let saved=C;C=null;let value=new saved();return value.read()===saved&&typeof Private==='undefined';}
export function classMethodDescriptor(){class C{read(){return 3;}static kind(){return 7;}}let value=new C();let descriptor=Object.getOwnPropertyDescriptor(C.prototype,'read');return !descriptor.enumerable&&descriptor.configurable&&descriptor.writable&&Object.keys(value).length===0&&Object.keys(C.prototype).length===0&&Object.keys(C).length===0;}
export function classMethodConstructor(){class C{read(){}}try{new C.prototype.read();}catch{return true;}return false;}
export function classPrototypeReadonly(){class C{}try{C.prototype={};}catch{return true;}return false;}
export function classNullParent(){let C=class extends null{};try{new C();}catch{return Object.getPrototypeOf(C.prototype)===null;}return false;}
export function classComputed(){let key='read';class C{[key](){return 9;}}return new C().read();}
export function instanceChecks(){function C(){}let Bound=C.bind(null);let value=new C();return value instanceof Bound&&!(1 instanceof (()=>{}))&&!(1 instanceof C)&&value instanceof Object;}
export function accessorState(){let state=3;let object={get value(){return state;},set value(next){state=next;}};let before=object.value;object.value=7;return before*10+object.value;}
export function accessorReceiver(){let proto={get doubled(){return this.value*2;},set doubled(next){this.value=next/2;}};let object=Object.create(proto);object.value=3;object.doubled=12;return object.value===6&&object.doubled===12&&!Object.hasOwn(object,'doubled');}
export function accessorOnlyGet(){let object={get value(){return 3;}};try{object.value=7;}catch{return object.value===3;}return false;}
export function accessorOnlySet(){let state=0;let object={set value(next){state=next;}};object.value=7;return object.value===undefined&&state===7;}
export function accessorDescriptor(){let read=()=>4;let object={};Object.defineProperty(object,'value',{get:read,enumerable:true});let descriptor=Object.getOwnPropertyDescriptor(object,'value');return descriptor.get===read&&descriptor.set===undefined&&!Object.hasOwn(descriptor,'value')&&!Object.hasOwn(descriptor,'writable')&&descriptor.enumerable&&object.value===4;}
export function accessorFrozen(){let state=2;let object=Object.freeze({get value(){return state;},set value(next){state=next;}});object.value=9;return Object.isFrozen(object)&&object.value===9;}
export function accessorSpread(){let count=0;let object={get value(){count++;return 7;}};let copied={...object};return count===1&&copied.value===7&&Object.getOwnPropertyDescriptor(copied,'value').writable;}
export function accessorRest(){let count=0;let object={get a(){count++;return 3;},get b(){count++;return 4;}};let {a,...rest}=object;return a===3&&rest.b===4&&count===2;}
export function accessorFailure(){let object={get value(){throw 7;}};try{object.value;}catch(value){return value===7;}return false;}
export function setterFailure(){let object={set value(next){throw next;}};try{object.value=9;}catch(value){return value===9;}return false;}
export function classAccessor(){class C{constructor(){this.current=3;}get value(){return this.current;}set value(next){this.current=next;}static get kind(){return 7;}}let object=new C();object.value=5;return object.value===5&&C.kind===7&&!Object.getOwnPropertyDescriptor(C.prototype,'value').enumerable;}
export function descriptorChange(){let object={value:2};Object.defineProperty(object,'value',{get:()=>7});let read=object.value;Object.defineProperty(object,'value',{value:9});return read===7&&object.value===9&&Object.getOwnPropertyDescriptor(object,'value').writable===false;}
export function descriptorMixed(){let object={};try{Object.defineProperty(object,'value',{value:2,get:()=>3});}catch{return !Object.hasOwn(object,'value');}return false;}
export function accessorNonconfigurable(){let object={};let read=()=>4;Object.defineProperty(object,'value',{get:read});Object.defineProperty(object,'value',{get:read});try{Object.defineProperty(object,'value',{get:()=>4});}catch{return object.value===4;}return false;}
export function arrayInheritedAccessor(){let proto=Object.create(Array.prototype);let count=0;Object.defineProperty(proto,'0',{get(){count++;return 7;}});let array=Array(1);Object.setPrototypeOf(array,proto);let result=array.map(value=>value*2);return result[0]===14&&count===1;}
export function accessorInstanceFailure(){let C=()=>{};Object.defineProperty(C,'prototype',{get(){throw 9;}});try{({}) instanceof C;}catch(value){return value===9;}return false;}
export function getterFactory(){let current=3;return {get value(){return current;},set value(next){current=next;}};}
export function nativeError(){let error=new Error('failure');return error.message==='failure'&&error.name==='Error'&&error instanceof Error&&String(error)==='Error: failure'&&Object.keys(error).length===0&&typeof error.stack==='string';}
export function nativeErrorTypes(){let type=new TypeError('type');let range=new RangeError('range');return type instanceof TypeError&&type instanceof Error&&!(type instanceof RangeError)&&range instanceof RangeError&&range instanceof Error&&String(type)==='TypeError: type'&&String(range)==='RangeError: range';}
export function nativeErrorCall(){let error=TypeError('bad');return error instanceof TypeError&&error.message==='bad';}
export function nativeErrorCause(){let original={value:3};let error=new Error('bad',{cause:original});return error.cause===original&&!Object.getOwnPropertyDescriptor(error,'cause').enumerable&&!Object.hasOwn(new Error(),'message')&&new Error('').message==='';}
export function nativeErrorCatch(){try{throw new TypeError('bad');}catch(error){return error instanceof TypeError&&error.message==='bad';}}
export function nativeErrorSubclass(){class Failure extends Error{}let error=new Failure('bad');return error instanceof Failure&&error instanceof Error&&error.message==='bad'&&Object.getPrototypeOf(error)===Failure.prototype;}
export function nativeErrorString(){let error=new Error('bad');error.name='';let first=String(error);error.name='Custom';error.message='';return first==='bad'&&String(error)==='Custom';}
export function objectConversions(){let count=0;let object={valueOf(){count++;return 7;},toString(){count+=10;return 'value';}};let a=Number(object);let b=String(object);return a===7&&b==='value'&&count===11;}
export function objectConversionFallback(){let object={valueOf(){return {};},toString(){return '13';}};return Number(object);}
export function objectConversionFailure(){let object=Object.create(null);try{String(object);}catch{return true;}return false;}
export function conversionFailureIdentity(){let object={get toString(){throw 9;}};try{String(object);}catch(value){return value===9;}return false;}
export function nativeErrorMessage(){let count=0;let message={toString(){count++;return 'bad';}};let error=new Error(message);return error.message==='bad'&&count===1;}
export function nativeErrorCauseAccessor(){let count=0;let options={get cause(){count++;return 7;}};let error=new Error('bad',options);return error.cause===7&&count===1;}
export function mapBasic(){let map=new Map([['a',2],['b',3]]);return map.size===2&&map.get('a')===2&&map.has('b')&&map.set('a',4)===map&&map.get('a')===4&&map.size===2;}
export function mapKeys(){let object={};let map=new Map([[NaN,2],[-0,3],[object,4],[undefined,undefined]]);return map.has(NaN)&&map.get(0)===3&&map.get(object)===4&&map.has(undefined)&&map.get(undefined)===undefined&&map.size===4&&1/Array.from(map.keys())[1]===Infinity;}
export function mapOrder(){let map=new Map([['a',1],['b',2],['c',3]]);map.delete('b');map.set('b',4);map.set('a',7);return Array.from(map.keys()).join(',')==='a,c,b'&&Array.from(map.values()).join(',')==='7,3,4';}
export function mapIteration(){let map=new Map([['a',2],['b',3]]);let result='';for(const [key,value] of map){result+=key+value;}return result;}
export function mapSpread(){let map=new Map([['a',2],['b',3]]);let array=[...map];let copy=new Map(map);return array[0][0]==='a'&&array[1][1]===3&&copy!==map&&copy.get('a')===2;}
export function mapIteratorLive(){let map=new Map([['a',1],['b',2]]);let iterator=map.keys();let first=iterator.next().value;map.delete('b');map.set('c',3);let second=iterator.next().value;return first==='a'&&second==='c'&&iterator.next().done;}
export function mapIteratorDone(){let map=new Map();let iterator=map.keys();let empty=iterator.next().done;map.set('a',1);return empty&&iterator.next().done;}
export function mapIteratorClear(){let map=new Map([['a',1],['b',2]]);let iterator=map.keys();iterator.next();map.clear();map.set('c',3);return iterator.next().value==='c'&&map.size===1;}
export function mapForEach(){let map=new Map([['a',1],['b',2]]);let result='';map.forEach((value,key,same)=>{if(same!==map)throw 9;result+=key+value;if(key==='a'){map.delete('b');map.set('c',3);}});return result;}
export function mapForEachContext(){let context={scale:3};let total=0;new Map([['a',2],['b',4]]).forEach(function(value){total+=value*this.scale;},context);return total;}
export function mapDelete(){let map=new Map([['a',1]]);return map.delete('a')&&!map.delete('a')&&!map.has('a')&&map.size===0&&map.clear()===undefined;}
export function mapBrand(){try{Map.prototype.get.call({});}catch{return true;}return false;}
export function mapNoCall(){try{Map();}catch{return true;}return false;}
export function mapFrozen(){let map=Object.freeze(new Map());map.set('a',2);return Object.isFrozen(map)&&map.get('a')===2;}
export function mapProperties(){let map=new Map();map.label=3;let copied={...map};return Object.keys(map)[0]==='label'&&copied.label===3&&Object.getPrototypeOf(map)===Map.prototype&&map instanceof Map;}
export function mapSubclass(){class Custom extends Map{set(key,value){return Map.prototype.set.call(this,key,value*2);}}let map=new Custom([['a',3]]);return map instanceof Custom&&map instanceof Map&&map.get('a')===6&&map.size===1;}
export function setBasic(){let set=new Set([1,2,2,NaN,NaN,-0,0]);return set.size===4&&set.has(NaN)&&set.has(0)&&set.add(3)===set&&set.delete(2)&&!set.delete(2)&&set.size===4;}
export function setOrder(){let set=new Set(['a','b','c']);set.delete('b');set.add('b');return [...set].join(',');}
export function setEntries(){let set=new Set(['a','b']);let pairs=Array.from(set.entries());return pairs[0][0]==='a'&&pairs[0][1]==='a'&&pairs[1][0]==='b'&&Set.prototype.keys===Set.prototype.values;}
export function setForEach(){let set=new Set([1,2]);let total=0;set.forEach((value,key,same)=>{if(value!==key||same!==set)throw 7;total+=value;if(value===1){set.delete(2);set.add(3);}});return total;}
export function setUnicode(){return new Set('😀😀a').size;}
export function setNoCall(){try{Set();}catch{return true;}return false;}
export function weakMapBasic(){let key={};let weak=new WeakMap([[key,undefined]]);return weak.has(key)&&weak.get(key)===undefined&&weak.set(key,3)===weak&&weak.get(key)===3&&weak.delete(key)&&!weak.has(key)&&weak.get(3)===undefined&&!weak.has(3)&&!weak.delete(3);}
export function weakMapInvalid(){let weak=new WeakMap();try{weak.set(3,4);}catch{return true;}return false;}
export function weakSetBasic(){let key={};let weak=new WeakSet([key,key]);return weak.has(key)&&weak.add(key)===weak&&weak.delete(key)&&!weak.has(key)&&!weak.has(3)&&!weak.delete(3);}
export function weakSetInvalid(){let weak=new WeakSet();try{weak.add(3);}catch{return true;}return false;}
export function weakSetFactory(){let value={};return {weak:new WeakSet([value]),value};}
export function arrayIterator(){let array=[1,,3];let iterator=array.values();let first=iterator.next().value;array.push(4);return first===1&&iterator.next().value===undefined&&iterator.next().value===3&&iterator.next().value===4&&iterator.next().done;}
export function arrayIteratorKeys(){let array=[1,,3];return Array.from(array.keys()).join(',')==='0,1,2'&&Array.from(array.entries())[1][1]===undefined;}
export function arrayFromLive(){let source=[1,2];let copied=Array.from(source,(value,index)=>{if(index===0)source.push(3);return value;});return copied.join(',');}
export function iteratorProtocol(){let iterator=new Set([1,2]).values();let count=0;iterator.next=()=>{count++;return {get done(){return count>2;},get value(){return count*3;}};};return [...iterator].join(',');}
export function iteratorReadOrder(){let iterator=new Map().keys();let count=0;iterator.next=()=>({done:true,get value(){count++;return 3;}});let copied=Array.from(iterator);return copied.length===0&&count===0;}
export function cloneObject(){let value={a:3,nested:{b:4},missing:undefined};let copied=structuredClone(value);copied.nested.b=8;return copied!==value&&copied.nested!==value.nested&&value.nested.b===4&&copied.nested.b===8&&Object.hasOwn(copied,'missing');}
export function cloneIdentity(){let shared={value:7};let value={a:shared,b:shared};value.self=value;let copied=structuredClone(value);return copied!==value&&copied.a===copied.b&&copied.a!==shared&&copied.self===copied;}
export function cloneSparse(){let array=[1,,3];array.extra={value:4};let copied=structuredClone(array);return copied.length===3&&!(1 in copied)&&copied.extra!==array.extra&&copied.extra.value===4;}
export function cloneMap(){let key={value:2};let map=new Map([[key,{value:3}]]);map.set('self',map);let copied=structuredClone(map);let copiedKey=Array.from(copied.keys())[0];return copied instanceof Map&&copied!==map&&copiedKey!==key&&copiedKey.value===2&&copied.get(copiedKey).value===3&&copied.get('self')===copied;}
export function cloneSet(){let value={n:3};let set=new Set([value]);set.add(set);let copied=structuredClone(set);let item=Array.from(copied)[0];return copied instanceof Set&&copied!==set&&item!==value&&item.n===3&&copied.has(copied);}
export function cloneGetter(){let count=0;let value={get a(){count++;return {value:7};}};let copied=structuredClone(value);let descriptor=Object.getOwnPropertyDescriptor(copied,'a');return count===1&&copied.a.value===7&&descriptor.writable&&descriptor.configurable&&descriptor.enumerable;}
export function cloneFrozen(){let value=Object.freeze({a:3});let copied=structuredClone(value);copied.a=7;return value.a===3&&copied.a===7&&!Object.isFrozen(copied);}
export function clonePrototype(){class Point{constructor(){this.x=3;}read(){return this.x;}}let value=new Point();let copied=structuredClone(value);return copied.x===3&&!(copied instanceof Point)&&Object.getPrototypeOf(copied)===Object.prototype;}
export function cloneNoPrototype(){let value=Object.create(null);value.x=3;let copied=structuredClone(value);return copied.x===3&&Object.getPrototypeOf(copied)===Object.prototype;}
export function cloneGetterMutation(){let value={get a(){delete value.b;return 3;},b:7};let copied=structuredClone(value);return copied.a===3&&!Object.hasOwn(copied,'b');}
export function cloneError(){let cause={value:3};let error=new TypeError('bad',{cause});let copied=structuredClone(error);return copied!==error&&copied instanceof TypeError&&copied.message==='bad'&&copied.cause!==cause&&copied.cause.value===3&&typeof copied.stack==='string';}
export function cloneFunctionFails(){try{structuredClone({callback(){}});}catch(error){return error.name==='DataCloneError';}return false;}
export function cloneWeakFails(){try{structuredClone(new WeakMap());}catch(error){return error.name==='DataCloneError';}return false;}
export function cloneGetterFails(){let value={get a(){throw 7;}};try{structuredClone(value);}catch(error){return error===7;}return false;}
export function cloneScalars(){return Number.isNaN(structuredClone(NaN))&&Object.is(structuredClone(-0),-0)&&structuredClone(undefined)===undefined&&structuredClone('😀')==='😀';}
export function cloneEmptyTransfer(){return structuredClone({value:3},{transfer:[]}).value;}
export function functionSourceText(){let value=function named(input){/* keep comment */return input+'😀';};return Function.prototype.toString.call(value);}
export function arrowSourceText(){let value=(input)=>input+2;return value.toString();}
export function methodSourceText(){let value={read(input){return input+2;}};return value.read.toString();}
export function accessorSourceText(){let value={get amount(){return 3;}};return Object.getOwnPropertyDescriptor(value,'amount').get.toString();}
export function classSourceText(){class Example{constructor(value){this.value=value;}read(){return this.value;}}return Function.prototype.toString.call(Example);}
export function anonymousClassSourceText(){let Example=class{read(){return 3;}};return Example.toString();}
export function declarationSourceText(){return functionSourceText.toString();}
export function nativeFunctionSourceText(){return Math.max.toString();}
export function boundFunctionSourceText(){function add(a,b){return a+b;}return add.bind(null,1).toString();}
export function functionRealm(){let fn=()=>3;return fn instanceof Function&&fn.constructor===Function&&Object.getPrototypeOf(fn)===Function.prototype;}
export function jsonRoundtrip(){let value={a:3,nested:[true,null,'hello'],empty:{}};let copied=JSON.parse(JSON.stringify(value));return copied.a===3&&copied.nested[0]&&copied.nested[1]===null&&copied.nested[2]==='hello'&&Object.keys(copied.empty).length===0;}
export function jsonScalars(){return JSON.stringify([-0,NaN,Infinity,-Infinity,undefined,()=>3]);}
export function jsonOmitted(){return JSON.stringify({a:undefined,b:()=>3,c:null});}
export function jsonRootUndefined(){return JSON.stringify(undefined)===undefined&&JSON.stringify(()=>3)===undefined&&JSON.stringify()===undefined;}
export function jsonOrdering(){return JSON.stringify({b:1,2:2,1:3,a:4});}
export function jsonSparse(){let value=[1,,3];value.extra=4;return JSON.stringify(value);}
export function jsonGetters(){let count=0;let object={get a(){count++;return 3;},b:4};let text=JSON.stringify(object);return count===1&&text==='{"a":3,"b":4}';}
export function jsonToJSON(){let count=0;let object={value:3,toJSON(key){count++;return key+this.value;}};let text=JSON.stringify({a:object});return text==='{"a":"a3"}'&&count===1;}
export function jsonRootToJSON(){let value={toJSON(key){return key===''?7:0;}};return JSON.stringify(value);}
export function jsonToJSONOnce(){let value={toJSON(){return {value:3,toJSON(){return 7;}};}};return JSON.stringify(value);}
export function jsonCircular(){let object={};object.self=object;try{JSON.stringify(object);}catch(error){return error instanceof TypeError;}return false;}
export function jsonRepeated(){let item={value:3};return JSON.stringify({a:item,b:item});}
export function jsonGetterFailure(){let object={get value(){throw 9;}};try{JSON.stringify(object);}catch(error){return error===9;}return false;}
export function jsonParseDuplicate(){let value=JSON.parse('{"a":2,"a":7,"__proto__":{"safe":true}}');return value.a===7&&Object.hasOwn(value,'__proto__')&&value.__proto__.safe&&Object.getPrototypeOf(value)===Object.prototype;}
export function jsonParseNumbers(){let value=JSON.parse('[-0,1e400,1e-400,1.25,1e+2]');return Object.is(value[0],-0)&&value[1]===Infinity&&value[2]===0&&value[3]===1.25&&value[4]===100;}
export function jsonSyntax(){let errors=0;for(const text of ['', '[1,]', '{"a":1,}', '01', '1.', '1e', '[1,,2]', 'true false', '{a:1}', '+1', 'NaN']){try{JSON.parse(text);}catch(error){if(error instanceof SyntaxError)errors++;}}return errors;}
export function jsonPrimitiveInput(){return JSON.parse(null)===null&&JSON.parse(3)===3&&JSON.parse(true)===true;}
export function jsonEmpty(){return JSON.stringify([JSON.parse('[]'),JSON.parse('{}')]);}
export function jsonEscapes(){return JSON.stringify(String.fromCharCode(0,8,9,10,12,13,34,92,0xd800,65,0xdc00,0xd83d,0xde00));}
export function jsonEscapeParse(){let value=String.fromCharCode(0,8,9,10,12,13,34,92,0xd800,65,0xdc00,0xd83d,0xde00);return JSON.parse(JSON.stringify(value))===value;}
export function jsonNewlineInput(){return JSON.parse(String.fromCharCode(32,9,10,13)+'{"a":3}'+String.fromCharCode(13)).a;}
export function jsonContainers(){return JSON.stringify([new Map([['a',2]]),new Set([3]),new Error('bad')]);}
export function arraySort(){let values=[10,2,1];return values.sort()===values&&values.join(',')==='1,10,2';}
export function arraySortNumbers(){return [10,2,1].sort((a,b)=>a-b).join(',');}
export function arraySortStable(){return [{key:2,id:'a'},{key:1,id:'b'},{key:2,id:'c'},{key:1,id:'d'}].sort((a,b)=>a.key-b.key).map(value=>value.id).join(',');}
export function arraySortHoles(){let array=[3,,undefined,1];array.sort();return array[0]===1&&array[1]===3&&array[2]===undefined&&!(3 in array)&&array.length===4;}
export function arraySortException(){let array=[3,2,1];try{array.sort(()=>{throw 7;});}catch(error){return error===7&&array.join(',')==='3,2,1';}return false;}
export function arraySortUndefined(){let seen=false;let array=[undefined,3,1];array.sort((a,b)=>{if(a===undefined||b===undefined)seen=true;return a-b;});return !seen&&array[0]===1&&array[1]===3&&array[2]===undefined;}
export function arraySortMutation(){let array=[3,1,2];let changed=false;array.sort((a,b)=>{if(!changed){array.push(7);changed=true;}return a-b;});return array.join(',');}
export function arrayConcat(){let source=[1,,3];let output=source.concat([4],5);return output.length===5&&!(1 in output)&&output[3]===4&&output[4]===5;}
export function arrayConcatShallow(){let nested=[3];let output=[1].concat([nested]);return output[1]===nested;}
export function arraySplice(){let array=[1,2,3,4];let removed=array.splice(1,2,7,8,9);return removed.join(',')==='2,3'&&array.join(',')==='1,7,8,9,4';}
export function arraySpliceShrink(){let array=[1,2,3,4];let removed=array.splice(-3,2,7);return removed.join(',')==='2,3'&&array.join(',')==='1,7,4';}
export function arraySpliceHoles(){let array=[1,,3,4];let removed=array.splice(1,2);return removed.length===2&&!(0 in removed)&&removed[1]===3&&array.join(',')==='1,4';}
export function arraySpliceTail(){let array=[1,2,3];let removed=array.splice(1);return removed.join(',')==='2,3'&&array.join(',')==='1';}
export function arraySpliceNone(){let array=[1,2];let removed=array.splice();return removed.length===0&&array.join(',')==='1,2';}
export function arrayFlat(){return JSON.stringify([1,,[2,,[3]]].flat());}
export function arrayFlatDeep(){return [1,[2,[3,[4]]]].flat(Infinity).join(',');}
export function arrayFlatZero(){let nested=[2];let output=[1,,nested].flat(0);return output.length===2&&output[1]===nested;}
export function arrayFlatMap(){return [1,,2,3].flatMap(value=>[value,value*2]).join(',');}
export function arrayFlatMapDepth(){return JSON.stringify([1,2].flatMap(value=>[[value]]));}
export function stringSlice(){return '😀hello'.slice(1,-1);}
export function stringSubstring(){return 'abcdef'.substring(4,1);}
export function stringCharacters(){return '😀x'.charAt(0).length===1&&'😀x'.charCodeAt(1)===0xde00&&'😀x'.codePointAt(0)===0x1f600&&'a'.charAt(3)===''&&'a'.codePointAt(-1)===undefined;}
export function stringTrim(){return (String.fromCharCode(0xfeff,32,160)+'hello'+String.fromCharCode(0x2029)).trim();}
export function stringSearch(){return 'ababa'.indexOf('ba',2)===3&&'ababa'.lastIndexOf('ba')===3&&'ababa'.lastIndexOf('ba',2)===1&&'abc'.includes('b')&&'abc'.startsWith('b',1)&&'abc'.endsWith('b',2);}
export function stringSearchEmpty(){return 'abc'.indexOf('',9)===3&&'abc'.lastIndexOf('',1)===1&&'abc'.includes('',Infinity)&&'abc'.startsWith('',Infinity)&&'abc'.endsWith('',-1);}
export function stringSplit(){return JSON.stringify('a--b--'.split('--'));}
export function stringSplitUnicode(){return '😀'.split('').length===2&&'a,b,c'.split(',',2).join('|')==='a|b'&&''.split('').length===0&&''.split(',').length===1;}
export function stringSplitUndefined(){return 'abc'.split(undefined).length===1&&'a,b'.split(',',0).length===0;}
export function stringPadding(){return 'a'.padStart(6,'xy')+'|'+'a'.padEnd(6,'xy')+'|'+'abc'.padStart(2);}
export function stringEmptyPadding(){return 'ab'.padStart(8,'')+'x'.padEnd(-1,'a');}
export function stringUpper(){return 'Straße İıſ ﬃ 😀'.toUpperCase();}
export function stringLower(){return 'ΑΒΣ ΑΣΑ Σ İ I Straße 😀'.toLowerCase();}
export function stringSurrogateCase(){return (String.fromCharCode(0xd800)+'ΑΣ'+String.fromCharCode(0xdc00)+'İ').toLowerCase();}
export function stringReplace(){return 'ababa'.replace('ba','X');}
export function stringReplaceAll(){return 'ababa'.replaceAll('ba','X');}
export function stringReplaceEmpty(){return 'ab'.replaceAll('','-');}
export function stringReplaceTokens(){return 'abc'.replace('b',"$$:$&:$"+String.fromCharCode(96)+":$':$1");}
export function stringReplaceCallback(){return 'aba'.replaceAll('a',(match,index,input)=>index+match+input.length);}
export function stringReplaceCallbackError(){try{'abc'.replace('b',()=>{throw 7;});}catch(error){return error===7;}return false;}
export function stringGeneric(){return String.prototype.slice.call(12345,1,4);}
export function stringPrimitiveReceiver(){return String.prototype.toString.call('abc')==='abc'&&String.prototype.valueOf.call('x')==='x'&&String.prototype.valueOf()==='';}
export function stringNullReceiver(){try{String.prototype.trim.call(null);}catch{return true;}return false;}
export function stringObjectConversion(){let count=0;let object={toString(){count++;return 'abc';}};return String.prototype.slice.call(object,1)==='bc'&&count===1;}
export function formatRadix(value,radix){return value.toString(radix);}
export function formatFixed(value,digits){return value.toFixed(digits);}
export function numberMethods(){return (1.25).toFixed(1)+'|'+(123).toString()+'|'+Number.prototype.valueOf();}
export function numberNegativeZero(){return (-0).toFixed(3)+'|'+(-0).toString(36);}
export function numberRadixConversion(){return (255).toString({valueOf(){return 16;}});}
export function numberFixedConversion(){return (1.25).toFixed({valueOf(){return 1;}});}
export function numberInvalidRadix(){let count=0;for(const radix of [1,37,Infinity,-Infinity,NaN,null]){try{(Infinity).toString(radix);}catch(error){if(error instanceof RangeError)count++;}}return count;}
export function numberInvalidDigits(){let count=0;for(const digits of [-1,101,Infinity,-Infinity]){try{(NaN).toFixed(digits);}catch(error){if(error instanceof RangeError)count++;}}return count;}
export function numberReceiver(){return Number.prototype.toString.call(123)==='123'&&Number.prototype.toString()==='0';}
export function primitiveGetterReceiver(){Object.defineProperty(String.prototype,'receiver',{get(){return typeof this;},configurable:true});let result='x'.receiver;delete String.prototype.receiver;return result;}
export function regexBasic(){return /^[a-z]+$/i.test('Agora')&&!/^[a-z]+$/.test('Agora');}
export function regexGlobal(){let re=/a/g;return re.test('aba')&&re.lastIndex===1&&re.test('aba')&&re.lastIndex===3&&!re.test('aba')&&re.lastIndex===0;}
export function regexSticky(){let re=/a/y;re.lastIndex=1;let first=re.exec('ba');return first.index===1&&re.lastIndex===2&&re.exec('ba')===null&&re.lastIndex===0;}
export function regexCaptures(){let value=/(a)(b)?/.exec('a');return value.length===3&&value[0]==='a'&&value[1]==='a'&&value[2]===undefined&&value.index===0&&value.input==='a'&&value.groups===undefined;}
export function regexNamed(){let value=/(?<word>[a-z]+)(?<digit>[0-9])?/.exec('abc');return value.groups.word==='abc'&&value.groups.digit===undefined&&Object.getPrototypeOf(value.groups)===null;}
export function regexIndices(){let value=/(?<word>a)(b)?/d.exec('xa');return value.indices[0][0]===1&&value.indices[0][1]===2&&value.indices[2]===undefined&&value.indices.groups.word[0]===1;}
export function regexUnicode(){return /./.exec('😀')[0].length===1&&/./u.exec('😀')[0].length===2;}
export function regexLookaround(){return /(?<=a)b(?=c)/.exec('abc').index===1&&/(a)\\1/.test('aa');}
export function regexNew(){let old=/a/g;old.lastIndex=2;let copy=new RegExp(old);return copy!==old&&RegExp(old)===old&&copy.lastIndex===0&&copy.source==='a'&&copy.flags==='g'&&new RegExp(old,'i').flags==='i';}
export function regexFlags(){let re=new RegExp('a','ymigsd');return re.flags==='dgimsy'&&re.global&&re.ignoreCase&&re.multiline&&re.dotAll&&re.sticky&&re.hasIndices&&!re.unicode;}
export function regexFlagErrors(){let count=0;for(const flags of ['gg','x','uv']){try{new RegExp('a',flags);}catch(error){if(error instanceof SyntaxError)count++;}}try{new RegExp('[');}catch(error){if(error instanceof SyntaxError)count++;}return count;}
export function regexSource(){return new RegExp('').source+'|'+new RegExp('a/b'+String.fromCharCode(10)).source;}
export function regexToString(){return /abc/gi.toString()+'|'+RegExp.prototype.toString.call({source:'a',flags:'g'});}
export function regexPrototype(){return RegExp.prototype.source==='(?:)'&&RegExp.prototype.flags===''&&RegExp.prototype.global===undefined&&Object.prototype.toString.call(/a/)==='[object RegExp]';}
export function regexNonGlobalIndex(){let re=/a/;let count=0;re.lastIndex={valueOf(){count++;return 100;}};return re.test('a')&&count===1&&typeof re.lastIndex==='object';}
export function regexCustomExec(){let re=/a/;re.exec=()=>({});return re.test('x');}
export function regexCustomExecInvalid(){let re=/a/;re.exec=()=>3;try{re.test('x');}catch{return true;}return false;}
export function regexSubclass(){class Pattern extends RegExp{}let re=new Pattern('a','g');return re instanceof Pattern&&re instanceof RegExp&&re.test('a');}
export function regexReplace(){return 'AgoraAppName'.replace(/([a-z0-9])([A-Z])/g,'$1-$2').toLowerCase();}
export function regexReplaceCaptures(){return 'abc'.replace(/(b)(x)?/,"$$:$&:$"+String.fromCharCode(96)+":$':$1:$2:$01:$0:$9");}
export function regexReplaceNamed(){return 'abc'.replace(/(?<middle>b)/,'$<middle>-$<missing>');}
export function regexReplaceCallback(){return 'a1 b2'.replace(/([a-z])([0-9])/g,(full,letter,digit,index,input)=>letter+index+digit+input.length);}
export function regexReplaceNamedCallback(){return 'ab'.replace(/(?<x>a)/,(full,capture,index,input,groups)=>groups.x+index+input);}
export function regexReplaceEmpty(){return '😀'.replace(/(?:)/gu,'-');}
export function regexReplaceState(){let re=/a/g;re.lastIndex=7;let indices=[];let value='aba'.replace(re,()=>{indices.push(re.lastIndex);return 'X';});return value+'|'+indices.join(',')+'|'+re.lastIndex;}
export function regexReplaceAll(){return 'aba'.replaceAll(/a/g,'x');}
export function regexReplaceAllRejected(){try{'aba'.replaceAll(/a/,'x');}catch(error){return error instanceof TypeError;}return false;}
export function regexSplit(){return JSON.stringify('a1b2'.split(/([0-9])/));}
export function regexSplitEmpty(){return '😀'.split(/(?:)/u).length===1&&'😀'.split(/(?:)/).length===2&&''.split(/(?:)/).length===0&&''.split(/x/).length===1;}
export function regexSplitLimit(){let re=/([0-9])/g;re.lastIndex=3;let result='a1b2'.split(re,3);return result.join('|')+'|'+re.lastIndex;}
export function regexClone(){let re=/a/gi;re.lastIndex=4;re.extra=3;let copy=structuredClone({a:re,b:re});return copy.a===copy.b&&copy.a!==re&&copy.a.source==='a'&&copy.a.flags==='gi'&&copy.a.lastIndex===0&&copy.a.extra===undefined;}
export function regexSearchRejected(){let count=0;try{'a'.includes(/a/);}catch(error){if(error instanceof TypeError)count++;}try{'a'.startsWith(/a/);}catch(error){if(error instanceof TypeError)count++;}try{'a'.endsWith(/a/);}catch(error){if(error instanceof TypeError)count++;}return count;}
export function regexFrozen(){let re=Object.freeze(/a/g);try{re.test('a');}catch{return Object.isFrozen(re);}return false;}
export function assignArray(){let a=1,b=2;let input=[3,4];let result=([a,b]=input);return result===input&&a===3&&b===4;}
export function assignSwap(){let a=1,b=2;[a,b]=[b,a];return a*10+b;}
export function assignDefaults(){let a=1,b=2;[a=3,b=a+1]=[];return a*10+b;}
export function assignRest(){let a=0,rest;[a,...rest]=[1,2,3];return a+rest.length*10+rest[1];}
export function assignNested(){let a,b;[[a],b]=[[2],4];return a*10+b;}
export function assignForOf(){let a,b,sum=0;for([a,b]of [[1,2],[3,4]])sum+=a+b;return sum;}
export function assignConst(){const a=1;try{[a]=[2];}catch{return a===1;}return false;}
export function assignEvaluation(){let a=0,count=0;let get=()=>{count++;return [2];};[a]=get();return a*10+count;}
export function aggregateError(){let first=new Error('a');let error=new AggregateError([first,3],'many',{cause:first});return error instanceof AggregateError&&error instanceof Error&&error.errors[0]===first&&error.errors[1]===3&&error.message==='many'&&error.cause===first&&String(error)==='AggregateError: many';}
export function aggregateErrorProperties(){let error=AggregateError([1,2]);let property=Object.getOwnPropertyDescriptor(error,'errors');return property.value===error.errors&&property.writable&&property.configurable&&!property.enumerable&&AggregateError.length===2&&Object.getPrototypeOf(AggregateError)===Error;}
export function aggregateErrorInput(){return new AggregateError('😀x').errors.length===2&&new AggregateError(new Set([1,2])).errors[1]===2;}
export function aggregateErrorSubclass(){class Group extends AggregateError{}let error=new Group([1],'bad');return error instanceof Group&&error instanceof AggregateError&&error.errors[0]===1;}
export function aggregateErrorInvalid(){try{new AggregateError(3);}catch(error){return error instanceof TypeError;}return false;}
export function aggregateErrorOrdering(){let trace='';let input={get length(){trace+='length';return 1;}};let message={toString(){trace+='message';return 'bad';}};let options={get cause(){trace+='cause';return 3;}};try{new AggregateError(input,message,options);}catch{}return trace;}
export function regexStringOrder(){let trace='';let object={get source(){trace+='S';return{toString(){trace+='s';return 'a';}};},get flags(){trace+='F';return{toString(){trace+='f';return 'g';}};}};return RegExp.prototype.toString.call(object)+'|'+trace;}
export function assignMatrixSwap(){let rows=[[1,2],[3,4]];let col=0,pivot=1;[rows[col],rows[pivot]]=[rows[pivot],rows[col]];return rows[0][0]*10+rows[1][0];}
export function assignPropertyOrder(){let trace='';let iterator=new Map().entries();iterator.next=()=>{trace+='N';return {done:false,value:7};};let object={};let key=()=>{trace+='K';return 'value';};[object[key()]]=iterator;return trace+'|'+object.value;}
export function assignPropertyDefault(){let trace='';let object={set value(value){trace+='S'+value;}};let key=()=>{trace+='K';return 'value';};[object[key()]=(trace+='D',3)]=[];return trace;}
export function assignRestProperty(){let values=[1];let object={};let receiver=()=>{values.push(2);return object;};[...receiver().items]=values;return object.items.join(',');}
export function assignNestedProperty(){let object={};[[object.value]]=[[7]];return object.value;}
export function assignPropertyNull(){let count=0;let iterator=new Map().entries();iterator.next=()=>{count++;return {done:false,value:3};};let object=null;try{[object.value]=iterator;}catch{return count===0;}return false;}
export function assignPropertyKeyOnce(){let count=0;let object={};let key=()=>{count++;return 'x';};[object[key()]]= [5];return count*10+object.x;}
export function bigintLiteral(){return String(0xffn+0o7n+0b10n+1_000n);}
export function bigintWide(){return String(1234567890123456789012345678901234567890n*9876543210123456789n);}
export function bigintSigns(){return String(-17n/3n)+'|'+String(-17n%3n)+'|'+String(~0n)+'|'+String(-(-2n));}
export function bigintPower(){return String(2n**100n)+'|'+String((-2n)**3n)+'|'+String((-1n)**(2n**80n))+'|'+String(0n**0n);}
export function bigintShifts(){return String(1n<<100n)+'|'+String(-9n>>2n)+'|'+String(16n<<-2n)+'|'+String(3n>>-3n);}
export function bigintHugeRightShift(){return String(123n>>(2n**100n))+'|'+String(-123n>>(2n**100n));}
export function bigintBitwise(){return String((0x123456789abcdefn&0xffffffffn)|0x8000000000000000n)+'|'+String(-3n^7n);}
export function bigintHashLength(){let length=BigInt(123456789)*8n;return Number(length>>32n&0xffffffffn)+'|'+Number(length&0xffffffffn);}
export function bigintConversion(){return String(BigInt('  -123 '))+'|'+String(BigInt('0x100'))+'|'+String(BigInt(''))+'|'+String(BigInt(true))+'|'+String(BigInt(9007199254740992));}
export function bigintObjectConversion(){return String(BigInt({valueOf(){return 9n;}}))+'|'+String(BigInt({valueOf(){return '12';}}));}
export function bigintNumber(){return Number(9007199254740993n)===9007199254740992&&Number(-5n)===-5&&Number({valueOf(){return 7n;}})===7;}
export function bigintKinds(){return typeof 1n==='bigint'&&Boolean(1n)&&!Boolean(0n)&&Object.is(0n,-0n)&&1n!==1&&BigInt('01')===1n;}
export function bigintConcat(){return 1n+'x'+'|'+('x'+2n)+'|'+String(3n);}
export function bigintCompare(){return 9007199254740993n>9007199254740992&&-2n<-1.5&&-2n<=-2&&2n>1.5&&2n<Infinity&&2n>-Infinity&&!(2n<NaN)&&!(2n>=NaN);}
export function bigintStringCompare(){return 2n<'3'&&'1'<2n&&!(2n<='2.0')&&!(2n>'x')&&0n>=''&&0n===BigInt('0');}
export function bigintWidths(){return String(BigInt.asUintN(64,-1n))+'|'+String(BigInt.asIntN(8,255n))+'|'+String(BigInt.asUintN(8,257n))+'|'+String(BigInt.asIntN(0,3n));}
export function bigintLargeWidth(){return BigInt.asIntN(100000000000,3n)===3n&&BigInt.asIntN(100000000000,-3n)===-3n&&BigInt.asUintN(100000000000,3n)===3n;}
export function bigintMethods(){return (255n).toString(16)+'|'+(123n).valueOf().toString()+'|'+BigInt.prototype.toString.call(-7n,2);}
export function bigintMethodErrors(){let count=0;try{BigInt.prototype.valueOf.call(1);}catch(error){if(error instanceof TypeError)count++;}try{(1n).toString(1);}catch(error){if(error instanceof RangeError)count++;}try{(1n).toString(2n);}catch(error){if(error instanceof TypeError)count++;}return count;}
export function bigintMixedErrors(){let count=0;try{1n+1;}catch(error){if(error instanceof TypeError)count++;}try{1n>>>1n;}catch(error){if(error instanceof TypeError)count++;}try{+1n;}catch(error){if(error instanceof TypeError)count++;}return count;}
export function bigintRangeErrors(){let count=0;try{1n/0n;}catch(error){if(error instanceof RangeError)count++;}try{1n%0n;}catch(error){if(error instanceof RangeError)count++;}try{2n**-1n;}catch(error){if(error instanceof RangeError)count++;}return count;}
export function bigintInputErrors(){let count=0;for(const text of ['1.1','-0x1','1_0','0b','+']){try{BigInt(text);}catch(error){if(error instanceof SyntaxError)count++;}}try{BigInt(1.5);}catch(error){if(error instanceof RangeError)count++;}try{BigInt(null);}catch(error){if(error instanceof TypeError)count++;}return count;}
export function bigintNewError(){try{new BigInt(1);}catch(error){return error instanceof TypeError;}return false;}
export function bigintUpdates(){let value=1n;let before=value++;let after=++value;let object={value:3n};let previous=object.value--;return before===1n&&after===3n&&value===3n&&previous===3n&&object.value===2n;}
export function bigintCompound(){let value=3n;value*=5n;value<<=3n;value&=255n;return String(value);}
export function bigintMapKeys(){let values=new Map([[1n,'big'],[1,'number'],[BigInt('1'),'again']]);return values.size===2&&values.get(1n)==='again'&&values.get(1)==='number';}
export function bigintPropertyKey(){let object={[2n]:'ok'};return object[2n]==='ok'&&object['2']==='ok';}
export function bigintClone(){let value=structuredClone({big:123456789012345678901234567890n});return value.big===123456789012345678901234567890n;}
export function bigintJSON(){try{JSON.stringify({big:1n});}catch(error){return error instanceof TypeError;}return false;}
export function bigintTag(){return Object.prototype.toString.call(1n);}
export function bigintWidthErrors(){let count=0;try{BigInt.asUintN(1n,2n);}catch(error){if(error instanceof TypeError)count++;}try{BigInt.asIntN(-1,2n);}catch(error){if(error instanceof RangeError)count++;}try{BigInt.asUintN(8,2);}catch(error){if(error instanceof TypeError)count++;}return count;}
export function bigintFailureIdentity(){let fault={id:7};try{BigInt({valueOf(){throw fault;}});}catch(error){return error===fault;}return false;}
export function primitiveArithmeticObjects(){let trace='';let left={valueOf(){trace+='L';return 2;}};let right={valueOf(){trace+='R';return 3;}};let result=left+right;return result===5&&trace==='LR'&&left<right;}
export function implicitPropertyError(){try{let object=null;return object.value;}catch(error){return error instanceof TypeError&&error instanceof Error&&error.name==='TypeError'&&typeof error.message==='string';}}
export function implicitCallError(){try{let object={value:3};object.value();}catch(error){return error instanceof TypeError;}return false;}
export function implicitOptionalError(){try{let object={value:3};object.value?.();}catch(error){return error instanceof TypeError;}return false;}
export function implicitConstError(){const value=2;try{value=3;}catch(error){return error instanceof TypeError&&value===2;}return false;}
export function implicitTdzError(){try{return value;let value=2;}catch(error){return error instanceof ReferenceError&&error.name==='ReferenceError';}}
export function implicitParameterError(){function read(value=value){return value;}try{read();}catch(error){return error instanceof ReferenceError;}return false;}
export function implicitFrozenError(){let value=Object.freeze({x:1});try{value.x=2;}catch(error){return error instanceof TypeError&&value.x===1;}return false;}
export function implicitArrayLengthError(){let count=0;for(const length of [-1,1.5]){let array=[];try{array.length=length;}catch(error){if(error instanceof RangeError)count++;}}return count;}
export function implicitPrototypeError(){let value={};try{Object.setPrototypeOf(value,value);}catch(error){return error instanceof TypeError;}return false;}
export function implicitConversionError(){let object={valueOf(){return {};},toString(){return {};}};try{Number(object);}catch(error){return error instanceof TypeError;}return false;}
export function implicitCallbackError(){try{[1].map(null);}catch(error){return error instanceof TypeError;}return false;}
export function implicitInError(){try{return 'x' in 3;}catch(error){return error instanceof TypeError;}}
export function implicitMathError(){try{Math.abs(1n);}catch(error){return error instanceof TypeError;}return false;}
export function rawErrorString(){let text='TypeError: application text';try{throw text;}catch(error){return error===text&&typeof error==='string';}}
export function rawHeapString(){let text='Native heap: ImmutableBinding';try{throw text;}catch(error){return error===text&&typeof error==='string';}}
export function implicitRethrowIdentity(){let original;function run(){try{let object=null;object.x;}catch(error){original=error;throw error;}}try{run();}catch(error){return error===original&&error instanceof TypeError;}return false;}
export function implicitFinally(){let count=0;try{try{let object=null;object.x;}finally{count++;}}catch(error){return count===1&&error instanceof TypeError;}return false;}
export function referenceErrorClass(){let cause={value:3};let value=new ReferenceError('missing',{cause});return value instanceof ReferenceError&&value instanceof Error&&value.cause===cause&&String(value)==='ReferenceError: missing'&&Object.getPrototypeOf(ReferenceError)===Error;}
export function referenceErrorClone(){let value=structuredClone(new ReferenceError('missing'));return value instanceof ReferenceError&&value.message==='missing';}
export function encodedInputSize(value){return new TextEncoder().encode(value).length;}
export function compareNfcInputs(left,right){return left.localeCompare(right);}
export function compareNfcOptions(left,right){return left.localeCompare(right,'ignored_locale',{get sensitivity(){throw 'unused';}});}
export function dateParseValue(value){return Date.parse(value);}
export function dateIsoValue(value){try{return new Date(value).toISOString();}catch(error){return error.name;}}
export function dateStringValue(value){return new Date(value).toString();}
export function dateLocalFields(value){let date=new Date(value);return [date.getFullYear(),date.getMonth(),date.getDate(),date.getDay(),date.getHours(),date.getMinutes(),date.getSeconds(),date.getMilliseconds(),date.getTimezoneOffset()].join(',');}
export function dateConstructLocal(year,month,day,hour,minute){return new Date(year,month,day,hour,minute).toISOString();}
export function dateEarlyConversions(){let trace='';let late={valueOf(){trace+='late';return 2;}};let value=Date.UTC(NaN,late);return Number.isNaN(value)+'|'+trace;}
export function dateBasics(){let date=new Date('2024-02-29T23:12:45.678Z');return date instanceof Date&&date.getUTCFullYear()===2024&&date.getUTCMonth()===1&&date.getUTCDate()===29&&date.getUTCDay()===4&&date.getUTCHours()===23&&date.getUTCMinutes()===12&&date.getUTCSeconds()===45&&date.getUTCMilliseconds()===678&&date.toISOString()==='2024-02-29T23:12:45.678Z';}
export function dateClip(){return new Date(-0.5).getTime()===0&&!Object.is(new Date(-0.5).getTime(),-0)&&Number.isNaN(new Date(Infinity).getTime())&&Number.isNaN(new Date(8640000000000001).getTime());}
export function dateInvalid(){let date=new Date(undefined);let count=0;try{date.toISOString();}catch(error){if(error instanceof RangeError)count++;}try{Date.prototype.getTime.call({});}catch(error){if(error instanceof TypeError)count++;}try{Date.prototype.getTime();}catch(error){if(error instanceof TypeError)count++;}return count===3&&date.toJSON()===null;}
export function dateCopy(){let date=new Date(1234);date.valueOf=()=>9;let copy=new Date(date);copy.setTime(9876);return date.getTime()===1234&&copy.getTime()===9876;}
export function dateUtc(){return Date.UTC(99,0,1)===915148800000&&Date.UTC(2024,1,30)===1709251200000&&Number.isNaN(Date.UTC())&&new Date(Date.UTC(2024,-1,1)).toISOString()==='2023-12-01T00:00:00.000Z';}
export function dateJSON(){let date=new Date('2026-10-24T12:34:56.789Z');return JSON.stringify({date})==='{"date":"2026-10-24T12:34:56.789Z"}';}
export function dateJSONGeneric(){let object={valueOf(){return 5;},toISOString(){return 'custom';}};return Date.prototype.toJSON.call(object)==='custom'&&Date.prototype.toJSON.call({valueOf(){return Infinity;}})===null;}
export function dateClone(){let source=new Date('2024-01-01T00:00:00Z');source.extra=()=>3;let result=structuredClone({a:source,b:source});result.a.setTime(0);return result.a===result.b&&result.a!==source&&result.a instanceof Date&&result.a.getTime()===0&&source.getTime()===1704067200000&&result.a.extra===undefined;}
export function dateCoercion(){let trace='';let date=new Date({valueOf(){trace+='v';return '2024-01-01T00:00:00Z';},toString(){trace+='s';return 'unused';}});return trace+'|'+date.toISOString();}
export function dateClock(){let value=Date.now();let date=new Date();return Number.isInteger(value)&&value>1700000000000&&Math.abs(date.getTime()-value)<10000;}
export function dateMetadata(){return Date.length===7&&Date.now.length===0&&Date.parse.length===1&&Date.UTC.length===7&&Object.prototype.toString.call(new Date(0))==='[object Date]'&&Date.prototype.toGMTString===Date.prototype.toUTCString;}
export function createPromiseProbe(mode){let trace=[];let release=null;const error={name:'original'};
 if(mode==='order'){let value=new Promise(resolve=>{trace.push('executor');resolve(3);trace.push('resolved');});value.then(value=>{trace.push('then:'+value);return value+1;}).then(value=>trace.push('second:'+value));}
 if(mode==='once')new Promise((resolve,reject)=>{resolve(1);reject(2);resolve(3);throw 4;}).then(value=>trace.push('value:'+value),()=>trace.push('wrong'));
 if(mode==='reject')new Promise((resolve,reject)=>{reject(error);resolve(2);}).catch(reason=>trace.push(reason===error?'same':'different'));
 if(mode==='executor-error')new Promise(()=>{throw new TypeError('boom');}).catch(reason=>trace.push(reason instanceof TypeError?reason.message:'bad'));
 if(mode==='callback-error')Promise.resolve(1).then(()=>{throw 'raw';}).catch(reason=>trace.push(typeof reason+':'+reason));
 if(mode==='thenable')Promise.resolve({get then(){trace.push('get');return(resolve,reject)=>{trace.push('thenable');resolve(7);reject(8);throw 'ignored';};}}).then(value=>trace.push('value:'+value));
 if(mode==='getter-error')Promise.resolve({get then(){throw error;}}).catch(reason=>trace.push(reason===error?'same':'different'));
 if(mode==='then-data'){let object={then:3};Promise.resolve(object).then(value=>trace.push(value===object?'same':'different'));}
 if(mode==='identity'){let value=Promise.resolve(3);trace.push(String(Promise.resolve(value)===value));value.then(value=>trace.push('value:'+value));}
 if(mode==='pending'){let value=new Promise(resolve=>{release=resolve;});value.then(value=>trace.push('value:'+value));}
 if(mode==='self'){let resolve;let value=new Promise(next=>{resolve=next;});value.catch(reason=>trace.push(reason instanceof TypeError?'type':'bad'));resolve(value);}
 if(mode==='child-self'){let child;child=Promise.resolve(1).then(()=>child);child.catch(reason=>trace.push(reason instanceof TypeError?'type':'bad'));}
 if(mode==='missing-handler')Promise.resolve(4).then(null,3).then(value=>trace.push('value:'+value));
 if(mode==='missing-reject')Promise.reject(error).then().catch(reason=>trace.push(reason===error?'same':'different'));
 if(mode==='adoption'){Promise.resolve(1).then(value=>Promise.resolve(value+1)).then(value=>trace.push('adopt:'+value));Promise.resolve().then(()=>trace.push('other'));}
 if(mode==='strict-this')Promise.resolve(1).then(function(value){trace.push(this===undefined?'strict':'wrong');});
 trace.push('sync');return {read:()=>trace.join('|'),trigger(){if(release)release(5);}};}
export function promiseErrors(){let count=0;try{Promise(()=>{});}catch(error){if(error instanceof TypeError)count++;}try{new Promise(null);}catch(error){if(error instanceof TypeError)count++;}try{Promise.prototype.then.call({});}catch(error){if(error instanceof TypeError)count++;}try{let resolve=Promise.resolve;resolve(1);}catch(error){if(error instanceof TypeError)count++;}return count;}
export function promiseMetadata(){let value=new Promise(()=>{});return value instanceof Promise&&Promise.length===1&&Promise.resolve.length===1&&Promise.prototype.then.length===2&&Object.prototype.toString.call(value)==='[object Promise]';}
export function promiseConstructorError(){let original={};let value=Promise.resolve(3);Object.defineProperty(value,'constructor',{get(){throw original;}});try{value.then();}catch(error){return error===original;}return false;}
export function promiseCatchGeneric(){let object={then(success,failure){return success===undefined&&failure===7?'custom':'bad';}};return Promise.prototype.catch.call(object,7);}
export function createAsyncProbe(mode){let trace=[];let leases=0;let release=null;const error={code:'original'};let run;
 if(mode==='plain')run=async function(){trace.push('body');return 3;};
 if(mode==='throw')run=async function(){trace.push('body');throw error;};
 if(mode==='parameter')run=async function(value=(()=>{throw error;})()){return value;};
 if(mode==='tdz')run=async function(first=second,second=1){return first;};
 if(mode==='await-value')run=async()=>await 7;
 if(mode==='await-reject')run=async()=>await Promise.reject(error);
 if(mode==='pending')run=async function(){leases++;try{return await new Promise(resolve=>{release=resolve;});}finally{trace.push('finally');leases--;}};
 if(mode==='action-throw')run=async function(){leases++;try{return await (()=>{throw error;})();}finally{trace.push('finally');leases--;}};
 if(mode==='finally-throw')run=async function(){try{return await 7;}finally{trace.push('finally');throw error;}};
 if(mode==='finally-return')run=async function(){try{return await Promise.reject(error);}finally{trace.push('finally');return 9;}};
 if(mode==='nested-finally')run=async function(){try{try{return await 7;}finally{trace.push('inner');return 8;}}finally{trace.push('outer');}};
 if(mode==='branch')run=async function(flag=true){if(flag){let value=6;return await value;}return 2;};
 if(mode==='false-branch')run=async function(flag=false){if(flag)return await 6;return 2;};
 if(mode==='paren')run=async function(){return (((await 6)));};
 if(mode==='return-promise')run=async function(){return Promise.resolve(4);};
 if(mode==='multi-true'||mode==='multi-false'){let choose=async function(flag){if(flag)return await 7;return await 8;};run=()=>choose(mode==='multi-true');}
 if(mode==='intrinsic')run=async function(){let previous=Promise;try{Promise=3;return await 7;}finally{Promise=previous;trace.push('restored');}};
 let value;try{value=run();trace.push('returned');}catch(reason){trace.push('synchronous-error');}if(value)value.then(result=>trace.push('value:'+result),reason=>trace.push(reason===error?'same':reason.name));
 return {read:()=>leases+':'+trace.join('|')+(mode==='intrinsic'?'|global:'+typeof Promise:''),trigger(){if(release)release(5);}};}
export function asyncMetadata(){async function sample(value=2){return value;}let caught=false;try{new sample();}catch(error){caught=error instanceof TypeError;}return caught&&!Object.prototype.hasOwnProperty.call(sample,'prototype')&&sample.name==='sample'&&sample.length===0&&Function.prototype.toString.call(sample).includes('async function sample');}
export function forInBasic(){let keys=[];for(var key in {b:1,10:2,2:3,a:4})keys.push(key);return keys.join(',')+'|'+key;}
export function forInShadow(){let prototype={hidden:1,inherited:2};let object=Object.create(prototype);Object.defineProperty(object,'hidden',{value:3,enumerable:false});object.own=4;let keys=[];for(const key in object)keys.push(key);return keys.join(',');}
export function forInGetter(){let count=0;let object={get value(){count++;throw 'unused';}};let keys=[];for(const key in object)keys.push(key);return keys.join(',')+'|'+count;}
export function forInArray(){let keys=[];for(const key in [,2,,4])keys.push(key);return keys.join(',');}
export function forInString(){let keys=[];for(const key in '😀x')keys.push(key);return keys.join(',');}
export function forInNull(){let count=0;for(const key in null)count++;for(const key in undefined)count++;return count;}
export function forInCapture(){let values=[];for(const key in {a:1,b:2})values.push(()=>key);return values.map(read=>read()).join(',');}
export function forInVarCapture(){let values=[];for(var key in {a:1,b:2})values.push(()=>key);return values.map(read=>read()).join(',');}
export function forInSetter(){let result='';let object={set value(key){result+=key;}};for(object.value in {a:1,b:2}){}return result;}
export function forInDelete(){let object={a:1,b:2};let keys=[];for(const key in object){keys.push(key);delete object.b;object.c=3;}return keys.join(',');}
export function forInTdz(){let value={a:1};try{for(let value in value){}}catch(error){return error instanceof ReferenceError;}return false;}
export function forInPrimitivePrototype(){Number.prototype.forInProbe=3;try{let keys=[];for(const key in 7)keys.push(key);return keys.join(',');}finally{delete Number.prototype.forInProbe;}}
export function transportEcho(value){return {value,tag:'native'};}
export function transportThrow(){throw new TypeError('transport-error');}
let transportPreviousJSON=null;let transportCounter=0;
export function transportSwapJSON(){transportPreviousJSON=JSON;JSON=7;return {ok:true};}
export function transportRestoreJSON(){JSON=transportPreviousJSON;return {ok:true};}
export function transportAsync(){Promise.resolve().then(()=>transportCounter++);return {counter:transportCounter};}
export function transportRead(){return {counter:transportCounter};}
export function urlBasic(){let url=new URL('HTTPS://EXAMPLE.COM:443/a/../b?x=1#top');return [url.href,url.protocol,url.hostname,url.port,url.pathname,url.search,url.hash,url.origin,String(url),JSON.stringify(url)].join('|');}
export function urlRelative(){return new URL('../next?x=2#t','https://example.com/base/file').href;}
export function urlCredentials(){let url=new URL('https://a%20b:p%40ss@example.com:8443/');return [url.username,url.password,url.host,url.hostname,url.port,url.origin].join('|');}
export function urlUnicode(){return new URL('https://café.example/hello world/😀').href;}
export function urlIpv6(){let url=new URL('https://[::1]:8443/a');return [url.host,url.hostname,url.port].join('|');}
export function urlIpv4(){return new URL('http://0x7f000001:80/').href;}
export function urlEmptyDelimiters(){let url=new URL('https://example.com/?#');return url.href+'|'+url.search+'|'+url.hash;}
export function urlOpaque(){let url=new URL('data:text/plain,hello?x#y');return [url.href,url.origin,url.pathname,url.search,url.hash].join('|');}
export function urlSetters(){let url=new URL('https://example.com/a');url.username='a b';url.password='p@ss';url.host='other.example:8443';url.protocol='http:';url.pathname='/x y';url.search='q=a b';url.hash='a b';return url.href;}
export function urlHostSetters(){let url=new URL('https://example.com:8443/');url.hostname='[::1]';url.port='443';let before=url.href;url.hostname='bad host';url.port='99999';url.protocol='data:';return before+'|'+url.href;}
export function urlHrefSetter(){let url=new URL('http://example.com/');url.href='https://OTHER.EXAMPLE:443/x';let result=url.href;try{url.href='/relative';}catch(error){return error instanceof TypeError&&result===url.href;}return false;}
export function urlStatic(){return URL.canParse('/x','https://example.com')&&!URL.canParse('/x')&&URL.parse('/x')===null&&URL.parse('/x','https://example.com').href==='https://example.com/x';}
export function urlConversionOrder(){let trace='';let input={toString(){trace+='u';return '/x';}};let base={toString(){trace+='b';return 'https://example.com';}};let result=new URL(input,base);return trace+'|'+result.href;}
export function urlSetterReentry(){let url=new URL('https://example.com/a');url.pathname={toString(){url.hash='inner';return '/next';}};return url.href;}
export function urlSurrogate(){return new URL('https://example.com/'+String.fromCharCode(0xd800)).href;}
export function urlErrors(){let count=0;try{URL('https://example.com');}catch(error){if(error instanceof TypeError)count++;}try{new URL('http://[:::1]');}catch(error){if(error instanceof TypeError)count++;}try{new URL();}catch(error){if(error instanceof TypeError)count++;}try{URL.canParse();}catch(error){if(error instanceof TypeError)count++;}try{URL.prototype.toString.call({});}catch(error){if(error instanceof TypeError)count++;}return count;}
export function urlMetadata(){let url=new URL('https://example.com/');return url instanceof URL&&URL.length===1&&URL.canParse.length===1&&Object.prototype.toString.call(url)==='[object URL]';}
function uncapturedAdd(left,right){return left+right;}
export function uncapturedLoop(){let sum=0;for(let index=0;index<10000;index++){let step=index;{let next=step;sum=uncapturedAdd(sum,next);}}return sum;}
export function uncapturedDefaults(value=3){var value;let other=value+1;return other;}
export function capturedBlockEscape(){let read;{let value=7;read=()=>value;}return read();}
export function capturedExceptionEscape(){let read;try{{let value=9;read=()=>value;throw 1;}}catch(error){}return read();}
export function capturedLoopTest(){let list=[];for(let index=0;index<3;index++){let value=index+4;list.push(()=>value+index);}return list.map(read=>read()).join(',');}
export function bufferBasic(){let buffer=new ArrayBuffer(8);return buffer.byteLength===8&&buffer instanceof ArrayBuffer&&!ArrayBuffer.isView(buffer)&&ArrayBuffer.isView(new DataView(buffer));}
export function byteArrayBasic(){let values=new Uint8Array([0,255,256,-1,1.5,NaN,Infinity]);return values.join(',')+'|'+values.length+'|'+values.byteLength;}
export function wordArrayBasic(){let values=new Uint32Array([0xffffffff,0x100000000,-1,1.5,NaN]);return values.join(',')+'|'+values.BYTES_PER_ELEMENT+'|'+Uint32Array.BYTES_PER_ELEMENT;}
export function byteArrayShared(){let buffer=new ArrayBuffer(8);let a=new Uint8Array(buffer);let b=new Uint8Array(buffer,2,3);b[0]=7;return a[2]===7&&a.buffer===b.buffer&&b.byteOffset===2&&b.length===3;}
export function wordArrayEndian(){let words=new Uint32Array([0x12345678]);let view=new DataView(words.buffer);return view.getUint32(0,true);}
export function dataEndian(){let buffer=new ArrayBuffer(8);let data=new DataView(buffer);data.setUint32(0,0x12345678,false);data.setUint32(4,0x01020304,true);return new Uint8Array(buffer).join(',')+'|'+data.getUint32(0,false);}
export function dataRange(){let data=new DataView(new ArrayBuffer(8),2,4);let count=0;try{data.getUint32(1);}catch(error){if(error instanceof RangeError)count++;}try{data.setUint32(-1,0);}catch(error){if(error instanceof RangeError)count++;}return count+data.byteOffset+data.byteLength;}
export function viewAlignment(){let count=0;try{new Uint32Array(new ArrayBuffer(5));}catch(error){if(error instanceof RangeError)count++;}try{new Uint32Array(new ArrayBuffer(8),1);}catch(error){if(error instanceof RangeError)count++;}try{new DataView(new ArrayBuffer(4),5);}catch(error){if(error instanceof RangeError)count++;}return count;}
export function viewExplicitLength(){return new Uint32Array(new ArrayBuffer(5),0,1).length;}
export function byteArrayStore(){let values=new Uint8Array(2);let count=0;values[0]={valueOf(){count++;return 257;}};values[1]=-1;return count+'|'+values.join(',');}
export function byteArrayInvalidIndex(){let values=new Uint8Array(2);let count=0;values[9]={valueOf(){count++;return 1;}};values['-0']=3;values['NaN']=4;values['01']=5;return values[9]===undefined&&values[0]===0&&values['-0']===undefined&&values['NaN']===undefined&&values['01']===5&&count===1;}
export function byteArrayKeys(){let values=new Uint8Array([3,4]);values.note=5;return Object.keys(values).join(',')+'|'+Object.getOwnPropertyNames(values).join(',');}
export function byteArrayDescriptor(){let values=new Uint8Array([3]);let descriptor=Object.getOwnPropertyDescriptor(values,'0');Object.defineProperty(values,'0',{value:{valueOf(){return 258;}}});return descriptor.writable&&descriptor.enumerable&&descriptor.configurable&&values[0]===2;}
export function byteArrayDescriptorErrors(){let values=new Uint8Array(1);let count=0;try{Object.defineProperty(values,'0',{writable:false});}catch(error){if(error instanceof TypeError)count++;}try{Object.defineProperty(values,'2',{value:3});}catch(error){if(error instanceof TypeError)count++;}try{delete values[0];}catch(error){if(error instanceof TypeError)count++;}return count;}
export function byteArrayFreeze(){let values=new Uint8Array([1]);let caught=false;try{Object.freeze(values);}catch(error){caught=error instanceof TypeError;}values[0]=2;return caught&&!Object.isExtensible(values)&&!Object.isFrozen(values)&&values[0]===2&&Object.isFrozen(Object.freeze(new Uint8Array(0)));}
export function byteArraySet(){let values=new Uint8Array([1,2,3,4]);values.set(values.subarray(0,3),1);return values.join(',');}
export function byteArrayCrossSet(){let values=new Uint8Array(3);values.set(new Uint32Array([256,511]),1);return values.join(',');}
export function byteArraySetArrayLike(){let values=new Uint8Array(4);values.set({length:2,0:5,1:{valueOf(){return 258;}}},1);return values.join(',');}
export function byteArraySetStrings(){let values=new Uint8Array(3);values.set('12');return values.join(',');}
export function byteArraySetRange(){let values=new Uint8Array(2);let count=0;try{values.set([1,2,3]);}catch(error){if(error instanceof RangeError)count++;}try{values.set([],3);}catch(error){if(error instanceof RangeError)count++;}return count;}
export function byteArraySlices(){let values=new Uint8Array([1,2,3,4]);let view=values.subarray(1,-1);let copy=values.slice(1,-1);view[0]=7;copy[1]=8;return values.join(',')+'|'+view.join(',')+'|'+copy.join(',');}
export function bufferSlice(){let values=new Uint8Array([1,2,3,4]);let copy=values.buffer.slice(1,-1);new Uint8Array(copy)[0]=7;return values.join(',')+'|'+new Uint8Array(copy).join(',');}
export function byteArrayIteration(){let values=new Uint8Array([1,2,3]);let sum=0;for(const value of values)sum+=value;return sum+'|'+Array.from(values).join(',')+'|'+Array.from(values.keys()).join(',')+'|'+JSON.stringify(Array.from(values.entries()));}
export function byteArrayShadowLength(){let values=new Uint8Array([1,2,3]);Object.defineProperty(values,'length',{value:1});return Array.from(values).length===3&&values.join(',')==='1,2,3';}
export function byteArrayConversionOrder(){let trace='';let iterator=new Map().entries();let calls=0;iterator.next=()=>{trace+='N';if(calls++<2)return {done:false,value:{valueOf(){trace+='V';return 2;}}};return {done:true};};let values=new Uint8Array(iterator);return trace+'|'+values.join(',');}
export function byteArrayBigIntErrors(){let values=new Uint8Array(1);let count=0;try{values[0]=1n;}catch(error){if(error instanceof TypeError)count++;}try{new Uint8Array([1n]);}catch(error){if(error instanceof TypeError)count++;}return count;}
export function byteArrayConstructorCopies(){let original=new Uint8Array([1,2]);let copy=new Uint8Array(original);copy[0]=7;return original[0]===1&&copy[0]===7&&copy.buffer!==original.buffer;}
export function encoderBasic(){let encoder=new TextEncoder();let values=encoder.encode('a😀é');return encoder.encoding+'|'+values.join(',')+'|'+encoder.encode().length;}
export function encoderSurrogates(){return new TextEncoder().encode(String.fromCharCode(0xd800,65,0xdc00)).join(',');}
export function byteConstructorErrors(){let count=0;try{Uint8Array(2);}catch(error){if(error instanceof TypeError)count++;}try{ArrayBuffer(2);}catch(error){if(error instanceof TypeError)count++;}try{TextEncoder();}catch(error){if(error instanceof TypeError)count++;}return count;}
export function byteMetadata(){let values=new Uint8Array(3);return values instanceof Uint8Array&&Object.getPrototypeOf(Uint8Array)!==Function.prototype&&Uint8Array.length===3&&ArrayBuffer.length===1&&DataView.length===1&&Object.prototype.toString.call(values)==='[object Uint8Array]';}
export function byteJSON(){return JSON.stringify(new Uint8Array([3,4]));}
export function byteClone(){let buffer=new ArrayBuffer(16);let bytes=new Uint8Array(buffer,4,4);bytes.set([1,2,3,4]);let words=new Uint32Array(buffer,4,1);let data=new DataView(buffer,3,8);let source={bytes,words,data,buffer,again:bytes};let copy=structuredClone(source);copy.bytes[0]=9;return copy.bytes!==bytes&&copy.buffer!==buffer&&copy.bytes.buffer===copy.buffer&&copy.words.buffer===copy.buffer&&copy.data.buffer===copy.buffer&&copy.again===copy.bytes&&copy.bytes.byteOffset===4&&copy.data.byteOffset===3&&copy.bytes[0]===9&&bytes[0]===1&&copy.data.getUint32(1,true)===0x04030209;}
export function byteCloneCustom(){let source=new Uint8Array([1,2]);source.extra=()=>3;let copy=structuredClone(source);return copy.extra===undefined&&copy instanceof Uint8Array&&copy.join(',')==='1,2';}
export function forOfSetter(){let count=0;let object={set value(value){count+=value;}};for(object.value of [2,3]){}return count;}
export function hashBytes(){return sha256Hex(new Uint8Array([0,255,128,1,2,3]));}
export function encodedSize(){return new TextEncoder().encode('small').length;}
export function tdz(){return typeof value;let value=2;}
`;
const pinnedSource=relative=>execFileSync("git",["show","bd06da114b7d41d0dadfa641dd9c77a0292dc739:"+relative]);
source+='\nexport function partitionedInitialization(){'+Array.from({length:96},(_,i)=>'let value'+i+'='+i+';').join('')+'let result=0;'+Array.from({length:96},(_,i)=>'result+=value'+i+';').join('')+'return result;}';
source+='\nexport function conditionalCaptureLoop(){function canonical(value){if(Array.isArray(value))return value.map(item=>canonical(item));return value;}let total=0;for(let index=0;index<300000;index++)total+=canonical(index);return total;}';
const literalAsset={payload:'é😀'.repeat(3000),negativeZero:'marker',values:Array.from({length:180},(_,i)=>i),nested:{label:'\ud800',flag:true,nothing:null}};
source+='\nexport function compiledLiteralAsset(){return '+JSON.stringify(literalAsset).replace('"marker"','-0')+';}\nexport function constantLiteralData(){const first=compiledLiteralAsset(),second=compiledLiteralAsset();first.values[1]=999;return Object.is(first.negativeZero,-0)&&second.values[1]===1&&first!==second&&first.nested!==second.nested&&first.nested.label.charCodeAt(0)===0xd800&&first.payload.length===9000&&Object.getPrototypeOf(first)===Object.prototype&&Object.getPrototypeOf(first.values)===Array.prototype&&Object.getOwnPropertyDescriptor(first,"payload").writable;}';
const shaSource=pinnedSource("src/foundation/sha256.js");assert.equal(createHash('sha256').update(shaSource).digest('hex'),'acf2a03ff6dd7aa4b05701f69beb12d0cff890e02c30e9b5c4b2b6d489dc2162');source+='\n'+shaSource.toString();
const state=await mkdtemp(path.join(tmpdir(),'nexus-application-frontend-'));const build=createBuildDomain({stateRoot:state});
let passed=false;
try{
 const sourceBindings=[];
 async function pinnedMember(relative,hash,name){const bytes=pinnedSource(relative);assert.equal(createHash('sha256').update(bytes).digest('hex'),hash);const parsed=build.services.javascriptAst.parse({path:relative,bytes});const matches=[];function visit(node){if(node.body&&typeof node.name?.getText==='function'&&node.name.getText(parsed.sourceFile)===name)matches.push(node.getText(parsed.sourceFile));node.forEachChild(visit);}visit(parsed.sourceFile);assert.equal(matches.length,1);sourceBindings.push({path:relative,hash:'sha256:'+hash,member:name,memberHash:'sha256:'+createHash('sha256').update(matches[0]).digest('hex')});return matches[0];}
 const guardMethod=await pinnedMember('src/core-domains/authoring/project/store.js','477630dbc04cf7caedb2c3b77b52311acc61fdb1266699760907329454fe5234','withSourceGuard');
 const guardError=await pinnedMember('src/core-domains/authoring/contracts/value.js','4c34ca2398af5e6ebf958400c8dc70c165e0fa56af28016d67ba9c546f41f8e0','authoringError');
 // The method and error factory are unchanged. Context/action scaffolding is a
 // labeled compiler fixture, not execution of the complete project store.
 source+='\n'+guardError+'\nconst error=authoringError;\n'+`export function createPublicationGuardProbe(mode){let publicationLeases=0;let trace=[];let release=null;const marker={code:'original'};const context={projectId:'project',epoch:1,clock:2};const guard={context(){if(mode==='context')throw marker;return context;},${guardMethod}};const action=mode==='invalid'?null:()=>{trace.push('action');if(mode==='throw')throw marker;if(mode==='reject')return Promise.reject(marker);if(mode==='pending')return new Promise(resolve=>{release=resolve;});if(mode==='thenable')return {then(resolve){trace.push('thenable');resolve(7);}};if(mode==='getter')return {get then(){throw marker;}};if(mode==='constructor'){let value=Promise.resolve(7);Object.defineProperty(value,'constructor',{get(){throw marker;}});return value;}return 7;};const expected=mode==='stale'?{projectId:'project',epoch:0,clock:2}:context;let value;try{value=guard.withSourceGuard(expected,action);trace.push('returned');}catch(reason){trace.push('synchronous-error');}if(value)value.then(result=>trace.push('value:'+result),reason=>trace.push(reason.code));return {read:()=>publicationLeases+':'+trace.join('|'),trigger(){if(release)release(5);}};}`;
 const library={source:{id:'test',package:'test',exactVersion:'1.0.0'},path:'../test'};
 assert.throws(()=>nativeLibraryManifest([library],[{id:'test',root:true,features:['bad feature'],dependencies:[]}]),/Invalid closed/);
 assert.throws(()=>nativeLibraryManifest([library],[{id:'test',root:true,features:[],dependencies:['missing']}]),/Invalid closed/);
 assert.throws(()=>nativeLibraryManifest([library],[{id:'test',root:true,features:[],dependencies:['test']}]),/Cyclic/);
 assert.throws(()=>nativeLibraryManifest([library],[{id:'test',root:false,features:[],dependencies:[]}]),/Unreachable/);
 const parsed=build.services.javascriptAst.parse({path:'counter.mjs',bytes:Buffer.from(source)});
 const kit=build.services.kitIr.application({parsed});const execution=build.services.executionIr.application(kit);const validation=build.services.irValidation.application(kit,execution);assert.equal(validation.ok,true,JSON.stringify(validation.errors));
 const lowered=build.services.rustLowering.application(execution);assert.ok(lowered.source.includes('fn nexus_application_fragment_'),'Large native initialization must be partitioned');assert.ok(lowered.source.includes('transport_parse(heap,environment,"{\\"payload'),'Large literal data must use native data materialization');assert.equal(lowered.semanticParity,false,'A bounded factory proof must not assert complete JavaScript support');
 const generated=await writeNativeApplication(build,state,lowered);
 await assert.rejects(build.services.rustLowering.write(state,lowered),/Materialized native library is required/);
 const required=lowered.nativeSources[0];await assert.rejects(build.services.rustLowering.write(state,{...lowered,nativeSources:[{...required,integrity:'sha256:'+'0'.repeat(64)}]},{nativeDependencies:[{record:required,path:path.join(state,'native-dependencies',required.package)}]}),/source identity mismatch/);
 const original=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));const counter=original.createCounter(3);const expected=[counter.increment(),counter.increment(2),counter.read(),counter.set(10),counter.increment(2)];assert.equal(counter.self(),counter);
 const cases=[['conditionalCaptureLoop',[]],['partitionedInitialization',[]],['constantLiteralData',[]],['hoisted',[]],['parameterVar',[11]],['defaultVarCapture',[]],['defaultVarCopy',[]],['largeNumber',[]],['smallNumber',[]],['shadowVar',[]],['capturedVar',[]],['updates',[]],['postfixNegativeZero',[]],['sequence',[]],['voidSideEffect',[]],['types',[]],['optionalSkipped',[]],['optionalThis',[]],['optionalFunction',[]],['optionalNonNull',[]],['optionalGroupedThis',[]],...['spreadArray','spreadObject','computedKeys','computedMethod','spreadPrimitives','spreadUnicode','spreadArguments','spreadSkip','spreadFrozen','computedProto','forLoop','whileLoop','doLoop','forCaptures','forVarCaptures','forUpdateCapture','forOf','forOfCaptures','forOfLive','forOfUnicode','forOfVar','forOfAssignment','finallyLoop','finallyReturn','finallyThrow','caughtIdentity','caughtFault','finallyContinue','forOfTdz','catchVar','objectPattern','patternDefaults','nestedPattern','patternParameters','restParameters','restPatternParameters','catchPattern','forOfPattern','forPattern','varPattern','parameterPatternCapture','emptyPatternNull','patternTdz','iteratorDone','iteratorLive','patternUnicode','patternRestMutation','patternComputed','patternNullDefault','switchFallthrough','switchDefaultOrder','switchCaseEffects','switchTdz','switchContinue','switchHoisting','template','shifts','bitwise','powers','powerNan','nullishEquality','propertyPresence','deleteArray','deleteObject','deleteFrozen','deleteString','logicalAssignments','logicalConst','forInBasic','forInShadow','forInGetter','forInArray','forInString','forInNull','forInCapture','forInVarCapture','forInSetter','forInDelete','forInTdz','forInPrimitivePrototype','asyncMetadata','promiseErrors','promiseMetadata','promiseConstructorError','promiseCatchGeneric','dateBasics','dateClip','dateInvalid','dateCopy','dateUtc','dateJSON','dateJSONGeneric','dateClone','dateCoercion','dateClock','dateMetadata','urlBasic','urlRelative','urlCredentials','urlUnicode','urlIpv6','urlIpv4','urlEmptyDelimiters','urlOpaque','urlSetters','urlHostSetters','urlHrefSetter','urlStatic','urlConversionOrder','urlSetterReentry','urlSurrogate','urlErrors','urlMetadata','uncapturedLoop','uncapturedDefaults','capturedBlockEscape','capturedExceptionEscape','capturedLoopTest','bufferBasic','byteArrayBasic','wordArrayBasic','byteArrayShared','wordArrayEndian','dataEndian','dataRange','viewAlignment','viewExplicitLength','byteArrayStore','byteArrayInvalidIndex','byteArrayKeys','byteArrayDescriptor','byteArrayDescriptorErrors','byteArrayFreeze','byteArraySet','byteArrayCrossSet','byteArraySetArrayLike','byteArraySetStrings','byteArraySetRange','byteArraySlices','bufferSlice','byteArrayIteration','byteArrayShadowLength','byteArrayConversionOrder','byteArrayBigIntErrors','byteArrayConstructorCopies','encoderBasic','encoderSurrogates','byteConstructorErrors','byteMetadata','byteJSON','byteClone','byteCloneCustom','forOfSetter','hashBytes','encodedSize','implicitPropertyError','implicitCallError','implicitOptionalError','implicitConstError','implicitTdzError','implicitParameterError','implicitFrozenError','implicitArrayLengthError','implicitPrototypeError','implicitConversionError','implicitCallbackError','implicitInError','implicitMathError','rawErrorString','rawHeapString','implicitRethrowIdentity','implicitFinally','referenceErrorClass','referenceErrorClone','bigintLiteral','bigintWide','bigintSigns','bigintPower','bigintShifts','bigintHugeRightShift','bigintBitwise','bigintHashLength','bigintConversion','bigintObjectConversion','bigintNumber','bigintKinds','bigintConcat','bigintCompare','bigintStringCompare','bigintWidths','bigintLargeWidth','bigintMethods','bigintMethodErrors','bigintMixedErrors','bigintRangeErrors','bigintInputErrors','bigintNewError','bigintUpdates','bigintCompound','bigintMapKeys','bigintPropertyKey','bigintClone','bigintJSON','bigintTag','bigintWidthErrors','bigintFailureIdentity','primitiveArithmeticObjects','assignMatrixSwap','assignPropertyOrder','assignPropertyDefault','assignRestProperty','assignNestedProperty','assignPropertyNull','assignPropertyKeyOnce','assignArray','assignSwap','assignDefaults','assignRest','assignNested','assignForOf','assignConst','assignEvaluation','aggregateError','aggregateErrorProperties','aggregateErrorInput','aggregateErrorSubclass','aggregateErrorInvalid','aggregateErrorOrdering','regexStringOrder','regexBasic','regexGlobal','regexSticky','regexCaptures','regexNamed','regexIndices','regexUnicode','regexLookaround','regexNew','regexFlags','regexFlagErrors','regexSource','regexToString','regexPrototype','regexNonGlobalIndex','regexCustomExec','regexCustomExecInvalid','regexSubclass','regexReplace','regexReplaceCaptures','regexReplaceNamed','regexReplaceCallback','regexReplaceNamedCallback','regexReplaceEmpty','regexReplaceState','regexReplaceAll','regexReplaceAllRejected','regexSplit','regexSplitEmpty','regexSplitLimit','regexClone','regexSearchRejected','regexFrozen','numberMethods','numberNegativeZero','numberRadixConversion','numberFixedConversion','numberInvalidRadix','numberInvalidDigits','numberReceiver','primitiveGetterReceiver','stringSlice','stringSubstring','stringCharacters','stringTrim','stringSearch','stringSearchEmpty','stringSplit','stringSplitUnicode','stringSplitUndefined','stringPadding','stringEmptyPadding','stringUpper','stringLower','stringSurrogateCase','stringReplace','stringReplaceAll','stringReplaceEmpty','stringReplaceTokens','stringReplaceCallback','stringReplaceCallbackError','stringGeneric','stringPrimitiveReceiver','stringNullReceiver','stringObjectConversion','arraySort','arraySortNumbers','arraySortStable','arraySortHoles','arraySortException','arraySortUndefined','arraySortMutation','arrayConcat','arrayConcatShallow','arraySplice','arraySpliceShrink','arraySpliceHoles','arraySpliceTail','arraySpliceNone','arrayFlat','arrayFlatDeep','arrayFlatZero','arrayFlatMap','arrayFlatMapDepth','jsonRoundtrip','jsonScalars','jsonOmitted','jsonRootUndefined','jsonOrdering','jsonSparse','jsonGetters','jsonToJSON','jsonRootToJSON','jsonToJSONOnce','jsonCircular','jsonRepeated','jsonGetterFailure','jsonParseDuplicate','jsonParseNumbers','jsonSyntax','jsonPrimitiveInput','jsonEmpty','jsonEscapes','jsonEscapeParse','jsonNewlineInput','jsonContainers','functionSourceText','arrowSourceText','methodSourceText','accessorSourceText','classSourceText','anonymousClassSourceText','declarationSourceText','nativeFunctionSourceText','boundFunctionSourceText','functionRealm','cloneObject','cloneIdentity','cloneSparse','cloneMap','cloneSet','cloneGetter','cloneFrozen','clonePrototype','cloneNoPrototype','cloneGetterMutation','cloneError','cloneFunctionFails','cloneWeakFails','cloneGetterFails','cloneScalars','cloneEmptyTransfer','mapBasic','mapKeys','mapOrder','mapIteration','mapSpread','mapIteratorLive','mapIteratorDone','mapIteratorClear','mapForEach','mapForEachContext','mapDelete','mapBrand','mapNoCall','mapFrozen','mapProperties','mapSubclass','setBasic','setOrder','setEntries','setForEach','setUnicode','setNoCall','weakMapBasic','weakMapInvalid','weakSetBasic','weakSetInvalid','arrayIterator','arrayIteratorKeys','arrayFromLive','iteratorProtocol','iteratorReadOrder','nativeError','nativeErrorTypes','nativeErrorCall','nativeErrorCause','nativeErrorCatch','nativeErrorSubclass','nativeErrorString','objectConversions','objectConversionFallback','objectConversionFailure','conversionFailureIdentity','nativeErrorMessage','nativeErrorCauseAccessor','accessorState','accessorReceiver','accessorOnlyGet','accessorOnlySet','accessorDescriptor','accessorFrozen','accessorSpread','accessorRest','accessorFailure','setterFailure','classAccessor','descriptorChange','descriptorMixed','accessorNonconfigurable','arrayInheritedAccessor','accessorInstanceFailure','classBase','classDerived','classThreeLevels','classDynamicBase','classNoCall','classPrivateName','classMethodDescriptor','classMethodConstructor','classPrototypeReadonly','classNullParent','classComputed','instanceChecks','constructOrdinary','constructReturns','constructSpreads','constructBinding','constructNestedBinding','constructArrow','constructMethod','constructArray','constructFallback','arrayFactory','arrayMap','arrayCallbackContext','arrayCallbackGrowth','arrayCallbackDeletion','arrayFilter','arraySomeEvery','arrayFindHoles','arrayReduce','arrayReduceEmpty','arrayEach','arrayPushPop','arrayShiftUnshift','arraySliceHoles','arrayIncludes','arrayLastIndex','arrayAt','arrayReverseHoles','arrayFill','arrayCopyWithin','arrayJoin','arrayToString','arrayFrom','arrayGeneric','arrayInherited','arrayCallbackFailure','arrayCallbackRequired','objectPrototype','objectKeys','objectStringKeys','objectCopy','objectStaticIdentity','objectFrozenArray','objectSetPrototype','objectPrototypeCycle','objectOwnMethods','objectSame','objectDescriptors','objectDefineCollection','objectReadonlyPrototype','objectExtensibility','objectEntriesBack','functionCalls','functionBinding','functionPrototype','objectMethodIdentity','arrayResize','namedRecursion','namedParameter','namedBodyVar','namedPrivate','namedConstant','functionMetadata','mathValues','mathZeros','mathBounds','mathReadability','numberPredicates','scalarConstructors','mathOverride','mathShadow','mathConstant','nativeEntropy','fromCharCode'].map(name=>[name,[]])];
 const formatting=[0,-0,1e21,1e20,1e-6,1e-7,NaN,Infinity,-Infinity,Number.MIN_VALUE,Number.MAX_VALUE,1000000000000000100];
 let seed=0x123456789abcdefn;for(let index=0;index<48;index++){seed=BigInt.asUintN(64,seed^(seed<<13n));seed=BigInt.asUintN(64,seed^(seed>>7n));seed=BigInt.asUintN(64,seed^(seed<<17n));const bytes=Buffer.alloc(8);bytes.writeBigUInt64LE(seed);formatting.push(bytes.readDoubleLE());}
 cases.push(...formatting.map(value=>['formatNumber',[value]]));
 for(const radix of [2,3,7,8,10,16,36])for(const value of [0,-0,1,-12345,0.1,0.25,-0.9,Date.UTC(2026,9,24),Number.MIN_VALUE,Number.MAX_VALUE])cases.push(['formatRadix',[value,radix]]);
 for(const digits of [0,1,2,20,100])for(const value of [0,-0,1.25,-1.25,1.005,2.55,NaN,Infinity,-Infinity,1e21,Number.MIN_VALUE])cases.push(['formatFixed',[value,digits]]);
 for(const value of ['', 'abc', 'Agora 😀 café', String.fromCharCode(0xd800)+'x', 'a'.repeat(1024)]){assert.equal(original.sha256Hex(value),createHash('sha256').update(value).digest('hex'));cases.push(['sha256Hex',[value]]);}
 const numericStrings=['',' ',String.fromCharCode(0xfeff)+'2'+String.fromCharCode(0xa0),'0x10','0o17','0b101','-0','+Infinity','-Infinity','NaN','inf','-0x1','1_2','0x','.5','1.','1.e+2','1e400','1e-400',String.fromCharCode(0x85)+'2','1 2','0xffffffffffffffffffffffffffffffffffff','0b'+('1'.repeat(180)), '0x'+('f'.repeat(300))];
 cases.push(...numericStrings.map(value=>['parseNumber',[value]]),['parseNumber',[null]],['parseNumber',[true]],['parseNumber',[undefined]]);
 const observations=cases.map(([name,args])=>{try{return {name,args,value:original[name](...args)};}catch(error){throw new Error('Original source observation '+name+': '+error.name+': '+error.message);}});
 const rustNumber=value=>Number.isNaN(value)?'f64::NAN':value===Infinity?'f64::INFINITY':value===-Infinity?'f64::NEG_INFINITY':(Object.is(value,-0)?'-0.0':Number.isInteger(value)&&!/[eE]/.test(String(value))?value+'.0':String(value))+'_f64';
 const rustArgument=value=>typeof value==='number'?'Value::Number('+rustNumber(value)+')':typeof value==='string'?'Value::utf16(vec!['+Array.from({length:value.length},(_,index)=>value.charCodeAt(index)+'_u16').join(',')+'])':value===null?'Value::Null':value===undefined?'Value::Undefined':typeof value==='boolean'?'Value::Bool('+value+')':(()=>{throw Error('Unsupported fixture argument');})();
 const checks=observations.map(({name,args,value},index)=>`#[inline(never)] fn observation_${index}(app:&mut NexusApplication){let function=handle(app.export(${JSON.stringify(name)}).unwrap());let actual=observed(app,${JSON.stringify(name)},function,&[${args.map(rustArgument).join(',')}]);${typeof value==='string'?`assert!(actual.strict_equal(&Value::utf16(vec![${Array.from({length:value.length},(_,index)=>value.charCodeAt(index)+'_u16').join(',')}])));`:typeof value==='boolean'?`assert!(matches!(actual,Value::Bool(${value})));`:Number.isNaN(value)?'assert!(number(actual).is_nan());':`assert_eq!(number(actual).to_bits(),(${rustNumber(value)}).to_bits());`}}`).join('');
 const checkCalls=observations.map((_,index)=>`observation_${index} as fn(&mut NexusApplication)`).join(',');
 const nfcStrings=['','a','A','z','ä','é','e\u0301','Å','A\u030a','\u212b','각','\u1100\u1161\u11a8','a\u0315\u0300','à\u0315','😀','\ue000',String.fromCharCode(0xd800),String.fromCharCode(0xdc00),'a'+String.fromCharCode(0xd800)+'\u0301'];
 const nfcPairs=nfcStrings.flatMap(left=>nfcStrings.map(right=>[left,right]));const nfcExpected=await questCollationReference(build,state,nfcPairs);
 const nfcChecks=nfcPairs.map(([left,right],index)=>`for name in ["compareNfcInputs","compareNfcOptions"]{let function=handle(nfc.export(name).unwrap());assert_eq!(number(nfc.heap.call(function,Value::Undefined,&[${rustArgument(left)},${rustArgument(right)}]).unwrap()),${nfcExpected[index][0]}.0);nfc.heap.collect(&[]).unwrap();}`).join('');
 const hypotVectors=[[],[-0],[3,4],[0.275,0.275],[0.22,0.22],[1e308,1e308],[1e-300,1e-300],[NaN,Infinity],[Infinity,NaN],[3,4,12]];
 const hypotExpected=await questMathReference(build,state,hypotVectors);
 const hypotChecks=hypotVectors.map((args,index)=>`{let function=handle(app.export("mathHypotValue").unwrap());let actual=number(app.heap.call(function,Value::Undefined,&[${args.map(rustArgument).join(',')}]).unwrap());${Number.isNaN(hypotExpected[index])?'assert!(actual.is_nan());':`assert_eq!(actual.to_bits(),(${rustNumber(hypotExpected[index])}).to_bits(),"Quest hypot reference ${index}");`}app.heap.collect(&[]).unwrap();}`).join('');
 const dateInputs=['1970-01-01T00:00:00.000Z','1969-12-31T23:59:59.999Z','2024','2024-02','2024-02-29','2024-02-30T00:00:00Z','2024-01-01T24:00:00Z','2024-01-01T24:00:00.001Z','2024-01-01T12:30Z','2024-01-01T12:30:59.123456789Z','2024-01-01T12:30:59,123Z','2024-01-01T12:30:59.1+0530','2024-01-01T12:30:59.12-05:00','2024-01-01T12:30:59','2024-01-01Z','2024-13-01','2024-00-01','2024-01-00','2024-01-32','2024-01-01T25:00Z','2024-01-01T12:60Z','2024-01-01T12:00:60Z','+010000-01-01T00:00:00Z','-000001-01-01T00:00:00Z','-000000-01-01T00:00:00Z','+275760-09-13T00:00:00.000Z','+275760-09-13T00:00:00.001Z','+275760-09-13T00:00:00.000-01:00','-271821-04-20T00:00:00.000Z','Thu, 01 Jan 1970 00:00:00 GMT','Jan 01 2001 12:00:00 PM UTC','Jan 01 2001 12:00:00 AM GMT','10/24/2026 12:34:56 EST','2024/01/02','2024.01.02','January 2, 2024','Tue Oct 24 2023 10:30:20 GMT-0400 (Eastern Daylight Time)','2024-01-01'+String.fromCharCode(0)+'ignored','2024-01-01T00:00:00+24:00','2024-01-01T00:00:00Z garbage','01 Jan 2001 25:00 PM','01 Jan 2001 (unclosed','2024-01-01'+String.fromCharCode(0x2212)+'0500','', 'not a date','1','50','49','123','2024-03-10T02:30','2024-11-03T01:30'];
 const dateVectors=dateInputs.map(value=>['dateParseValue',[value]]);for(const value of [0,-1,-0.5,1234,8640000000000000,-8640000000000000,...dateInputs])dateVectors.push(['dateIsoValue',[value]]);for(const value of [0,-1,1700000000000,...dateInputs.slice(0,9)]){dateVectors.push(['dateStringValue',[value]],['dateLocalFields',[value]]);}for(const args of [[2024,2,10,2,30],[2024,10,3,1,30],[99,0,1,0,0],[2024,-1,1,0,0]])dateVectors.push(['dateConstructLocal',args]);dateVectors.push(['dateEarlyConversions',[]]);
 const dateExpected=await questDateReference(build,state,source,dateVectors);
 const dateChecks=dateVectors.map(([name,args],index)=>{const value=dateExpected[index];return `{let function=handle(app.export(${JSON.stringify(name)}).unwrap());let actual=app.heap.call(function,Value::Undefined,&[${args.map(rustArgument).join(',')}]).unwrap();${value.kind==='string'?`assert!(actual.strict_equal(&${rustArgument(value.value)}),"date reference ${index}: ${name}: {:?}",actual);`:value.value==='NaN'?'assert!(number(actual).is_nan());':`assert_eq!(number(actual),${rustNumber(Number(value.value))},"date reference ${index}: ${name}");`}app.heap.collect(&[]).unwrap();}`;}).join('');
 const promiseModes=['order','once','reject','executor-error','callback-error','thenable','getter-error','then-data','identity','pending','self','child-self','missing-handler','missing-reject','adoption','strict-this'];const promiseExpected=[];
 for(const mode of promiseModes){const probe=original.createPromiseProbe(mode);const before=probe.read();probe.trigger();const triggered=probe.read();await new ReferencePromise(resolve=>setImmediate(resolve));promiseExpected.push({mode,before,triggered,after:probe.read()});}
 const promiseChecks=promiseExpected.map(({mode,before,triggered,after})=>`{let factory=handle(app.export("createPromiseProbe").unwrap());let probe=handle(app.heap.call(factory,Value::Undefined,&[${rustArgument(mode)}]).unwrap());let root=app.heap.root(Value::Ref(probe)).unwrap();assert!(call(&mut app,probe,"read",&[]).strict_equal(&${rustArgument(before)}),"promise before ${mode}");app.heap.collect(&[]).unwrap();call(&mut app,probe,"trigger",&[]);assert!(call(&mut app,probe,"read",&[]).strict_equal(&${rustArgument(triggered)}),"promise trigger ${mode}");app.heap.collect(&[]).unwrap();app.heap.run_jobs(1000).unwrap();assert_eq!(app.heap.pending_jobs(),0,"promise queue ${mode}");assert!(call(&mut app,probe,"read",&[]).strict_equal(&${rustArgument(after)}),"promise after ${mode}: {:?}",call(&mut app,probe,"read",&[]));app.heap.release(root).unwrap();app.heap.collect(&[]).unwrap();}`).join('');
 const asyncExpected=[];for(const [factory,modes] of [['createAsyncProbe',['plain','throw','parameter','tdz','await-value','await-reject','pending','action-throw','finally-throw','finally-return','nested-finally','branch','false-branch','paren','return-promise','multi-true','multi-false','intrinsic']],['createPublicationGuardProbe',['pending','value','throw','reject','thenable','getter','constructor','stale','invalid','context']]])for(const mode of modes){const probe=original[factory](mode);const before=probe.read();probe.trigger();const triggered=probe.read();await new ReferencePromise(resolve=>setImmediate(resolve));asyncExpected.push({factory,mode,before,triggered,after:probe.read()});}
 const asyncChecks=asyncExpected.map(({factory,mode,before,triggered,after})=>`{let factory=handle(app.export(${JSON.stringify(factory)}).unwrap());let probe=handle(app.heap.call(factory,Value::Undefined,&[${rustArgument(mode)}]).unwrap());let root=app.heap.root(Value::Ref(probe)).unwrap();assert!(call(&mut app,probe,"read",&[]).strict_equal(&${rustArgument(before)}),"async before ${factory} ${mode}: {:?}",call(&mut app,probe,"read",&[]));app.heap.collect(&[]).unwrap();call(&mut app,probe,"trigger",&[]);assert!(call(&mut app,probe,"read",&[]).strict_equal(&${rustArgument(triggered)}),"async trigger ${factory} ${mode}");app.heap.collect(&[]).unwrap();app.heap.run_jobs(1000).unwrap();assert_eq!(app.heap.pending_jobs(),0);assert!(call(&mut app,probe,"read",&[]).strict_equal(&${rustArgument(after)}),"async after ${factory} ${mode}: {:?}",call(&mut app,probe,"read",&[]));app.heap.release(root).unwrap();app.heap.collect(&[]).unwrap();}`).join('');
 const transportInputs=['null','true','123','-0','"hello 😀"','"\\ud800"','{"__proto__":{"polluted":true},"nested":[1,null,"x"]}','{"text":"globalThis.compromised=true;throw 7;//"}'];
 const transportChecks=transportInputs.map(input=>{const expected=JSON.stringify(original.transportEcho(JSON.parse(input)));return `assert_eq!(app.call_json("transportEcho",${JSON.stringify(input)}).unwrap(),${JSON.stringify(expected)});app.heap.collect(&[]).unwrap();`;}).join('');
 const main=String.raw`use nexus_generated_runtime::{NexusApplication,nexus_values::*};
CHECK_FUNCTIONS
fn number(value:Value)->f64{match value{Value::Number(value)=>value,_=>panic!("number expected")}}
fn handle(value:Value)->Handle{match value{Value::Ref(value)=>value,_=>panic!("reference expected")}}
fn observed(app:&mut NexusApplication,name:&str,function:Handle,args:&[Value])->Value{match app.heap.call(function,Value::Undefined,args){Ok(value)=>value,Err(error)=>{let mut fields=Vec::new();if let Value::Ref(handle)=&error{for key in ["name","message"]{let value=app.heap.get_property(*handle,&Key::text(key),error.clone());fields.push(match value{Ok(Value::String(units))=>String::from_utf16_lossy(&units),value=>format!("{:?}",value)});}}panic!("source observation {}: {} ({:?})",name,fields.join(": "),error)}}}
fn call(app:&mut NexusApplication,object:Handle,name:&str,args:&[Value])->Value{let function=handle(app.heap.property(object,&Key::text(name)).unwrap());app.heap.call(function,Value::Ref(object),args).unwrap()}
fn main(){let mut app=NexusApplication::new(Limits::default()).unwrap();for check in [CHECK_CALLS]{check(&mut app);app.heap.collect(&[]).unwrap();}let mut heap=Heap::new(Limits::default()).unwrap();heap.bind_string_host(std::rc::Rc::new(nexus_generated_runtime::NfcCodepointStringHost));let mut nfc=NexusApplication::from_heap(heap).unwrap();NFC_CHECKS HYPOT_CHECKS DATE_CHECKS PROMISE_CHECKS ASYNC_CHECKS TRANSPORT_CHECKS let error=app.call_json("transportEcho","{").unwrap_err();assert!(app.error_text(&error).starts_with("SyntaxError:"));let error=app.call_json("transportThrow","null").unwrap_err();assert_eq!(app.error_text(&error),"TypeError: transport-error");assert!(app.call_json("missing;throw 7","null").is_err());assert_eq!(app.call_json("transportSwapJSON","null").unwrap(),"{\"ok\":true}");assert_eq!(app.call_json("transportEcho","true").unwrap(),"{\"value\":true,\"tag\":\"native\"}");app.call_json("transportRestoreJSON","null").unwrap();assert_eq!(app.call_json("transportAsync","null").unwrap(),"{\"counter\":0}");assert!(app.heap.pending_jobs()>0);app.heap.collect(&[]).unwrap();app.heap.run_jobs(1000).unwrap();assert_eq!(app.call_json("transportRead","null").unwrap(),"{\"counter\":1}");app.heap.collect(&[]).unwrap();let encoding=handle(app.export("encodedInputSize").unwrap());assert_eq!(number(app.heap.call(encoding,Value::Undefined,&[Value::string(&"x".repeat(5*1024*1024))]).unwrap()),(5*1024*1024)as f64);app.heap.collect(&[]).unwrap();let bounded=handle(app.export("uncapturedLoop").unwrap());let before=app.heap.live_nodes();assert_eq!(number(app.heap.call(bounded,Value::Undefined,&[]).unwrap()),49995000.0);assert!(app.heap.live_nodes()<=before+4);let digest=handle(app.export("sha256Hex").unwrap());let actual=app.heap.call(digest,Value::Undefined,&[Value::string(&"x".repeat(1024*1024))]).unwrap();assert!(actual.strict_equal(&Value::string("8f990ba0b577b51cf009ea049368c16bbda1b21e1b93be07a824758bb253c39b")));app.heap.collect(&[]).unwrap(); for name in ["tdz","optionalGrouping","optionalMissingCall","optionalGroupedBoundary","optionalConditionalReference","optionalNonCallable","spreadInvalid"]{let tdz=handle(app.export(name).unwrap());assert!(app.heap.call(tdz,Value::Undefined,&[]).is_err());}let failures=handle(app.export("readFailures").unwrap());assert_eq!(number(app.heap.call(failures,Value::Undefined,&[]).unwrap()),1.0);let weak_factory=handle(app.export("weakSetFactory").unwrap());let pair=handle(app.heap.call(weak_factory,Value::Undefined,&[]).unwrap());let pair_root=app.heap.root(Value::Ref(pair)).unwrap();let weak=handle(app.heap.get_property(pair,&Key::text("weak"),Value::Ref(pair)).unwrap());let weak_root=app.heap.root(Value::Ref(weak)).unwrap();app.heap.collect(&[]).unwrap();assert!(matches!(app.heap.node(weak).unwrap(),Node::WeakSet{entries,..}if entries.len()==1));app.heap.release(pair_root).unwrap();app.heap.collect(&[]).unwrap();assert!(matches!(app.heap.node(weak).unwrap(),Node::WeakSet{entries,..}if entries.is_empty()));app.heap.release(weak_root).unwrap();let getter_factory=handle(app.export("getterFactory").unwrap());let getter=handle(app.heap.call(getter_factory,Value::Undefined,&[]).unwrap());let getter_root=app.heap.root(Value::Ref(getter)).unwrap();app.heap.collect(&[]).unwrap();assert_eq!(number(app.heap.get_property(getter,&Key::text("value"),Value::Ref(getter)).unwrap()),3.0);app.heap.put_property(getter,Key::text("value"),Value::Number(9.0),Value::Ref(getter)).unwrap();assert_eq!(number(app.heap.get_property(getter,&Key::text("value"),Value::Ref(getter)).unwrap()),9.0);app.heap.release(getter_root).unwrap();let factory=handle(app.export("createCounter").unwrap());let object=handle(app.heap.call(factory,Value::Undefined,&[Value::Number(3.0)]).unwrap());let root=app.heap.root(Value::Ref(object)).unwrap();let mut values=Vec::new();values.push(number(call(&mut app,object,"increment",&[])));values.push(number(call(&mut app,object,"increment",&[Value::Number(2.0)])));app.heap.collect(&[]).unwrap();values.push(number(call(&mut app,object,"read",&[])));values.push(number(call(&mut app,object,"set",&[Value::Number(10.0)])));values.push(number(call(&mut app,object,"increment",&[Value::Number(2.0)])));assert_eq!(values,EXPECTED);assert!(call(&mut app,object,"self",&[]).strict_equal(&Value::Ref(object)));assert_eq!(app.heap.set_property(object,Key::text("extra"),Value::Number(1.0)).unwrap_err(),HeapError::ImmutableBinding);let before=app.heap.live_nodes();app.heap.release(root).unwrap();app.heap.collect(&[]).unwrap();assert!(app.heap.live_nodes()<before);assert!(app.heap.node(object).is_err());println!("source-compiled factory: state, returned callbacks, defaults, method this, frozen objects and lifecycle passed");}
`.replace('TRANSPORT_CHECKS',transportChecks).replace('ASYNC_CHECKS',asyncChecks).replace('PROMISE_CHECKS',promiseChecks).replace('DATE_CHECKS',dateChecks).replace('HYPOT_CHECKS',hypotChecks).replace('NFC_CHECKS',nfcChecks).replace('CHECK_FUNCTIONS',checks).replace('CHECK_CALLS',checkCalls).replace('EXPECTED','vec!['+expected.map(value=>value+'.0').join(',')+']');
 await writeFile(path.join(generated,'src/main.rs'),main);const compilation=await build.services.processExecution.run('cargo',['build','--quiet','--release','--offline','--locked','--manifest-path',path.join(generated,'Cargo.toml'),'--target-dir',path.join(state,'target')],{cwd:generated,timeoutMs:120000});const result=compilation.ok?await build.services.processExecution.run(path.join(state,'target/release/nexus_generated_runtime'),[],{cwd:generated,timeoutMs:120000}):compilation;await mkdir(path.resolve(process.env.NEXUSENGINE_HOME??'build/validation','native-application-frontend'),{recursive:true});await writeFile(path.resolve(process.env.NEXUSENGINE_HOME??'build/validation','native-application-frontend/compilation.json'),JSON.stringify(compilation,null,2)+'\n');await mkdir(path.resolve(process.env.NEXUSENGINE_HOME??'build/validation','native-application-frontend'),{recursive:true});await writeFile(path.resolve(process.env.NEXUSENGINE_HOME??'build/validation','native-application-frontend/compile.log'),String(result.stdout??'')+String(result.stderr??''));await writeFile(path.resolve(process.env.NEXUSENGINE_HOME??'build/validation','native-application-frontend/process.json'),JSON.stringify({ok:result.ok,exitCode:result.exitCode,error:result.error,stage:state,sourceAstHash:parsed.record.astHash,executionIrHash:execution.contentHash},null,2)+'\n');if(!result.ok&&String(result.stderr).includes('cannot update the lock file')){
  const diagnostic=path.join(state,'lock-diagnostic');await mkdir(path.join(diagnostic,'src'),{recursive:true});await writeFile(path.join(diagnostic,'Cargo.toml'),await readFile(path.join(generated,'Cargo.toml')));await writeFile(path.join(diagnostic,'src/lib.rs'),'// Lock diagnosis only; no compilation.\n');
  const diagnosis=await build.services.processExecution.run('cargo',['generate-lockfile','--offline','--manifest-path',path.join(diagnostic,'Cargo.toml')],{cwd:diagnostic,timeoutMs:30000});await writeFile(path.resolve(process.env.NEXUSENGINE_HOME??'build/validation','native-application-frontend/lock-diagnostic.json'),JSON.stringify({...diagnosis,expected:await readFile(path.join(generated,'Cargo.lock'),'utf8'),resolved:await readFile(path.join(diagnostic,'Cargo.lock'),'utf8').catch(()=>null)},null,2)+'\n');
 }
 assert.equal(result.ok,true,JSON.stringify({exitCode:result.exitCode,error:result.error})+'\n'+(result.stderr??''));console.log(result.stdout);
 for(const invalid of ['export function bad(){ {let value; {var value;}} }','export function bad(){let value;var value;}','export function bad(value=2){let value;}','export function bad(){for(let value=0;value<1;value++){var value;}}','export function bad(){while(true){let fn=()=>{break;};break;}}']){const rejected=build.services.kitIr.application({parsed:build.services.javascriptAst.parse({path:'invalid.mjs',bytes:Buffer.from(invalid)})});assert.equal(build.services.irValidation.application(rejected,build.services.executionIr.application(rejected)).ok,false,'Lexical/var conflicts must not compile');}
 for(const invalid of ['export async function bad(){while(true){return await 1;}}','export async function bad(){try{return await 1;}catch(error){return 2;}}','export async function bad(){try{return 1;}finally{return await 2;}}','export function bad(){return await 1;}','export async function* bad(){return await 1;}']){const rejected=build.services.kitIr.application({parsed:build.services.javascriptAst.parse({path:'unsupported-async.mjs',bytes:Buffer.from(invalid)})});assert.equal(build.services.irValidation.application(rejected,build.services.executionIr.application(rejected)).ok,false,'Unimplemented async shapes must not be admitted');}
 const unsupported=build.services.kitIr.application({parsed:build.services.javascriptAst.parse({path:'unsupported.mjs',bytes:Buffer.from('export async function create(){let value=await Promise.resolve(1);return value;}')})});assert.equal(build.services.irValidation.application(unsupported,build.services.executionIr.application(unsupported)).ok,false);console.log(JSON.stringify({sourceAstHash:parsed.record.astHash,executionIrHash:execution.contentHash,expected,promiseExpected,asyncExpected,sourceBindings,observations:observations.map(item=>({...item,resultType:typeof item.value,resultNumber:typeof item.value==='number'?String(item.value):null,argumentBits:item.args.map(value=>{if(typeof value!=='number')return null;const bytes=Buffer.alloc(8);bytes.writeDoubleLE(value);return bytes.toString('hex');})})),status:'PASS',scope:'bounded source-compiled factory; complete application/stdlib not yet proven'}));
passed=true;
}finally{await build.shutdown();if(passed)await rm(path.join(state,'target'),{recursive:true,force:true});}
