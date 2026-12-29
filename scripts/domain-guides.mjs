import fs from "node:fs";
import path from "node:path";

const start = "<!-- Generated domain guide. Edit the manifest or docs/guide/domain-usage.json. -->";
const end = "<!-- End generated domain guide. -->";
const code = value => "`" + value + "`";
const tokens = values => values.map(code).join(", ") || "None declared";
const cell = value => value.replaceAll("|", "\\|").replaceAll("\n", " ");
const anchor = id => "domain-" + id.slice(2).replaceAll(":", "-");
const family = id => id.split(":").slice(0,2).join(":");
const subpath = id => "./domains/" + id.slice(2).replaceAll(":", "/");
const publicName = key => "nexusengine" + key.slice(1);
const relative = (file, to) => path.relative(path.dirname(file),to).split(path.sep).join("/");
const indexFile = "docs/guide/generated/domain-usage.md";

function mergePage(original, content, file) {
  const block = [start, content.trimEnd(), end].join("\n");
  if (!original) return block + "\n";
  const a = original.indexOf(start), b = original.indexOf(end);
  if (a < 0 && b < 0) return original + (original.endsWith("\n") ? "\n" : "\n\n") + block + "\n";
  if (a < 0 || b < a || a !== original.lastIndexOf(start) || b !== original.lastIndexOf(end)) {
    throw Error("Ambiguous domain guide markers in " + file);
  }
  // Replace only the generated section, including on pages with authored introductions.
  return original.slice(0,a) + block + original.slice(b + end.length);
}

export function domainGuides(root, catalog, exports) {
  const exists = file => fs.existsSync(path.resolve(root, file));
  const read = file => fs.readFileSync(path.resolve(root, file), "utf8");
  const lessons = JSON.parse(read("docs/guide/domain-usage.json"));
  const {operations} = JSON.parse(read("docs/generated/NEXUS-OPERATIONS.json"));
  const domains = new Map(catalog.domains.map(d => [d.domainPath,d]));
  const direct = new Map(), pages = new Map(), byKit = new Map();
  const add = (map,key,value) => {
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(value);
  };
  for (const op of operations) add(byKit, op.owner, op);
  for (const kit of catalog.kits) add(direct, kit.domainPath, kit);

  // Prefer matching source folders, then distinct owners from the export map.
  // Concepts without a standalone entry get a section in the closest owner.
  const taken = new Set();
  for (const id of domains.keys()) {
    const dir = "src/core-domains/" + id.slice(2).replaceAll(":", "/");
    if (exists(dir) && fs.statSync(path.join(root,dir)).isDirectory()) {
      pages.set(id,dir + "/README.md");
      taken.add(dir);
    }
  }
  for (const id of domains.keys()) {
    const entry = exports[subpath(id)];
    if (pages.has(id) || typeof entry !== "string") continue;
    const dir = path.posix.dirname(entry).replace(/^\.\//, "");
    if (!dir.startsWith("src/core-domains/") || taken.has(dir)) continue;
    pages.set(id,dir + "/README.md");
    taken.add(dir);
  }
  const owner = id => {
    while (!pages.has(id)) {
      const parent = domains.get(id)?.parentDomainPath;
      if (!parent) throw Error("No source owner for " + id);
      id = parent;
    }
    return id;
  };
  const link = (from,id,label=code(id)) => {
    const target = pages.get(owner(id));
    const fragment = pages.has(id) ? "" : "#" + anchor(id);
    return `[${label}](${relative(from,target)}${fragment})`;
  };
  const children = id => catalog.domains.filter(d => d.parentDomainPath === id);
  const table = (file, items) => ["| Domain | Responsibility |", "| --- | --- |",
    ...items.map(d => `| ${link(file,d.domainPath)} | ${cell(d.responsibility)} |`), ""];
  const roots = catalog.domains.filter(d => !d.parentDomainPath);
  const index = [
    "# Find a domain by job", "",
    "Start with a result. Open a family for a runnable exercise, or search for an exact address.",
    "The address tells you who owns the work. Use the public import in the README to call it.", "",
    "[Engine guide](../../README.md) · [Dependencies](dependency-table.md) · [Kit imports](../../generated/API-REFERENCE.md) · [Sequence operations](../../generated/NEXUS-OPERATIONS.json)", "",
    "| Family | Try this |", "| --- | --- |"
  ];
  for (const {domainPath:id} of roots) {
    const note = lessons[id];
    if (!note || !["job","try","expect","failure","example","next"].every(k => note[k]?.trim())
        || !exists(note.example) || !domains.has(note.next)) throw Error("Incomplete domain exercise for " + id);
    index.push(`| ${link(indexFile,id)} | ${cell(note.job)} |`);
  }
  index.push("", "## Look up an address", "",
    "From the checkout root run `node examples/guide/domain.mjs n:simulation:economy:accounts`.",
    "Pass a Kit ID as a second argument to inspect that export and its registered ports.",
    "Inspection does not install the Kit or exercise a device. For a runnable example follow the family link.", "");
  for (const d of roots) {
    const members = catalog.domains.filter(x => x.parentDomainPath && family(x.domainPath) === d.domainPath);
    if (members.length) index.push("### " + d.label, "", ...table(indexFile,members));
  }
  index.push("Generated by `npm run core:generate` from the manifests and [maintained exercises](../domain-usage.json).", "");

  function details(file, d) {
    const id = d.domainPath;
    const kits = direct.get(id) ?? [];
    const lines = [
      `- Required tokens — ${tokens(d.requires)}`,
      `- Optional tokens — ${tokens(d.optionalDependencies)}`,
      `- Contract evidence — ${d.proof.references.map(p => `[${path.basename(p)}](${relative(file,p)})`).join(", ")}`, ""
    ];
    if (d.parentDomainPath) {
      const key = subpath(id);
      lines.push(exports[key] ? `Public entry   ${code(publicName(key))}` :
        `This address has no same-name package export. Follow ${link(file,d.parentDomainPath)} or a listed Kit import.`, "");
    }
    if (!kits.length) {
      lines.push("This address groups responsibilities. It has no directly registered Kit.", "");
    } else {
      lines.push("| Kit | Public export | Requires |", "| --- | --- | --- |");
      for (const k of kits) {
        const source = relative(file, k.source.module);
        lines.push(`| [${code(k.id)}](${source}) | ${code(k.source.exportName)} from ${code(publicName(k.source.publicSubpath))} | ${tokens(k.requires)} |`);
      }
      lines.push("");
      const required = kits.find(k => k.requires.length)?.requires[0];
      if (required) {
        const providers = catalog.kits.filter(k => k.provides.includes(required));
        const choices = [...new Set(providers.map(k => k.domainPath))];
        if (choices.length) lines.push(`If installation reports ${code(required)} missing, check the provider in ${choices.map(addr => link(file, addr)).join(" or ")} before changing the consumer.`, "");
      }
      const active = kits.flatMap(k => byKit.get(k.id) ?? []);
      if (active.length) {
        const op = active[0];
        const fields = obj => tokens(Object.entries(obj ?? {}).map(([k,t]) => k + " (" + t + ")"));
        lines.push(`For a Sequence, inspect ${code(op.id)} from ${code(op.owner)}. Match its ports before binding a step.`, "",
          `- Inputs — ${fields(op.inputs)}`, `- Optional inputs — ${fields(op.optionalInputs)}`,
          `- Outputs — ${fields(op.outputs)}`, "",
          `Inspect the [operation catalog](${relative(file,"docs/generated/NEXUS-OPERATIONS.json")}) for all ports. Check ${code("engine.n.sequence.discoverOperations()")} on the receiving engine before using a runtime operation.`, "");
      } else {
        lines.push("No Sequence operation is listed for these Kits. Use the public service or host described in the linked source.", "");
      }
    }
    return lines;
  }

  function section(file, d, standalone = false) {
    const id = d.domainPath, top = family(id);
    const lines = [];
    const kit = direct.get(id)?.[0];
    if (!pages.has(id)) lines.push(`<a id="${anchor(id)}"></a>`, "");
    lines.push((standalone ? "# " : "## ") + d.label + " · " + code(id), "", d.responsibility, "",
      `${d.parentDomainPath === top ? "" : "Parent   " + link(file,d.parentDomainPath) + "   ·   "}[${domains.get(top).label} exercise](${relative(file,pages.get(top))}#try-it)   ·   [All domains](${relative(file,indexFile)})`, "",
      `Run ${code("node examples/guide/domain.mjs " + id + (kit ? " " + kit.id : ""))} from the checkout root. ${kit
        ? "Look for " + code(kit.source.exportName) + " and its public entry."
        : "Look for the owner and any child addresses."}`, "",
      ...details(file,d));
    if (d.forbiddenResponsibilities.length) lines.push("Outside this domain — " + d.forbiddenResponsibilities.join(", ") + ".", "");
    if (children(id).length) lines.push(...table(file,children(id)));
    return lines;
  }

  const outputs = new Map([[path.resolve(root,indexFile),index.join("\n")]]);
  const rootNotes = new Map();
  for (const [id,file] of pages) {
    const d = domains.get(id);
    const nested = catalog.domains.filter(x => !pages.has(x.domainPath) && owner(x.domainPath) === id);
    const inline = nested.flatMap(x => section(file,x));
    if (!d.parentDomainPath) {
      const note = lessons[id];
      rootNotes.set(id, {
        start: [
          "## Try it", "", note.job, "",
          `From the checkout root after [setup](${relative(file,"README.md")}#start-here), run the [example](${relative(file,note.example)}).`, "",
          "```bash", "node " + note.example, "```", "",
          note.try, "", "**Expected result**   " + note.expect, "", "**If it fails**   " + note.failure, "",
          `Continue to ${link(file,note.next)} or [choose another job](${relative(file,indexFile)}).`, ""
        ],
        end: ["## Public entry points", "", ...details(file,d), ...inline]
      });
    } else {
      const original = exists(file) ? read(file) : "";
      const authored = original && !original.startsWith(start);
      const content = [...section(file,d,!authored), ...inline];
      outputs.set(path.resolve(root,file), mergePage(original,content.join("\n"),file));
    }
  }
  return {outputs, rootNotes, link};
}
