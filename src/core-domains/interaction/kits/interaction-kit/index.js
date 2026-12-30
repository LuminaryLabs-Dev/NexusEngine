import { createDomainKit } from "../../../domain-kit.js";
import { advanceInteractor, advanceInteractors } from './interactors.js';
export { advanceInteractor, advanceInteractors } from './interactors.js';

export * from "./targets.js";
export * from "./affordances.js";
import { resolveCommands } from "./activation.js";
export * from "./activation.js";
export * from "./prompts.js";
export * from "./results.js";

function identity(value) {
  if (typeof value?.id !== "string" || !value.id) throw TypeError("An interaction needs an entity ID");
  return value.id;
}

const entry = {
  id: "interaction.waitForEnter", version: "1",
  inputs: { entity: "object", zone: "object" }, outputs: { event: "object" },
  async execute({ entity, zone }, run) {
    const actor = identity(entity), region = identity(zone);
    const handle = run.watchEvent("physics.sensor.enter", ({ pair }) =>
      (pair?.colliderAId === actor && pair.colliderBId === region) ||
      (pair?.colliderAId === region && pair.colliderBId === actor));
    return { event: await run.wait(handle) };
  },
};

const watch = {
  id: "interaction.watch", version: "1",
  inputs: { target: "object", player: "object" }, optionalInputs: { start: "object", action: "string", hand: "string" },
  outputs: { handle: "handle" },
  execute({ target, player, action = "activate", hand }, run) {
    const actor = identity(player), object = identity(target);
    return { handle: run.watchEvent("interaction." + action, event =>
      (event.playerId ?? event.interactorId) === actor && event.targetId === object &&
        (hand === undefined || hand === event.interactorId), { field: "targetId", value: object }) };
  },
};

// Shared by the installed kit and hosts using the standalone frame reducer.
export function publishInteractionEvents(router, events, playerId) {
  for (const event of events) {
    const payload = playerId == null ? event : { ...event, playerId };
    router.dispatch("interaction." + event.type, payload);
  }
}

export function createInteractionKit(config = {}) {
  const extendApi = config.createApi;
  return createDomainKit({
    ...config,

    manifestId: "interaction-kit",
    operations: [entry, watch, ...(config.operations ?? [])],
    id: config.id ?? "interaction-kit",

    domainPath: config.domainPath ?? "n:interaction",
    domain: "interaction",

    apiName: config.apiName ?? "interaction",
    purpose: "Targets, affordances, activation progress, prompts, semantic requirements, and interaction completion events.",
    owns: ["targets", "affordances", "activation progress", "prompts", "interaction completion events"],
    doesNotOwn: ["raw input device handling", "renderer UI implementation"],
    createApi(context) {
      const { baseApi, engine, realtimeEvents } = context;
      const publishEvents = publishInteractionEvents.bind(null, realtimeEvents);
      const publish = (result, request) => {
        if (!result.duplicate) publishEvents(result.events, request.playerId);
        return structuredClone(result);
      };
      return {
        resolveCommands,
        publishEvents,
        // Accept the existing Physics contact-persistence diff, including sensor transitions.
        routeContacts(transitions) {
          const sensor = engine.n.physicsSensorEnter;
          if (!sensor) throw Error("Sensor routing requires the Physics sensor-enter kit");
          for (const manifold of sensor.select(transitions)) {
            realtimeEvents.dispatch("physics.sensor.enter", manifold);
          }
        },
        stepInteractors(request) {
          const result = advanceInteractors(baseApi.getState().interactionFrame, request);
          if (!result.duplicate) baseApi.update({ interactionFrame: result.state });
          return publish(result, request);
        },
        stepInteractor(request) {
          const records = baseApi.getState().interactors ?? {};
          const previous = Object.hasOwn(records, request.id) ? records[request.id] : null;
          if (!previous && Object.keys(records).length >= 32) throw new RangeError('Interactor capacity reached.');
          const result = advanceInteractor(previous, request);
          if (!result.duplicate) baseApi.update({ interactors: { ...records, [request.id]: result.state } });
          return publish(result, request);
        },
        ...(typeof extendApi === 'function' ? extendApi(context) : {})
      };
    },
    metadata: {
      ...(config.metadata ?? {}),
      piecesFirst: true
    }
  });
}
