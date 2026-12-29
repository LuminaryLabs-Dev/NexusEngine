import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createEngine} from "nexusengine";
import {bindGauge} from "./079.mjs";

const e = createEngine({kits: []});
const {gauge, gap, bind} = bindGauge();
assert.throws(() => e.installKit(gap), /missing token/);
e.installKit(gauge);
e.installKit(gap);
assert.equal(e.n.ownerOf("n:vertical-gap"), gap.id);
const seq = e.n.sequence;
const source = readFileSync(new URL("measure.nexus",
  import.meta.url), "utf8");
const plan = seq.prepare(source);
const ask = () => plan.run({eye: 1.5});
assert.throws(() => e.n.verticalGap.measure(1.5), /unbound/);
bind(() => ({unit: "mm", value: 1250}));
assert.deepEqual(await ask(), {metres: 0.25});
bind(() => ({unit: "m", value: 1.25}));
assert.throws(() => e.n.heightGauge.read(), /millimetres/);
bind(null);
assert.throws(() => e.n.heightGauge.read(), /unbound/);
bind(() => ({unit: "mm", value: 1500}));
assert.deepEqual(await ask(), {metres: 0});
console.log("Grip gaps in metres", 0.25, 0);
