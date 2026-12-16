import assert from "node:assert/strict";
import { createEngine } from "../helpers/public-package-surface.mjs";
import {
  createInteractionKit,
  createInteractionTarget,
  createAffordanceState,
  createActivationProgress,
  createInteractionPrompt,
  createInteractionResult
} from "../../src/core-domains/interaction/kits/interaction-kit/index.js";

assert.equal(createInteractionTarget({ id: "door", action: "open" }).action, "open", "target stores action");
assert.equal(createAffordanceState({ locked: true }).locked, true, "affordance stores locked state");
assert.equal(createActivationProgress({ progress: 2, target: 2 }).complete, true, "activation marks complete");
assert.equal(createInteractionPrompt({ label: "Open" }).label, "Open", "prompt stores label");
assert.equal(createInteractionResult({ accepted: false }).accepted, false, "result stores accepted state");

const engine = createEngine({ kits: [createInteractionKit()] });
engine.n.interaction.setDescriptor("targets", "door", createInteractionTarget({ id: "door" }));
assert.equal(engine.n.interaction.getDescriptors("targets").door.id, "door", "core interaction descriptor update works");

console.log("core-interaction-kit piece smoke ok");

{
  const interaction = engine.n.interaction;
  const send = (frame, patch = {}) => interaction.stepInteractor({ id: 'pointer', frame, tracked: true, targetId: 'door', pressed: false, ...patch });
  assert.deepEqual(send(0).events.map(e => e.type), ['hover-enter']);
  assert.deepEqual(send(1, { pressed: true }).events.map(e => e.type), ['select']);
  const held = interaction.getSnapshot();
  assert.equal(send(1, { pressed: true }).duplicate, true);
  assert.throws(() => send(0), /Stale/);
  assert.deepEqual(send(2).events.map(e => e.type), ['release', 'activate']);
  interaction.loadSnapshot(held);
  assert.deepEqual(send(2, { tracked: false, pressed: true }).events.map(e => e.type), ['hover-exit', 'cancel']);
  assert.equal(send(3, { pressed: true }).state.heldTargetId, null, 'tracking recovery requires a release before selecting');
  send(4);
  assert.deepEqual(send(5, { pressed: true }).events.map(e => e.type), ['select']);
  assert.deepEqual(send(6, { targetId: 'other' }).events.map(e => e.type), ['hover-exit', 'hover-enter', 'release']);
  assert.throws(() => send(7, { pressed: 'true' }), /booleans/);
  interaction.reset();
  assert.equal(interaction.getState().interactors, undefined);
  assert.deepEqual(send(0, { intent: 'grab', pressed: true }).events.map(e => e.type), ['hover-enter', 'grab']);
  assert.deepEqual(send(1, { intent: 'grab' }).events.map(e => e.type), ['release']);
  const replay = interaction.getSnapshot();
  interaction.reset(); send(0, { intent: 'grab', pressed: true }); send(1, { intent: 'grab' });
  assert.deepEqual(interaction.getSnapshot(), replay);
}

{
  const { advanceInteractors } = await import('nexusengine/domains/interaction/runtime');
  const interaction = engine.n.interaction;
  const sample = (id, pressed = true, targetId = 'rail') => ({ id, intent: 'grab', targetId, pressed });
  const request = (frame, interactors, policy = {}) => ({ frame, interactors, targets: [{ id: 'rail', ...policy }] });
  const first = request(0, [sample('b'), sample('a')]);
  const expected = advanceInteractors(null, first);
  const types = result => result.events.map(e => [e.interactorId, e.type]);
  assert.deepEqual(types(expected), [['a','hover-enter'],['a','grab'],['b','hover-enter'],['b','denied']]);
  assert.deepEqual(interaction.stepInteractors(first), expected);
  const held = interaction.getSnapshot();
  const retry = interaction.stepInteractors(request(0, [...first.interactors].reverse()));
  assert.ok(retry.duplicate);
  assert.deepEqual(retry.events, []);
  assert.throws(() => interaction.stepInteractors(request(0, [])), /conflicting/);
  for (const bad of [
    request(1, [sample('a'),sample('a')]),
    request(1, [sample('b',true,NaN)]),
    request(1, [sample('b')], {maxHolders: 3}),
    request(1, [sample('b')], {intents:['fake']}),
    request(1, [sample('b')], {enabled:1})
  ]) assert.throws(() => interaction.stepInteractors(bad));
  assert.deepEqual(interaction.getSnapshot(), held);
  const run = () => {
    const step = (frame, samples, policy) => interaction.stepInteractors(request(frame,samples,policy));
    assert.deepEqual(types(step(1,[sample('a',true,null),sample('b')])), [['a','hover-exit']]);
    assert.deepEqual(types(step(2,[sample('a',true,null),sample('b',false)])), []);
    assert.deepEqual(types(step(3,[sample('a',false,null),sample('b')])), [['a','release'],['b','grab']]);
    const same = [sample('a'), sample('b')];
    assert.deepEqual(types(step(4,same,{maxHolders:2})),[['a','hover-enter'],['a','grab']]);
    assert.deepEqual(types(step(5,same)),[['b','hover-exit'],['b','cancel']]);
    assert.deepEqual(types(step(6,same,{enabled:false})),[['a','hover-exit'],['a','cancel']]);
    assert.ok(step(7,same).state.interactors.every(s => !s.heldTargetId));
    step(8,[sample('a',false),sample('b',false)]);
    assert.deepEqual(types(step(9,same,{intents:['select']})).filter(e=>e[1]==='denied'),[['a','denied'],['b','denied']]);
    step(10,[sample('b',false)]);
    step(11,[sample('b')]);
    assert.deepEqual(types(step(12,[sample('a')])),[['b','hover-exit'],['b','cancel'],['a','hover-enter'],['a','grab']]);
    assert.deepEqual(types(step(13,[{...sample('a'),tracked:false}])),[['a','hover-exit'],['a','cancel']]);
    assert.equal(step(14,[sample('a')]).state.interactors[0].heldTargetId,null);
    return interaction.getSnapshot();
  };
  const after = run();
  interaction.loadSnapshot(held);
  assert.deepEqual(run(), after);
  interaction.reset();
  assert.equal(interaction.getState().interactionFrame, undefined);
  engine.installKit(createInteractionKit());
  assert.equal(engine.n.interaction, interaction);
  assert.deepEqual(interaction.stepInteractors(first),expected);
  console.log('Interaction frame ownership, contention, cancellation, retries and replay ok');
}
