import { advanceSchedule, createScheduleState } from "./contracts.js";

export function createScheduleServices(baseApi, realtimeEvents) {
  const timers = new Set();
  function clear() {
    for (const timer of [...timers]) timer.fail(Error("Schedule reset"));
    timers.clear();
  }
  return {
    reset(payload) { clear(); return baseApi.reset(payload); },
    loadSnapshot(snapshot) {
      const result = baseApi.loadSnapshot(snapshot);
      clear();
      return result;
    },
    pendingTimers: () => timers.size,
    once(duration, complete, fail = () => {}, saved, progress) {
      if (typeof complete !== "function" || typeof fail !== "function")
        throw TypeError("Expected schedule callbacks");
      const elapsed = saved?.elapsed ?? 0;
      if (!Number.isFinite(duration) || duration < 0 ||
          !Number.isFinite(elapsed) || elapsed < 0 || elapsed > duration)
        throw RangeError("Invalid timer duration or elapsed time");
      if (!duration) {
        complete({ at: 0 });
        return { cancel() {}, snapshot: () => ({ elapsed: 0 }) };
      }
      // Reuse the deterministic cycle evaluator. Instances own the remaining
      // interval independently of the global schedule's repeating cycles.
      const state = createScheduleState({ cycles: [{ id: "once", interval: duration, repeat: false }] });
      state.elapsedSeconds = elapsed;
      progress?.(elapsed);
      const timer = {
        fail,
        advance(delta) {
          const next = advanceSchedule(state, { delta });
          state.elapsedSeconds = Math.min(duration, next.elapsedSeconds);
          progress?.(state.elapsedSeconds);
          if (next.occurrences.length) {
            timers.delete(timer);
            complete(next.occurrences[0]);
          }
        },
      };
      timers.add(timer);
      return { cancel: () => timers.delete(timer), snapshot: () => ({ elapsed: state.elapsedSeconds, remaining: duration - state.elapsedSeconds }) };
    },
    advance(command = {}) {
      let delta;
      const receipt = baseApi.applyCommand(command, (state, request) => {
        const advanced = advanceSchedule(state, request);
        delta = advanced.elapsedSeconds - state.elapsedSeconds;
        return { patch: { elapsedSeconds: advanced.elapsedSeconds, cycles: advanced.cycles, lastCycles: advanced.occurrences }, result: { occurrences: advanced.occurrences }, events: advanced.occurrences.map((occurrence) => ({ name: "cycle", payload: { occurrence } })) };
      });
      // Duplicate command IDs return cached receipts without calling the executor.
      if (delta > 0) for (const timer of [...timers]) {
        try { timer.advance(delta); }
        catch (error) { timers.delete(timer); timer.fail(error); }
      }
      if (delta !== undefined) for (const occurrence of receipt.result.occurrences)
        realtimeEvents?.dispatch("schedule.cycle", occurrence);
      return receipt;
    },
    setPaused(command = {}) {
      return baseApi.applyCommand(command, (_state, request) => ({ patch: { paused: request.paused === true }, result: { paused: request.paused === true } }));
    },
    setScale(command = {}) {
      return baseApi.applyCommand(command, (_state, request) => {
        const scale = Number(request.scale);
        if (!Number.isFinite(scale) || scale < 0) throw new TypeError("Schedule scale must be finite and nonnegative.");
        return { patch: { scale }, result: { scale } };
      });
    }
  };
}
