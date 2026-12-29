import { createXRSessionState } from "../../../../../xr/index.js";
import {sceneHeader} from './scene.js';
import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

export function createOpenXrRuntimeService(config = {}) {
  async function writeNative(root,bundle) {
    await mkdir(root, { recursive: true });
    for (const name of ["nexus_openxr_host.h", "nexus_openxr_runtime.c"]) {
      const bytes = await readFile(new URL(`./native/${name}`, import.meta.url));
      await writeFile(path.join(root, name), bytes);
    }
    await writeFile(path.join(root,"nexus_scene.h"),sceneHeader(bundle));
    return Object.freeze({ root, files: Object.freeze(["nexus_openxr_host.h", "nexus_openxr_runtime.c","nexus_scene.h"]), source: config.sourceRecord ?? null });
  }

  async function prepareHeaders(sourceRoot, outputRoot) {
    if (!config.processExecution) throw new Error("OpenXR header generation requires process execution.");
    const includeRoot = path.join(outputRoot, "openxr");
    await mkdir(includeRoot, { recursive: true });
    await copyFile(
      path.join(sourceRoot, "include", "openxr", "openxr_platform_defines.h"),
      path.join(includeRoot, "openxr_platform_defines.h")
    );
    const generated = await config.processExecution.run("python3", [
      path.join(sourceRoot, "specification", "scripts", "genxr.py"),
      "-registry", path.join(sourceRoot, "specification", "registry", "xr.xml"),
      "-o", includeRoot,
      "openxr.h"
    ], { cwd: sourceRoot });
    if (!generated.ok) throw new Error(`OpenXR header generation failed: ${generated.stderr || generated.error}.`);
    const platform=await config.processExecution.run("python3",[
      path.join(sourceRoot,"specification","scripts","genxr.py"),
      "-registry",path.join(sourceRoot,"specification","registry","xr.xml"),
      "-o",includeRoot,"openxr_platform.h"
    ],{cwd:sourceRoot});
    if(!platform.ok)throw Error(platform.stderr||"OpenXR platform header generation failed");
    return Object.freeze({ root: outputRoot, headers: Object.freeze(["openxr/openxr.h", "openxr/openxr_platform_defines.h","openxr/openxr_platform.h"]) });
  }

  return Object.freeze({
    ...createXRSessionState(config),
    writeNative,
    prepareHeaders,
    sourceRecord: config.sourceRecord ?? null,
  });
}

export default createOpenXrRuntimeService;
