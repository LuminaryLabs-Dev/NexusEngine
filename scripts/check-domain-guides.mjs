import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import path from "node:path";

// Start at the published directory. Check its links independently of generation.
export async function checkDomainGuides(root) {
  const indexPath = path.join(root,"docs/guide/generated/domain-usage.md");
  const index = await readFile(indexPath,"utf8");
  const {domains,kits} = JSON.parse(await readFile(path.join(root,"docs/generated/CORE-CATALOG.json"),"utf8"));
  const {exports} = JSON.parse(await readFile(path.join(root,"package.json"),"utf8"));
  const byId = new Map(), pages = new Map();
  for (const [,id,target] of index.matchAll(/\[`(n:[^`]+)`\]\(([^)]+)\)/g)) {
    assert(!byId.has(id), "Duplicate domain in directory " + id);
    const [file,anchor] = target.split("#");
    const owner = path.resolve(path.dirname(indexPath),file);
    assert(owner.startsWith(path.join(root,"src","core-domains") + path.sep)
      && path.basename(owner) === "README.md", "Unexpected domain guide path " + file);
    if (!pages.has(owner)) pages.set(owner, await readFile(owner,"utf8"));
    const body = pages.get(owner);
    const marker = anchor ? '<a id="' + anchor + '"></a>' : null;
    assert(!marker || body.includes(marker), "Missing domain anchor " + target);
    const section = (marker ? body.split(marker)[1] : body).split('<a id="domain-')[0];
    assert(section.includes("`" + id + "`"), "Missing address " + id + " in " + file);
    byId.set(id,section);
  }
  assert.deepEqual([...byId.keys()].sort(),domains.map(d=>d.domainPath).sort(),
    "Every registered domain needs one documentation destination");
  for (const k of kits) {
    const body = byId.get(k.domainPath);
    const {exportName,publicSubpath} = k.source;
    const subpath = "nexusengine" + publicSubpath.slice(1);
    assert(exports[publicSubpath] && [k.id,exportName,subpath].every(t => body.includes("`" + t + "`")),
      "Missing Kit export in " + k.domainPath + " for " + k.id);
  }
  console.log("Domain guides checked", domains.length, "addresses,", pages.size, "pages,", kits.length, "Kits.");
  return [...pages.keys()];
}
