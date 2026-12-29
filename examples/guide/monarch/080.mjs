import { readFileSync } from "node:fs";
import { createEngine } from "nexusengine";
import { createSequence, parseNexusDocument }
  from "nexusengine/domains/runtime/sequence";

export function source() {
  const file = new URL("./post.nexus", import.meta.url);
  return parseNexusDocument(readFileSync(file, "utf8"));
}
function offset(id, delta) {
  return {
    id, version: "1", pure: true,
    fingerprint: "Bellwake/metres/" + delta,
    inputs: {height:"number"}, outputs: {height:"number"},
    execute: ({height}) => ({height:height + delta})
  };
}
export function postHost(detached = false) {
  const parts = [offset("extend",0.25), offset("hang",-0.75)];
  const resolve = id => parts.find(p => p.id === id);
  if (detached) return createSequence({resolve});
  return createEngine({sequence:{resolve}}).n.sequence;
}
export function openPost(detached = false) {
  return postHost(detached).prepare(source());
}
