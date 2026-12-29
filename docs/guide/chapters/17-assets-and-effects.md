# Export Assets and Effects

Start with a model, a route, a pose or an effect. Each can be inspected
on its own. Use the fresh working copy of `examples/guide/monarch/`
described in [Run a Runtime or Simulation](14-runtime-and-simulation.md#make-a-working-copy). Keep the editable files
and measurements together when handing a result to another project.

## Reopen the grip the player will reach

Run `node 089.mjs` to use explicit dimensions. Alternatively, run
`node 089.mjs --factory` to obtain the same dimensions from `post.nexus`
and `080.mjs`. Choose one per working copy. The exporter refuses to
overwrite a previous result. Use another fresh copy for comparisons.

The example builds a support and a pull in the Authoring project. It
writes two GLBs, imports the bytes into fresh projects, then saves the
measurements in `placements.json`. Positive Y is up, in metres. The
support is centred at X = 0.95 and its foot sits on Y = 0.

| File | Top | Centre of the grip in dock space | Collider ID |
| --- | --- | --- | --- |
| `low.glb` | 2.25 | [0.80, 1.50, 0] | `low-pull` |
| `tall.glb` | 3.25 | [0.80, 2.50, 0] | `tall-pull` |

If the foot floats, inspect the parent transform and units. A centred
2.25 m beam needs its centre at Y = 1.125 m. If the hand misses, compare
the world position of the named grip with the collider at the contact
tick. A local mesh origin alone cannot settle either question.

Keep the file revision and collider ID with the measurements. With
`placements.json` in the same directory, `node reach092.mjs` sends each
grip into the same crossing rule. Expect `low-pull crossed` and
`tall-pull too far`. These are alternate versions of one dock. To
place both in a scene, give each its own placement and target.

## Separate approach, contact and feedback

| Command | What to look for |
| --- | --- |
| `node 089-route.mjs` | Exits silently. Road to pier to bell costs two steps. Blocking the pier gives `no-path`. Reopening restores cost two. |
| `node 089-pose.mjs` | The hand reaches X = 0.40, 0.80 and 0.40 m at 0.25, 0.50 and 0.75 s. Tick 30 at 60 Hz matches the low grip. |
| `node 089-cue.mjs` | One tick can contain birth and death with no surviving particle to draw. The longer spark survives across multiple samples. |

A route through a graph still needs physical clearance. Check the full
hand volume against surrounding rails and the actual movement path.
For a rigged character, inspect the shoulder and elbow at contact as
well as the wrist. If a valid ring looks silent, first compare the
accepted event with the next frame the player actually saw.

## Export a standalone particle strip

The working copy includes `particle-leaf.nexus` and
`particle-parent.nexus` from `examples/factories/particles/`. The leaf
normalizes a spark. The parent schedules the child one tick after the
flash dies. Install the PNG encoder in this working copy.

```sh
npm install --save-dev --save-exact pngjs@7.0.0
node atlas089.mjs
```

Expect particle counts `1, 0, 12, 12, 12, 12, 12, 0, 0, 0`. Read
`glint.png` left to right as ten 64 × 64 cells at 60 Hz. The pivot
is (32, 40) pixels from the top left of each cell. The second cell and
the final three cells are transparent. The sparks fade across cells
three through seven. Preserve the seed, timing and source definitions
so you can reproduce the strip.

For delivery, compare the decoded effect over light and dark surfaces.
Watch the transition back to frame one in the consuming material. Match
camera, lighting and exposure between revisions. Record the actual
render provider and frame times on the intended device. A CPU projection
can verify the strip, while depth, blending and timing depend on that host.
