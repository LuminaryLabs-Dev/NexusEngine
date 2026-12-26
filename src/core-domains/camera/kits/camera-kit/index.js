import { createDomainKit } from "../../../domain-kit.js";
import { createCameraSmoothingService } from "./smoothing.js";

export * from "./smoothing.js";

const smoothingByWorld = new WeakMap();

async function playShake(effect, target, run) {
  const camera = run.engine.n.camera.smoothing;
  const { duration, amplitude = 0.12, frequency = 9, id = target.cameraId ?? "main" } = effect;
  if (!camera.hasController(id) || ![duration, amplitude, frequency].every(Number.isFinite) ||
      duration < 0 || amplitude < 0 || frequency <= 0)
    throw TypeError("Expected a camera controller, duration, amplitude and frequency");
  const handle = run.watch((complete, fail, saved) => {
    const timer = run.engine.n.schedule.once(duration, complete, fail, saved, elapsed => {
      const t = elapsed * frequency * 2 * Math.PI;
      const envelope = amplitude * (1 - elapsed / duration) ** 2;
      camera.setOffset(run.operationId, id, [1,1.37,0.73].map(n => envelope * Math.sin(n*t)));
    });
    return {
      snapshot: timer?.snapshot,
      cancel() {
        timer?.cancel();
        camera.setOffset(run.operationId, id, null);
      },
    };
  });
  await run.wait(handle);
  return { kind: "shake", id, duration };
}

export function createCameraKit(config = {}) {
  const customCreateApi = config.createApi;
  const customInstall = config.install;

  function smoothingSystem(world) {
    const smoothing = smoothingByWorld.get(world);
    if (!smoothing) return;
    smoothing.update(Math.max(0, Number(world.__nexusClock?.delta ?? 0)));
  }

  return createDomainKit({
    ...config,

    manifestId: "camera-descriptor-kit",
    operations: [{
      id: "camera.shake", version: "1", effect: "shake", play: playShake,
      inputs: { duration: "number" },
      optionalInputs: { trigger: "object", amplitude: "number", frequency: "number", id: "string" }, outputs: { completed: "object" },
      async execute({ duration, trigger, ...settings }, run) {
        const completed = await playShake({ ...run.context.camera, ...settings, duration }, {}, run);
        return { completed };
      },
    }, ...(config.operations ?? [])],
    id: config.id ?? "camera-descriptor-kit",

    domainPath: config.domainPath ?? "n:camera",

    parentDomainPath: config.parentDomainPath ?? null,
    domain: "camera",

    apiName: config.apiName ?? "camera",
    purpose: "Camera targets, follow modes, smoothing, shake, FOV policy, camera volumes, occlusion policy, and XR/head boundaries.",
    owns: ["camera targets", "follow modes", "camera smoothing state", "shake descriptors", "FOV policy", "camera volumes", "occlusion policy", ...(config.owns ?? [])],
    doesNotOwn: ["renderer camera object", "raw XR session", ...(config.doesNotOwn ?? [])],
    services: [...(config.services ?? []), "smoothing"],
    systems: [
      ...(config.systems ?? []),
      { phase: config.smoothingPhase ?? "resolve", name: "cameraSmoothingSystem", system: smoothingSystem }
    ],
    createApi(context) {
      const smoothing = createCameraSmoothingService(config.smoothing ?? {});
      smoothingByWorld.set(context.world, smoothing);
      const customApi = customCreateApi?.(context) ?? {};
      return {
        ...customApi,
        smoothing,
        getSnapshot() {
          const base = context.baseApi.getSnapshot();
          return { ...base, services: { ...(base.services ?? {}), smoothing: smoothing.getSnapshot() } };
        },
        loadSnapshot(snapshot = {}) {
          const base = context.baseApi.loadSnapshot(snapshot);
          if (snapshot.services?.smoothing) smoothing.loadSnapshot(snapshot.services.smoothing);
          return { ...base, services: { ...(base.services ?? {}), smoothing: smoothing.getSnapshot() } };
        },
        reset(payload = {}) {
          const base = context.baseApi.reset(payload);
          smoothing.reset(payload.smoothing ?? {});
          return { ...base, services: { ...(base.services ?? {}), smoothing: smoothing.getSnapshot() } };
        }
      };
    },
    install(context) { customInstall?.(context); },
    metadata: { ...(config.metadata ?? {}), piecesFirst: true, promotedServices: ["camera-smoothing"] }
  });
}
