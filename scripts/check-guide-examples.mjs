import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {copyFileSync, cpSync, mkdtempSync, readFileSync, rmSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {join} from "node:path";
import {PNG} from "pngjs";

// Use a disposable copy within the checkout for self-resolution of the package.
// No network requests, builds, overwriting lesson assets or new dependencies.
const root = fileURLToPath(new URL("../",import.meta.url));
const run = (cwd,file,...args) => execFileSync(process.execPath,[file,...args],
  {cwd, encoding:"utf8", timeout:90000});
const tmp = mkdtempSync(join(root,".guide-examples-"));
try {
  const lesson = join(tmp,"lesson");
  cpSync(join(root,"examples/guide/monarch"),lesson,{recursive:true});
  for (const name of ["particle-parent.nexus","particle-leaf.nexus"]) {
    copyFileSync(join(root,"examples/factories/particles",name),join(lesson,name));
  }
  const example = (file,...args) => run(lesson,file + ".mjs",...args);
  assert.match(run(root,"examples/guide/domain.mjs","n:object:placement","object-placement-kit"),
    /createObjectPlacementKit/);
  assert.match(example("find078"),/object-registry-kit.*object-placement-kit/s);
  assert.match(example("place078"),/east post\s+west post/);
  assert.match(example("mill078"),/20, 17, 20, 'open'.*'declined', 4, 'closed'/);
  assert.match(example("read079"),/0\.25 0/);
  assert.match(example("offer"),/cross\s+repair/);
  assert.match(example("docks"),/east: 'cross', west: 'wait'/);
  assert.match(example("garden"),/near: 0\.75, far: 2\.25/);
  assert.match(example("inspect"),/cap\.unknown/);
  assert.match(example("recover"),/R7 reconciled once/);
  for (const file of ["089-route","089-pose","089-cue"]) example(file);
  run(tmp,join(lesson,"089.mjs"));
  example("089","--factory");
  const measurements = folder => JSON.parse(readFileSync(join(folder,"placements.json"),"utf8"))
    .map(({id,top,eye,grip}) => ({id,top,eye,grip}));
  assert.deepEqual(measurements(lesson),measurements(tmp));
  example("atlas089");
  const image = PNG.sync.read(readFileSync(join(lesson,"glint.png")));
  assert.deepEqual([image.width,image.height],[640,64]);
  const alpha = Array(10).fill(0);
  for (let i=0;i<image.data.length;i+=4) {
    const f = Math.floor(((i/4) % image.width)/64);
    alpha[f] = Math.max(alpha[f],image.data[i+3]);
  }
  assert.deepEqual(alpha,[128,0,213,170,128,85,42,0,0,0]);
  assert.match(example("first092"),/crossed 1 3 right/);
  assert.match(example("reach092"),/low-pull crossed.*tall-pull too far/s);
  assert.match(example("check092"),/Bellwake checks passed/);
  console.log("Monarch examples passed, including both GLB sources, transparent frames and replay.");
} finally {
  rmSync(tmp,{recursive:true,force:true});
}
