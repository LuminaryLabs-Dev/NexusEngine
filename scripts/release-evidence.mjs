import { execFileSync } from "node:child_process";
import { readFileSync, realpathSync, statSync } from "node:fs";
import { resolve, isAbsolute, relative, sep } from "node:path";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";

function evidenceFile(root, file, sha256) {
  assert.ok(typeof file==="string" && !isAbsolute(file));
  const path=realpathSync(resolve(root,file)), rel=relative(realpathSync(root),path);
  assert.ok(rel && !isAbsolute(rel) && rel.split(sep)[0]!==".." && statSync(path).isFile());
  const bytes=readFileSync(path);
  assert.ok(bytes.length>0);
  assert.equal(createHash("sha256").update(bytes).digest("hex"),sha256);
  return bytes;
}
function unique(items,key,required) {
  const byKey=new Map(items.map(item=>[item[key],item]));
  assert.equal(byKey.size,items.length);
  for(const name of required) assert.ok(byKey.has(name),"Missing evidence for "+name);
  return items;
}

// One source-pinned report can document several responsibilities. An installed
// method, test filename or aggregate pass alone is not a behavior assertion.
export function reviewServiceEvidence(root, proof, requirement, cache={}) {
  if(!cache.services) {
    const services=new Map(unique(proof.services,"id",[]).map(row=>[row.id,row]));
    const files=new Map(unique(proof.files,"capture",[]).map(file=>[file.capture,file.sha256]));
    Object.assign(cache,{services,files,verified:new Set()});
  }
  for(const id of requirement.members) {
    const row=cache.services.get(id);
    assert.ok(row && row.result==="passed", "Missing service evidence for "+id);
    for(const check of requirement.checks[id]) {
      const captures=row.checks?.[check];
      assert.ok(Array.isArray(captures) && captures.length, "Missing "+id+" "+check);
      for(const capture of captures) {
        if(cache.verified.has(capture)) continue;
        assert.ok(cache.files.has(capture), "Unknown capture "+capture);
        evidenceFile(root,capture,cache.files.get(capture));
        cache.verified.add(capture);
      }
    }
  }
}

export function reviewVisualComparison(root, comparison) {
  assert.ok(comparison.approvedBy && comparison.metric);
  assert.ok(Number.isFinite(comparison.tolerance) && comparison.tolerance>=0);
  assert.ok(Number.isFinite(comparison.difference) && comparison.difference>=0 &&
    comparison.difference<=comparison.tolerance);
  for(const image of [comparison.reference,comparison.actual]) evidenceFile(root,image.capture,image.sha256);
  assert.notEqual(comparison.reference.capture,comparison.actual.capture);
}

function requireChecks(run,checks) {
  for(const check of checks) assert.equal(run.checks?.[check],true,"Missing measurement "+check);
}

// Derive review scope from Git. A domain can own tests outside the root suite.
// No rename detection: moving a baseline test must still surface its deletion.
const git = (...args) => execFileSync("git", args, {encoding:"utf8", maxBuffer:32*1024*1024});

export function changedTestFiles(baseline, commit) {
  for (const sha of [baseline,commit]) assert.match(sha,/^[a-f0-9]{40}$/);
  const fields=git("diff","--no-renames","--name-status","-z",baseline,commit,"--",
    ":(glob)**/tests/**",":(glob)**/*.test.*",":(glob)**/*.spec.*").split("\0");
  fields.pop();
  const changes=[];
  for(let i=0;i<fields.length;i+=2) changes.push(fields[i]+"\t"+fields[i+1]);
  return changes;
}

export function requireCleanCandidate(commit) {
  assert.equal(git("rev-parse","HEAD").trim(),commit,"HEAD moved");
  assert.ok(!git("status","--porcelain=v1","--untracked-files=all").trim(),"Checkout is dirty");
  assert.equal(git("rev-parse","--is-shallow-repository").trim(),"false","Shallow checkout cannot qualify");
  assert.ok(!git("ls-files","-v").split("\n").some(x=>/^[a-zS] /.test(x)),"Hidden/sparse tracked paths cannot qualify");
}

function reviewSource(root, receipt, proof, policy, commit) {
  requireCleanCandidate(commit);
  const {baselineCommit,version}=policy;
  assert.match(baselineCommit,/^[a-f0-9]{40}$/);
  git("merge-base","--is-ancestor",baselineCommit,commit);
  const {capture,sha256}=proof.decision;
  const decision=JSON.parse(evidenceFile(root,capture,sha256));
  assert.equal(decision.sourceCommit,commit);
  assert.equal(decision.baselineCommit,baselineCommit);
  assert.equal(decision.version,version);
  assert.equal(decision.gate,receipt.id);
  if(receipt.id==="source-freeze") {
    assert.equal(decision.tree,git("rev-parse",commit+"^{tree}").trim());
    assert.equal(decision.approved,true);
    assert.ok(typeof decision.approvedBy==="string" && decision.approvedBy.trim());
    // The approval names the exact archive reviewed alongside the source.
    const {capture:archive,sha256:digest}=decision.package;
    assert.ok(archive.endsWith(".tgz"));
    const bytes=evidenceFile(root,archive,digest);
    const windows=process.platform==="win32";
    const [pack]=JSON.parse(execFileSync(windows?"npm.cmd":"npm",
      ["pack","--ignore-scripts","--dry-run","--json"],{encoding:"utf8",shell:windows,maxBuffer:32*1024*1024}));
    assert.equal(pack.version,version);
    assert.equal(pack.integrity,"sha512-"+createHash("sha512").update(bytes).digest("base64"),
      "Approved package does not match the candidate");
    return;
  }

  assert.equal(decision.reviewer,receipt.reviewer);
  const expected=changedTestFiles(baselineCommit,commit);
  assert.ok(!expected.some(change=>change.startsWith("D\t")),"Deleted baseline test");
  assert.ok(Array.isArray(decision.changes));
  const reviewed=unique(decision.changes,"change",expected);
  assert.equal(reviewed.length,expected.length,"Unexpected test in review");
  for(const row of reviewed) {
    assert.equal(row.coverageRetained,true,"Unresolved coverage change in "+row.change);
    assert.ok(typeof row.reason==="string" && row.reason.trim(),"Missing assessment for "+row.change);
  }
}


// Structured checks supplement source-pinned, reviewed requirement receipts.
// Each measurement links its original raw capture, never a historical status.
export function reviewReleaseGate(root,receipt,policy,commit) {
  assert.equal(receipt.sourceCommit,commit);
  assert.equal(receipt.result,"passed");
  assert.ok(receipt.reviewer && receipt.validator);
  const proof=JSON.parse(evidenceFile(root,receipt.artifact,receipt.sha256));
  assert.equal(proof.sourceCommit,commit);
  assert.equal(proof.validator,receipt.validator);
  assert.equal(proof.execution,"actual");
  const rows=proof.requirements.filter(row=>row.id===receipt.id);
  assert.equal(rows.length,1);
  assert.equal(rows[0].acceptance,receipt.acceptance);
  assert.equal(rows[0].result,"passed");
  if(proof.files) for (const file of proof.files) evidenceFile(root,file.capture,file.sha256);
  const recorded=(sample)=>{
    assert.equal(sample.sourceCommit,commit);
    assert.equal(sample.result,"passed");
    assert.ok(sample.host && !sample.simulated);
    evidenceFile(root,sample.capture,sample.sha256);
  };
  switch(receipt.id) {
    case "source-freeze":
    case "test-change-review":
      reviewSource(root,receipt,proof,policy,commit);
      break;
    case "representative-performance":
      for(const run of unique(proof.workloads,"name",["physics","render","combined"])) {
        recorded(run);
        assert.ok(run.provider && run.device);
        assert.ok(Number.isSafeInteger(run.samples) && run.samples>=policy.performance.frames);
        assert.ok(Number.isFinite(run.p95Ms) && run.p95Ms>0 && run.p95Ms<=policy.performance.p95Ms);
        assert.ok(Number.isFinite(run.retainedBytes) && run.retainedBytes>=0 &&
          run.retainedBytes<=policy.performance.retainedBytes);
      }
      break;
    case "actual-physics-providers":
    case "actual-render-providers": {
      const required=policy.providers[receipt.id];
      for(const row of unique(proof.providers,"id",Object.keys(required))) {
        recorded(row);
        assert.ok(Object.hasOwn(required,row.id),"Unexpected provider "+row.id);
        assert.ok(row.version && row.native===true && Number.isSafeInteger(row.operations) && row.operations>0);
        // Providers pin their actual origin, including native archives and installed libraries.
        if(row.kitsSha!==undefined) assert.match(row.kitsSha,/^[0-9a-f]{40}$/);
        else assert.match(row.artifactSha256,/^[0-9a-f]{64}$/);
        requireChecks(row,required[row.id]);
      }
      break;
    }
    case "the-open-above": {
      const run=proof.consumer;
      recorded(run);
      assert.equal(run.name,"The Open Above");
      assert.match(run.commit,/^[0-9a-f]{40}$/);
      assert.match(run.enginePackageSha256,/^[0-9a-f]{64}$/);
      assert.match(run.lockSha256,/^[0-9a-f]{64}$/);
      if(run.kitsSha!==undefined) assert.match(run.kitsSha,/^[0-9a-f]{40}$/);
      assert.ok(run.cleanInstall && run.browser && run.interactions>0 && run.renderedFrames>0 && run.outcome);
      requireChecks(run,["publicApi","motion","restart","replay","duplicate","disconnect","cleanConsole","visualReview"]);
      break;
    }
    case "native-and-cross-host": {
      const devices=policy.providers[receipt.id];
      for(const run of unique(proof.devices,"platform",Object.keys(devices))) {
        recorded(run);
        assert.equal(run.hardware,true);
        requireChecks(run,devices[run.platform]);
      }
      assert.ok(new Set(proof.devices.map(run=>run.host)).size>=2);
      break;
    }
    case "composition-and-mcp":
      recorded(proof.integration);
      requireChecks(proof.integration,["scheduling","composition","authorization","packaging","exports","stateOwnership"]);
      break;
    case "release-approval":
      recorded(proof.approval);
      assert.equal(proof.approval.approved,true);
      assert.deepEqual(proof.approval.scopeExclusions,policy.scopeExclusions);
      break;
    case "hosted-checks":
      for(const run of unique(proof.workflows,"name",policy.hosted)){
        recorded(run);
        assert.match(run.url,/^https:\/\/github\.com\/LuminaryLabs-Dev\/NexusEngine\/actions\/runs\/[0-9]+/i);
      }
      break;
    case "particle-parity":
      recorded(proof.comparison);
      assert.ok(proof.comparison.dispatches>0 && proof.comparison.samples>0 &&
        Number.isFinite(proof.comparison.maxError) && proof.comparison.maxError>=0 &&
        proof.comparison.maxError<=policy.particleTolerance);
      break;
  }
  return true;
}
