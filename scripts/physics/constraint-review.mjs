// Review the complete traces independently of the solver, the JS provider and
// the sequence driver. This is a candidate review, never a release approval.
import assert from "node:assert/strict";
import {readFileSync,writeFileSync} from "node:fs";
import {join} from "node:path";
import {createHash} from "node:crypto";
import {archiveHash} from "./bullet-provider.mjs";

const hash=file=>createHash("sha256").update(readFileSync(file)).digest("hex");
const validator="external-kits-physics/1",reviewer="native-constraint-trace-review/1";
const keys=["cone-twist","spring","limit","motor","drive","break"];
const gates=keys.map(k=>"goal-kit-n-physics-constraints-"+(k==="break"?"constraint-break":k+"-constraint")+"-kit-g");
const last=rows=>rows[rows.length-1];
const within=(a,b,eps)=>assert(Number.isFinite(a)&&Math.abs(a-b)<=eps,"Expected "+a+" near "+b+" within "+eps);

export function reviewTraces({cases,provider}){
  assert.equal(provider.archiveHash,archiveHash);
  assert.equal(provider.id,"bullet-constraints");assert.equal(provider.version,"3.25");
  assert.match(provider.binarySha256,/^[0-9a-f]{64}$/);
  function trace(name,type,count) {
    const {input,profile,readings,sequenceLock}=cases[name];
    assert.equal(profile.providerId,provider.id);assert.equal(profile.version,provider.version);
    assert.equal(profile.fixedDelta,1/120);assert.equal(profile.fallback,"reject");
    assert(profile.native.includes(type));assert.deepEqual(profile.projected,[]);
    assert.equal(profile.breakMeasurement,"native-joint-impulse");
    assert.equal(input.constraints.find(c=>c.constraint.id==="joint").constraint.type,type);
    assert.match(sequenceLock,/^sha256:[0-9a-f]{64}$/);
    assert.equal(readings.length,count);
    for(const [step,r] of readings.entries()) {
      assert.equal(r.step,step);within(Math.hypot(...r.rotation),1,1e-5);
      assert.equal(r.impulses.length,r.measurements.length);
      for(const impulse of r.impulses) {
        const measure=r.measurements.find(x=>x.id===impulse.id);
        assert.equal(measure.tickId,step);assert.equal(impulse.tickId,step);
        within(measure.force,Math.hypot(...impulse.linear)/profile.fixedDelta,1e-7);
        within(measure.torque,Math.hypot(...impulse.angular)/profile.fixedDelta,1e-7);
      }
    }
    return readings;
  }
  function angle(name,bound) {
    const r=trace(name,"cone-twist",52);
    const max=Math.max(...r.map(s=>2*Math.acos(Math.min(1,Math.abs(s.rotation[3])))));
    within(max,bound,.04);assert(r.some(s=>s.measurements[0].torque>0));
    return max;
  }
  const swing=angle("swing",.35),twist=angle("twist",.22);
  const free=trace("free","spring",144),damped=trace("damped","spring",144);
  assert(damped[0].velocity.linear[0]<0 && damped[0].measurements[0].force>0);
  const amplitude=r=>Math.max(...r.slice(-36).map(s=>Math.abs(s.position[0])));
  assert(amplitude(free)>.5 && amplitude(damped)<.08);
  const upper=Math.max(...trace("upper","limit",48).map(s=>s.position[0]));
  const lower=Math.min(...trace("lower","limit",48).map(s=>s.position[0]));
  within(upper,.4,.026);within(lower,-.4,.026);
  const motor=trace("motor","motor",40);
  for(const s of motor.slice(-16))within(s.velocity.linear[0],2,.01);
  assert(last(motor).position[0]>.45);
  const drive=trace("drive","drive",122);
  within(last(drive).position[0],.65,.02);within(last(drive).velocity.linear[0],0,.05);
  const latch=trace("break","fixed",36), breaks=cases.break.breaks;
  assert.equal(breaks.length,1);const [{id,step}]=breaks;
  assert.equal(id,"joint");assert(step>0&&step<10);
  const hit=latch[step];
  assert(hit.contacts.some(c=>c.points.some(p=>p.impulse>0)));
  const shock=hit.impulses.find(i=>i.id===id);
  assert(Math.hypot(...shock.linear)>=180/120);
  for(const r of latch){
    const witness=r.measurements.find(m=>m.id==="witness");
    assert(witness&&witness.force<.001);
    if(r.step<step)assert(r.measurements.find(m=>m.id===id).force<180);
    if(r.step>step)assert(!r.measurements.some(m=>m.id===id));
  }
  assert(Math.abs(last(latch).position[0]-hit.position[0])>.25);
  return {swing,twist,free:amplitude(free),damped:amplitude(damped),lower,upper,
    motorSpeed:last(motor).velocity.linear[0],motorDistance:last(motor).position[0],
    drive:last(drive).position[0],breakStep:step,impulse:Math.hypot(...shock.linear),
    separation:last(latch).position[0]-hit.position[0]};
}

export function writeConstraintProof(workspace,report,source) {
  const {engineSha:sourceCommit,kitsSha,enginePackageSha256,native}=report;
  const artifact="native-constraints.json", path=join(workspace,artifact);
  const inventory=readFileSync(join(source,".agent/versions/0.0.5/feature-matrix.jsonl"),"utf8")
    .trim().split("\n").map(JSON.parse);
  const requirements=gates.map(id=>{
    const req=inventory.find(r=>r.id===id);
    assert(req&&req.checklistCode==="G"&&req.parentGroup==="n:physics/constraints");
    return {id,acceptance:req.acceptance,result:"passed"};
  });
  const data=JSON.parse(readFileSync(join(workspace,"native-readback.json"),"utf8"));
  const metrics=reviewTraces(data);
  const proof={sourceCommit,kitsSha,enginePackageSha256,execution:"actual",validator,requirements,...data,metrics};
  assert.equal(native.binarySha256,data.provider.binarySha256);
  writeFileSync(path,JSON.stringify(proof)+"\n");
  const sha256=hash(path);
  const receipts=requirements.map(r=>({...r,sourceCommit,validator,reviewer,artifact,sha256}));
  writeFileSync(join(workspace,"constraint-proof.json"),JSON.stringify({sourceCommit,receipts},null,2)+"\n");
  return metrics;
}

// Only the six named G records can be reconciled. The original baseline status
// and all existing source, receipt and artifact checks remain mandatory.
export function reconcileConstraints(inventory,proof,root,commit,verified) {
  const selected=proof.receipts.filter(r=>gates.includes(r.id));
  if(!selected.length)return inventory;
  assert.equal(selected.length,gates.length);
  const file=join(root,"native-constraints.json");
  const doc=JSON.parse(readFileSync(file,"utf8"));
  const run=JSON.parse(readFileSync(join(root,"external-kits-proof.json"),"utf8"));
  assert.equal(run.engineSha,commit);assert.equal(run.result,"passed");
  assert.equal(run.schema,"nexusengine.external-kits-physics-proof/1");
  assert.deepEqual(run.native,doc.provider);
  assert.deepEqual(run.metrics,doc.metrics);
  const raw=JSON.parse(readFileSync(join(root,"native-readback.json"),"utf8"));
  assert.deepEqual(raw,{cases:doc.cases,provider:doc.provider});
  assert.equal(hash(join(root,"kits","package-lock.json")),run.consumerLockSha256);
  assert.equal(run.enginePackageSha256,doc.enginePackageSha256);
  assert.equal(run.kitsSha,doc.kitsSha);assert.equal(run.handover.result,"passed");
  assert.equal(hash(join(root,"native-build/nexus-bullet")),doc.provider.binarySha256);
  assert.equal(hash(join(root,"kits","node_modules","nexusengine","package.json")),hash("package.json"));
  assert.match(run.archive,/^nexusengine-[a-zA-Z0-9.+-]+\.tgz$/);
  assert.equal(hash(join(root,run.archive)),doc.enginePackageSha256);
  assert.equal(hash("scripts/physics/bullet-provider.cpp"),doc.provider.bridge);
  assert.equal(hash("scripts/physics/bullet-provider.mjs"),doc.provider.adapter);
  assert.equal(hash("tests/providers/physics-runtime.mjs"),run.handover.runtimeSuiteSha256);
  assert.deepEqual(reviewTraces(doc),doc.metrics);
  const requirements=inventory.requirements.map(r=>{
    if(!gates.includes(r.id))return r;
    const row=selected.find(x=>x.id===r.id);
    assert(row&&row.sourceCommit===commit&&row.acceptance===r.acceptance&&row.result==="passed"&&
      row.reviewer===reviewer&&row.validator===validator&&row.artifact==="native-constraints.json"&&
      verified(root,row,r,commit),"Invalid native review "+r.id);
    return {...r,baselineRecorded:r.recorded,recorded:"completed",reviewer,evidence:row.artifact};
  });
  return {...inventory,requirements};
}
