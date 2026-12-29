# Reuse a .nexus Factory

A post needs a cap and a hanging grip. One dock needs a short post and
another needs a tall one. Keep the relationship between the parts in
one document. Supply a different height at each use.

Use the working copy of `examples/guide/monarch/` from [Run a Runtime or Simulation](14-runtime-and-simulation.md#make-a-working-copy). Each command below starts in that directory.

## Follow the height through the document

Read `post.nexus` alongside `080.mjs`. Node resolves the public engine
imports. The example host supplies the two operations `extend` and `hang`.
The document supplies the input, step order through bindings and the
outputs that a consumer may use.

```sh
node --input-type=module <<'JS'
import {openPost} from "./080.mjs";
const post = openPost();
for (const height of [2, 3]) console.log(await post.run({height}));
JS
```

| Height in metres | `cap.height` adds 0.25 | `pull.height` subtracts 0.75 |
| --- | --- | --- |
| 2 | `top` 2.25 | `eye` 1.50 |
| 3 | `top` 3.25 | `eye` 2.50 |

If the short grip is at 1.25, check the second binding. Sending
`input.height` directly to `pull` skips the cap. A valid number can
still be the wrong input.

## Reuse a child or choose an action

- `node garden.mjs` calls one imported `post.nexus` from two steps in the
  same parent. The near and far grips are 0.75 and 2.25 m. Set only the far
  input to 3.25. The far grip rises to 2.75 and the near one stays put.
  Keep `postHost()` so both local operations are available.
- `node offer.mjs` runs `offer.nexus` with different labels. It prints
  `cross` and `repair`. The installed `sequence.select` picks a value.
  Decide which action is permitted before spending resources.
- `node docks.mjs` supplies the same child through a map of imported
  documents. East selects `cross` and west selects `wait`. Swap the two
  readiness inputs and the decisions reverse.

Use `definitions` to keep a child inside its parent or `imports` to share
its version across documents. A step binds values such as `input.height`.
Use `{"value":"cross"}` for a literal string and `after` to express order
without passing a value.

The default `All` flow joins independent work as dependencies allow.
`Linear` follows declaration order. `FirstFinished` lets the first terminal
outcome win, including failure. `FirstSuccess` allows another branch to
succeed. In the checkout, run `node examples/kit-integration/adventure.mjs`
and try `tunnel` before the 20-second deadline. Let time run out on a
second attempt. The host advances time. `Crossing.nexus` owns the race.

## Check the result and recover a delivery

```sh
node inspect.mjs
node recover.mjs
```

The first script prints `cap` before `pull`. The deliberate bad reference
`cap.unknown` fails on the `height` binding of `pull`. The original still
produces the correct dimensions. Its recorded result reproduces through
a detached resolver, and the wrong lock is refused.

The second script prints `R7 reconciled once`. After a lost reply, it
checks the journal, destination and bytes of the existing delivery. A
second exclusive write fails safely. Reproducing a calculation alone
cannot establish whether an external write happened. For an interrupted
wait, restore the active session, matching lock, clock and owner snapshots
before advancing it.

To turn the measured dimensions into geometry, use `node 089.mjs --factory`
in a fresh copy as described in **Export Assets and Effects**. For operation
and flow contracts, read `docs/sequence-production.md`.
