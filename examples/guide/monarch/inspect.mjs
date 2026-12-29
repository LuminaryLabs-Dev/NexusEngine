import assert from "node:assert/strict";
import {source, postHost} from "./080.mjs";
const api = postHost();
const doc = source();
const inputs = {height:2};
const op = api.discoverOperations().find(
  entry => entry.id === "sequence.select");
assert.ok(op);
const report = api.lint(doc, {inputs, describe:true});
assert.ok(report.ok, JSON.stringify(report.diagnostics));
console.log(report.plan.waves.map(w => w.map(s => s.step.id)));
const bad = structuredClone(doc);
bad.steps[1].bind.height = "cap.unknown";
const failure = api.lint(bad, {inputs});
assert.equal(failure.ok, false);
console.log(failure.diagnostics[0]);

const job = api.prepare(doc);
const a = await job.run(inputs, {record:true});
const copy = postHost(true).prepare(doc);
const replay = await copy.reproduce(a.receipt);
assert.deepEqual(replay.outputs, a.outputs);
assert.deepEqual(a.outputs, {top:2.25, eye:1.5});
assert.throws(() => api.prepare(doc, {lock:"wrong"}));
console.log(a.outputs);
