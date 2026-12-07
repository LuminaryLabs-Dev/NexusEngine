import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inspectInventory,evaluateEvidence } from '../scripts/qualification-inventory.mjs';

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
}
runTests();
