# Connect a Sensor with Custom Kits

A grip is 1.50 m above the dock. A device reports a hand at 1,250 mm.
The hand is 0.25 m below the grip. To decide whether the keeper can ring,
the game also needs horizontal reach and obstruction information. Keep
that decision separate from measuring a height.

## Find the missing capability

If both positions are already in metres in the same space, subtract their
heights directly. For obstruction, look up a Physics query. For an existing
service returning inches or a different coordinate frame, adapt the sample
at the boundary. A replaceable instrument is a reason to isolate the
reading behind a small Kit.

The runnable example uses the public `defineDomainServiceKit` constructor
to create two services local to the application. They can be installed
without changing the engine catalog.

## Read and replace the gauge

Use the working copy from [Run a Runtime or Simulation](14-runtime-and-simulation.md#make-a-working-copy). The files are
in `examples/guide/monarch/` in the repository. From the working copy, run
`node read079.mjs`. Expect `Grip gaps in metres 0.25 0`.

| File | What to follow |
| --- | --- |
| `079.mjs` | `bindGauge()` supplies a gauge, a gap Kit and a binding function. The gauge requires integer millimetres and returns metres. |
| `read079.mjs` | The caller installs the gauge before the gap Kit. The gauge provides `sample:height`. The gap Kit requires it. |
| `measure.nexus` | The `compare` step sends `input.eye` to the `target` port of `dock.measure`. The document publishes `compare.gap` as `metres`. |

The direct call `e.n.verticalGap.measure(1.5)` and the Sequence consume
the same installed gauge. A positive value means the target is higher.
Zero is a valid measurement.

Try another provider in the working copy. Append these lines to
`read079.mjs` where `bind` and `ask` are already in scope, then rerun it.

```js
bind(() => ({unit: "mm", value: 1750}));
assert.deepEqual(await ask(), {metres: -0.25});
```

The same prepared document now reads a hand above the target. Neither
the document nor its caller needs to know how the device was connected.

## Diagnose the first failure

- **Installation rejects a missing token.** Install the gauge before the
  consumer. Confirm `e.n.ownerOf("n:vertical-gap")` returns the gap Kit ID.
- **Preparation cannot resolve the step.** Inspect
  `e.n.sequence.discoverOperations()` for `dock.measure` on this engine
  and compare the version and ports with the document.
- **The gauge reports `unbound`.** The host must supply a reading.
  On disconnect use `bind(null)` so the old provider cannot answer.
- **A value has the wrong sign or scale.** Check units, origin, up axis,
  parent transforms and sample time. The sample explicitly rejects
  metres labeled `m` and fractional millimetres.

For tracked input, convert the device pose to the dock frame once. Tag it
with the simulation tick, hand ID and connection generation. Reject late
readings from a previous connection. On restore, bind a fresh device and
wait for valid tracking. To replay an earlier decision, retain its accepted
sample rather than reading today's device.

For an existing consumer, replay one known sample against both versions
and compare the published number, errors and disconnect behavior. When
the question becomes whether the hand can reach the pull, continue with
**Build and Recover a Playable Game**.
