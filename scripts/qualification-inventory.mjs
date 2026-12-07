// Read-only, version-neutral checks. The existing matrices remain authoritative.
export function inspectInventory(master, detail, baseMaster, baseDetail, expected) {
  const need = (ok, message) => { if (!ok) throw new Error(message); };
  const states = ['completed', 'in_progress', 'pending', 'blocked'];
  const codes = ['C','I','L','P','G','D','R'];
  const count = (rows) => Object.fromEntries(states.map(s => [s, rows.filter(r => r.status === s).length]));
  const project = rows => rows.every(r => r.status === 'completed') ? 'completed' : rows.some(r => ['completed','in_progress'].includes(r.status)) ? 'in_progress' : rows.some(r => r.status === 'blocked') ? 'blocked' : 'pending';
  function graph(rows, label) {
    const byId = new Map();
    for (const r of rows) {
      need(typeof r.id === 'string' && r.id && !byId.has(r.id), `${label}: invalid/duplicate ID ${r.id}`);
      need(typeof r.acceptance === 'string' && r.acceptance.trim(), `${label}: missing acceptance ${r.id}`);
      need(states.includes(r.status), `${label}: invalid status ${r.id}`);
      need(Array.isArray(r.dependencies) && new Set(r.dependencies).size === r.dependencies.length, `${label}: invalid dependencies ${r.id}`);
      byId.set(r.id, r);
    }
    const roots = rows.filter(r => r.parentId === null);
    need(roots.length === 1 && roots[0].level === 'mission', `${label}: invalid mission root`);
    const active = new Set(), done = new Set();
    function visit(id) {
      need(byId.has(id), `${label}: missing reference ${id}`);
      need(!active.has(id), `${label}: cycle ${id}`);
      if (done.has(id)) return;
      active.add(id); const r = byId.get(id);
      if (r.parentId !== null) visit(r.parentId);
      for (const dep of r.dependencies) visit(dep);
      active.delete(id); done.add(id);
    }
    for (const id of byId.keys()) visit(id);
    return byId;
  }
  const fields = ['id','parentId','level','domain','outcome','acceptance','kit','checklistCode','parentGroup','sourceGroup','dependencies','detailedNodeIds','detailedRollupNodeIds','rollupPackageIds'];
  const identity = r => JSON.stringify(fields.map(k => Array.isArray(r[k]) ? [...r[k]].sort() : r[k] ?? null));
  function lock(current, baseline, label) {
    const original = graph(baseline, `${label} baseline`);
    need(current.size === original.size, `${label}: baseline count changed`);
    for (const [id,r] of original) need(current.has(id) && identity(current.get(id)) === identity(r), `${label}: scope/contract changed ${id}`);
  }
  const mm = graph(master,'master'), dm = graph(detail,'detail');
  lock(mm,baseMaster,'master'); lock(dm,baseDetail,'detail');
  const packages = master.filter(r => r.level === 'atomic-action');
  const actions = detail.filter(r => r.level === 'atomic-action');
  const assigned = new Map(), kits = new Map();
  for (const r of master) {
    for (const [key,atomic] of [['detailedNodeIds',true],['detailedRollupNodeIds',false]]) {
      for (const id of r[key] ?? []) {
        need(dm.has(id) && !assigned.has(id), `Unknown/duplicate detail projection ${id}`);
        const child = dm.get(id);
        need((child.level === 'atomic-action') === atomic, `Wrong projection type ${id}`);
        if (atomic) need(r.level === 'atomic-action' && r.sourceGroup === (child.parentGroup ?? child.parentId), `Wrong package ${id}`);
        assigned.set(id,r.id);
      }
    }
    const children = (r.level === 'atomic-action' ? r.detailedNodeIds : r.rollupPackageIds)?.map(id => (r.level === 'atomic-action' ? dm : mm).get(id));
    need(children?.length && children.every(Boolean), `Missing projected children ${r.id}`);
    if (r.level !== 'atomic-action') {
      const actual = master.filter(x => x.parentId === r.id).map(x => x.id).sort();
      need(JSON.stringify(actual) === JSON.stringify([...r.rollupPackageIds].sort()), `Wrong master children ${r.id}`);
    }
    const counts = count(children), projection = r.detailedProjection;
    need(projection && projection.total === (r.level === 'atomic-action' ? children.length : 0) && states.every(s => projection[s] === counts[s]), `Stale rollup ${r.id}`);
    need(r.status === project(children), `False/stale package status ${r.id}`);
    need(typeof r.owner === 'string' && r.owner && r.owner !== 'unassigned', `Missing master owner ${r.id}`);
  }
  need(assigned.size === detail.length,'Unmapped detailed records');
  for (const r of actions) if (r.kit) {
    need(r.parentGroup && codes.includes(r.checklistCode), `Invalid Kit gate ${r.id}`);
    const key = `${r.parentGroup}/${r.kit}`;
    if (!kits.has(key)) kits.set(key,[]);
    kits.get(key).push(r);
  }
  for (const [key,rows] of kits) need(rows.length === codes.length && codes.every(c => rows.filter(r => r.checklistCode === c).length === 1), `Missing/duplicate Kit gate ${key}`);
  const totals = {master:master.length,detail:detail.length,packages:packages.length,kits:kits.size,actions:actions.length,additional:actions.filter(r => !r.kit).length};
  for (const [k,v] of Object.entries(totals)) need(v === expected[k], `Unexpected ${k}: ${v} (expected ${expected[k]})`);
  const pending = new Set(packages.map(r => r.id)), ordered = new Set(), waves = [];
  while (pending.size) {
    const wave = packages.filter(r => pending.has(r.id) && r.dependencies.every(id => ordered.has(id))).map(r => r.id).sort();
    need(wave.length, 'Package dependencies cannot be ordered');
    for (const id of wave) { pending.delete(id); ordered.add(id); }
    waves.push(wave);
  }
  return {totals,recorded:{packages:count(packages),actions:count(actions),completeKits:[...kits.values()].filter(rs=>rs.every(r=>r.status==='completed')).length},waves,
    packages:packages.map(r=>({id:r.id,group:r.sourceGroup,status:r.status,dependencies:r.dependencies,actionIds:r.detailedNodeIds})),
    requirements:actions.map(r=>({id:r.id,package:assigned.get(r.id),kit:r.kit??null,gate:r.checklistCode??null,acceptance:r.acceptance,recorded:r.status,dependencies:r.dependencies})),
    passes:[...codes,null].map(gate=>({gate:gate??'additional',ids:actions.filter(r=>(r.checklistCode??null)===gate).map(r=>r.id)}))};
}

// Receipt integrity is not semantic proof. No historical status grants current qualification.
export function evaluateEvidence(inventory, receipts, commit, verifyArtifact) {
  const known = new Map(inventory.requirements.map(r=>[r.id,r]));
  const supplied = new Map();
  for (const r of receipts) {
    if (!known.has(r.id) || supplied.has(r.id)) throw new Error(`Unknown/duplicate receipt ${r.id}`);
    supplied.set(r.id,r);
  }
  const rows = inventory.requirements.map(r=>{
    const receipt = supplied.get(r.id);
    let state = r.recorded === 'blocked' ? 'blocked' : 'pending', reason = 'No current-candidate evidence';
    if (receipt) {
      if (receipt.sourceCommit !== commit || receipt.acceptance !== r.acceptance) reason='Stale source/acceptance';
      else if (receipt.result === 'blocked') { state='blocked'; reason='Reported blocker'; }
      else if (receipt.result === 'failed') { state='failed'; reason='Reported failure'; }
      else if (receipt.result !== 'passed' || !receipt.validator || !receipt.reviewer || !verifyArtifact(receipt,r)) { state='failed'; reason='Invalid or unverified evidence'; }
      else if (r.recorded !== 'completed') reason='Recorded requirement has not been reconciled';
      else { state='qualified'; reason='Current scoped receipt verified; review remains responsible for semantic truth'; }
    }
    return {...r,state,reason};
  });
  const counts=Object.fromEntries(['qualified','pending','failed','blocked'].map(s=>[s,rows.filter(r=>r.state===s).length]));
  return {counts,rows,allQualified:counts.qualified===inventory.totals.actions};
}
