import { postprocessGraph } from "../postprocess/operations.js";
import { assertRenderLayerGraph } from "./contract.js";
import { stableStringify } from "../../../foundation/stable-values.js";
import { requireNonemptyText } from "../../../foundation/contract-fields.js";

function one(value, allowed) {
  if (!allowed.includes(value)) throw new TypeError("Expected one of " + allowed.join(", "));
  return value;
}
function dimension(value) {
  if (!Number.isSafeInteger(value) || value <= 0) throw new RangeError("Expected positive dimension");
  return value;
}
const formats = {
  color:["rgba8","rgba16f","rgba32f","srgb8-alpha8"],
  depth:["depth16","depth24","depth32f"],
  stencil:["stencil8"]
};
export function renderAttachment({id,kind,width,height,format,samples=1}) {
  one(kind,Object.keys(formats));
  return {id:requireNonemptyText(id,"Attachment id"),kind,width:dimension(width),height:dimension(height),
    format:one(format,formats[kind]),samples:one(samples,[1,2,4,8])};
}
function typed(input,kind) {
  if (input.kind !== undefined && input.kind !== kind) throw new TypeError("Wrong attachment kind");
  return renderAttachment({...input,kind});
}
export const colorAttachment = input=>typed(input,"color");
export const depthAttachment = input=>typed(input,"depth");
export const stencilAttachment = input=>typed(input,"stencil");

export function resolveAttachment(source,destination) {
  const a = colorAttachment(source), b = colorAttachment(destination);
  if (a.samples===1 || b.samples!==1 || a.width!==b.width || a.height!==b.height || a.format!==b.format || a.id===b.id)
    throw new RangeError("Incompatible multisample resolve");
  return {source:a.id,destination:b.id};
}

const bool = value=>one(value,[true,false]);
const compare = value=>one(value,["never","less","equal","lequal","greater","notequal","gequal","always"]);
export function depthState({test=true,write=true,func="less"}={}) {
  return {test:bool(test),write:bool(write),func:compare(func)};
}
export function stencilState({enabled=false,reference=0,func="always",pass="keep"}={}) {
  if (!Number.isInteger(reference) || reference<0 || reference>255) throw new RangeError("Invalid stencil reference");
  return {enabled:bool(enabled),reference,func:compare(func),pass:one(pass,["keep","zero","replace","increment","decrement","invert"])};
}
export function blendState({mode="none",premultipliedAlpha=false}={}) {
  return {mode:one(mode,["none","alpha","add","multiply"]),premultipliedAlpha:bool(premultipliedAlpha)};
}
export function rasterState({frontFace="ccw"}={}) { return {frontFace:one(frontFace,["cw","ccw"])}; }
export function cullingState({face="back"}={}) { return {face:one(face,["front","back","none"])}; }
export function polygonOffset({factor=0,units=0}={}) {
  if (!Number.isFinite(factor) || !Number.isFinite(units)) throw new RangeError("Invalid polygon offset");
  return {factor,units};
}
export function pipelineState({depth,stencil,blend,raster,culling,offset}={}) {
  return {depth:depthState(depth),stencil:stencilState(stencil),blend:blendState(blend),
    raster:rasterState(raster),culling:cullingState(culling),offset:polygonOffset(offset)};
}
export function pipelineCache(inputs) {
  const states = new Map();
  for (const input of inputs) {
    const state = pipelineState(input);
    states.set(stableStringify(state),state);
  }
  return Array.from(states,([key,state])=>({key,state}));
}

export function renderGraph({attachments,passes,externalInputs=[],finalScenePassId}) {
  const byId = new Map();
  for (const input of attachments) {
    const entry = renderAttachment(input);
    if (byId.has(entry.id) || externalInputs.includes(entry.id)) throw new TypeError("Duplicate attachment " + entry.id);
    byId.set(entry.id,entry);
  }
  const {orderedPasses} = assertRenderLayerGraph({passes,externalInputs,finalScenePassId});
  if (!orderedPasses.length) throw new TypeError("Empty pass graph");
  const steps = orderedPasses.map(pass=>{
    const targets = pass.writes.map(id=>{
      if (!byId.has(id)) throw new TypeError("Missing attachment " + id);
      if (pass.reads.includes(id)) throw new TypeError("Attachment feedback " + id);
      return byId.get(id);
    });
    const resolves = pass.metadata.resolves ?? [];
    const resolved = new Set();
    const copies = resolves.map(({source,destination})=>{
      if (!pass.writes.includes(source) || !pass.writes.includes(destination) || resolved.has(destination))
        throw new TypeError("Resolve requires declared pass outputs and a unique destination");
      resolved.add(destination);
      return resolveAttachment(byId.get(source),byId.get(destination));
    });
    const active = targets.filter(t=>!resolved.has(t.id));
    if (active.some(t=>t.width!==active[0].width || t.height!==active[0].height || t.samples!==active[0].samples))
      throw new RangeError("Incompatible pass targets");
    for (const kind of ["depth","stencil"]) {
      if (active.filter(t=>t.kind===kind).length>1) throw new RangeError("Duplicate " + kind + " target");
    }
    const state = pipelineState({...pass.metadata.state,depth:{...pass.metadata.state?.depth,
      test:pass.depth.test,write:pass.depth.write},blend:pass.blend});
    return {pass,targets:active.map(t=>t.id),resolves:copies,state};
  });
  return {attachments:[...byId.values()],steps};
}
export function renderGraphValidation(graph) {
  try { return {valid:true,plan:renderGraph(graph)}; }
  catch (error) { return {valid:false,issue:error.message}; }
}

// The backend owns native handles. Only release handles created by this call.
export async function executeRenderGraph(graph,backend,external=new Map()) {
  const {attachments,steps} = renderGraph(graph);
  const methods = ["allocate","draw","release"];
  if (steps.some(step=>step.resolves.length)) methods.push("resolve");
  for (const name of methods) if (typeof backend[name]!=="function") throw new TypeError("Missing backend " + name);
  const handles = new Map();
  for (const id of graph.externalInputs ?? []) {
    if (external.get(id)==null) throw new Error("Missing external input " + id);
    handles.set(id,external.get(id));
  }
  const allocated = new Set(handles.values());
  const owned = [], failures = [], results = [];
  try {
    for (const descriptor of attachments) {
      const id = descriptor.id;
      const handle = await backend.allocate(descriptor);
      if (handle==null) throw new Error("Allocation failed for " + id);
      if (allocated.has(handle)) throw new Error("Aliased attachment " + id);
      allocated.add(handle);
      owned.push(handle);
      handles.set(id,handle);
    }
    for (const {pass,state,targets,resolves} of steps) {
      results.push(await backend.draw(pass,state,pass.reads.map(id=>handles.get(id)),targets.map(id=>handles.get(id))));
      for (const {source,destination} of resolves) await backend.resolve(handles.get(source),handles.get(destination));
    }
  } catch (error) { failures.push(error); }
  finally {
    for (const handle of owned.reverse()) {
      try { await backend.release(handle); } catch (error) { failures.push(error); }
    }
  }
  if (failures.length===1) throw failures[0];
  if (failures.length) throw new AggregateError(failures,"Graph execution and cleanup failed");
  return results;
}

// The ordered operations may share one target on providers that can fuse them.
export function presentationPasses({ambientOcclusion,contactShadows,screenSpaceReflections,bloom,gain,toneMapping}) {
  const passes = [];
  for (const [id,active] of [["ambientOcclusion",ambientOcclusion],["contactShadow",contactShadows],
      ["screenSpaceReflection",screenSpaceReflections],["bloom",bloom],
      ["colorGrade",gain.some(v=>v!==1)],["toneMap",toneMapping!=="none"]]) {
    if(active)passes.push({id,inputs:passes.length?[passes.at(-1).id]:[]});
  }
  return Object.freeze(postprocessGraph(passes).map(pass=>pass.id));
}
