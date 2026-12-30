# Build and Recover a Playable Game

Bring the ferry home in two crossings before three mistakes extinguish
the flames. Start with a working copy of `examples/guide/monarch/` from
[Run a Runtime or Simulation](14-runtime-and-simulation.md#make-a-working-copy). The game includes a default grip.
No sensor, exported model or additional game framework is required.

## Make one decision

```sh
node first092.mjs
node check092.mjs
```

Expect `crossed 1 3 right` and `Bellwake checks passed`. Follow this
first action from input to consequence.

1. `first092.mjs` submits `{id:"R17",tick:120,channel:"left"}` against a
   fresh attempt. A new press gets a fresh ID. A retry keeps the old one.
2. `Bellwake.nexus` binds the grip and rail to `keeper.reach`. The
   `hand.ok` output feeds `keeper.decide` along with the state, command,
   period and window. The document publishes `state`, `reply` and `cue`.
3. `092.mjs` resolves those two operations locally. The hand reaches
   one metre along +X at Y = 1.50 m. A rail or a grip farther than
   0.05 m from that segment gives `too far` without consuming a flame.
4. The rule accepts a clear channel within four ticks of a crest every
   120 ticks. At 60 Hz, tick 120 is a crest. Left succeeds and right
   becomes clear. From a fresh attempt, tick 115 on the left costs a
   flame. A blocked channel also costs one.

To try a real placement, run `node 089.mjs --factory` once in a fresh
working copy, then `node reach092.mjs`. The low and tall grips produce
different outcomes with identical timing. A wider window cannot correct
an unreachable target. The browser lesson uses the default grip.

## Play and restore

Use npm and Python 3 in the working copy. `play.mjs` fetches the rule.
`view092.mjs` owns the keyboard, clock, display and local save.
Keep `index.html`, `092.mjs` and `Bellwake.nexus` beside both modules.

```sh
npm install --save-dev --save-exact esbuild@0.28.2
mkdir web
cp index.html Bellwake.nexus web/
npx --no-install esbuild play.mjs --bundle --format=esm \
  --platform=browser --target=es2022 --outfile=web/play.js
python3 -m http.server 8042 --bind 127.0.0.1 --directory web
```

Open `http://127.0.0.1:8042/`. If the dock stays at loading, check that
both `play.js` and `Bellwake.nexus` load from this directory.

- Press **Q** for left, then **Space** at `CREST`. Expect one light.
- Press **S** to save, reload the page and press **L**. Expect one
  light and a paused attempt. Saves belong to the same browser origin.
- Press **P** to resume, **E** for right and **Space** at the next crest.
  Two lights end the attempt at `dawn`.
- Press **R** to restart. Choose right while left is clear and press
  and release **Space** three times. Expect `dark`. Restart again.

The browser reconstructs a short log of completed commands against the
same prepared lock. The headless check separately resends R17 after
restore. A duplicate returns the old answer without a second cue.
Changing the channel under the same ID must fail. A moving grip would
also need the accepted observation saved with each command. In a shared
session send retries to the authoritative writer and reconcile by
revision before replaying pending inputs.

## Change a rule without changing the host

The checks replay the same commands under simulated 30, 60 and 144 Hz
display schedules. In a separate working copy change `defaults.window` in `Bellwake.nexus`
to 2. Ticks 117 and 3 now miss, while 118 and 2 hit. In `check092.mjs`
change `[115,116,4,5]` to `[117,118,2,3]`, change `[116,4]` to `[118,2]`
and pass `true,120,2` instead of `true` at the end of both `decide` calls.
Rerun the check. Keep the original case. Reject an old save on a lock
mismatch unless a migration has been tested.

## Deliver the same rule as a static build

Stop the preview server with Ctrl+C. Use the original working copy
with esbuild installed. The preview fetches its rule at runtime.
The static planner needs a recognized entry and rejects that fetch.
`stage092.mjs` bundles the document and the same view into
`stage/index.js`. Start without an existing `stage` directory.

```sh
node stage092.mjs
npx --no-install nexusengine inspect ./stage
npx --no-install nexusengine plan ./stage --profile native-preferred \
  --target web-static > plan.json
node -e 'const p=require("./plan.json");
console.log(p.id,p.targets.map(t=>[t.status,t.entry,t.executionMode,t.errors]))'
```

Review the plan for the selected files and target. Expect `ready`,
`index.js`, `javascript` and no target errors. If blocked, address the
reported dependency and plan again. Keep plan, receipt and artifacts
outside the input. Once the exact reviewed plan is approved, run the
following with a fresh output directory.

```sh
PLAN=$(node -p 'require("./plan.json").id')
npx --no-install nexusengine build ./stage --profile native-preferred \
  --target web-static --out "$PWD/artifact" --approve-plan "$PLAN" > receipt.json
node -p 'require("./receipt.json").status'
```

After `succeeded`, serve just the delivered directory.

```sh
python3 -m http.server 8043 --bind 127.0.0.1 \
  --directory "artifact/web-static/${PLAN#sha256:}"
```

Open `http://127.0.0.1:8043/` and repeat the play and restore steps at
this new origin. The rule should run without a separate document request.
This checks one JavaScript delivery route. Evaluate other targets with
**Build Projects And Targets**.

For another district, reuse the grip check and supply different placement
data. For an endless ferry route, change the game's end condition and
record completed trips. Keep the same input and retry semantics. Ask a
new player to get the ferry home unaided. Watch where the player looks
after a miss before changing timing, feedback or difficulty.

## Host a shared sequence

Open `examples/portable/sequences/Play.nexus` to follow one tick from
input to a shared result. Its six imports handle spawning, inventory,
objectives, checkpoints, doors and deadlines. Change the input bindings,
speed, timing or item order independently. Supply a navigation graph and
matching node IDs for the spawn, items and exit.

From the checkout root, a local Node application can host the sequence.

```js
import { createServer } from "node:http";
import { resolve } from "node:path";
import { createEngine } from "nexusengine";
import { createMultiplayerHost } from "nexusengine/kits/network/http/server";

const source = resolve("examples/portable/sequences/Play.nexus");
const session = await createEngine().open(source, { mount: false, inputs: { commands: [] } });
const host = createMultiplayerHost({ sequence: session.prepared, maxPeers: 2 });
const server = createServer((req, res) => {
  if (!host.handle(req, res)) res.writeHead(404).end();
});
server.listen(4189, "127.0.0.1");
process.once("SIGINT", () => {
  host.close();
  server.close();
  session.dispose();
});
```

Serve your application from the same origin. Import `connectMultiplayer` from
`nexusengine/kits/network/http/client` in the browser. Supply an
`onSnapshot(frame, peerId)` callback and read `frame.state.players[peerId]`.
After connection, send `client.send({ type: "go", node: "post" })` and
`client.send({ type: "act" })` on arrival. Close the client when leaving.
The host assigns identities and advances time. Positions come from the
navigation graph. Peer messages cannot set another player's position.

Use `examples/portable/District.nexus` for seeded roads, planting, buildings
and navigation. Inspect its placements and rejected slots. Set
`"edits": {"lot-1-1": {"moduleId": "warehouse"}}` to change a single lot.
`examples/portable/Crew.nexus` supplies reusable scene pieces.

Set `playback.quality.reflections` to `"auto"`, `"on"` or `"off"` in a
configured scene. Auto adjusts local capture detail under frame pressure.
On keeps the configured detail. Off releases local captures and leaves
direct lights intact.
