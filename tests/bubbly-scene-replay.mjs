import assert from 'node:assert/strict';
import { createSceneRuntime } from 'nexusengine/kits/simulation/configured-scene-runtime';
import { compositionFor } from 'nexusengine/kits/simulation/configured-scene-runtime/composition';

const bindings = { avatar: { player: true } };
function scene(compactFrameReceipts) {
  return createSceneRuntime({
    bindings, composition: compositionFor(bindings).tree,
    settings: { compactFrameReceipts, seconds: 60, goal: 1, bounds: 80 }
  }, { avatar: { position: [0,0,0] } });
}
const tick = game => game.step(1/60, { x: 1, y: 0 });
for (const compact of [false, true]) {
  const game = scene(compact);
  for (let i = 0; i < 24; i++) tick(game);
  const saved = game.getSnapshot();
  for (const api of ['actionLocomotion','worldContact']) {
    assert.equal(Object.keys(saved.apis[api].operationReceipts).length, compact ? 1 : 24);
  }
  tick(game);
  const expected = game.getSnapshot();
  game.loadSnapshot(saved);
  tick(game);
  assert.deepEqual(game.getSnapshot(), expected);
  game.reset();
  assert.equal(game.state.elapsed, 0);
}
