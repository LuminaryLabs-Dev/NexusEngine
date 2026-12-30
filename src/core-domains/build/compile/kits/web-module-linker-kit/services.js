import {bindCalculations} from "../runtime-abi-kit/services.js";
import { createHash } from "node:crypto";
import {
  access,
  cp,
  mkdir,
  readFile,
  readdir,
  rename,
  rm,
  stat,
  writeFile
} from "node:fs/promises";
import path from "node:path";
import {launcher} from "../../../source/kits/project-source-kit/bundle.js";
import { fileURLToPath, pathToFileURL } from "node:url";

import {
  assertInside,
  contentIntegrity,
  posixPath,
  stableJson,
  stableValue
} from "../../../contracts.js";

export const ESBUILD_WASM_SOURCE = Object.freeze({
  schema: "nexusengine.build-source-record/1",
  id: "npm:esbuild-wasm@0.28.1",
  sourceKind: "npm",
  canonicalLocator: "https://registry.npmjs.org/esbuild-wasm/-/esbuild-wasm-0.28.1.tgz",
  exactVersion: "0.28.1",
  integrity: "sha512-p/GD4E8oYRjg3kjdKrnMb0s4PzXgJF42e0MF4H0+ACyK/kIlFRp3e0fzOleIG+wBBm6MM3XQrbpe7soEA+vJIA==",
  license: "MIT",
  requiredEnvironment: Object.freeze(["node-build", "web-live", "web-static"]),
  transitiveDependencies: Object.freeze([]),
  provider: "npm-registry",
  substitution: null,
  resolutionStatus: "resolved",
  package: "esbuild-wasm"
});

function verifySri(bytes, expected) {
  const separator = expected.indexOf("-");
  if (separator < 1) throw new TypeError(`Unsupported source integrity: ${expected}.`);
  const algorithm = expected.slice(0, separator);
  const digest = expected.slice(separator + 1);
  const actual = createHash(algorithm).update(bytes).digest("base64");
  if (actual !== digest) throw new Error(`Source integrity mismatch: expected ${expected}.`);
}

async function exists(pathname) {
  try {
    await access(pathname);
    return true;
  } catch {
    return false;
  }
}

async function collectFiles(root, directory = root, output = []) {
  const entries = await readdir(directory, { withFileTypes: true });
  entries.sort((left, right) => left.name.localeCompare(right.name));
  for (const entry of entries) {
    const pathname = path.join(directory, entry.name);
    if (entry.isDirectory()) await collectFiles(root, pathname, output);
    else if (entry.isFile()) {
      const bytes = await readFile(pathname);
      const info = await stat(pathname);
      output.push(Object.freeze({
        path: posixPath(path.relative(root, pathname)),
        size: info.size,
        integrity: contentIntegrity(bytes)
      }));
    }
  }
  return output;
}

async function materializeProject(projectSource, root) {
  for (const file of projectSource.files) {
    const destination = assertInside(root, path.join(root, file.path), "Web link input");
    await mkdir(path.dirname(destination), { recursive: true });
    await writeFile(destination, file.bytes);
  }
}

async function copyRuntimeAssets(projectSource, outputRoot) {
  const skipped = new Set(["index.html", "package.json", "package-lock.json"]);
  for (const file of projectSource.files) {
    if (file.source || skipped.has(file.path)) continue;
    const destination = assertInside(outputRoot, path.join(outputRoot, file.path), "Web asset output");
    await mkdir(path.dirname(destination), { recursive: true });
    await writeFile(destination, file.bytes);
  }
}

function htmlShell(projectSource, modulePath, graphics) {
  const presentation=graphics ? '<link rel="icon" href="data:,"><style>body{margin:0}canvas{display:block}</style>' : "";
  const source = projectSource.files.find((file) => file.path === "index.html")?.bytes.toString("utf8")
    ?? "<!doctype html>\n<html><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>NexusEngine</title>"+presentation+"</head><body></body></html>\n";
  let html = source.replace(/<script\b[^>]*type=["']importmap["'][^>]*>[\s\S]*?<\/script>/gi, "");
  html = html.replace(/<script\b(?=[^>]*type=["']module["'])[^>]*>[\s\S]*?<\/script>/gi, "");
  if (/<script\b[^>]*src=["']https?:\/\//i.test(html)) {
    throw new Error("Web output cannot retain remote script dependencies.");
  }
  const script = `<script type="module" src="./${modulePath}"></script>`;
  return /<\/body>/i.test(html) ? html.replace(/<\/body>/i, `${script}\n</body>`) : `${html}\n${script}\n`;
}

function outputEntry(metafile, workingRoot, stageRoot) {
  for (const [outputPath, record] of Object.entries(metafile.outputs ?? {})) {
    if (!record.entryPoint) continue;
    const absolute = path.isAbsolute(outputPath) ? outputPath : path.resolve(workingRoot, outputPath);
    return posixPath(path.relative(stageRoot, absolute));
  }
  throw new Error("Web linker emitted no entry module.");
}

export function createCanonicalGitTransportEnvironment(sourceRecords, environment = process.env) {
  const parsedCount = Number.parseInt(environment.GIT_CONFIG_COUNT ?? "0", 10);
  const existingCount = Number.isSafeInteger(parsedCount) && parsedCount >= 0 ? parsedCount : 0;
  const hosts = [...new Set(sourceRecords
    .filter((record) => record.sourceKind === "git")
    .map((record) => {
      try {
        const locator = new URL(record.canonicalLocator);
        return locator.protocol === "https:" ? locator.host : null;
      } catch {
        return null;
      }
    })
    .filter(Boolean))]
    .sort();
  if (!hosts.length) return Object.freeze({});

  const additions = hosts.flatMap((host) => [
    [`url.https://${host}/.insteadOf`, `ssh://git@${host}/`],
    [`url.https://${host}/.insteadOf`, `git@${host}:`]
  ]);
  const output = { GIT_CONFIG_COUNT: String(existingCount + additions.length) };
  for (const [offset, [key, value]] of additions.entries()) {
    output[`GIT_CONFIG_KEY_${existingCount + offset}`] = key;
    output[`GIT_CONFIG_VALUE_${existingCount + offset}`] = value;
  }
  return Object.freeze(output);
}

// Only verified kit modules and reachable project inputs get in-place edits.
// JavaScript still creates the original closures, objects and service instances.
function calculationPlugins(bindings,backend,workingRoot) {
  if(!bindings?.length)return [];
  const installed=fileURLToPath(new URL("../../../../../../",import.meta.url));
  const byFile=new Map();
  for(const b of bindings){
    const file=b.sourcePath?path.resolve(installed,b.sourcePath):!b.fields&&workingRoot?path.resolve(workingRoot,b.modulePath):null;
    if(!file)continue;
    if(!byFile.has(file))byFile.set(file,[]);
    byFile.get(file).push(b);
  }
  return [{name:"nexus-calculations",setup(build){
    build.onResolve({filter:/^nexus:calculations$/},()=>({path:"bindings",namespace:"nexus-calculations"}));
    build.onLoad({filter:/.*/,namespace:"nexus-calculations"},()=>({contents:backend,loader:"js",resolveDir:installed}));
    build.onLoad({filter:/\.[mc]?[jt]s$/,namespace:"file"},async({path:file})=>{
      const sites=byFile.get(file);
      if(!sites)return;
      const text=await readFile(file,"utf8");
      if(sites.some(b=>b.sourceHash&&b.sourceHash!==contentIntegrity(text)))throw Error("Installed calculation changed since planning");
      let name="__nexusCalls";
      while(text.includes(name))name+="_";
      const contents=bindCalculations(text,sites,name);
      return {contents:"import "+name+" from 'nexus:calculations';\n"+contents,loader:file.endsWith("ts")?"ts":"js",resolveDir:path.dirname(file)};
    });
  }}];
}

function wasmBindings(bytes,exports){
  return "const raw=Uint8Array.from(atob("+JSON.stringify(bytes.toString("base64"))+"),c=>c.charCodeAt(0));"+
    "const wasm=new WebAssembly.Instance(new WebAssembly.Module(raw)).exports;const api={...wasm};"+
    exports.map(b=>{
      const f="["+JSON.stringify(b.symbol)+"]";
      if(b.result==="xyz")return "api"+f+"=(...args)=>{const ptr=wasm.nexus_scratch(3);wasm"+f+"(...args,ptr);const [x,y,z]=new Float64Array(wasm.memory.buffer,ptr,3);return {x,y,z}};";
      if(b.batch)return "api"+f+"=v=>{const p=wasm.nexus_scratch(v.length);new Float64Array(wasm.memory.buffer,p,v.length).set(v);return wasm"+f+"(p,v.length)};";
      return "";
    }).join("")+"export default api;";
}

export function createWebModuleLinkerService(config = {}) {
  const processExecution = config.processExecution;
  if (!processExecution) throw new TypeError("Web module linker requires process execution.");
  const root = path.resolve(config.root ?? processExecution.allowedRoot ?? ".");
  const fetchSource = config.fetchSource ?? globalThis.fetch;
  const pendingClosures = new Map();

  function selectedCalculations(context){
    const bridges=context.executionIr.document?.bridges??[];
    const operations=context.executionIr.operations.map(op=>({...op,nativeFunctions:
      context.classification.modules.some(m=>m.modulePath===op.modulePath&&(m.split||m.mode==="native"))&&/\.[mc]?[jt]s$/.test(op.modulePath)?op.nativeFunctions:[]}));
    if(bridges.length)operations.push({id:context.bundle.identity,modulePath:context.bundle.identity,capabilities:[],nativeFunctions:bridges});
    return config.rustLowering.lower({...context.executionIr,operations},context.classification);
  }

  function wasmCompiler(context){
    if(!config.toolchainDiscovery||context.request?.profile!=="native-preferred")return;
    if(!context.executionIr?.document?.bridges.length&&!context.classification.modules.some(m=>(m.split||m.mode==="native")&&/\.[mc]?[jt]s$/.test(m.modulePath)))return;
    return config.toolchainDiscovery.wasm();
  }

  async function ensureToolchain() {
    const toolchain = path.join(root, "toolchains", "esbuild-wasm", ESBUILD_WASM_SOURCE.exactVersion);
    const packageRoot = path.join(toolchain, "package");
    const receiptPath = path.join(toolchain, "nexusengine-source.json");
    if (await exists(receiptPath) && await exists(path.join(packageRoot, "lib", "main.js"))) {
      const receipt = JSON.parse(await readFile(receiptPath, "utf8"));
      if (receipt.source.integrity !== ESBUILD_WASM_SOURCE.integrity) {
        throw new Error("Cached esbuild-wasm identity changed.");
      }
      return Object.freeze({ packageRoot, source: ESBUILD_WASM_SOURCE, cached: true });
    }
    if (typeof fetchSource !== "function") throw new Error("Web linker has no canonical source fetcher.");
    const response = await fetchSource(ESBUILD_WASM_SOURCE.canonicalLocator, { redirect: "error" });
    if (!response?.ok) throw new Error(`Unable to retrieve ${ESBUILD_WASM_SOURCE.id}: HTTP ${response?.status}.`);
    const bytes = new Uint8Array(await response.arrayBuffer());
    verifySri(bytes, ESBUILD_WASM_SOURCE.integrity);
    const temporary = `${toolchain}.${process.pid}.tmp`;
    await rm(temporary, { recursive: true, force: true });
    await mkdir(temporary, { recursive: true });
    const archive = path.join(temporary, "source.tgz");
    await writeFile(archive, bytes);
    const extracted = path.join(temporary, "extracted");
    await mkdir(extracted, { recursive: true });
    const unpack = await processExecution.run("tar", ["-xzf", archive, "-C", extracted], { cwd: temporary });
    if (!unpack.ok) throw new Error(`Unable to unpack ${ESBUILD_WASM_SOURCE.id}: ${unpack.stderr || unpack.error}.`);
    const metadata = JSON.parse(await readFile(path.join(extracted, "package", "package.json"), "utf8"));
    if (metadata.name !== "esbuild-wasm" || metadata.version !== ESBUILD_WASM_SOURCE.exactVersion || metadata.license !== "MIT") {
      throw new Error("Retrieved esbuild-wasm package metadata does not match its immutable source record.");
    }
    await mkdir(path.dirname(toolchain), { recursive: true });
    await rm(toolchain, { recursive: true, force: true });
    await rename(extracted, toolchain);
    await writeFile(receiptPath, `${JSON.stringify(stableValue({
      schema: "nexusengine.build-toolchain-source/1",
      source: ESBUILD_WASM_SOURCE,
      archiveIntegrity: contentIntegrity(bytes)
    }), null, 2)}\n`);
    await rm(temporary, { recursive: true, force: true });
    return Object.freeze({ packageRoot, source: ESBUILD_WASM_SOURCE, cached: false });
  }

  function plan(context) {
    const byPackage = new Map(context.sourceRecords.map((record) => [record.package, record]));
    const unresolved = context.moduleGraph.externalPackages.flatMap((packageName) => {
      const record = byPackage.get(packageName);
      return record?.resolutionStatus === "resolved" && record.integrity && record.license
        ? []
        : [{ code: "web-source-unresolved", package: packageName, status: record?.resolutionStatus ?? "missing" }];
    });
    return Object.freeze({
      status: unresolved.length ? "blocked" : "ready",
      toolchain: ESBUILD_WASM_SOURCE,
      sourceRecords: Object.freeze(context.sourceRecords),
      errors: Object.freeze(unresolved)
    });
  }

  async function nodeLauncher(bundle,entrySource,bindings=[],quick=false) {
    const toolchain=await ensureToolchain();
    const imported=await import(pathToFileURL(path.join(toolchain.packageRoot,"lib","main.js")).href);
    const backend=quick?"export default globalThis.__native;":
      "import {createRequire} from 'node:module'; export default createRequire(import.meta.url)('../nexus_native.node');";
    const result=await (imported.default??imported).build({
      plugins:calculationPlugins(bindings,backend),
      stdin:{contents:entrySource??launcher(bundle,false,bindings,quick?"quickjs":"node"),resolveDir:fileURLToPath(new URL("../../../../../../",import.meta.url))},platform:quick?"browser":"node",target:quick?"es2022":"node22",
      ...(quick&&{external:["node:*"],minify:true,define:{"Function.prototype.toString":"globalThis.__nexusFunctionText"}}),format:quick?"iife":"esm",bundle:true,write:false,logLevel:"silent"
    });
    return result.outputFiles[0].text;
  }

  async function buildClosure(context) {
    const identity = {
      projectFingerprint: context.projectFingerprint.contentHash,
      entry: context.entry,
      // Share the compiled closure across live and static presentation.
      execution:context.executionIr?.contentHash,
      ...(context.targetPlan?.wasm&&{wasm:context.targetPlan.wasm}),
      ...(context.bundle && {document:context.bundle.identity}),
      sourceRecords: context.sourceRecords,
      toolchain: ESBUILD_WASM_SOURCE
    };
    const closureHash = contentIntegrity(stableJson(identity));
    const digest = closureHash.slice("sha256:".length);
    const closureRoot = path.join(root, "web-closures", digest);
    const receiptPath = path.join(closureRoot, "nexusengine-web-closure.json");
    if (await exists(receiptPath)) {
      return Object.freeze(JSON.parse(await readFile(receiptPath, "utf8")));
    }
    if (pendingClosures.has(closureHash)) return pendingClosures.get(closureHash);
    const promise = (async () => {
      const temporary = `${closureRoot}.${process.pid}.tmp`;
      await rm(temporary, { recursive: true, force: true });
      const workingRoot = path.join(temporary, "work");
      const outputRoot = path.join(temporary, "output");
      await mkdir(workingRoot, { recursive: true });
      await mkdir(outputRoot, { recursive: true });
      await materializeProject(context.projectSource, workingRoot);
      if (context.moduleGraph.externalPackages.length) {
        const npmCommand = process.platform === "win32" ? "npm.cmd" : "npm";
        const gitTransportEnvironment = createCanonicalGitTransportEnvironment(context.sourceRecords);
        const installed = await processExecution.run(npmCommand, [
          "ci",
          "--ignore-scripts",
          "--omit=dev",
          "--no-audit",
          "--no-fund"
        ], { cwd: workingRoot, env: gitTransportEnvironment });
        if (!installed.ok) throw new Error(`Locked Web dependency install failed: ${installed.stderr || installed.error}.`);
      }
      const toolchain = await ensureToolchain();
      const imported = await import(pathToFileURL(path.join(toolchain.packageRoot, "lib", "main.js")).href);
      const esbuild = imported.default ?? imported;
      const bundleRoot = path.join(outputRoot, "assets");
      let entry=path.join(workingRoot,context.entry);
      let bindings=[],plugins=[];
      if(context.targetPlan?.wasm){
        const lowering=selectedCalculations(context);
        bindings=lowering.exports;
        const compiler=wasmCompiler(context);
        if(!compiler||compiler.identity!==context.targetPlan.wasm.identity)throw Error("WebAssembly compiler changed since planning");
        await writeFile(path.join(temporary,"calculations.rs"),lowering.source+
          "\nthread_local!{static SCRATCH: std::cell::RefCell<Vec<f64>>=std::cell::RefCell::new(Vec::new());}\n"+
          "#[no_mangle] pub extern \"C\" fn nexus_scratch(n:usize)->*mut f64 {assert!(n<=16777216);SCRATCH.with(|b|{let mut v=b.borrow_mut();v.resize(n,0.);v.as_mut_ptr()})}\n");
        const result=await processExecution.run("rustc",["--edition=2021","--crate-type","cdylib","--target","wasm32-unknown-unknown","-O","-C","panic=abort","calculations.rs","-o","calculations.wasm"],{cwd:temporary});
        if(!result.ok)throw Error("Rust WebAssembly lowering failed: "+result.stderr);
        plugins=calculationPlugins(bindings,wasmBindings(await readFile(path.join(temporary,"calculations.wasm")),bindings),workingRoot);
      }
      if(context.bundle){
        const provided=context.projectSource.files.some(f=>f.path===context.entry);
        const start=provided ? "await import("+JSON.stringify("./"+context.entry)+");" :
          "globalThis.nexusSession=await nexus.open();"+
          "if(nexus.graphics&&!document.querySelector('[data-nexus-view]'))globalThis.nexusView=nexus.mountGraphicsView(nexusSession);";
        entry=path.join(workingRoot,".nexus-start.mjs");
        await writeFile(entry,launcher(context.bundle,true,bindings)+start+'\nglobalThis.dispatchEvent(new Event("nexus-ready"));',{flag:"wx"});
      }
      const result = await esbuild.build({
        absWorkingDir: workingRoot,plugins,
        assetNames: "media/[name]-[hash]",
        bundle: true,
        chunkNames: "chunks/[name]-[hash]",
        entryNames: "entry-[hash]",
        entryPoints: [entry],
        ...(context.bundle && {external:["node:*"]}),
        format: "esm",
        legalComments: "none",
        loader: {
          ".gif": "file",
          ".glb": "file",
          ".gltf": "file",
          ".jpg": "file",
          ".jpeg": "file",
          ".png": "file",
          ".svg": "file",
          ".wasm": "file",
          ".webp": "file"
        },
        logLevel: "silent",
        metafile: true,
        outdir: bundleRoot,
        platform: "browser",
        sourcemap: true,
        splitting: true,
        target: ["es2022"],
        treeShaking: true,
        write: true
      });
      await copyRuntimeAssets(context.projectSource, outputRoot);
      const entryModule = outputEntry(result.metafile, workingRoot, outputRoot);
      const files = await collectFiles(outputRoot);
      const receipt = Object.freeze({
        schema: "nexusengine.web-module-closure/1",
        closureHash,
        projectFingerprint: context.projectFingerprint.contentHash,
        entryModule,
        sourceRecords: Object.freeze(context.sourceRecords),
        toolchain: Object.freeze({ ...ESBUILD_WASM_SOURCE, cached: toolchain.cached }),
        files: Object.freeze(files)
      });
      await writeFile(path.join(outputRoot, "nexusengine-web-closure.json"), `${JSON.stringify(stableValue(receipt), null, 2)}\n`);
      await mkdir(path.dirname(closureRoot), { recursive: true });
      await rm(closureRoot, { recursive: true, force: true });
      await rename(outputRoot, closureRoot);
      await rm(temporary, { recursive: true, force: true });
      return receipt;
    })();
    pendingClosures.set(closureHash, promise);
    try {
      return await promise;
    } finally {
      pendingClosures.delete(closureHash);
    }
  }

  // Run the approved application's own web compiler when it owns the HTML,
  // worker modules, Wasm assets and custom recipe imports.
  async function compileProject(context, {root, npm, env, network}) {
    await materializeProject(context.projectSource, root);
    const transport = createCanonicalGitTransportEnvironment(context.sourceRecords);
    const options = {cwd:root,signal:context.signal,timeoutMs:600000,maxOutputBytes:8*1024*1024,
      env:{...env,...transport,GIT_TERMINAL_PROMPT:"0",npm_config_fetch_retries:"1",npm_config_offline:network?"false":"true"}};
    for (const args of [
      ["ci","--ignore-scripts","--include=dev","--no-audit","--no-fund",network?"--prefer-offline":"--offline"],
      ["--ignore-scripts","run","build"]
    ]) {
      const result=await processExecution.run(npm,args,options);
      if(!result.ok)throw Error("Application "+args.at(0)+" failed: "+(result.error||result.stderr.slice(-3200)||result.stdout.slice(-1200)));
    }
    const packages=await config.dependencySource.discover({...context.projectSource,root});
    const unresolved=packages.find(p=>p.resolutionStatus!=="resolved");
    if(unresolved)throw Error("Application dependency unavailable: "+unresolved.id+" ("+unresolved.resolutionStatus+")");
    return {dist:path.join(root,"dist"),packages};
  }

  async function link(context, options = {}) {
    const closure = await buildClosure(context);
    await cp(path.join(root, "web-closures", closure.closureHash.slice("sha256:".length)), context.stage, {
      recursive: true,
      force: false,
      errorOnExist: false
    });
    const modulePath = options.loader ?? closure.entryModule;
    await writeFile(path.join(context.stage, "index.html"), htmlShell(context.projectSource, modulePath, context.bundle?.manifest.graphics));
    return Object.freeze({ ...closure, mode: options.mode ?? "static" });
  }

  return Object.freeze({ root, source: ESBUILD_WASM_SOURCE, plan, link, compileProject, nodeLauncher, collectFiles, wasmCompiler, selectedCalculations });
}

export default createWebModuleLinkerService;
