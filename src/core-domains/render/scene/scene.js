import { createInstanceBatchService } from "../batch/instance-batches.js";
import { requireNonemptyText as text } from "../../../foundation/contract-fields.js";

export function sceneInstance({id,assetId,materialId,layer="default",priority=0,transparent=false,
  dynamic=false,depth,matrix,position=[0,0,0]}) {
  if (![transparent,dynamic].every(v=>typeof v==="boolean") || !Number.isSafeInteger(priority) ||
      !Number.isFinite(depth) || depth<0) throw new TypeError("Invalid instance flags or depth");
  const transform = matrix===undefined ? position : matrix;
  if (!Array.isArray(transform) || transform.length!==(matrix===undefined?3:16) ||
      !Array.from(transform).every(Number.isFinite)) throw new TypeError("Invalid instance transform");
  return {id:text(id,"Instance"),assetId:text(assetId,"Asset"),materialId:text(materialId,"Material"),
    layer:text(layer,"Layer"),priority,transparent,dynamic,depth,
    ...(matrix===undefined ? {position:position.slice()} : {matrix:matrix.slice()})};
}
function unique(entries) {
  const table = new Map();
  for (const entry of entries) {
    const item = sceneInstance(entry);
    if (table.has(item.id)) throw new TypeError("Duplicate instance " + item.id);
    table.set(item.id,item);
  }
  return table;
}
export function sceneRenderState(previous=[],{remove=[],upsert=[]}={}) {
  const items = unique(previous), updates = unique(upsert);
  for (const id of remove) {
    if (updates.has(id) || !items.delete(id)) throw new TypeError("Conflicting scene edit " + id);
  }
  for (const [id,item] of updates) items.set(id,item);
  return [...items.values()].sort((a,b)=>compare(a.id,b.id));
}
function compare(a,b) { return a<b ? -1 : a>b ? 1 : 0; }
export function renderOrder(a,b) {
  return a.priority-b.priority || compare(a.layer,b.layer) || Number(a.transparent)-Number(b.transparent) ||
    (a.transparent ? b.depth-a.depth : a.depth-b.depth) || compare(a.id,b.id);
}
export function sceneSort(scene) { return [...unique(scene).values()].sort(renderOrder); }
export function sceneLayer(scene,layer) { return scene.filter(i=>i.layer===layer); }
export function opaqueSort(scene) { return sceneSort(scene).filter(i=>!i.transparent); }
export function transparentSort(scene) { return sceneSort(scene).filter(i=>i.transparent); }
export function staticBatch(scene) { return sceneSort(scene).filter(i=>!i.dynamic); }
export function dynamicBatch(scene) { return sceneSort(scene).filter(i=>i.dynamic); }
function key(item) {
  return JSON.stringify([item.priority,item.layer,item.transparent,item.dynamic,item.assetId,item.materialId]);
}
export function instanceBatch(group) {
  const items = [...unique(group).values()];
  if (!items.length) throw new TypeError("Empty draw group");
  const id = key(items[0]);
  if (items.some(item=>key(item)!==id)) throw new TypeError("Incompatible draw group");
  const {assetId,materialId,layer,dynamic,transparent} = items[0];
  const service = createInstanceBatchService();
  service.createBatch({id,assetId,materialId,capacity:items.length,updateMode:"full"});
  service.replaceCell(id,layer,items);
  return {assetId,materialId,layer,dynamic,transparent,...service.flush(id)};
}
export function sceneBatch(scene) {
  const groups = [];
  let last;
  // Merge adjacent draws only. Grouping solely by material breaks alpha order.
  for (const item of sceneSort(scene)) {
    const next = key(item);
    if (next!==last) groups.push([]);
    groups.at(-1).push(item);
    last = next;
  }
  return groups.map((items,i)=>({...instanceBatch(items),drawIndex:i}));
}
