import assert from "node:assert/strict";
import {createEngine} from "nexusengine";
import {host,p} from "./core-physics-qualification-host.mjs";

const engine=host(), {n}=engine;
const installed=engine.kits.length,ids=new Set();
for (const name of ["Integration","Execution","Determinism","Recovery","Articulation","Provider","Diagnostics"]) {
  const manifests=p["PHYSICS_"+name.toUpperCase()+"_KIT_MANIFESTS"];
  const kits=p["createPhysics"+name+"Domain"]();
  for (const manifest of manifests) {
    const factory=(await import("nexusengine"+manifest.source.publicSubpath.slice(1)))[manifest.source.exportName];
    assert.equal(factory,p[manifest.source.exportName]);
    const kit=kits.find(k=>k.id===manifest.id),service=n[manifest.apiName];
    assert(kit && service && !ids.has(kit.id));
    ids.add(kit.id);
    assert.deepEqual([...kit.requires].sort(),[...manifest.requires].sort());
    assert.equal(service.getContract().id,manifest.id);
    for (const method of service.getContract().methods) assert.equal(typeof service[method],"function");
    const snapshot=service.getSnapshot();
    service.loadSnapshot(snapshot);
    assert.throws(()=>service.update({bogus:true}));
    assert.throws(()=>createEngine({domainKits:false,kits:[factory()]}),/missing token/);
    for (const token of manifest.requires) {
      const providers=engine.kits.filter(k=>k.provides?.includes(token));
      assert(providers.length,token);
      const reduced=engine.kits.map(k=>({...k,provides:k.provides?.filter(x=>x!==token)}));
      assert.throws(()=>createEngine({domainKits:false,kits:reduced}),error=>error.message.includes(token));
    }
    engine.installKit(factory());
  }
}
assert.equal(ids.size,49);
assert.equal(engine.kits.length,installed);
assert.equal(engine.kits.filter(k=>k.id==="physics-provider-contract-kit").length,1);
console.log(JSON.stringify({installed,newKits:ids.size}));
