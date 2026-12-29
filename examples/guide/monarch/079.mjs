import {defineDomainServiceKit} from "nexusengine";

export function bindGauge() {
  let readSample;
  const kit = (domain, fields) => defineDomainServiceKit({
    id: domain + "-kit", domain, version: "1.0.0",
    stability: "test", stateless: true, ...fields
  });
  function read() {
    if (!readSample) throw Error("unbound");
    const s = readSample();
    if (s?.unit !== "mm" || !Number.isSafeInteger(s.value))
      throw TypeError("expected integer millimetres");
    return s.value / 1000;
  }
  function measure(engine, y) {
    if (!Number.isFinite(y)) throw TypeError("invalid target");
    return y - engine.n.heightGauge.read();
  }
  const gauge = kit("height-gauge", {
    provides: ["n:height-gauge", "sample:height"],
    createApi: () => ({read})
  });
  const gap = kit("vertical-gap", {
    requires: ["sample:height"], provides: ["n:vertical-gap"],
    createApi: ({engine}) => ({
      measure: y => measure(engine, y)
    }),
    operations: [{
      id: "dock.measure", version: "1",
      inputs: {target: "number"}, outputs: {gap: "number"},
      execute: ({target}, run) => ({
        gap: run.engine.n.verticalGap.measure(target)
      })
    }]
  });
  return {gauge, gap, bind: fn => { readSample = fn; }};
}
