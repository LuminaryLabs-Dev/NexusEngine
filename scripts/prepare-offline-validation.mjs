#!/usr/bin/env node
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync, realpathSync, readdirSync, existsSync, createReadStream } from 'node:fs';
import { resolve, join, relative, isAbsolute, sep, dirname, basename } from 'node:path';
import { pathToFileURL } from 'node:url';
const git=(root,args)=>execFileSync('git',args,{cwd:root,encoding:'utf8',maxBuffer:32*1024*1024}).trim();
function checkRepo(root,sha){root=realpathSync(root);assert.equal(realpathSync(git(root,['rev-parse','--show-toplevel'])),root);assert.match(sha,/^[0-9a-f]{40}$/);assert.equal(git(root,['rev-parse','HEAD']),sha);assert.equal(git(root,['rev-parse','--is-shallow-repository']),'false');assert.equal(git(root,['status','--porcelain=v1','--untracked-files=all']),'');assert.ok(!git(root,['ls-files','-v']).split('\n').some(x=>/^[a-zS] /.test(x)));return root;}
const outside=(root,path)=>{const r=relative(root,path);return r==='..'||r.startsWith('..'+sep)||isAbsolute(r);};
async function hashFile(file){const h=createHash('sha256');for await(const chunk of createReadStream(file))h.update(chunk);return h.digest('hex');}
function npm(root,args){const cli=process.env.npm_execpath;assert.ok(cli||process.platform!=='win32','Launch through npm on Windows.');execFileSync(cli?process.execPath:'npm',cli?[cli,...args]:args,{cwd:root,stdio:'inherit'});}
export async function prepareOffline({engine,kits,editor,output,includeDependencies=false}){
  const repos={NexusEngine:engine,'NexusEngine-Kits':kits,'NexusEngine-Editor':editor};
  for(const repo of Object.values(repos))repo.root=checkRepo(repo.root,repo.sha);
  output=join(realpathSync(dirname(resolve(output))),basename(resolve(output)));for(const repo of Object.values(repos))assert.ok(outside(repo.root,output),'Output must be outside all source checkouts');
  mkdirSync(output);const canonical=realpathSync(output);for(const repo of Object.values(repos))assert.ok(outside(repo.root,canonical));
  const report={schema:'nexusengine.offline-validation/1',createdAt:new Date().toISOString(),node:process.version,source:Object.fromEntries(Object.entries(repos).map(([name,r])=>[name,r.sha])),dependencies:'not-prepared',artifacts:{},result:'blocked'};
  try {
    for(const [name,r] of Object.entries(repos)){
      git(r.root,['archive','--format=tar.gz',`--prefix=${name}/`,`--output=${join(output,name+'-source.tar.gz')}`,r.sha]);
      writeFileSync(join(output,name+'.sha'),r.sha+'\n');
    }
    git(engine.root,['bundle','create',join(output,'NexusEngine.bundle'),'HEAD']);
    git(engine.root,['bundle','verify',join(output,'NexusEngine.bundle')]);
    if(includeDependencies){
      npm(engine.root,['ci','--ignore-scripts','--no-audit','--no-fund']);
      assert.ok(existsSync(join(engine.root,'node_modules')));
      execFileSync('tar',['-czf',join(output,'engine-node-modules.tar.gz'),'-C',engine.root,'node_modules'],{stdio:'inherit'});
      const verification=join(output,'verification-tools');mkdirSync(verification);
      writeFileSync(join(verification,'package.json'),JSON.stringify({name:'nexus-physics-verification',private:true,type:'module',dependencies:{three:'0.180.0','@dimforge/rapier3d-compat':'0.19.0'}},null,2)+'\n');
      npm(verification,['install','--package-lock-only','--ignore-scripts','--no-audit','--no-fund']);npm(verification,['ci','--ignore-scripts','--no-audit','--no-fund']);
      execFileSync('tar',['-czf',join(output,'verification-tools.tar.gz'),'-C',output,'verification-tools'],{stdio:'inherit'});
      report.dependencies='prepared';
    }
    for(const repo of Object.values(repos))checkRepo(repo.root,repo.sha);
    for(const name of readdirSync(output).sort())if(/\.(sha|bundle|tar\.gz)$/.test(name))report.artifacts[name]=await hashFile(join(output,name));
    writeFileSync(join(output,'SHA256SUMS'),Object.entries(report.artifacts).map(([name,hash])=>`${hash}  ${name}`).join('\n')+'\n');
    report.result='passed';report.scope=includeDependencies?'source-and-dependency-recovery':'source-recovery-only';
  }catch(error){report.error=error.message;throw error;}
  finally{writeFileSync(join(output,'offline-validation.json'),JSON.stringify(report,null,2)+'\n');}
  return report;
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  const args=process.argv.slice(2),options={};try{for(let i=0;i<args.length;i++){const key=args[i];if(key==='--include-dependencies'){options.includeDependencies=true;continue;}if(!['--engine','--kits','--editor','--output'].includes(key))throw new Error(`Unknown option ${key}`);const name=key.slice(2);if(name==='output')options.output=args[++i];else options[name]={root:args[++i],sha:args[++i]};}assert.ok(options.engine&&options.kits&&options.editor&&options.output,'Usage: --engine <root> <sha> --kits <root> <sha> --editor <root> <sha> --output <external-new-dir> [--include-dependencies]');console.log(JSON.stringify(await prepareOffline(options),null,2));}catch(error){console.error(error.message);process.exitCode=1;}
}
