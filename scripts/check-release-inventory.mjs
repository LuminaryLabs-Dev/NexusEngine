import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
export function checkInventory(master,detail,{requireComplete=false}={}) {
  const mapRows=(rows,label)=>{const map=new Map();for(const row of rows){assert.ok(typeof row.id==='string'&&row.id);assert.ok(!map.has(row.id),`Duplicate ${label} ID: ${row.id}`);map.set(row.id,row);}return map;};
  function graph(rows,label){const map=mapRows(rows,label),done=new Set(),active=new Set();const visit=id=>{assert.ok(map.has(id),`Missing ${label} dependency: ${id}`);assert.ok(!active.has(id),`Cycle at ${id}`);if(done.has(id))return;active.add(id);for(const dep of map.get(id).dependencies??[])visit(dep);active.delete(id);done.add(id);};for(const id of map.keys())visit(id);return map;}
  const mm=graph(master,'master'),dm=graph(detail,'detail');
  const packages=master.filter(x=>x.level==='atomic-action'),actions=detail.filter(x=>x.level==='atomic-action');
  const kits=new Map();for(const row of actions.filter(x=>x.kit)){const key=`${row.parentGroup}/${row.kit}`;const entries=kits.get(key)??[];entries.push(row);kits.set(key,entries);}
  assert.equal(master.length,74);assert.equal(packages.length,67);assert.equal(master.filter(x=>x.level==='mission').length,1);assert.equal(master.filter(x=>x.level==='domain').length,6);
  assert.equal(detail.length,3343);assert.equal(actions.length,3268);assert.equal(kits.size,461);
  for(const [kit,rows] of kits)assert.deepEqual(rows.map(x=>x.checklistCode).sort(),['C','D','G','I','L','P','R'],`Incomplete gate identity: ${kit}`);
  for(const row of [...master,...detail])if(row.parentId!==null&&row.parentId!==undefined)assert.ok((mm.get(row.id)===row?mm:dm).has(row.parentId),`Missing parent: ${row.id}`);
  const count=rows=>rows.reduce((acc,row)=>(acc[row.status]=(acc[row.status]??0)+1,acc),{});
  const output={schema:'nexusengine.release-inventory-audit/1',masterRecords:master.length,packages:count(packages),detailRecords:detail.length,actions:count(actions),kitRows:kits.size,qualifiedKits:[...kits.values()].filter(rows=>rows.every(x=>x.status==='completed')).length,dependencyReady:packages.filter(x=>x.status==='pending'&&(x.dependencies??[]).every(id=>mm.get(id).status==='completed')).map(x=>x.id),masterGraph:master.map(x=>({id:x.id,parent:x.parentId,dependencies:x.dependencies??[],status:x.status})),detailGraph:detail.map(x=>({id:x.id,parent:x.parentId,dependencies:x.dependencies??[],status:x.status}))};
  if(requireComplete){assert.ok(master.every(x=>x.status==='completed'),'Master inventory is not complete');assert.ok(detail.every(x=>x.status==='completed'),'Detailed inventory is not complete');for(const x of actions)assert.ok((x.evidence??[]).some(e=>typeof e==='string'&&!/^(planned|required):/.test(e)),`No observed evidence reference: ${x.id}`);}
  return output;
}
if(process.argv[1]?.endsWith('check-release-inventory.mjs')){
  const base='.agent/versions/0.0.5';const read=name=>readFileSync(join(base,name),'utf8').trim().split('\n').map(JSON.parse);
  const result=checkInventory(read('master-matrix.jsonl'),read('feature-matrix.jsonl'),{requireComplete:process.argv.includes('--require-complete')});
  const out=process.env.NEXUSENGINE_VALIDATION_EVIDENCE;if(out)writeFileSync(join(out,'inventory-graph.json'),JSON.stringify(result,null,2)+'\n');
  const {masterGraph,detailGraph,...summary}=result;console.log(JSON.stringify(summary,null,2));
}
