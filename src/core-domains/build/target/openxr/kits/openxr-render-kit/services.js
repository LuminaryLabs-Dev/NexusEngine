import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

export function createOpenXrRenderService() {
  return Object.freeze({
    async writeNative(root, project, entry, frame) {
      const files = project?.files ?? [];
      const pkg = JSON.parse(files.find(file => file.path === "package.json")?.bytes.toString() ?? "{}");
      const config = pkg.nexusengineBuild;
      entry ??= pkg.module;
      let game = "";
      const vertices = [];
      if (config?.xrScene != null) {
        const asset = files.find(file => file.path === config.xrScene && !file.source);
        if (!asset || !Array.isArray(config.assets) || !config.assets.includes(asset.path))
          throw new Error("XR scene must be a declared project asset.");
        const { meshes } = JSON.parse(asset.bytes.toString());
        if (!Array.isArray(meshes) || !meshes.length) throw new Error("Missing XR meshes.");
        let total = 0;
        for (const { positions, indices, color } of meshes) {
          if (!Array.isArray(positions) || positions.length % 3 || !positions.every(x => Number.isFinite(x) && Number.isFinite(Math.fround(x))) ||
              !Array.isArray(indices) || !indices.length || indices.length % 3 || !Array.isArray(color) ||
              color.length !== 3 || !color.every(x => Number.isFinite(x) && x >= 0 && x <= 1))
            throw new Error("Invalid XR mesh.");
          total += indices.length;
          if (total > 1000000) throw new Error("XR vertex budget exceeded.");
          for (const i of indices) {
            if (!Number.isSafeInteger(i) || i < 0 || i >= positions.length / 3) throw new Error("Invalid XR index.");
            vertices.push(...positions.slice(i * 3, i * 3 + 3), ...color, -1, -1);
          }
        }
      }
      if (frame) {
        if (entry || (!frame.sizes.resources && (!vertices.length || frame.sizes.vertices > vertices.length)))
          throw new Error("Native frame requires a compatible declared XR scene.");
        game = `#define NEXUS_NATIVE_FRAME 1\n#define NEXUS_STATE_COUNT ${Math.max(1,frame.sizes.state)}\n`;
        const capacity = Math.max(vertices.length, frame.sizes.resources ? 0 : Math.ceil(frame.sizes.vertices / 24) * 24, 24);
        if (capacity > 8000000) throw new Error("XR vertex budget exceeded.");
        game += `#define NEXUS_VERTEX_FLOATS ${capacity}\n`;
        if (frame.sizes.resources)
          game += `#define NEXUS_DYNAMIC_RESOURCES 1\n`;
      }
      if (entry) throw new Error("XR gameplay requires a lowered native frame.");
      await mkdir(root, { recursive: true });
      const name = "nexus_openxr_render.c";
      await writeFile(path.join(root, name), await readFile(new URL(`./native/${name}`, import.meta.url)));
      const header = "nexus_openxr_scene.h";
      await writeFile(path.join(root, header),
        game + `static const unsigned initial_vertex_count = ${vertices.length / 8};\nstatic const float vertices[] = {\n` +
        (vertices.length ? vertices.map((x,i) => Math.fround(x).toExponential(9) + "f," + (i % 8 === 7 ? "\n" : "")).join("") : "0") + "\n};\n");
      return Object.freeze({ root, files: Object.freeze([name, header]) });
    },
    createFrameSubmission(input = {}) {
      const views = [...(input.views ?? [])].map((view, index) => Object.freeze({
        index,
        pose: view.pose,
        fov: view.fov,
        swapchainImage: Number(view.swapchainImage)
      }));
      if (views.length !== 2) throw new TypeError("OpenXR primary stereo submission requires exactly two views.");
      return Object.freeze({
        schema: "nexusengine.openxr-frame-submission/1",
        frame: Number(input.frame),
        displayTime: Number(input.displayTime),
        blendMode: String(input.blendMode ?? "opaque"),
        views: Object.freeze(views)
      });
    }
  });
}

export default createOpenXrRenderService;
