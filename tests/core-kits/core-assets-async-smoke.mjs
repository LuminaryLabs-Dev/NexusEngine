import test from "node:test";
import assert from "node:assert/strict";
import { createEngine } from "../../src/engine.js";
import { createAssetRegistryKit } from "../../src/core-domains/asset/kits/asset-kit/index.js";

const engine = createEngine({ kits: [createAssetRegistryKit()] });
const assets = engine.n.asset;
let loads = 0;
assets.registerProvider({
  id: "fixture",
  async load(asset, context) {
    loads += 1;
    context.updateProgress(1, 2, "loading");
    context.updateProgress(2, 2, "ready");
    return { portable: { id: asset.id, value: asset.metadata.value }, metadata: { fixture: true } };
  }
});
assets.registerAsset({ id: "base", type: "json", providerId: "fixture", metadata: { value: 1 } });
assets.registerAsset({ id: "dependent", type: "json", providerId: "fixture", dependencies: ["base"], metadata: { value: 2 } });
const receipt = await assets.request("dependent");
assert.equal(receipt.targetId, "dependent");
assert.equal(loads, 2);
assert.deepEqual(assets.getValue("dependent"), { id: "dependent", value: 2 });
assert.equal(assets.getStatus("dependent"), "ready");
structuredClone(assets.getSnapshot());
console.log("core assets async smoke passed");

test("asset transitions retain shared resources and dispose abandoned loads",async()=>{
  const {createAssetResidency}=await import("nexusengine/domains/asset");
  const released=[];
  let late,started;
  const pending=new Promise(r=>started=r);
  const manager=createAssetResidency({concurrency:2,release:v=>released.push(v),
    load:({id})=>id==="late"?new Promise(resolve=>{late=resolve;started();}):id});
  await manager.transition(["shared","old","shared"]);
  const first=manager.transition(["shared","late"]);
  await pending;
  const next=manager.transition(["shared","new"]);
  late("late");
  await assert.rejects(first,{name:"AbortError"});
  assert.deepEqual((await next).keys,["new","shared"]);
  assert.deepEqual(released,["late","old"]);
  await manager.dispose();await manager.dispose();
  assert.deepEqual(released,["late","old","shared","new"]);
});
