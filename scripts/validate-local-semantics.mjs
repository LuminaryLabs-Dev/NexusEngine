import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
const mode=process.argv[2];
function walk(dir, visit) {for(const entry of readdirSync(dir,{withFileTypes:true})){const p=join(dir,entry.name);visit(p,entry);if(entry.isDirectory())walk(p,visit);}}
function syntax(dir){walk(dir,(p,e)=>{if(e.isDirectory())assert.notEqual(e.name,'subdomains',`Retired semantic path: ${p}`);else if(e.name.endsWith('.js'))execFileSync(process.execPath,['--check',p],{stdio:'inherit'});});}
const paths=m=>new Set(m.subdomains.map(x=>x.identity.domainPath));
const requirePaths=(actual,expected)=>{for(const p of expected)assert.ok(actual.has(p),`Missing ${p}`);};
if(mode==='preflight'){
  for(const tool of ['pdfinfo','pdftotext','pdftoppm'])execFileSync(tool,['-v'],{stdio:'inherit'});
}else if(mode==='portable'){
  const banned=/RapierRigidBody|PhysX|THREE\.|HTMLCanvasElement|GPUCanvasContext|WebGLRenderingContext|GPUBuffer/;
  for(const p of ['physics/body','physics/shape','physics/collider','physics/detection','render/surface'])walk('src/core-domains/'+p,(file,e)=>{if(e.isFile())assert.ok(!banned.test(readFileSync(file,'utf8')),`Backend boundary: ${file}`);});
}else if(mode==='compute'||mode==='gpu'){
  syntax('src/core-domains/compute');
  const {computeDomainManifest}=await import('../src/core-domains/compute/domain.manifest.js');assert.equal(computeDomainManifest.domainPath,'n:compute');
  if(mode==='gpu'){
    syntax('src/core-domains/host/gpu'); syntax('src/core-domains/render');
    execFileSync(process.execPath,['--check','src/core-domains/render/contracts/visual-contributions.js'],{stdio:'inherit'});
    const {hostDomainManifest}=await import('../src/core-domains/host/domain.manifest.js');const {renderDomainManifest}=await import('../src/core-domains/render/domain.manifest.js');
    requirePaths(paths(hostDomainManifest),['n:host:gpu','n:host:gpu:device','n:host:gpu:resource','n:host:gpu:synchronization','n:host:gpu:recovery']);
    const compute=paths(computeDomainManifest);requirePaths(compute,['n:compute:dispatch','n:compute:host','n:compute:host:execution:gpu','n:compute:host:execution:gpu:vulkan','n:compute:host:execution:gpu:opengl']);
    for(const x of compute)assert.ok(!x.startsWith('n:compute:host:execution:gpu:webgpu:'),'Concrete WebGPU execution belongs to external providers');
    const render=paths(renderDomainManifest);requirePaths(render,['n:render:execution','n:render:execution:gpu','n:render:pipeline']);
    for(const x of render)assert.ok(!x.startsWith('n:render:execution:gpu:webgpu:'),'Concrete WebGPU execution belongs to external providers');
    for(const kit of renderDomainManifest.publicKits)assert.ok(!kit.source.module.includes('/subdomains/'));
  }
}else throw new Error('Use preflight, portable, compute or gpu.');
console.log(`${mode}: semantic and boundary checks passed`);
