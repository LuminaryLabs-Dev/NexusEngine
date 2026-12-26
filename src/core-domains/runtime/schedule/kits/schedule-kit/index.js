import { createDomainKit } from "../../../../domain-kit.js";
import { createScheduleServices } from "./services.js";
import { createScheduleState, normalizeScheduleConfig } from "./contracts.js";

export { advanceSchedule, createScheduleState, normalizeScheduleConfig } from "./contracts.js";

export function createScheduleKit(config = {}) {
  const normalized = normalizeScheduleConfig(config);
  return createDomainKit({ ...config,
    operations: [
      {
        id: "schedule.timer", version: "1",
        inputs: { duration: "number" }, optionalInputs: { start: "object" }, outputs: { handle: "handle" },
        execute({ duration }, run) {
          const handle = run.watch((complete, fail, saved) =>
            run.engine.n.schedule.once(duration, complete, fail, saved));
          return { handle };
        },
      },
      ...(config.operations ?? []),
    ],
    manifestId: "schedule-kit", id: config.id ?? "schedule-kit", domain: "schedule", domainPath: "n:runtime:schedule", parentDomainPath: "n:runtime", apiName: "schedule", requires: ["n:runtime"], provides: ["n:runtime:schedule", "schedule:cycles"], config: normalized, initialState: createScheduleState(normalized), eventNames: ["configured", "updated", "reset", "snapshotLoaded", "cycle"], createApi({ baseApi, realtimeEvents }) { return createScheduleServices(baseApi, realtimeEvents); }, metadata: { rendererAgnostic: true, historicalSource: "src/schedule-kit.js@a9adca5" } });
}

export default createScheduleKit;
