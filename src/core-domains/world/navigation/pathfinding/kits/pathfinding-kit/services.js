import { cloneSerializableState } from "../../../../../../foundation/serializable-state.js";
import { createAStarPathfinder, resolveNavigationAdapter } from "./contracts.js";

// Resolve requested turns once. Retargeting finishes the occupied edge first.
function planRoutes({ navigation, requests, routes }) {
  const next = new Map(Object.entries(structuredClone(routes)));
  if (!requests.length) return Object.fromEntries(next);
  const adapter = resolveNavigationAdapter("navmesh3d", { graph3d: navigation });
  const finder = createAStarPathfinder({ adapter });
  const points = new Map(navigation.nodes.map(({ id, position }) => [id, position]));
  for (const { peerId, from, type, node, x, z } of requests) {
    const path = next.get(peerId) ?? { at: from, route: [], yaw: 0 };
    if (!points.has(path.at)) continue;
    if (type === "go" && points.has(node)) {
      const edge = path.route.slice(0, 1);
      const start = points.get(edge[0] ?? path.at);
      const found = finder.findPath({ start, goal: points.get(node) });
      if (found.status !== "resolved") continue;
      path.route = edge.concat(found.nodes.slice(1).map(n => n.id));
    } else if (type === "step" && !path.route.length && Number.isInteger(x) &&
               Number.isInteger(z) && Math.abs(x) + Math.abs(z) === 1) {
      const [a, , b] = points.get(path.at);
      const turn = adapter.neighbors({ id: path.at }).find(({ position }) =>
        Math.sign(position.x - a) === x && Math.sign(position.z - b) === z);
      if (!turn) continue;
      path.route = [turn.id];
    } else continue;
    next.set(peerId, path);
  }
  return Object.fromEntries(next);
}

export function createPathfindingServices({ baseApi, engine, config }) {
  function sources(request) {
    const navmesh = engine.n?.navmesh;
    return {
      walkability: request.walkability ?? config.walkability,
      navmesh2d: request.navmesh2d ?? navmesh?.getNavMesh?.(),
      graph3d: request.graph3d ?? navmesh?.getGraph?.()
    };
  }
  return {
    planRoutes,
    setMode(command = {}) {
      return baseApi.applyCommand(command, (_state, request) => {
        const mode = String(request.mode ?? "");
        if (!["grid", "navmesh2d", "navmesh3d"].includes(mode)) throw new TypeError(`Unsupported pathfinding mode ${mode}.`);
        return { patch: { mode }, result: { mode } };
      });
    },
    requestPath(command = {}) {
      return baseApi.applyCommand(command, (state, request) => {
        const mode = String(request.mode ?? state.mode);
        const adapter = resolveNavigationAdapter(mode, sources(request), request.options ?? {});
        const result = createAStarPathfinder({ adapter }).findPath({ start: request.start, goal: request.goal });
        const path = { id: String(request.id ?? request.operationId), mode, start: cloneSerializableState(request.start), goal: cloneSerializableState(request.goal), ...result };
        const resolved = result.status === "resolved";
        return {
          patch: {
            mode,
            lastPath: path,
            paths: [...state.paths, path].slice(-Math.max(1, Number(config.historyLimit ?? 20))),
            resolvedCount: state.resolvedCount + (resolved ? 1 : 0),
            failedCount: state.failedCount + (resolved ? 0 : 1)
          },
          result: path,
          events: [{ name: resolved ? "pathResolved" : "pathFailed", payload: { path } }]
        };
      });
    },
    lastPath() {
      return cloneSerializableState(baseApi.getState().lastPath);
    },
    listPaths() {
      return cloneSerializableState(baseApi.getState().paths);
    }
  };
}

export function createNavigationQuery(api) {
  if (!api || typeof api.getSnapshot !== "function") throw new TypeError("Navigation query requires a Pathfinding API.");
  return Object.freeze({ snapshot: () => api.getSnapshot(), lastPath: () => api.lastPath(), paths: () => api.listPaths() });
}
