import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inspectInventory,evaluateEvidence,responsibilityInventory } from '../scripts/qualification-inventory.mjs';

import { changedTestFiles, reviewServiceEvidence, reviewReleaseGate, reviewVisualComparison } from '../scripts/release-evidence.mjs';
import { createHash } from 'node:crypto';
import { execFileSync } from "node:child_process";
import { readFileSync, mkdirSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

function runTests() {
function fixture(){
  const make=(id,parentId,level,extra={})=>({id,parentId,level,domain:'test',outcome:id,acceptance:'prove '+id,status:'pending',dependencies:[],...extra});
  const codes=['C','I','L','P','G','D','R'];
  const detail=[make('mission',null,'mission'),make('domain','mission','domain'),make('group','domain','capability'),...codes.map(c=>make('kit-'+c,'group','atomic-action',{kit:'kit',parentGroup:'group',checklistCode:c}))];
  const master=[make('mm',null,'mission',{owner:'owner',detailedRollupNodeIds:['mission'],rollupPackageIds:['md'],detailedProjection:{total:0,completed:0,in_progress:0,pending:1,blocked:0}}),make('md','mm','domain',{owner:'owner',detailedRollupNodeIds:['domain'],rollupPackageIds:['mp'],detailedProjection:{total:0,completed:0,in_progress:0,pending:1,blocked:0}}),make('mp','md','atomic-action',{owner:'owner',sourceGroup:'group',detailedRollupNodeIds:['group'],detailedNodeIds:codes.map(c=>'kit-'+c),detailedProjection:{total:7,completed:0,in_progress:0,pending:7,blocked:0}})];
  return {master,detail,expected:{master:3,detail:10,packages:1,kits:1,actions:7,additional:0}};
}
function inspect(f,mutate=()=>{}){const b=structuredClone(f);mutate(f);return inspectInventory(f.master,f.detail,b.master,b.detail,b.expected);}
test('all seven gate IDs retained and dependency order deterministic',()=>{const inv=inspect(fixture());assert.equal(inv.totals.actions,7);assert.equal(inv.passes.flatMap(p=>p.ids).length,7);assert.deepEqual(inv.waves,[['mp']]);});
test('same-count requirement replacement is rejected',()=>assert.throws(()=>inspect(fixture(),f=>{f.detail[3].id='replacement';f.master[2].detailedNodeIds[0]='replacement';}),/scope\/contract changed/));
test('acceptance weakening is rejected',()=>assert.throws(()=>inspect(fixture(),f=>{f.detail[3].acceptance='anything';}),/scope\/contract changed/));
test('duplicate projection is rejected',()=>{const f=fixture();f.master[2].detailedNodeIds[1]='kit-C';assert.throws(()=>inspect(f),/duplicate detail projection/);});
test('unknown projection is rejected',()=>{const f=fixture();f.master[2].detailedNodeIds[1]='unknown';assert.throws(()=>inspect(f),/Unknown/);});
test('stale rollup is rejected',()=>assert.throws(()=>inspect(fixture(),f=>{f.master[2].detailedProjection.pending=6;}),/Stale rollup/));
test('false package completion is rejected',()=>assert.throws(()=>inspect(fixture(),f=>{f.master[2].status='completed';}),/Stale rollup|False\/stale/));
test('dependency and parent cycles are rejected',()=>{for(const mutate of [f=>{f.detail[3].dependencies=['kit-C'];},f=>{f.detail[2].parentId='kit-C';}])assert.throws(()=>inspect(fixture(),mutate),/cycle/);});
test('missing dependency is rejected',()=>assert.throws(()=>inspect(fixture(),f=>{f.detail[3].dependencies=['missing'];}),/missing reference/));
test('missing Kit gate cannot be replaced by duplicate',()=>{const f=fixture();f.detail[3].checklistCode='I';assert.throws(()=>inspect(f),/Missing\/duplicate Kit gate/);});
test('no proof never qualifies even recorded completed',()=>{const inv=inspect(fixture());inv.requirements[0].recorded='completed';const r=evaluateEvidence(inv,[],'sha',()=>true);assert.equal(r.counts.pending,7);assert.equal(r.allQualified,false);});
test('stale, invalid, failed, blocked and unreconciled proofs remain unqualified',()=>{const inv=inspect(fixture());inv.requirements[0].recorded='completed';const make=(i,extra={})=>({id:inv.requirements[i].id,sourceCommit:'sha',acceptance:inv.requirements[i].acceptance,result:'passed',validator:'validator',reviewer:'reviewer',...extra});const r=evaluateEvidence(inv,[make(0,{sourceCommit:'old'}),make(1,{result:'failed'}),make(2,{result:'blocked'}),make(3,{validator:''}),make(4),make(5)],'sha',x=>x.id!=='kit-G');assert.deepEqual(r.counts,{qualified:0,pending:3,failed:3,blocked:1});});
test('duplicate and unknown evidence rejected; scoped current proof qualifies only exact row',()=>{const inv=inspect(fixture());const req=inv.requirements[0];req.recorded='completed';const rec={id:req.id,sourceCommit:'sha',acceptance:req.acceptance,result:'passed',validator:'validator',reviewer:'reviewer'};assert.throws(()=>evaluateEvidence(inv,[rec,rec],'sha',()=>true),/duplicate/);assert.throws(()=>evaluateEvidence(inv,[{...rec,id:'unknown'}],'sha',()=>true),/Unknown/);const result=evaluateEvidence(inv,[rec],'sha',()=>true);assert.equal(result.counts.qualified,1);assert.equal(result.allQualified,false);});
test('service evidence follows declared ownership and needs actual observations', t=>{
  const kit=(id,flags)=>({id,domainPath:'n:example',apiName:id,source:{publicSubpath:id,module:id},...flags});
  const kits=[kit("pure",{stateless:true}),kit("live",{reset:{supported:true},snapshot:{supported:false}})];
  const inv=responsibilityInventory({minimum:{kits:2,operations:0,exports:2},releaseGates:[],nativeConstraints:{},inherited:0},
    {kits},{kits:kits.map(k=>({id:k.id,api:k.id,operations:[]})),operations:[]},
    {exports:{pure:"pure",live:"live"}},{byKit:{},additional:{},consolidations:[]});
  const get=id=>inv.requirements.find(r=>r.id===id);
  assert.deepEqual(get("example.lifecycle").checks,{live:["cleanup","reset"]});
  assert.deepEqual(get("core.calculations").members,["pure"]);
  const {root,save}=evidenceFolder(t);
  const log=save('checks.log','live and pure assertions');
  const proof={files:[log],services:kits.map(k=>({id:k.id,result:"passed",
    checks:{direct:[log.capture],failure:[log.capture],isolation:[log.capture]}}))};
  reviewServiceEvidence(root,proof,get("example.behavior"));
  assert.throws(()=>reviewServiceEvidence(root,proof,get("example.lifecycle")),/cleanup/);
  delete proof.services[0].checks.failure;
  assert.throws(()=>reviewServiceEvidence(root,proof,get("example.behavior")),/failure/);
  save('checks.log','modified');
  assert.throws(()=>reviewServiceEvidence(root,proof,get("example.behavior")));
});

function evidenceFolder(t){
  const root=mkdtempSync(join(tmpdir(),'nexus-policy-'));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  return {root,save(capture,value){
    const bytes=JSON.stringify(value);
    writeFileSync(join(root,capture),bytes);
    return {capture,sha256:createHash('sha256').update(bytes).digest('hex')};
  }};
}

test('release decisions bind the exact source, package and every changed test', t=>{
  const {root,save}=evidenceFolder(t);
  const original=process.cwd(), repo=join(root,'repo');
  mkdirSync(repo);
  // Only the disposable fixture has a Git history and archive created here.
  const git=(...args)=>execFileSync('git',['-c','user.name=Fixture','-c','user.email=fixture@example.invalid',
    '-c','commit.gpgsign=false','-c','core.hooksPath='+join(root,'no-hooks'),...args],{cwd:repo,encoding:'utf8'}).trim();
  const version='0.0.7';
  writeFileSync(join(repo,'package.json'),JSON.stringify({name:'fixture',version}));
  mkdirSync(join(repo,'tests'));
  writeFileSync(join(repo,'tests','existing.mjs'),'initial');
  git('init','-q');git('add','.');git('commit','-qm','base');
  const baselineCommit=git('rev-parse','HEAD');
  mkdirSync(join(repo,'src','domain','tests'),{recursive:true});
  writeFileSync(join(repo,'src','domain','tests','nested.mjs'),'coverage');
  writeFileSync(join(repo,'tests','existing.mjs'),'revised');
  git('add','.');git('commit','-qm','candidate');
  const sourceCommit=git('rev-parse','HEAD'),tree=git('rev-parse','HEAD^{tree}');
  const policy={baselineCommit,version}, reviewer='fixture reviewer', validator='fixture validator';
  function review(id,decision){
    const row={id,result:'passed',acceptance:id};
    const capture=save('decision.json',{...policy,sourceCommit,gate:id,...decision});
    const proof={sourceCommit,execution:'actual',validator,requirements:[row],decision:capture};
    const {capture:artifact,sha256}=save('policy.json',proof);
    return reviewReleaseGate(root,{...row,sourceCommit,reviewer,validator,artifact,sha256},policy,sourceCommit);
  }
  try {
    process.chdir(repo);
    const changes=changedTestFiles(baselineCommit,sourceCommit);
    assert.deepEqual(changes,['A\tsrc/domain/tests/nested.mjs','M\ttests/existing.mjs']);
    const rows=changes.map(change=>({change,coverageRetained:true,reason:'verified fixture assertions'}));
    const tests=changes=>review('test-change-review',{reviewer,changes});
    assert.ok(tests(rows));
    for(const invalid of [[],rows.slice(1),[...rows,rows[0]],[rows[0],{...rows[1],reason:''}],
      [rows[0],{...rows[1],coverageRetained:false}],[rows[0],{...rows[1],change:'M\tunknown'}]])
      assert.throws(()=>tests(invalid));
    const npm=process.platform==='win32'?'npm.cmd':'npm';
    execFileSync(npm,['pack','--silent','--ignore-scripts','--pack-destination',root],{shell:process.platform==='win32'});
    const capture='fixture-'+version+'.tgz';
    const sha256=createHash('sha256').update(readFileSync(join(root,capture))).digest('hex');
    const freeze={approved:true,approvedBy:'fixture reviewer',tree,package:{capture,sha256}};
    assert.ok(review('source-freeze',freeze));
    const other=save('unrelated.tgz','different package');
    for(const invalid of [{approved:false},{approvedBy:''},{tree:baselineCommit},{sourceCommit:baselineCommit},
      {version:'0.0.6'},{package:other},
      {package:{capture,sha256:'0'.repeat(64)}}])assert.throws(()=>review('source-freeze',{...freeze,...invalid}));
    writeFileSync('uncommitted','unreviewed');
    assert.throws(()=>review('source-freeze',freeze),/dirty/);
  } finally {process.chdir(original);}
});


test('provider ownership is independent of platform ordering and rejects simulated work', t=>{
  const {root,save}=evidenceFolder(t);
  const id="actual-render-providers", sourceCommit='commit', result='passed', validator='measured';
  const policy={providers:{"native-and-cross-host":{xr:["input"]},[id]:{web:["frame","cleanup"]}}};
  const req={id,result,acceptance:id};
  const row={...save('render.log','frame'),id:'web',sourceCommit,result,host:'browser',
    artifactSha256:'a'.repeat(64),native:true,operations:1,version:'1',checks:{frame:true,cleanup:true}};
  function review(providers){
    const proof={execution:"actual",sourceCommit,validator,requirements:[req],providers};
    const {capture:artifact,sha256}=save('proof.json',proof);
    return reviewReleaseGate(root,{...req,sourceCommit,validator,reviewer:'test',artifact,sha256},policy,sourceCommit);
  }
  assert.ok(review([row]));
  for(const invalid of [[],[row,row],[{...row,simulated:true}],[{...row,id:'xr'}],[{...row,checks:{frame:true}}]])
    assert.throws(()=>review(invalid));
});

test('visual parity alone cannot approve a new reference',t=>{
  const {root,save}=evidenceFolder(t);
  const sample={reference:save("reference","a"),actual:save("actual","b"),metric:"pixel error",tolerance:1,difference:1};
  assert.throws(()=>reviewVisualComparison(root,sample));
  reviewVisualComparison(root,{...sample,approvedBy:"reviewer"});
  assert.throws(()=>reviewVisualComparison(root,{...sample,approvedBy:"reviewer",difference:2}));
});
}
runTests();
