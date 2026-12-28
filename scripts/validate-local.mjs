#!/usr/bin/env node
import { spawnSync, execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync, openSync, closeSync, realpathSync } from 'node:fs';
import { tmpdir, platform, arch, release, cpus, totalmem } from 'node:os';
import { resolve, relative, isAbsolute, join, dirname, basename, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { installedSteps, selectSteps } from './local-validation-plan.mjs';
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const git = (root,...args) => execFileSync('git',args,{cwd:root,encoding:'utf8',maxBuffer:32*1024*1024}).trim();
const stamp = () => new Date().toISOString();
function identity(root) {
  const rootFromGit = realpathSync(git(root,'rev-parse','--show-toplevel'));
  if (rootFromGit !== root) throw new Error('Run from an exact repository root, not a nested directory.');
  if (git(root,'rev-parse','--is-shallow-repository') !== 'false') throw new Error('Complete Git history is required.');
  const flagged = git(root,'ls-files','-v').split('\n').filter(line=>/^[a-zS] /.test(line));
  if(flagged.length) throw new Error('Skip-worktree or assume-unchanged entries prevent complete source verification.');
  return { commit:git(root,'rev-parse','HEAD^{commit}'), tree:git(root,'rev-parse','HEAD^{tree}'),
    status:git(root,'status','--porcelain=v1','--untracked-files=all'), lockSha256:sha256(readFileSync(join(root,'package-lock.json'))) };
}
function outsideRoot(root, path) {
  const r=relative(root,path);
  return r==='..'||r.startsWith('..'+sep)||isAbsolute(r);
}
function npmCommand(args) {
  // npm run sets npm_execpath. Avoid shell interpretation on every host.
  const cli = process.env.npm_execpath;
  if (cli && existsSync(cli)) return { command:process.execPath, args:[cli,...args] };
  if(process.platform==='win32') throw new Error('Launch via npm run validate on Windows to expose npm_execpath.');
  return {command:'npm',args};
}
function commandFor(step,args) {
  if(step.tool==='node') return {command:process.execPath,args};
  if(step.tool==='npm') return npmCommand(args);
  if(step.tool==='git') return {command:'git',args};
  throw new Error(`Unsupported tool ${step.tool}`);
}
function safeDir(root,dir) {
  // Require existing, non-repository parent; do not follow a report symlink into source.
  const parent=realpathSync(dirname(resolve(dir)));
  const dest=resolve(parent,basename(resolve(dir)));
  if(!outsideRoot(root,dest)) throw new Error('Evidence directory must be outside the checkout.');
  mkdirSync(dest,{recursive:false}); return realpathSync(dest);
}
function npmVersion(root) {
  try {const x=npmCommand(['--version']);return execFileSync(x.command,x.args,{cwd:root,encoding:'utf8'}).trim();}catch{return null;}
}
function execStep(root, reportDir, step, base, index, timeoutMs, kits) {
  const result={id:step.id,suite:step.suite??null,status:'blocked',startedAt:stamp()};
  if(step.blocked) return {...result,reason:step.blocked,endedAt:stamp()};
  if(step.platforms&&!step.platforms.includes(platform())) return {...result,reason:`Requires host: ${step.platforms.join(', ')}`,endedAt:stamp()};
  const args=[...step.args];
  if(step.externalKits) {
    if(!kits?.root||!kits?.sha) return {...result,reason:'Provide --kits-root and --kits-sha for the relocated provider proofs.',endedAt:stamp()};
    args.push(kits.root,kits.sha);
    if (step.providerSuite) args.push(step.providerSuite);
  }
  if(step.security) {
    if(!base) return {...result,reason:'Provide --base with the exact integration baseline commit.',endedAt:stamp()};
    args.push('--range',`${base}..HEAD`,'--report',join(reportDir,'publish-safety.json'));
  }
  if(step.tool==='node') {
    const script=args.find(x=>!x.startsWith('--')&&x.endsWith('.mjs'));
    if(script&&!existsSync(join(root,script))) return {...result,reason:`Missing required script: ${script}`,endedAt:stamp()};
  }
  let command;
  try{command=commandFor(step,args)}catch(error){return {...result,reason:error.message,endedAt:stamp()};}
  const filename=`${String(index).padStart(3,'0')}-${step.id}.log`;
  const log=join(reportDir,filename); const fd=openSync(log,'wx');
  const scratch=join(reportDir,'scratch',step.id);mkdirSync(scratch,{recursive:true});
  const started=process.hrtime.bigint();
  const env={...process.env,TMPDIR:scratch,TEMP:scratch,TMP:scratch,
    NEXUSENGINE_HOME:join(reportDir,'native-state'),NEXUSENGINE_VALIDATION_EVIDENCE:reportDir};
  if(step.browser) {
    env.CAMEL_BROWSER=step.browser;
    delete env.CAMEL_BROWSER_EXECUTABLE;
    result.browser=step.browser;
  }
  let child;
  try {child=spawnSync(command.command,command.args,{cwd:root,stdio:['ignore',fd,fd],env,timeout:timeoutMs,windowsHide:true});}
  finally {closeSync(fd);}
  const status=child.error?.code==='ETIMEDOUT'?'failed':child.error?'blocked':child.status===0?'passed':step.evidence&&child.status===2?'blocked':'failed';
  if(status==='passed' && step.nativeTarget) {
    const capture='native-state/ci-evidence/'+step.nativeTarget+'.json';
    result.nativeProof={capture,sha256:sha256(readFileSync(join(reportDir,capture)))};
  }
  return {...result,status,argv:[step.tool,...args],exitCode:child.status,signal:child.signal??null,reason:child.error?.code??(child.signal?`terminated by ${child.signal}`:null),elapsedMs:Number(process.hrtime.bigint()-started)/1e6,endedAt:stamp(),log:filename,logSha256:sha256(readFileSync(log))};
}
export function runValidation({root=process.cwd(),group='default',reportDir,baseRef,kitsRoot=process.env.NEXUSENGINE_VALIDATION_KITS_ROOT,kitsSha=process.env.NEXUSENGINE_VALIDATION_KITS_SHA,install=false,steps=selectSteps(group),timeoutMs=45*60*1000}={}) {
  root=realpathSync(root);
  const out=reportDir?safeDir(root,reportDir):mkdtempSync(join(tmpdir(),'nexus-local-validation-'));
  if(!outsideRoot(root,out)) throw new Error('Evidence must be outside checkout.');
  const report={schema:'nexusengine.local-validation/1',group,startedAt:stamp(),environment:{node:process.version,npm:npmVersion(root),platform:platform(),arch:arch(),osRelease:release(),cpu:cpus()[0]?.model??null,cpuCount:cpus().length,totalMemoryBytes:totalmem()},source:null,base:null,checks:[],verdict:'blocked',qualification:'Execution evidence only; not release publication approval.'};
  const save=()=>writeFileSync(join(out,'validation.json'),JSON.stringify(report,null,2)+'\n');
  try {
    report.source=identity(root);
    if(report.source.status) throw new Error('Checkout is dirty. Commit the candidate locally before validation.');
    if(baseRef) {
      if(!/^(?:[0-9a-f]{40}|origin\/main)$/.test(baseRef)) throw new Error('Use a full commit SHA or origin/main as --base.');
      report.base=git(root,'rev-parse',`${baseRef}^{commit}`);
      git(root,'merge-base','--is-ancestor',report.base,report.source.commit);
    }
    if(['release','workflow-parity'].includes(group)&&(!install||!report.base)) throw new Error('Release and workflow parity validation require --install and --base.');
    const plan=install ? installedSteps(steps) : steps;
    const isolated=join(out,'scratch','browser-source');
    if(plan.some(step=>step.isolated)) {
      // The clean index matches the recorded commit. Never install nested dependencies in src.
      mkdirSync(isolated,{recursive:true});
      git(root,'checkout-index','--all','--prefix='+isolated.split(sep).join('/')+'/');
    }
    let setupFailed=false;
    for(const [index,step] of plan.entries()) {
      const cwd=step.isolated ? isolated : root;
      const r=setupFailed?{id:step.id,suite:step.suite,status:'skipped',reason:'Dependency setup did not pass.'}:execStep(cwd,out,step,report.base,index,timeoutMs,{root:kitsRoot,sha:kitsSha});
      report.checks.push(r); if(step.suite==='setup'&&r.status!=='passed') setupFailed=true;
      save();
    }
    report.after=identity(root);
    report.sourceUnchanged=report.after.commit===report.source.commit&&report.after.tree===report.source.tree&&report.after.lockSha256===report.source.lockSha256&&!report.after.status;
    report.verdict=!report.sourceUnchanged||report.checks.some(x=>x.status==='failed')?'failed':report.checks.length&&report.checks.every(x=>x.status==='passed')?'passed':'blocked';
  } catch(error){report.error=error.message;report.verdict=report.checks.some(x=>x.status==='failed')?'failed':'blocked';}
  finally {report.endedAt=stamp();save();}
  return {report,out};
}
function parseArgs(args) {
  const out={}; for(let i=0;i<args.length;i++) {
    if(args[i]==='--install'){out.install=true;continue;}
    const key={'--group':'group','--report-dir':'reportDir','--base':'baseRef','--kits-root':'kitsRoot','--kits-sha':'kitsSha'}[args[i]];
    if(!key||!args[i+1]||args[i+1].startsWith('--')) throw new Error(`Invalid argument: ${args[i]}`);
    out[key]=args[++i];
  } return out;
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  try {const {report,out}=runValidation(parseArgs(process.argv.slice(2))); console.log(JSON.stringify({verdict:report.verdict,checks:report.checks.reduce((a,c)=>(a[c.status]=(a[c.status]??0)+1,a),{}),evidence:out,error:report.error??null},null,2));process.exitCode=report.verdict==='passed'?0:1;}
  catch(error){console.error(error.message);process.exitCode=1;}
}
