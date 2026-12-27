import { defineCoreDomainManifest } from "../domain-manifest.js";
import { atomicKit, domainNode, manifestShell } from "../manifest-input.js";

const proof = ["tests/core-domains/core-compute-domain-smoke.mjs", "tests/core-domains/core-gpu-shared-resource-smoke.mjs"];
const modelProof = ["tests/core-kits/core-mlnn-kit-smoke.mjs"];
const d = (id, path, parent, label, responsibility, owns, forbidden, requires = ["n:compute"], refs = proof) => domainNode({
  id, domainPath: path, parentDomainPath: parent, label, responsibility, owns,
  forbiddenResponsibilities: forbidden, requires, provides: [path], proofReferences: refs
});

const subdomains = [
  d("compute-graph-domain","n:compute:graph","n:compute","Compute Graph","Own portable compute topology, dependencies, and deterministic plans.",["compute topology","dependency ordering","execution plans"],["backend commands","gameplay scheduling","render passes"]),
  d("compute-graph-node-domain","n:compute:graph:node","n:compute:graph","Compute Graph Node","Own portable node identity, ports, operations, and requirements.",["node identity","ports","node requirements"],["provider execution","physical resources","product meaning"],["n:compute:graph"]),
  d("compute-graph-dependency-domain","n:compute:graph:dependency","n:compute:graph","Compute Graph Dependency","Own data, control, and barrier dependencies.",["data dependencies","control dependencies","dependency barriers"],["Runtime scheduling","backend handles","node execution"],["n:compute:graph"]),
  d("compute-graph-plan-domain","n:compute:graph:plan","n:compute:graph","Compute Graph Plan","Own deterministic validation, ordering, partitioning, and batching.",["graph validation","deterministic ordering","compute batching"],["provider selection","GPU submission","render batching"],["n:compute:graph"]),

  d("compute-resource-domain","n:compute:resource","n:compute","Compute Resource","Own portable compute resource requirements, access intent, and receipts.",["compute resource descriptors","compute access intent","compute receipts"],["raw platform handles","shared physical GPU identity","shared residency","render ownership"]),
  d("compute-resource-buffer-domain","n:compute:resource:buffer","n:compute:resource","Compute Buffer","Own portable compute buffer size, usage, and access semantics.",["buffer descriptors","buffer access requirements"],["GPUBuffer handles","physical lifetime","render vertex semantics"],["n:compute:resource"]),
  d("compute-resource-image-domain","n:compute:resource:image","n:compute:resource","Compute Image","Own portable compute image format, view, and access semantics.",["image descriptors","image views","image access"],["presentation textures","physical lifetime","raw handles"],["n:compute:resource"]),
  d("compute-resource-binding-domain","n:compute:resource:binding","n:compute:resource","Compute Binding","Own portable compute binding slots, layouts, and sets.",["binding slots","binding layouts","binding sets"],["backend pools","render materials","shader authoring"],["n:compute:resource"]),

  d("compute-dispatch-domain","n:compute:dispatch","n:compute","Compute Dispatch","Own provider-neutral execution intent, workgroups, submissions, and receipts.",["dispatch requests","workgroup requirements","dispatch receipts"],["backend command buffers","Runtime schedules","gameplay ticks"]),
  d("compute-dispatch-workgroup-domain","n:compute:dispatch:workgroup","n:compute:dispatch","Compute Workgroup","Own portable workgroup shape and count semantics.",["workgroup dimensions","workgroup counts"],["shader code","backend dispatch","thread-pool sizing"],["n:compute:dispatch"]),

  d("compute-host-domain","n:compute:host","n:compute","Compute Host","Own compute executor compatibility, deterministic selection, and lifecycle.",["executor registry","provider selection","compute executor lifecycle"],["generic host ownership","shared GPU device ownership","world scheduling","renderer lifecycle"],["n:compute","n:host"]),
  d("compute-host-capability-domain","n:compute:host:capability","n:compute:host","Compute Host Capability","Own compute-specific features, limits, requirements, and profiles.",["compute features","compute limits","compute requirements"],["global host detection","provider execution","product presets"],["n:compute:host"]),
  d("compute-host-selection-domain","n:compute:host:selection","n:compute:host","Compute Host Selection","Own deterministic compatibility, preferences, and executor selection.",["provider compatibility","provider preferences","selection decisions"],["provider implementation","Runtime scheduling","gameplay policy"],["n:compute:host"]),
  d("compute-host-lifecycle-domain","n:compute:host:lifecycle","n:compute:host","Compute Host Lifecycle","Own acquisition, readiness, recovery, and release contracts for compute executors.",["executor acquisition","executor readiness","executor recovery"],["shared GPU recovery","browser process lifecycle","render device ownership","raw device handles"],["n:compute:host"]),
  d("compute-host-execution-domain","n:compute:host:execution","n:compute:host","Compute Host Execution","Own execution-family classification and realization of portable compute work.",["execution family identity","execution realization contracts"],["graph meaning","gameplay meaning","render submission"],["n:compute:host"]),

  d("compute-gpu-domain","n:compute:host:execution:gpu","n:compute:host:execution","GPU Compute","Own GPU-class compute execution semantics over Host GPU resources.",["GPU compute execution","GPU requirements","GPU-produced revisions"],["shared GPU device ownership","physical GPU lifetime","render passes","gameplay authority"],["n:compute:host:execution","n:host:gpu"]),
  d("compute-vulkan-domain","n:compute:host:execution:gpu:vulkan","n:compute:host:execution:gpu","Vulkan Compute","Own portable Vulkan compute contracts over a Host GPU environment without pretending a browser runtime exists.",["Vulkan compute contract","Vulkan capability requirements","Vulkan operation vocabulary"],["fake browser Vulkan","raw Vk handles","shared device ownership","render passes"],["n:compute:host:execution:gpu","n:host:gpu"]),
  d("compute-opengl-domain","n:compute:host:execution:gpu:opengl","n:compute:host:execution:gpu","OpenGL Compute","Own portable OpenGL compute contracts over a Host GPU environment without pretending a browser runtime exists.",["OpenGL compute contract","GLSL compute requirements","OpenGL operation vocabulary"],["fake browser OpenGL compute","raw GL handles","shared device ownership","graphics drawing"],["n:compute:host:execution:gpu","n:host:gpu"]),

  d("compute-cpu-domain","n:compute:host:execution:cpu","n:compute:host:execution","CPU Compute","Own processor-class compute execution and deterministic CPU fallback.",["CPU compute execution","CPU fallback semantics","processor capabilities"],["Runtime main loop","generic Worker ownership","product logic"],["n:compute:host:execution"]),
  d("compute-javascript-domain","n:compute:host:execution:cpu:javascript","n:compute:host:execution:cpu","JavaScript Compute","Own JavaScript and Worker execution of portable Compute graphs.",["JavaScript kernel execution","Worker compute dispatch","JavaScript compute buffers"],["generic Worker lifecycle","DOM ownership","gameplay policy"],["n:compute:host:execution:cpu"]),
  d("compute-wasm-domain","n:compute:host:execution:cpu:wasm","n:compute:host:execution:cpu","WASM Compute","Own WebAssembly compute execution, memory, SIMD, and threading contracts.",["WASM compute execution","WASM SIMD capability","WASM compute threading"],["build compilation","arbitrary application WASM","native process lifecycle"],["n:compute:host:execution:cpu"]),
  d("compute-native-domain","n:compute:host:execution:cpu:native","n:compute:host:execution:cpu","Native CPU Compute","Own native CPU extension contracts for threads, vector execution, and synchronization.",["native compute contract","native thread requirements","native vector requirements"],["fake native runtime","OS process management","raw native handles"],["n:compute:host:execution:cpu"]),

  d("compute-model-domain","n:compute:model","n:compute","Compute Model","Own model descriptors, registry and capabilities.",["model descriptors","model registry","model capabilities"],["inference execution","inference requests","inference results","network transport"],["n:compute"],modelProof)
];

export const computeDomainManifest = defineCoreDomainManifest(manifestShell({
  root: domainNode({ id:"compute-domain", domainPath:"n:compute", label:"Compute", responsibility:"Own portable compute graphs, resource requirements, dispatch intent, executor hosting, and execution-family contracts.", owns:["compute graphs","compute resource requirements","dispatch intent","compute executor hosting","compute execution contracts"], forbiddenResponsibilities:["shared physical GPU ownership","gameplay meaning","renderer passes","physics solving","authored world rules"], provides:["n:compute","compute:descriptor","compute:graph","compute:provider-contract"], proofReferences:proof }),
  subdomains,
  publicEntry:{ subpath:"./domains/compute", module:"./src/core-domains/compute/index.js" },
  publicKits:[
    atomicKit({ id:"compute-graph-kit", responsibility:"Validate compute descriptors, create deterministic dependency-ordered dispatch plans, and execute them through an injected provider or Compute Host.", domainPath:"n:compute", apiName:"compute", provides:["n:compute","compute:descriptor","compute:graph","compute:provider-contract"], module:"./src/core-domains/compute/kits/compute-kit/index.js", exportName:"createComputeKit", publicSubpath:"./domains/compute/graph", proofReferences:proof }),
    atomicKit({ id:"model-registry-kit", responsibility:"Register model descriptors and capabilities without executing inference.", domainPath:"n:compute:model", apiName:"model", requires:["n:compute"], provides:["n:compute:model","model:registry"], module:"./src/core-domains/compute/model/kits/model-kit/index.js", exportName:"createModelKit", publicSubpath:"./domains/compute/model", proofReferences:modelProof })
  ],
  providers:[
    { id:"javascript-compute-provider", domainPath:"n:compute:host:execution:cpu:javascript", responsibility:"Execute portable Compute graphs with injected JavaScript kernels as deterministic CPU fallback.", source:{ module:"./src/core-domains/compute/host/execution/cpu/javascript/index.js", exportName:"createJavaScriptComputeProvider" }, environments:["browser","node","worker"], proofReferences:proof },
    { id:"worker-compute-provider", domainPath:"n:compute:host:execution:cpu:javascript", responsibility:"Execute portable Compute requests off the main thread through a Worker message contract.", source:{ module:"./src/core-domains/compute/host/execution/cpu/javascript/index.js", exportName:"createWorkerComputeProvider" }, environments:["browser","worker"], proofReferences:proof },
    { id:"wasm-compute-provider", domainPath:"n:compute:host:execution:cpu:wasm", responsibility:"Execute portable Compute nodes through WebAssembly exports with optional SIMD/thread capabilities.", source:{ module:"./src/core-domains/compute/host/execution/cpu/wasm/index.js", exportName:"createWasmComputeProvider" }, environments:["browser","node","worker"], proofReferences:proof }
  ]
}), {
  "compute-graph-kit": { activation: ["compute"], methods: { getExecutionPlan: ["id"], getGraph: ["id"], getKernel: ["id"], listGraphs: [], listKernels: [] } },
  "model-registry-kit": { methods: { getModels: [] } },
});

export default computeDomainManifest;
