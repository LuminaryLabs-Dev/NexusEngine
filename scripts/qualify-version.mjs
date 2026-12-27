import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync, realpathSync, statSync } from 'node:fs';
import { resolve, relative, isAbsolute, join } from 'node:path';
import { reconcileConstraints } from "./physics/constraint-review.mjs";
import { inspectInventory, evaluateEvidence } from './qualification-inventory.mjs';

function runCli() {
const artifactCache = new Map();
const hash = data => createHash('sha256').update(data).digest('hex');
const git = (...args) => execFileSync('git',args,{encoding:'utf8',maxBuffer:32*1024*1024});
const json = file => JSON.parse(readFileSync(file,'utf8'));
const lines = text => text.trim().split('\n').map(JSON.parse);
const commands = ['core:check','core:contracts','boundaries:check','ownership:check','migrations:check','docs:check','test:surface:check','test:graphics','test','test:release','release:manifest:check'];
const must = (ok,message) => { if (!ok) throw new Error(message); };
function contained(root,path) { const r=relative(root,path); return r!=='' && r!=='..' && !r.startsWith('..'+(process.platform==='win32'?'\\':'/')) && !isAbsolute(r); }
function clean(commit) {
  must(git('rev-parse','HEAD').trim()===commit,'HEAD moved');
  must(!git('status','--porcelain=v1','--untracked-files=all').trim(),'Checkout is dirty');
  must(git('rev-parse','--is-shallow-repository').trim()==='false','Shallow checkout cannot qualify');
  must(!git('ls-files','-v').split('\n').some(x=>/^[a-zS] /.test(x)),'Hidden/sparse tracked paths cannot qualify');
}
function verifiedArtifact(root,receipt,requirement,commit) {
  try {
    must(typeof receipt.artifact==='string' && !isAbsolute(receipt.artifact),'Invalid artifact path');
    const path=realpathSync(resolve(root,receipt.artifact)); must(contained(root,path)&&statSync(path).isFile(),'Artifact outside proof root');
    if (!artifactCache.has(path)) { const bytes=readFileSync(path); artifactCache.set(path,{sha256:hash(bytes),result:JSON.parse(bytes.toString('utf8'))}); }
    const cached=artifactCache.get(path); must(cached.sha256===receipt.sha256,'Artifact hash mismatch');
    const result=cached.result;
    must(result.sourceCommit===commit && result.validator===receipt.validator && result.execution==='actual','Not a source-pinned actual execution record');
    must(Array.isArray(result.requirements),'Missing scoped results');
    const matches=result.requirements.filter(x=>x.id===requirement.id);
    return matches.length===1 && matches[0].acceptance===requirement.acceptance && matches[0].result==='passed';
  } catch { return false; }
}
function runRegression(root,commit,out,relocations) {
  clean(commit); const receipts=[];
  for (const name of ['locked-install',...commands]) {
    const args=name==='locked-install'?['ci','--ignore-scripts','--no-audit','--no-fund']:['run',name];
    const p=spawnSync(process.platform==='win32'?'npm.cmd':'npm',args,{cwd:root,encoding:'utf8',timeout:15*60*1000,maxBuffer:64*1024*1024,shell:false});
    const log=Buffer.from((p.stdout??'')+'\n'+(p.stderr??'')+'\n'+(p.error?.message??''));
    const file=`${name.replaceAll(':','-')}.log`;writeFileSync(join(out,file),log);
    receipts.push({command:['npm',...args],sourceCommit:commit,status:p.status,signal:p.signal??null,passed:p.status===0&&!p.error,artifact:file,sha256:hash(log)});
    console.error(`${name}: ${receipts.at(-1).passed?'passed':'failed'}`);
  }
  let unchanged=true;try{clean(commit);}catch{unchanged=false;}
  const report={sourceCommit:commit,relocations,unchanged,passed:unchanged&&receipts.every(r=>r.passed),receipts};
  writeFileSync(join(out,'regression.json'),JSON.stringify(report,null,2)+'\n');return report;
}
function main(){
  const [mode,...args]=process.argv.slice(2);
  must(['inventory','dependencies','coverage','evidence','regression','release'].includes(mode),'Usage: node scripts/qualify-version.mjs <inventory|dependencies|coverage|evidence|regression|release> [--version 0.0.5] [--proof /external/proof.json] [--out /external/new-directory]');
  const opts={};for(let i=0;i<args.length;i+=2){must(['--version','--proof','--out'].includes(args[i])&&args[i+1]&&!args[i+1].startsWith('--')&&!Object.hasOwn(opts,args[i]),'Invalid argument');opts[args[i]]=args[i+1];}
  const version=opts['--version']??'0.0.5';must(/^\d+\.\d+\.\d+$/.test(version),'Invalid version');
  const root=realpathSync(git('rev-parse','--show-toplevel').trim()); process.chdir(root);
  // A regression against a previous matrix can include reviewed kit moves.
  // Release qualification always requires its own immutable version policy.
  const changes = mode === 'regression' && ['0.0.6','0.0.7'].includes(version)
    ? json('docs/migrations/'+version+'-regression.json') : null;
  if(changes && version==='0.0.7'){
    must(changes.parentCommit==='a671e5427b605448f72f4fadd4411ea7d4c13abf','Unexpected 0.0.6 source');
    git('merge-base','--is-ancestor',changes.parentCommit,'HEAD');
    const old=JSON.parse(git('show',changes.parentCommit+':package.json'));
    const current=json('package.json');
    for(const [id,path] of Object.entries(old.exports))must(JSON.stringify(path)===JSON.stringify(current.exports[id]),'Public path changed '+id);
    const prior=JSON.parse(git('show',changes.parentCommit+':docs/generated/CORE-CATALOG.json'));
    const installed=new Map(json('docs/generated/CORE-CATALOG.json').kits.map(k=>[k.id,k]));
    for(const kit of prior.kits)must(installed.get(kit.id)?.apiName===kit.apiName,'Core kit lost '+kit.id);
    for(const file of git('ls-tree','-r','--name-only',changes.parentCommit).split('\n').filter(x=>x.endsWith('.nexus')))
      must(readFileSync(file,'utf8')===git('show',changes.parentCommit+':'+file),'Historical composition changed '+file);
  }
  if (changes) must(changes.version === version && changes.baselineVersion === '0.0.5', 'Unexpected regression baseline');
  const baselineVersion = changes?.baselineVersion ?? version;
  const dir='.agent/versions/'+baselineVersion, policy=json(join(dir,'qualification-policy.json'));
  must(policy.version===baselineVersion&&/^[0-9a-f]{40}$/.test(policy.baselineCommit),'Invalid baseline policy');
  const commit=git('rev-parse','HEAD').trim();
  const readMatrix=(name)=>{const file=`${dir}/${name}`,base=git('show',`${policy.baselineCommit}:${file}`);must(git('rev-parse',`${policy.baselineCommit}:${file}`).trim()===policy.blobs[name],`Baseline identity changed: ${name}`);must(execFileSync('git',['hash-object','--stdin'],{input:Buffer.from(base),encoding:'utf8'}).trim()===policy.blobs[name],`Baseline bytes changed: ${name}`);return [lines(readFileSync(file,'utf8')),lines(base)];};
  const [master,bm]=readMatrix('master-matrix.jsonl'),[detail,bd]=readMatrix('feature-matrix.jsonl');
  const inventory=inspectInventory(master,detail,bm,bd,policy.expected);
  const pkg=json('package.json'), oldPkg=JSON.parse(git('show',`${policy.baselineCommit}:package.json`));
  const removedExports=Object.keys(oldPkg.exports??{}).filter(k=>!Object.hasOwn(pkg.exports??{},k));
  const changedTests=git('diff','--name-status','--no-renames',policy.baselineCommit,'--','tests/').trim().split('\n').filter(x=>/^[MD]T?\s/.test(x));
  const relocations = changes?.relocations ?? [];
  if (relocations.length) {
    const before = JSON.parse(git('show',policy.baselineCommit+':docs/generated/CORE-CATALOG.json'));
    const after = json('docs/generated/CORE-CATALOG.json');
    for (const {kit,from,to,exports:names} of relocations) {
      const original = before.kits.find(k=>k.id===kit);
      const moved = after.kits.find(k=>k.id===kit);
      must(removedExports.includes(from) && original?.source.publicSubpath === from &&
        original.source.module === oldPkg.exports[from] && moved?.source.publicSubpath === to &&
        pkg.exports[to] === moved.source.module && original.source.exportName === moved.source.exportName &&
        original.apiName === moved.apiName, 'Kit relocation mismatch '+kit);
      const actual = JSON.parse(execFileSync(process.execPath,['--input-type=module','-e',
        "const m=await import(process.argv[1]);console.log(JSON.stringify(Object.keys(m).sort()))", pkg.name+to.slice(1)],
        {encoding:'utf8'}));
      must(JSON.stringify(actual)===JSON.stringify(names), 'Relocated public surface drift '+kit);
    }
  }
  const unaccounted=removedExports.filter(key=>!relocations.some(move=>move.from===key));
  must(!unaccounted.length,'Public exports removed: '+unaccounted.join(', '));
  must(!changedTests.some(s=>s.startsWith('D')), 'Baseline tests deleted; explicit scope review required');
  let out;if(opts['--out']){const dest=resolve(opts['--out']);must(!contained(root,dest)&&dest!==root,'Evidence output must be outside checkout');const parent=realpathSync(resolve(dest,'..'));must(!contained(root,parent)&&parent!==root,'Evidence output parent must be outside checkout');mkdirSync(dest);out=realpathSync(dest);must(!contained(root,out)&&out!==root,'Evidence output inside checkout');}
  const summary={version,commit,baseline:policy.baselineCommit,...inventory.totals,recorded:inventory.recorded,changedTests};
  if(mode==='inventory'){console.log(JSON.stringify(summary,null,2));return;}
  if(mode==='dependencies'){console.log(JSON.stringify({...summary,waves:inventory.waves},null,2));return;}
  let receipts=[],proof=null,proofRoot=null;
  if(opts['--proof']){clean(commit);const path=realpathSync(resolve(opts['--proof']));must(!contained(root,path),'Proof must be external to checkout');proofRoot=realpathSync(resolve(path,'..'));proof=json(path);must(proof.sourceCommit===commit&&Array.isArray(proof.receipts),'Invalid proof bundle or stale commit');receipts=proof.receipts;}
  // Candidate-scoped reconciliation is separate from the historical matrix.
  // Regression remains available with no external proof and preserves all holds.
  const candidate=changes && version==="0.0.7" && proof
    ? reconcileConstraints(inventory,proof,proofRoot,commit,verifiedArtifact) : inventory;
  const evidence=evaluateEvidence(candidate,receipts,commit,(r,req)=>verifiedArtifact(proofRoot,r,req,commit));
  const coverage={...summary,qualification:evidence.counts,allQualified:evidence.allQualified,passes:inventory.passes,packages:inventory.packages,requirements:evidence.rows};
  if(out)writeFileSync(join(out,'coverage.json'),JSON.stringify(coverage,null,2)+'\n');
  if(mode==='coverage'||mode==='evidence'){console.log(JSON.stringify(out?{...summary,qualification:evidence.counts,allQualified:evidence.allQualified}:coverage,null,2));if(mode==='evidence'&&!evidence.allQualified)process.exitCode=1;return;}
  must(out,'Regression/release requires --out with a new external evidence directory');
  const regression=runRegression(root,commit,out,relocations);
  if(mode==='regression'){if(!regression.passed)process.exitCode=1;return;}
  // Required actual gate receipts are distinct from the atomic matrix receipts. The named
  // reviewer must inspect the validator and result, not merely approve a hash.
  const gateReceipts=proof?.releaseGates??[];
  must(Array.isArray(gateReceipts)&&Array.isArray(policy.releaseGates)&&policy.releaseGates.length>0,'Invalid release gates');
  const gateIds=gateReceipts.map(r=>r.id);
  const missing=policy.releaseGates.filter(id=>{
    const r=gateReceipts.find(x=>x.id===id),req={id,acceptance:id};
    return !r||r.sourceCommit!==commit||r.acceptance!==id||r.result!=='passed'||!r.reviewer||!r.validator||!verifiedArtifact(proofRoot,r,req,commit);
  });
  const gateSetValid=new Set(gateIds).size===gateIds.length&&gateIds.every(id=>policy.releaseGates.includes(id));
  const recordedComplete=master.every(r=>r.status==='completed')&&detail.every(r=>r.status==='completed');
  const ready=evidence.allQualified&&recordedComplete&&regression.passed&&gateSetValid&&!missing.length;
  const result={...summary,qualification:evidence.counts,recordedComplete,regressionPassed:regression.passed,missingReleaseGates:missing,gateSetValid,qualificationReady:ready,published:false};
  writeFileSync(join(out,'release.json'),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));if(!ready)process.exitCode=1;
}
try{main();}catch(e){console.error(`Qualification blocked: ${e.message}`);process.exitCode=1;}
}
runCli();
