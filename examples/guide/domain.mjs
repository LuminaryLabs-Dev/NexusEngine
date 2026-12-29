// Inspect package metadata and the actual exported symbol without installing a Kit.
import {readFileSync} from "node:fs";
import {createEngine} from "nexusengine";
import {createCompositionDomain} from "nexusengine/domains/composition";

const [address = "n:simulation:economy:accounts", requested] = process.argv.slice(2);
const {registry} = createEngine({kits:createCompositionDomain()}).n.composition;
const domain = registry.listDomains().find(d => d.domainPath === address);
if (!domain) throw Error("Unknown domain. Start with docs/guide/generated/domain-usage.md");
console.log(domain.domainPath, domain.responsibility);
console.log("Required", domain.requires);
const kits = registry.listKits().filter(k => k.domainPath === address);
for (const kit of kits) console.log(kit.id, kit.responsibility);
const kit = requested ? kits.find(k => k.id === requested) : kits[0];
if (requested && !kit) throw Error("Choose a Kit listed for this domain");
if (kit) {
  const {subpath, exportName} = kit.source;
  const specifier = "nexusengine" + subpath.slice(1);
  const entry = await import(specifier);
  if (!(exportName in entry)) throw Error("Missing public symbol " + exportName);
  console.log("Export", exportName, "from", specifier);
  for (const token of kit.requires) {
    console.log("Needs", token, registry.findProviders(token).map(k => k.id));
  }
  const path = "../../docs/generated/NEXUS-OPERATIONS.json";
  const {operations} = JSON.parse(readFileSync(new URL(path,import.meta.url),"utf8"));
  for (const op of operations.filter(o => o.owner === kit.id)) {
    console.log(op.id, op.inputs, op.optionalInputs ?? {}, "->", op.outputs);
  }
} else {
  const children = registry.listDomains().filter(d => d.parentDomainPath === address);
  console.log("No direct Kit. Inspect the owner or a child.",
    domain.parentDomainPath, children.map(d => d.domainPath));
}
