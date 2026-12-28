import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runValidation } from '../scripts/validate-local.mjs';
import { installedSteps, selectSteps } from '../scripts/local-validation-plan.mjs';
import { validateExternalKits } from '../scripts/validate-external-kits.mjs';
import { prepareOffline } from '../scripts/prepare-offline-validation.mjs';
import { checkInventory } from '../scripts/check-release-inventory.mjs';
const step=(id,code)=>({id,tool:'node',args:['-e',code],suite:'fixture'});
function fixture(t){const parent=mkdtempSync(join(tmpdir(),'nexus-local-validation-test-'));t.after(()=>rmSync(parent,{recursive:true,force:true}));const root=join(parent,'repo');mkdirSync(root);const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();git('init','-q');git('config','user.name','Fixture');git('config','user.email','fixture@example.invalid');writeFileSync(join(root,'package.json'),'{}\n');writeFileSync(join(root,'package-lock.json'),'{}\n');git('add','.');git('commit','-qm','baseline');let n=0;return{parent,root,git,run:(steps,opts={})=>runValidation({root,steps,reportDir:join(parent,'evidence-'+(++n)),...opts})};}
test('real successful process: exact Git identity, log hash, receipt and unchanged source',t=>{const f=fixture(t);const {report,out}=f.run([step('success','console.log("actual execution")')]);assert.equal(report.verdict,'passed');assert.equal(report.source.commit,f.git('rev-parse','HEAD'));assert.equal(report.source.tree,f.git('rev-parse','HEAD^{tree}'));assert.equal(report.sourceUnchanged,true);assert.match(report.checks[0].logSha256,/^[0-9a-f]{64}$/);assert.match(readFileSync(join(out,report.checks[0].log),'utf8'),/actual execution/);assert.deepEqual(JSON.parse(readFileSync(join(out,'validation.json'))),report);});
test('nonzero exit is failure; independent subsequent checks still run',t=>{const f=fixture(t);const {report}=f.run([step('fail','process.exit(7)'),step('ok','')]);assert.equal(report.verdict,'failed');assert.deepEqual(report.checks.map(x=>x.status),['failed','passed']);assert.equal(report.checks[0].exitCode,7);});
test('required blocked gate and missing script never pass',t=>{const f=fixture(t);const {report}=f.run([{id:'missing',tool:'node',args:['missing.mjs']},{id:'native',blocked:'native hardware required'}]);assert.equal(report.verdict,'blocked');assert.deepEqual(report.checks.map(x=>x.status),['blocked','blocked']);});
test('dirty, staged and untracked state are rejected before execution',t=>{const f=fixture(t);writeFileSync(join(f.root,'untracked'),'x');assert.equal(f.run([step('must-not-run','process.exit(99)')]).report.checks.length,0);rmSync(join(f.root,'untracked'));writeFileSync(join(f.root,'package.json'),'changed');f.git('add','package.json');const {report}=f.run([step('must-not-run','process.exit(99)')]);assert.equal(report.verdict,'blocked');assert.match(report.error,/dirty/);});
test('generator drift changes passing commands into failure',t=>{const f=fixture(t);const {report}=f.run([step('drift','require("node:fs").writeFileSync("package.json","changed")')]);assert.equal(report.checks[0].status,'passed');assert.equal(report.sourceUnchanged,false);assert.equal(report.verdict,'failed');});
test('assume-unchanged and skip-worktree cannot masquerade as clean complete source',t=>{const f=fixture(t);f.git('update-index','--assume-unchanged','package.json');assert.match(f.run([]).report.error,/assume-unchanged/);f.git('update-index','--no-assume-unchanged','package.json');f.git('update-index','--skip-worktree','package.json');assert.match(f.run([]).report.error,/Skip-worktree/);});
test('security requires explicit validated baseline and rejects option-shaped input',t=>{const f=fixture(t);let r=f.run([{...step('security',''),security:true}]);assert.equal(r.report.verdict,'blocked');assert.match(r.report.checks[0].reason,/--base/);r=f.run([], {baseRef:'--all'});assert.match(r.report.error,/full commit SHA/);r=f.run([step('ok','')],{baseRef:f.git('rev-parse','HEAD')});assert.equal(r.report.base,r.report.source.commit);assert.equal(r.report.verdict,'passed');});
test('release requires locked install and a valid base',t=>{const f=fixture(t);const {report}=f.run([],{group:'release'});assert.equal(report.verdict,'blocked');assert.match(report.error,/--install and --base/);});
test('timeout is failure, not a passing or skipped process',t=>{const f=fixture(t);const {report}=f.run([step('timeout','setInterval(()=>{},1000)')],{timeoutMs:100});assert.equal(report.verdict,'failed');assert.equal(report.checks[0].reason,'ETIMEDOUT');});
test('evidence cannot be written inside checkout',t=>{const f=fixture(t);assert.throws(()=>runValidation({root:f.root,steps:[],reportDir:join(f.root,'evidence')}),/outside/);assert.equal(existsSync(join(f.root,'evidence')),false);});
test('locked Core setup isolates browser dependencies and runs the browser checks from the same copy',()=>{
  const steps=selectSteps('core');
  const plan=installedSteps(steps);
  assert.deepEqual(plan.filter(step=>step.isolated).map(step=>step.id),
    ['camel-install','camel-browsers','camel-webkit','camel-firefox']);
  assert.ok(steps.every(step=>!step.isolated));
});
test('group selection is explicit, includes existing protected checks, deduplicates IDs and fails closed on unfinished gates',()=>{const all=selectSteps('release');assert.equal(new Set(all.map(x=>x.id)).size,all.length);for(const id of ['full-smoke','historical-release-regression','authoring-harnesses','gpu-unified-frame','object-shape-skinned-qualification','camel-node','camel-webkit','camel-firefox','qualification-review','publish-safety','all-required-actions'])assert.ok(all.some(x=>x.id===id),id);for(const id of ['provider-acceptance','open-above-acceptance','performance-acceptance','native-and-cross-host-proof'])assert.ok(all.some(x=>x.id===id&&x.evidence&&x.tool==="node"&&!x.blocked),id);assert.throws(()=>selectSteps('not-a-group'),/Unknown/);});
test('release verifies packages collected on different hosts and reuses the object shape checks',()=>{
  const release=selectSteps('release');
  assert.ok(release.find(step=>step.id==='native-and-cross-host-proof').args.at(-1).split(',').includes('local-checks'));
  for(const target of ['android-xr','pcvr']){
    const [build]=selectSteps(target);
    assert.equal(build.id,target+'-native-package');
    assert.equal(build.nativeTarget,target);
    assert.ok(!release.some(step=>step.id===build.id));
  }
  assert.deepEqual(selectSteps('pcvr')[0].platforms,['win32']);
  const shapes=selectSteps('object-shape');
  assert.equal(shapes.length,3);
  for(const step of shapes) assert.deepEqual(release.find(s=>s.id===step.id).args,step.args);
});
function syntheticInventory(){const root={id:'root',level:'mission',status:'in_progress',parentId:null,dependencies:[]};const m=[root,...Array.from({length:6},(_,i)=>({id:`domain${i}`,level:'domain',parentId:'root',status:'pending',dependencies:[]})),...Array.from({length:67},(_,i)=>({id:`p${i}`,level:'atomic-action',parentId:`domain${i%6}`,status:'pending',dependencies:i?[`p${i-1}`]:[]}))];const d=[{...root},...Array.from({length:74},(_,i)=>({id:`g${i}`,level:'capability',parentId:'root',dependencies:[],status:'pending'}))];for(let i=0;i<461;i++)for(const gate of ['C','I','L','P','G','D','R'])d.push({id:`k${i}-${gate}`,parentId:`g${i%74}`,level:'atomic-action',parentGroup:'synthetic',kit:`k${i}`,checklistCode:gate,status:'pending',dependencies:[]});for(let i=0;i<41;i++)d.push({id:`extra${i}`,parentId:'root',level:'atomic-action',status:'pending',dependencies:[]});return[m,d];}
test('inventory checker counts full synthetic inventory and rejects cycles, missing IDs, missing gates and false completion',()=>{const [m,d]=syntheticInventory();const r=checkInventory(m,d);assert.equal(r.masterRecords,74);assert.equal(r.detailRecords,3343);assert.equal(r.actions.pending,3268);assert.equal(r.kitRows,461);assert.deepEqual(r.dependencyReady,['p0']);assert.throws(()=>checkInventory(m,d,{requireComplete:true}),/not complete/);m[7].dependencies=['p1'];assert.throws(()=>checkInventory(m,d),/Cycle/);m[7].dependencies=['missing'];assert.throws(()=>checkInventory(m,d),/Missing/);m[7].dependencies=[];d[75].checklistCode='I';assert.throws(()=>checkInventory(m,d),/gate identity/);});

test('offline source archive and bundle bind three exact source commits, reject mismatched SHA',async t=>{const f=fixture(t),k=fixture(t),e=fixture(t);const r=x=>({root:x.root,sha:x.git('rev-parse','HEAD')});const report=await prepareOffline({engine:r(f),kits:r(k),editor:r(e),output:join(f.parent,'offline')});assert.equal(report.result,'passed');assert.equal(report.scope,'source-recovery-only');assert.equal(Object.keys(report.artifacts).length,7);assert.ok(existsSync(join(f.parent,'offline','NexusEngine.bundle')));assert.equal(report.source.NexusEngine,f.git('rev-parse','HEAD'));await assert.rejects(prepareOffline({engine:{...r(f),sha:'0'.repeat(40)},kits:r(k),editor:r(e),output:join(f.parent,'bad')}));});

test('external Kits proof installs the exact packed candidate in a disposable checkout (synthetic packages only)',t=>{const f=fixture(t),k=fixture(t);const oldOffline=process.env.npm_config_offline;process.env.npm_config_offline='true';t.after(()=>{if(oldOffline===undefined)delete process.env.npm_config_offline;else process.env.npm_config_offline=oldOffline;});writeFileSync(join(f.root,'package.json'),JSON.stringify({name:'nexusengine',version:'0.0.4',type:'module',exports:'./index.js'}));writeFileSync(join(f.root,'index.js'),'export const marker = "exact-fixture-candidate";');f.git('add','.');f.git('commit','-qm','fixture package');writeFileSync(join(k.root,'package.json'),JSON.stringify({name:'fixture-kits',version:'1.0.0',type:'module',devDependencies:{nexusengine:'file:../unused.tgz'},scripts:{'test:gpu':'node proof.mjs'}}));writeFileSync(join(k.root,'proof.mjs'),"import assert from 'node:assert/strict';import {marker} from 'nexusengine';assert.equal(marker,'exact-fixture-candidate');");writeFileSync(join(k.root,'package-lock.json'),JSON.stringify({name:'fixture-kits',version:'1.0.0',lockfileVersion:3,requires:true,packages:{'':{name:'fixture-kits',version:'1.0.0',devDependencies:{nexusengine:'file:../unused.tgz'}}}}));k.git('add','.');k.git('commit','-qm','fixture provider');const report=validateExternalKits({engineRoot:f.root,kitsRoot:k.root,kitsSha:k.git('rev-parse','HEAD'),output:f.parent});assert.equal(report.result,'passed');assert.equal(report.engineSha,f.git('rev-parse','HEAD'));assert.equal(report.kitsSha,k.git('rev-parse','HEAD'));assert.equal(k.git('status','--porcelain'),'');assert.equal(f.git('status','--porcelain'),'');});

test('provider validation invokes the dedicated physics suite and retains the full acceptance gate', () => {
  const steps = selectSteps('providers');
  const runtime = steps.find(step => step.id === 'external-physics-runtime');
  assert.equal(runtime.externalKits, true);
  assert.equal(runtime.providerSuite, 'physics');
  const gate=steps.find(step=>step.id==="provider-acceptance");
  assert.ok(gate.evidence && !gate.blocked);
  assert.ok(gate.args.includes("actual-physics-providers,actual-render-providers"));
  assert.throws(() => validateExternalKits({suite:'unknown'}), /Unsupported external provider suite/);
});
