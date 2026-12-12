import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdtempSync, writeFileSync, readFileSync, existsSync, mkdirSync } from 'node:fs';
import { join, basename } from 'node:path';
import { tmpdir } from 'node:os';
import { createHash } from 'node:crypto';
const root=process.cwd(),out=process.env.NEXUSENGINE_VALIDATION_EVIDENCE??mkdtempSync(join(tmpdir(),'nexus-package-consumer-'));
const workspace=mkdtempSync(join(out,'clean-consumer-'));
const cli=process.env.npm_execpath;
function npm(args,cwd,allowJson=false){const command=cli?process.execPath:'npm';const a=cli?[cli,...args]:args;const r=spawnSync(command,a,{cwd,encoding:'utf8',maxBuffer:64*1024*1024});if(r.stderr)process.stderr.write(r.stderr);assert.equal(r.status,0,`npm ${args.join(' ')} failed: ${r.error?.message??r.stdout}`);if(allowJson)return JSON.parse(r.stdout);process.stdout.write(r.stdout);}
const [packed]=npm(['pack','--json','--ignore-scripts','--pack-destination',workspace],root,true);assert.ok(packed.filename&&basename(packed.filename)===packed.filename);
const tar=join(workspace,packed.filename);assert.ok(existsSync(tar));
const consumer=join(workspace,'app');mkdirSync(consumer);writeFileSync(join(consumer,'package.json'),JSON.stringify({name:'nexus-clean-consumer',private:true,type:'module',dependencies:{nexusengine:`file:../${packed.filename}`}},null,2)+'\n');
npm(['install','--package-lock-only','--ignore-scripts','--no-audit','--no-fund'],consumer);npm(['ci','--ignore-scripts','--no-audit','--no-fund'],consumer);
const installed=JSON.parse(readFileSync(join(consumer,'node_modules/nexusengine/package.json'),'utf8'));assert.equal(installed.name,'nexusengine');assert.equal(installed.version,packed.version);
const lock=JSON.parse(readFileSync(join(consumer,'package-lock.json'),'utf8'));assert.equal(lock.packages['node_modules/nexusengine'].integrity,packed.integrity,'Installed package integrity must match packed artifact');
// Execute the same public contract tests outside the repository. No checkout
// paths or fallback resolution to development modules are permitted here.
const cases = ['descriptors', 'registry', 'integration', 'public'];
const checks = [];
for (const group of ['helpers', 'core-domains']) {
  mkdirSync(join(consumer, 'tests', group), { recursive: true });
}
const fixture = 'tests/helpers/physics-constraints-fixture.mjs';
copyFileSync(join(root, fixture), join(consumer, fixture));
const suites = [
  ...['normalization', ...cases].map(name => 'constraints-' + name),
  'render-contact-geometry',
  'linear-solver',
  'queries'
].map(name => 'physics-' + name);
suites.push('camera-frame', 'render-execution', 'surface-frame-scene', 'render-motion');
for (const name of suites) {
  const test = `tests/core-domains/core-${name}.mjs`;
  copyFileSync(join(root, test), join(consumer, test));
  // The descriptor suite imports the normalization regression.
  if (name === 'physics-constraints-normalization') continue;
  const run = spawnSync(process.execPath, [test], { cwd: consumer, encoding: 'utf8' });
  process.stdout.write(run.stdout ?? '');
  process.stderr.write(run.stderr ?? '');
  assert.equal(run.status, 0, `Installed ${test} failed`);
  checks.push({ test, result: 'passed', sha256: createHash('sha256').update(readFileSync(join(consumer, test))).digest('hex') });
}
const hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
writeFileSync(join(workspace,'package-proof.json'),JSON.stringify({schema:'nexusengine.clean-consumer-proof/1',version:installed.version,packageSha256:hash(tar),lockSha256:hash(join(consumer,'package-lock.json')),checks,scope:'Installed Constraints descriptors, normalization, registry, lifecycle, public factories, integration, contact transitions, indexed geometry, joint rows, spatial queries, camera frames, lighting and render graph execution. External solver proof is separate.'},null,2)+'\n');
console.log('Clean independent consumer proof retained in validation evidence.');
