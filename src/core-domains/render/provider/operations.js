import { check, copy, id, distinct } from "../execution-values.js";
import { inspectRenderProvider } from "../contracts/kits/render-provider-contract-kit/contracts.js";

export function renderProviderIntegrity(provider) {
  const report=inspectRenderProvider(provider);
  check(report.valid && report.version,"Invalid or unversioned provider");
  return copy(report);
}
export function renderProviderRegistry(providers) {
  const entries=providers.map(renderProviderIntegrity);
  distinct(entries.map(e=>JSON.stringify([e.id,e.version])));
  return entries;
}
export function renderProviderVersion(entry, requested) {
  return id(entry.version)===id(requested);
}
export function renderProviderCapability(entry, required) {
  return distinct(required).every(k=>Object.hasOwn(entry.capabilities,k) && entry.capabilities[k]===true);
}
export function renderProviderHealth(entry, status, reason=null) {
  check(["ready","lost","failed","recovering","disposed"].includes(status),"Invalid health");
  return {id:id(entry.id),version:id(entry.version),status,ready:status==="ready",reason:reason===null?null:id(reason)};
}
export function renderProviderSelection(entries,{preferred,version,required=[],stable=false,health=[]}={}) {
  if(version!==undefined) id(version);
  const eligible=entries.filter(e=>e.valid && (version===undefined || renderProviderVersion(e,version))
    && (!stable || e.replayStable) && renderProviderCapability(e,required)
    && !health.some(h=>h.id===e.id && h.version===e.version && (h.status!=="ready" || h.ready!==true)));
  const selected=eligible.find(e=>e.id===preferred) ?? eligible[0];
  check(selected,"No compatible render provider");
  return copy(selected);
}
export function renderProviderFallback(entries,failed,request) {
  return renderProviderSelection(entries.filter(e=>e.id!==failed.id || e.version!==failed.version),request);
}
