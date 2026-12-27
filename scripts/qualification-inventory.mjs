// Preserve archived matrix semantics only when inspecting a historical version.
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
      else if (!inventory.current && r.recorded !== 'completed') reason='Recorded requirement has not been reconciled';
      else if (r.native && r.recorded !== "completed") reason="Missing independently reviewed native measurements";
      else { state='qualified'; reason='Current scoped receipt verified; review remains responsible for semantic truth'; }
    }
    return {...r,state,reason};
  });
  const counts=Object.fromEntries(['qualified','pending','failed','blocked'].map(s=>[s,rows.filter(r=>r.state===s).length]));
  return {counts,rows,allQualified:counts.qualified===inventory.totals.actions};
}

// A responsibility may cover many kits. Membership remains explicit, so a
// membership change invalidates the prior scope even for unchanged tests.
export function responsibilityInventory(policy, catalog, operations, pkg, migration) {
  const requirements = new Map(), dispositions = new Map(), packages = new Map();
  const byKit = new Map(catalog.kits.map(k=>[k.id,k]));
  const surfaces = new Map(operations.kits.map(k=>[k.id,k]));
  const requireScope = (ok,reason) => { if (!ok) throw Error(reason); };
  requireScope(pkg.version===policy.version && byKit.size===catalog.kits.length &&
    byKit.size>=policy.minimum.kits && surfaces.size===byKit.size &&
    new Set(operations.operations.map(op=>op.id)).size>=policy.minimum.operations &&
    Object.keys(pkg.exports).length>=policy.minimum.exports,"Candidate catalog lost capabilities");
  function scope(id,acceptance) {
    if(!requirements.has(id)) requirements.set(id,{id,acceptance,members:[],recorded:"defined",dependencies:[]});
    return requirements.get(id);
  }
  const contract=scope("core.contracts","Manifest ownership, dependency integrity, safe installation and public API parity");
  const docs=scope("core.documentation","Generated guide, API, operation catalog, exports and migration parity");
  const packageCheck=scope("core.package","Clean installation, export resolution and byte parity for the candidate package");
  function include(row,id) {row.members.push(id);return row;}
  // Shared proof can cover many services. The manifest is authoritative for
  // the state each service owns. No runtime method names are required here.
  function expect(row, kit, checks) {
    (row.checks ??= {})[kit.id] = checks;
  }
  function assign(id,row,reason) {
    requireScope(id && row && !dispositions.has(id),"Missing or duplicated disposition "+id);
    dispositions.set(id,{id,requirement:row.id,reason});
  }
  for(const kit of byKit.values()) {
    const api=surfaces.get(kit.id), name=kit.domainPath.split(":")[1];
    requireScope(api?.api===kit.apiName && pkg.exports[kit.source.publicSubpath]===kit.source.module,
      "Missing service or public path "+kit.id);
    if(!packages.has(name)) packages.set(name,{id:name,kits:[],operations:[]});
    const group=packages.get(name);
    group.kits.push(kit.id);
    group.operations.push(...api.operations);
    const behavior=include(scope(name+".behavior","Verify direct service behavior, failure handling and isolated configuration"),kit.id);
    const lifecycle=include(kit.stateless
      ? scope("core.calculations","Verify repeatable calculations with no mutable world resources, ledger, events or restoration")
      : scope(name+".lifecycle","Verify actual service lifetime, state recovery, cleanup and reset where owned"),kit.id);
    const composition=include(scope(name+(api.operations.length?".composition":".integration"),
      api.operations.length?"Verify named bindings, public operations and cross-domain composition":"Verify service dependencies and host authority boundaries"),kit.id);
    expect(behavior,kit,["direct","failure","isolation"]);
    if(!kit.stateless) {
      const checks=["cleanup"];
      if(kit.snapshot?.supported) checks.push("restore");
      if(kit.reset?.supported) checks.push("reset");
      expect(lifecycle,kit,checks);
    }
    expect(composition,kit,api.operations.length
      ? ["bindings","composition","invalidBinding"] : ["dependencies","authority"]);
    for(const row of [contract,docs,packageCheck]) include(row,kit.id);
    const owner={C:contract,I:behavior,L:lifecycle,P:behavior,G:composition,D:docs,R:packageCheck};
    for(const [gate,ids] of Object.entries(migration.byKit[kit.id]??{})) for(const id of ids){
      if(Object.hasOwn(policy.nativeConstraints,id)) {
        const native=scope(id,policy.nativeConstraints[id]);
        native.native=true; native.recorded="blocked";
        assign(id,include(native,kit.id),"Retain independent native constraint measurement");
      } else assign(id,owner[gate],gate==="L" && kit.stateless?"Replace synthetic state tests with immutability proof":"Consolidate by current owner and responsibility");
    }
  }
  for(const [kit,rows] of Object.entries(migration.byKit)){
    if(byKit.has(kit))continue;
    if(kit==="render-golden-output-kit") {
      const row=scope("render.golden","Compare rendered output with the approved reference and document tolerance");
      for(const id of Object.values(rows).flat()) assign(id,row,"Review an approved visual reference independently of renderer parity");
      continue;
    }
    const family=Object.keys(migration.providerOwners).find(prefix=>kit.startsWith(prefix+"-"));
    const gate=migration.providerOwners[family];
    const deferred=gate==="release-approval";
    requireScope(family && policy.releaseGates.includes(gate) && (deferred
      ? !!policy.scopeExclusions[family] : !!policy.providers[gate]),"Unmapped prior owner "+kit);
    for(const id of Object.values(rows).flat()) {
      requireScope(!dispositions.has(id),"Duplicate provider obligation "+id);
      dispositions.set(id,{id,stage:deferred?"scope-review":"qualification",kit,
        requirements:["release:"+gate],reason:deferred ? policy.scopeExclusions[family]
          : "Measure the supported provider directly in its owning release gate."});
    }
  }
  // Old aggregate checks must not duplicate their evidence or require a push
  // before qualifying the local candidate. Keep the original descriptions.
  const grouped=new Map();
  for(const group of migration.consolidations) for(const id of group.ids) {
    requireScope(Object.hasOwn(migration.additional,id) && !grouped.has(id),"Invalid migration "+id);
    grouped.set(id,group);
  }
  for(const [id,acceptance] of Object.entries(migration.additional)){
    if(!grouped.has(id)) assign(id,scope(id,acceptance),"Retain independent cross-domain acceptance");
  }
  const targets=[...requirements.keys(),...policy.releaseGates.map(id=>"release:"+id),
    "promotion:main","post-release:readback","post-release:consumer"];
  for(const {stage,target,reason,ids} of migration.consolidations) {
    const covered=new Set();
    for(const pattern of target){
      const match=pattern==="*" ? [...requirements.keys()] : targets.filter(key=>
        pattern.startsWith("*") ? key.endsWith(pattern.slice(1)) :
        pattern.endsWith("*") ? key.startsWith(pattern.slice(0,-1)) : key===pattern);
      requireScope(match.length,"Missing migration target "+pattern);
      for(const key of match) covered.add(key);
    }
    for(const id of ids) {
      requireScope(covered.size && !dispositions.has(id) && reason && stage,"Missing disposition "+id);
      dispositions.set(id,{id,stage,requirements:[...covered],reason});
    }
  }
  requireScope(dispositions.size===policy.inherited && Object.keys(policy.nativeConstraints).every(id=>requirements.get(id)?.native),
    "Incomplete historical disposition");
  return {current:true,totals:{kits:byKit.size,operations:operations.operations.length,packages:packages.size,
    actions:requirements.size,inherited:dispositions.size},recorded:{implementation:"catalogued",evidence:"candidate receipts required"},
    requirements:[...requirements.values()],dispositions:[...dispositions.values()],packages:[...packages.values()],
    waves:[catalog.kits.map(kit=>({id:kit.id,requires:kit.requires,provides:kit.provides}))]};
}
