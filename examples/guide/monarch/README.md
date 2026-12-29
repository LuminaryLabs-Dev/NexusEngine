# Monarch worked examples

Run a single example or connect its output to another. Each `.nexus` file
names operations. Its adjacent JavaScript supplies or selects the services
that execute them. The numbers help find the corresponding lesson. They
have no meaning to the engine.

With [Node 24 and checkout dependencies](../../../README.md#start-here),
try this from the repository root.

```sh
node examples/guide/monarch/first092.mjs
```

Expect `crossed 1 3 right`. [Bellwake.nexus](Bellwake.nexus) checks the grip
and applies a decision. [092.mjs](092.mjs) supplies both operations.
Change the tick in a copy of [first092.mjs](first092.mjs) from 120 to 115.
Expect `mistimed 0 2 left`. You can stop at a working rule.

## Work outside the checkout

For exports, edits and browser builds, start at the checkout root in a POSIX
shell. The commands use the exact local engine, including any unpublished APIs.
The two particle definitions are needed only for the atlas.

```sh
scratch=$(mktemp -d)
archive=$(npm pack --ignore-scripts --silent --pack-destination "$scratch")
cp -R examples/guide/monarch "$scratch/lesson"
cp examples/factories/particles/particle-leaf.nexus "$scratch/lesson/"
cp examples/factories/particles/particle-parent.nexus "$scratch/lesson/"
cd "$scratch/lesson"
npm init -y
npm install --ignore-scripts --no-audit --no-fund "$scratch/$archive"
node --input-type=module -e 'console.log(import.meta.resolve("nexusengine"))'
```

The path should be inside the temporary project. Run subsequent commands
from that directory. Keep the original checkout open for the linked chapters.

## Choose a result

| Task | Command in the working copy | What to look for |
| --- | --- | --- |
| [078 · Discover a Kit](../../../docs/guide/chapters/14-runtime-and-simulation.md) | `node find078.mjs` then `node place078.mjs` | The registry precedes placement. East and west point to one object. |
| [078 · Run a mill](mill078.mjs) | `node mill078.mjs` | A repeated debit applies once. The second mill cannot afford to open. |
| [079 · Measure a grip](../../../docs/guide/chapters/15-custom-kits.md) | `node read079.mjs` | [A gauge](079.mjs) feeds [one consumer](measure.nexus). Bad units fail. The gap changes from 0.25 m to zero. |
| [080 · Reuse a post](../../../docs/guide/chapters/16-nexus-factories.md) | `node garden.mjs` | [The post](post.nexus) needs [two local operations](080.mjs). The near and far grips sit at 0.75 m and 2.25 m. |
| [080 · Choose a branch](offer.nexus) | `node offer.mjs` then `node docks.mjs` | The workshop selects repair. At the docks, east can cross and west must wait. |
| [080 · Diagnose or retry](inspect.mjs) | `node inspect.mjs` then `node recover.mjs` | The deliberate failure points to `pull`. The independent delivery test reconciles R7 once. |
| [089 · Check a route or pose](../../../docs/guide/chapters/17-assets-and-effects.md) | `node 089-route.mjs` or `node 089-pose.mjs` | Route assertions pass silently. The hand reaches X = 0.8 m at contact. |
| [089 · Export models](089.mjs) | `node 089.mjs` or `node 089.mjs --factory` | Pick one per fresh folder. Both reopen two GLBs and write `placements.json`. Existing files are protected. |
| [092 · Try measured reach](reach092.mjs) | `node reach092.mjs` after either export | Same tick, different grips. The low one crosses. The tall one is too far away. |
| [092 · Replay the game](check092.mjs) | `node check092.mjs` | Both endings, timing edges, a restored retry, conflicting content and three display schedules pass. |

## Export an effect without a game

Run `node 089-cue.mjs` to distinguish a birth event from a particle that
survives until the next frame. Install the encoder only in your working copy.

```sh
npm install --save-dev --save-exact pngjs@7.0.0
node atlas089.mjs
```

[The exporter](atlas089.mjs) first runs the leaf by itself. It then
reproduces the parent and samples ten ticks into `glint.png`. Expect a
flash, a transparent frame, five fading frames and three transparent frames.
Use a fresh directory for another export.

## Play Bellwake

Follow [the browser instructions](../../../docs/guide/chapters/18-playable-game.md#play-and-restore)
for the preview and static build. In the working copy the preview needs
`esbuild@0.28.2` and Python 3.

```sh
npm install --save-dev --save-exact esbuild@0.28.2
mkdir web
cp index.html Bellwake.nexus web/
npx --no-install esbuild play.mjs --bundle --format=esm --platform=browser --target=es2022 --outfile=web/play.js
python3 -m http.server 8042 --bind 127.0.0.1 --directory web
```

Open [the local dock](http://127.0.0.1:8042/). Press Q for left and Space at
the crest. Save with S, reload, then press L and P. Select right with E
and ring at the next crest. Two lights bring dawn. Restart with R.

[The preview](play.mjs) fetches the document, so copy changed rules into
`web` and reload. For `web-static`, [stage092.mjs](stage092.mjs) embeds the
document instead. Both use [the same keyboard and save logic](view092.mjs).
Stop the preview with Ctrl+C before leaving the exercise.
