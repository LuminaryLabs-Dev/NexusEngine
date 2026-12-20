// Compose creative harnesses as ordered steps in the existing Agent Loop.
// Child loops own local corrections; the parent owns final verification.
import { runAgentLoop } from '../../../src/core-domains/agent/loop/runner.js';
import { createDecisionRouter } from '../../../src/core-domains/harness/routing/index.js';
import { createCreativeAuthoringRunner, AUTHORING_HARNESS_APIS } from '../production/authoring-harnesses/index.mjs';
import { operationRequestHash } from '../../../src/foundation/idempotency-ledger.js';
import { authoringSource, sameSource } from '../../../src/core-domains/authoring/contracts/creative-harness.js';

const ordered=Object.freeze(['design','art','interaction','craft']);
const text=x=>typeof x==='string'&&x.length>0;
export function createAuthoringStepProgram({disciplines=ordered,targetRef}={}) {
  if(!text(targetRef)||!Array.isArray(disciplines)||!disciplines.length||new Set(disciplines).size!==disciplines.length||disciplines.some(x=>!ordered.includes(x)))throw new TypeError('Invalid ordered Authoring discipline set');
  return [...disciplines.map(id=>({id,kind:'effect',operation:'production.'+id,version:1,input:{targetRef}})),{id:'accept',kind:'verify',operation:'authoring.accept',version:1,input:{targetRef}}];
}
export function createAuthoringProgramRunner({host,authorize,planner={},reviewer={},reviser={},repair=null}={}) {
  if(!host?.engine?.n?.authoringProject||typeof host.call!=='function'||typeof host.readReceipt!=='function'||typeof authorize!=='function')throw new TypeError('Authorized Authoring production host required');
  const project=host.engine.n.authoringProject;
  const router=createDecisionRouter({discover:()=>ordered.filter(k=>host.engine.n[AUTHORING_HARNESS_APIS[k]]).map(k=>({id:'production.'+k,domainPath:'n:authoring:'+k})),authorize});
  async function run({targetRef,goalRef,disciplines=ordered,plans={},criteria={},reviewPolicies={},allowedCapabilities={},inspect={},budgets={},inputRefs=[],loopId,agentId='authoring-program',checkpoint=null,resume=null,resolvePending=null,childCheckpoint=null,childResume=null,childResolvePending=null,limits={},signal}={}) {
    if(!text(goalRef)||!text(loopId)||!Array.isArray(inputRefs))throw new TypeError('Goal, loop identity and input artifact references required');
    const steps=createAuthoringStepProgram({targetRef,disciplines});
    const maxRepairs=limits.maxRepairs??0;
    if(resume?.program?.memory?.value && maxRepairs!==(resume.program.memory.value.maxRepairs??0))
      throw new Error('Cannot change repair allowance during resume');
    if(!Number.isSafeInteger(maxRepairs)||maxRepairs<0||maxRepairs>64||maxRepairs&&typeof repair!=='function')
      throw new TypeError('Bounded repairs require an explicit repair planner');
    const result=await runAgentLoop({
      loopId,agentId,goalRef,steps,checkpoint,resume,resolvePending,limits:{maxSteps:Math.min(steps.length,limits.maxSteps??steps.length),maxModelCalls:limits.maxModelCalls??0,maxTokens:limits.maxTokens??0,maxWallTimeMs:limits.maxWallTimeMs??1800000,maxDepth:limits.maxDepth??4},
      memory:resume?undefined:{outcomes:{},inputRefs,maxRepairs},signal,
      observe:async()=>({}),
      execute:async({decision,memory,idempotencyKey,signal,state,accountUsage})=>{
        const kind=decision.capabilityId.slice('production.'.length);
        const deadline=Date.now()+state.budgets.maxWallTimeMs-state.progress.wallTimeMs;
        const reserve=async usage=>{
          signal?.throwIfAborted();
          if(Date.now()>=deadline)throw new Error('Authoring program deadline exhausted');
          await accountUsage(usage);
        };
        const outcomes={...memory.outcomes};
        const refs=new Map(memory.inputRefs.map(ref=>[ref.id,ref]));
        for(const value of Object.values(outcomes))for(const ref of value.outputRefs)refs.set(ref.id,ref);

        async function invoke(owner,key,operations,correction=false){
          signal?.throwIfAborted();
          const capabilityId='production.'+owner;
          const route=router.resolve({decisionId:key,loopId,action:'invoke_capability',capabilityId,args:decision.args});
          if(!route.ok||route.route?.capabilityId!==capabilityId||!disciplines.includes(owner))throw new Error('Unauthorized Authoring harness step');
          const current=project.context(),inputs=[...refs.values()];
          for(const ref of inputs){
            const doc=project.getDocument(ref.id);
            if(doc.revision!==ref.revision||doc.hash!==ref.hash)throw new Error('Previous step output is stale');
          }
          const request={requestId:key,goalRef,projectRef:current.projectId,targetRef,harnessId:owner,
            sourceRevision:authoringSource(current),inputRefs:inputs,acceptanceCriteria:criteria[owner]??[],
            allowedCapabilities:allowedCapabilities[owner]??[],resourceBudgets:budgets[owner]??{},reviewPolicy:reviewPolicies[owner]??{}};
          const runner=createCreativeAuthoringRunner({host,authorize,planner:correction?null:planner[owner],
            reviewer:reviewer[owner],reviser:reviser[owner]});
          const remaining=deadline-Date.now();
          if(remaining<=0)throw new Error('Authoring program deadline exhausted');
          const child=await runner.run({discipline:owner,request,operations,inspect:inspect[owner]??null,
            checkpoint:childCheckpoint?.[owner]??null,resume:correction?null:childResume?.[owner]??null,
            resolvePending:childResolvePending?.[owner]??null,parentUsage:reserve,
            limits:{...limits,maxWallTimeMs:remaining},signal});
          // A prior successful receipt cannot resolve an interrupted child effect.
          if(child.unresolved)throw new Error('Reconcile pending Authoring child: '+key);
          if(child.ok){
            const {status,sourceRevision,receiptRef,outputRefs,review}=child;
            outcomes[owner]={status,sourceRevision,receiptRef,outputRefs,review};
            for(const ref of outputRefs)refs.set(ref.id,ref);
          }
          return child;
        }

        let child=await invoke(kind,idempotencyKey,plans[kind]??[]);
        // Only a completed Craft inspection with actionable findings may route a correction.
        // Each correction gets fresh identities, authorization and independent review.
        const repairs=[];
        while(kind==='craft'&&child.discipline==='craft'&&child.reason==='needs_revision'&&
              child.status==='blocked'&&!child.unresolved&&child.receiptRef&&repairs.length<maxRepairs){
          signal?.throwIfAborted();
          if(Date.now()>=deadline||!sameSource(child.sourceRevision,project.context()))break;
          const proposal=await repair({goalRef,targetRef,review:structuredClone(child.review),
            previous:structuredClone(repairs),accountUsage:reserve,signal});
          if(!proposal||!sameSource(child.sourceRevision,project.context()))break;
          const {discipline,operations}=proposal;
          if(!text(discipline)||discipline==='craft'||!Object.hasOwn(outcomes,discipline)||!Array.isArray(operations)||!operations.length)break;
          const fingerprint=operationRequestHash([child.review.result.reviewFindings,discipline,operations]);
          if(repairs.some(x=>x.fingerprint===fingerprint))break;
          const key=idempotencyKey+':repair:'+(repairs.length+1);
          const finding=child.review.result;
          child=await invoke(discipline,key,operations,true);
          repairs.push({fingerprint,discipline,finding,receiptRef:child.receiptRef});
          if(!child.ok)break;
          child=await invoke('craft',key+':review',[],true);
        }
        if(!child.ok)return {ok:false,receiptRef:child.receiptRef,review:child.review,status:child.status,
          discipline:child.discipline,reason:child.reason??null,sourceRevision:child.sourceRevision,outputRefs:child.outputRefs,repairs};
        return {ok:true,receiptRef:child.receiptRef,memoryPatch:{set:{outcomes,...(repairs.length?{repairs}:{})}}};
      },
      verify:async({memory,signal})=>{
        if(disciplines.some(id=>memory.outcomes?.[id]?.status!=='accepted'))return {ok:false,receiptRef:null};
        const last=memory.outcomes[disciplines[disciplines.length-1]],source=project.context();
        if(!last||last.sourceRevision.epoch!==source.epoch||last.sourceRevision.clock!==source.clock)return {ok:false,receiptRef:null};
        for(const ref of last.outputRefs??[]){const doc=project.getDocument(ref.id);if(doc.hash!==ref.hash||doc.revision!==ref.revision)return {ok:false,receiptRef:null};}
        const r=await host.call('production.validate',{}, {signal}),p=r?.requestId&&host.readReceipt(r.requestId);
        if(r?.ok!==true||!p||p.ok!==true||p.action!==r.action||r.result?.valid===false||r.result?.errors)return {ok:false,receiptRef:r?.requestId??null};
        return {ok:true,receiptRef:r.requestId};
      }
    });
    const failed=result.steps.at(-1);
    return {usage:result.state.progress,repairs:result.memory.repairs??[],failure:failed?.status==='failed'?failed.output:null,
      status:result.state.status,ok:result.state.status==='completed',outcomes:result.memory.outcomes??{},checkpoint:result.checkpoint,steps:result.steps,unresolved:result.unresolved??null};
  }
  return Object.freeze({run});
}
