function normalizeInput(request) {
  const { id, frame, tracked = true, pressed = false, targetId = null, intent = 'select' } = request;
  if (typeof id !== 'string' || !id.trim() || id.length > 128) throw new TypeError('Interactor id is required.');
  if (!Number.isSafeInteger(frame) || frame < 0) throw new TypeError('Interactor frame must be a nonnegative safe integer.');
  if (typeof tracked !== 'boolean' || typeof pressed !== 'boolean') throw new TypeError('Interactor tracking and pressed must be booleans.');
  if (targetId !== null && (typeof targetId !== 'string' || !targetId.trim() || targetId.length > 128)) throw new TypeError('Interactor target must be an identity or null.');
  if (!['select', 'grab'].includes(intent)) throw new TypeError('Unsupported interaction intent.');
  return { id, frame, tracked, pressed, targetId, intent };
}

/** Pure semantic interaction. Hosts supply query results; Core performs no hit tests. */
export function advanceInteractor(previous, request) {
  const input = normalizeInput(request);
  const { id, frame, tracked, pressed, targetId, intent } = input;
  if (previous && frame <= previous.frame) {
    if (frame === previous.frame && JSON.stringify(previous.input) === JSON.stringify(input)) return { state: structuredClone(previous), events: [], duplicate: true };
    throw new TypeError('Stale or conflicting interactor frame.');
  }
  if (previous?.heldTargetId && previous.intent !== intent) throw new TypeError('Release before changing interaction intent.');
  const hoverTargetId = tracked ? targetId : null;
  let blockedUntilRelease = previous?.blockedUntilRelease === true || (!tracked && (pressed || previous?.pressed));
  if (tracked && !pressed) blockedUntilRelease = false;
  const down = tracked && pressed && !blockedUntilRelease;
  let heldTargetId = previous?.heldTargetId ?? null;
  const events = [];
  const emit = (type, target) => { if (target) events.push({ type, interactorId: id, targetId: target, frame }); };
  if (previous?.hoverTargetId !== hoverTargetId) {
    emit('hover-exit', previous?.hoverTargetId);
    emit('hover-enter', hoverTargetId);
  }
  if (heldTargetId && !down) {
    const held = heldTargetId;
    emit(tracked ? 'release' : 'cancel', held);
    if (tracked && intent === 'select' && held === hoverTargetId) emit('activate', held);
    heldTargetId = null;
  }
  if (down && !previous?.pressed && hoverTargetId) {
    heldTargetId = hoverTargetId;
    emit(intent === 'grab' ? 'grab' : 'select', heldTargetId);
  }
  return { state: { id, frame, intent, pressed: down, blockedUntilRelease: Boolean(blockedUntilRelease), hoverTargetId, heldTargetId, input }, events, duplicate: false };
}

const byId = (a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0;

function uniqueRecords(records, limit) {
  if (!Array.isArray(records) || records.length > limit) throw new RangeError('Invalid interaction batch size.');
  const ids = new Set();
  for (const { id } of records) {
    if (typeof id !== 'string' || !id.trim() || id.length > 128 || ids.has(id)) {
      throw new TypeError('A unique interaction identity is required.');
    }
    ids.add(id);
  }
  return [...records].sort(byId);
}

function targetPolicy({ id, maxHolders = 1, enabled = true, intents = ['grab', 'select'] }) {
  if (![1, 2].includes(maxHolders) || typeof enabled !== 'boolean' ||
      !Array.isArray(intents) || intents.some(intent => !['grab', 'select'].includes(intent))) {
    throw new TypeError('Invalid interaction target policy.');
  }
  return { id, maxHolders, enabled, intents: [...new Set(intents)].sort() };
}

/**
 * Resolve a complete frame in one ownership scope. Hosts provide hits and every
 * eligible target, including existing holds. Omission removes a participant.
 * Send tracked:false for temporary loss so reacquisition needs a fresh press.
 */
export function advanceInteractors(previous, { frame, interactors, targets }) {
  if (!Number.isSafeInteger(frame) || frame < 0) throw new TypeError('Invalid interaction frame.');
  const input = {
    interactors: uniqueRecords(interactors, 32).map(sample => normalizeInput({ ...sample, frame })),
    targets: uniqueRecords(targets, 4096).map(targetPolicy)
  };
  if (previous && frame <= previous.frame) {
    if (frame === previous.frame && JSON.stringify(input) === JSON.stringify(previous.input)) {
      return { state: structuredClone(previous), events: [], duplicate: true };
    }
    throw new TypeError('Stale or conflicting interaction frame.');
  }
  const policies = new Map(input.targets.map(target => [target.id, target]));
  const old = new Map((previous?.interactors ?? []).map(state => [state.id, state]));
  const holders = new Map();
  const events = [], pending = [], states = [];
  const eligible = (id, intent) => {
    const target = policies.get(id);
    return target?.enabled && target.intents.includes(intent);
  };
  const reserve = id => {
    const count = holders.get(id) ?? 0;
    if (count >= policies.get(id).maxHolders) return false;
    holders.set(id, count + 1);
    return true;
  };

  // Reserve continuing holds before new presses, even when the pointer moved.
  for (const sample of input.interactors) {
    const prior = old.get(sample.id);
    old.delete(sample.id);
    const held = prior?.heldTargetId;
    const revoked = held && (!sample.tracked || !eligible(held, prior.intent) ||
      (sample.pressed && !reserve(held)));
    const hit = eligible(sample.targetId, sample.intent);
    const step = advanceInteractor(prior, revoked
      ? { id: sample.id, frame, tracked: false, intent: prior.intent }
      : { ...sample, frame, targetId: hit ? sample.targetId : null });
    states.push(step.state);
    if (!held && step.state.heldTargetId) pending.push(step);
    else events.push(...step.events);
    if (!revoked && sample.targetId != null && !hit && step.state.pressed && !prior?.pressed) {
      events.push({ type: 'denied', interactorId: sample.id, targetId: sample.targetId, frame });
    }
  }
  for (const prior of old.values()) {
    events.push(...advanceInteractor(prior, { id: prior.id, frame, tracked: false, intent: prior.intent }).events);
  }
  for (const { state, events: changes } of pending) {
    if (!reserve(state.heldTargetId)) {
      state.heldTargetId = null;
      changes.find(event => event.type === state.intent).type = 'denied';
    }
    events.push(...changes);
  }
  return { state: { frame, input, interactors: states }, events, duplicate: false };
}
