import {buildBullet} from "./physics/bullet-provider.mjs";
import {writeConstraintProof} from "./physics/constraint-review.mjs";
import assert from 'node:assert/strict';
import { spawnSync, execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdtempSync, realpathSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, basename, relative, isAbsolute, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
const hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const git=(root,...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8',maxBuffer:32*1024*1024}).trim();
function exact(root,sha){root=realpathSync(root);assert.equal(realpathSync(git(root,'rev-parse','--show-toplevel')),root);assert.match(sha,/^[0-9a-f]{40}$/);assert.equal(git(root,'rev-parse','HEAD'),sha);assert.equal(git(root,'rev-parse','--is-shallow-repository'),'false');assert.equal(git(root,'status','--porcelain=v1','--untracked-files=all'),'');assert.ok(!git(root,'ls-files','-v').split('\n').some(x=>/^[a-zS] /.test(x)));return root;}
function npm(root,args,json=false){const cli=process.env.npm_execpath;assert.ok(cli||process.platform!=='win32','Launch via npm on Windows');const r=spawnSync(cli?process.execPath:'npm',cli?[cli,...args]:args,{cwd:root,encoding:'utf8',maxBuffer:64*1024*1024});if(r.stderr)process.stderr.write(r.stderr);assert.equal(r.status,0,`npm ${args.join(' ')} failed: ${r.error?.message??r.stdout}`);if(json)return JSON.parse(r.stdout);process.stdout.write(r.stdout);}
export function validateExternalKits({suite="gpu",engineRoot=process.cwd(),kitsRoot,kitsSha,output=process.env.NEXUSENGINE_VALIDATION_EVIDENCE??tmpdir()}={}){
  assert.ok(suite === "gpu" || suite === "physics", "Unsupported external provider suite");
  const command = "test:" + suite;
  const engineSha=git(engineRoot,'rev-parse','HEAD');engineRoot=exact(engineRoot,engineSha);kitsRoot=exact(kitsRoot,kitsSha);
  const parent=realpathSync(output);for(const root of [engineRoot,kitsRoot]){const r=relative(root,parent);assert.ok(r==='..'||r.startsWith('..'+sep)||isAbsolute(r),'Evidence directory must be outside both source checkouts');}
  const workspace=mkdtempSync(join(parent,'nexus-external-kits-'));const [pack]=npm(engineRoot,['pack','--ignore-scripts','--json','--pack-destination',workspace],true);assert.equal(basename(pack.filename),pack.filename);
  const tarball=join(workspace,pack.filename);const app=join(workspace,'kits');mkdirSync(app);const archive=join(workspace,'kits-source.tar');
  git(kitsRoot,'archive','--format=tar',`--output=${archive}`,kitsSha);execFileSync('tar',['-xf',archive,'-C',app]);
  const pkgPath=join(app,'package.json'),lockPath=join(app,'package-lock.json');const originalLockSha256=hash(lockPath);const pkg=JSON.parse(readFileSync(pkgPath,'utf8'));
  assert.ok(pkg.devDependencies?.nexusengine,'Kits must declare the Engine dependency');assert.ok(pkg.scripts?.[command], 'Missing Kits script ' + command);
  pkg.devDependencies.nexusengine=`file:../${pack.filename}`;writeFileSync(pkgPath,JSON.stringify(pkg,null,2)+'\n');
  // Re-resolve the candidate package in a disposable workspace; preserve the original checkout and lock.
  npm(app,['install','--package-lock-only','--ignore-scripts','--no-audit','--no-fund']);npm(app,['ci','--ignore-scripts','--no-audit','--no-fund']);
  const lock=JSON.parse(readFileSync(lockPath,'utf8')),installed=JSON.parse(readFileSync(join(app,'node_modules/nexusengine/package.json'),'utf8'));
  assert.equal(installed.name,'nexusengine');assert.equal(installed.version,pack.version);assert.equal(lock.packages['node_modules/nexusengine'].integrity,pack.integrity,'Installed package integrity must match candidate tarball');
  const binding = suite === 'physics' && process.env.NEXUSENGINE_RAPIER_MODULE;
  if (binding) assert.ok(isAbsolute(binding), 'Native Rapier module must be an absolute path');
  const bindingHash = binding ? hash(binding) : null;
  npm(app,['run',command]);
  let handover,native;
  if (suite === 'physics') {
    if(process.env.NEXUS_BULLET_ARCHIVE) {
      native=buildBullet(process.env.NEXUS_BULLET_ARCHIVE,workspace);
    }
    // Resolve both Rapier and the scene fixture in the extracted installation.
    const verifier = join(engineRoot,'tests/providers/rapier-handover.mjs');
    const runtimeSuite = join(engineRoot,'tests/providers/physics-runtime.mjs');
    const results = join(workspace,'runtime-profile.json');
    const run = spawnSync(process.execPath, ['--input-type=module', '-e', `
      import stock from '@dimforge/rapier3d-compat';
      import * as scene from './tests/physics/fixture.mjs';
      const Rapier = scene.rapier ?? stock;
      const {verifyRapierHandover} = await import(process.argv[1]);
      await verifyRapierHandover(Rapier, scene);
      import { createPhysicsRuntimeAdapter } from '@luminarylabs/nexusengine-kits/physics-runtime-adapter-kit';
      import { createRapierPhysicsProvider } from '@luminarylabs/nexusengine-kits/rapier-physics-provider-kit';
      import { writeFileSync } from 'node:fs';
      const {verifyPhysicsRuntime,measureNativeConstraints} = await import(process.argv[2]);
      const result = await verifyPhysicsRuntime({...scene,createAdapter:createPhysicsRuntimeAdapter,
        createProvider:engine=>createRapierPhysicsProvider({RAPIER:Rapier,normalizeBodyState:engine.n.physicsBodyState.normalize})});
      writeFileSync(process.argv[3],JSON.stringify(result));
      if(process.argv[5]) {
        const {createBulletProvider}=await import(process.argv[4]);
        const {createEngine}=await import("nexusengine");
        const physics=await import("nexusengine/domains/physics");
        const provider=await import("nexusengine/domains/physics/provider");
        const info=JSON.parse(process.argv[5]);
        const cases=await measureNativeConstraints({createEngine,physics,provider,
          createProvider:n=>createBulletProvider(info.binary,n)});
        writeFileSync(process.argv[6],JSON.stringify({cases,provider:info}));
      }
    `, pathToFileURL(verifier).href, pathToFileURL(runtimeSuite).href, results,
      pathToFileURL(join(engineRoot,"scripts/physics/bullet-provider.mjs")).href,
      native?JSON.stringify(native):"",join(workspace,"native-readback.json")], { cwd: app, encoding: 'utf8' });
    process.stdout.write(run.stdout ?? '');
    process.stderr.write(run.stderr ?? '');
    assert.equal(run.status, 0, 'External physics runtime or measurement failed');
    const runtime = JSON.parse(readFileSync(results,'utf8'));
    if (binding) {
      assert.equal(hash(binding), bindingHash, 'Rapier module changed during validation');
      assert.equal(runtime.profile.breakMeasurement, 'native-joint-impulse');
      assert.deepEqual(runtime.profile.projected, []);
      for (const kind of ['cone-twist', 'spring', 'limit', 'motor', 'drive'])
        assert.ok(runtime.profile.native.includes(kind), 'Missing native joint ' + kind);
    }
    handover = { bindingHash, verifierSha256: hash(verifier), runtimeSuiteSha256:hash(runtimeSuite),
      checkedRuntime: runtime, resets: 100, replayTicks: 60, result: 'passed' };
  }
  exact(engineRoot,engineSha);
  exact(kitsRoot,kitsSha);
  const report = {
    schema: `nexusengine.external-kits-${suite}-proof/1`, engineSha, kitsSha,
    archive:pack.filename,native,enginePackageSha256:hash(tarball), originalKitsLockSha256:originalLockSha256, consumerLockSha256:hash(lockPath),
    test:'npm run ' + command, result:'passed', handover,
    scope: suite === 'physics'
      ? (native?'Rapier runtime and handover plus native Bullet constraint measurements in an isolated host.':'Rapier runtime tests and staged host replacement. No in-place provider swap or other backend qualification.')
      : 'Existing provider mock-device GPU fixtures only; no physical GPU certification.'
  };
  if(native)report.metrics=writeConstraintProof(workspace,report,engineRoot);
  console.log("External proof directory",workspace);
  writeFileSync(join(workspace,'external-kits-proof.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));return report;
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){try{validateExternalKits({kitsRoot:process.argv[2],kitsSha:process.argv[3],suite:process.argv[4]});}catch(error){console.error(error.message);process.exitCode=1;}}
