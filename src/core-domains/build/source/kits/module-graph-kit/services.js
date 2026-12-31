import { access } from "node:fs/promises";
import path from "node:path";
import ts from "@typescript/typescript6";
import { isBuiltin } from 'node:module';

import { contentIntegrity, posixPath, stableJson } from "../../../contracts.js";

export const nativeSolvers = Object.freeze({
  "nexusengine/domains/physics/solver/restitution-solver":"restitutionSolver",
  "nexusengine/domains/physics/solver/constraint-solver":"constraintSolver",
  "nexusengine/domains/physics/solver/contact-resolution":"contactResolution",
  "nexusengine/domains/physics/solver/impulse-solver":"impulseSolver",
  "nexusengine/domains/physics/solver/fixed-step-solver":"advanceSpherePair"
});

const RESOLUTION_SUFFIXES = Object.freeze([
  "", ".js", ".mjs", ".cjs", ".ts", ".mts", ".cts", ".jsx", ".tsx", ".json",
  "/index.js", "/index.mjs", "/index.ts", "/index.tsx"
]);

// A bundler may wrap a module-relative worker URL in a string conversion
// and a second URL. Only follow literal paths based on this module.
function packagedWorker(url,aliases,resource) {
  if(!url||!ts.isNewExpression(url)||!ts.isIdentifier(url.expression)||url.expression.text!=='URL'&&!aliases.has(url.expression.text))return;
  let [file,base]=url.arguments??[];
  if(!file||!base)return;
  const local=ts.isPropertyAccessExpression(base)&&base.name.text==='url'&&
      ts.isMetaProperty(base.expression)&&base.expression.keywordToken===ts.SyntaxKind.ImportKeyword;
  if(!local&&!(resource&&ts.isStringLiteralLike(base)&&base.text===resource))return;
  if(ts.isBinaryExpression(file)&&file.operatorToken.kind===ts.SyntaxKind.PlusToken&&
    ts.isStringLiteralLike(file.left)&&file.left.text==='')file=file.right;
  if(ts.isPropertyAccessExpression(file)&&file.name.text==='href')return packagedWorker(file.expression,aliases,resource);
  if(!ts.isStringLiteralLike(file)||/^[a-z]+:|^\/\//i.test(file.text))return;
  return /^[./]/.test(file.text)?file.text:'./'+file.text;
}

export function collectSpecifiers(sourceFile,{workerAliases=new Set(),urlAliases=new Set(),resource}={}) {
  const records = [];
  function add(specifier, kind, position) {
    records.push({ specifier, kind, position });
  }
  function visit(node) {
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
      if (node.moduleSpecifier && ts.isStringLiteralLike(node.moduleSpecifier)) {
        add(node.moduleSpecifier.text, ts.isImportDeclaration(node) ? "import" : "export", node.pos);
      }
    } else if (ts.isNewExpression(node) && ts.isIdentifier(node.expression) &&
               (['Worker','SharedWorker'].includes(node.expression.text)||workerAliases.has(node.expression.text))) {
      // A worker is rooted in its own execution scope but still part of the build closure.
      const file=packagedWorker(node.arguments?.[0],urlAliases,resource);
      if(file)add(file,'worker',node.pos);
    } else if (ts.isCallExpression(node)) {
      if (node.expression.kind === ts.SyntaxKind.ImportKeyword && ts.isStringLiteralLike(node.arguments[0])) {
        add(node.arguments[0].text, "dynamic-import", node.pos);
      } else if (ts.isIdentifier(node.expression) && node.expression.text === "require" && ts.isStringLiteralLike(node.arguments[0])) {
        add(node.arguments[0].text, "require", node.pos);
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(sourceFile);
  return records.sort((left, right) => left.position - right.position);
}

function packageName(specifier) {
  const parts = specifier.split("/");
  return specifier.startsWith("@") ? parts.slice(0, 2).join("/") : parts[0];
}

async function resolveRelative(projectRoot, fromPath, specifier) {
  // Keep the exact import specifier for the linker. Only the file lookup strips a resource query.
  const pathname = specifier.replace(/\?(?:raw|url|worker|inline)$/, '');
  const base = pathname.startsWith('/') ? path.resolve(projectRoot, '.' + pathname)
    : path.resolve(projectRoot, path.dirname(fromPath), pathname);
  if (!base.startsWith(projectRoot + path.sep)) return null;
  for (const suffix of RESOLUTION_SUFFIXES) {
    const candidate = `${base}${suffix}`;
    try {
      await access(candidate);
      return posixPath(path.relative(projectRoot, candidate));
    } catch {}
  }
  return null;
}

export function createModuleGraphService() {
  async function create(projectSource, parsedModules) {
    const byPath = new Map(parsedModules.map((parsed) => [parsed.record.path, parsed]));
    const modules = [];
    const externalPackages = new Set();
    const missing = [];

    for (const [modulePath, parsed] of [...byPath].sort(([left], [right]) => left.localeCompare(right))) {
      const imports = [];
      for (const record of collectSpecifiers(parsed.sourceFile)) {
        if (record.kind === "worker" || record.specifier.startsWith(".") || record.specifier.startsWith("/")) {
          const resolved = await resolveRelative(projectSource.root, modulePath, record.specifier);
          imports.push({ ...record, resolved, external: false });
          if (!resolved || !projectSource.files.some(file => file.path === resolved)) missing.push({ from: modulePath, specifier: record.specifier });
        } else if (parsed.record.explicitBuildMode === "native" &&
                   Object.hasOwn(nativeSolvers,record.specifier)) {
          imports.push({ ...record, resolved: null, external: false, core: true });
        } else {
          const packageId = packageName(record.specifier);
          const builtin = isBuiltin(record.specifier);
          if (!builtin) externalPackages.add(packageId);
          imports.push({ ...record, resolved: null, external: true, builtin, package: packageId });
        }
      }
      modules.push(Object.freeze({ path: modulePath, imports: Object.freeze(imports) }));
    }

    const identity = { modules, externalPackages: [...externalPackages].sort(), missing };
    return Object.freeze({
      modules: Object.freeze(modules),
      externalPackages: Object.freeze(identity.externalPackages),
      missing: Object.freeze(missing),
      contentHash: contentIntegrity(stableJson(identity))
    });
  }

  function subgraph(graph, entry) {
    const byPath = new Map(graph.modules.map((module) => [module.path, module]));
    if (!byPath.has(entry)) throw new Error(`Build target entry is absent from the module graph: ${entry}.`);
    const reachable = new Set();
    const queue = [entry];
    while (queue.length) {
      const modulePath = queue.shift();
      if (reachable.has(modulePath)) continue;
      reachable.add(modulePath);
      const module = byPath.get(modulePath);
      for (const imported of module.imports) {
        if (!imported.external && imported.resolved && byPath.has(imported.resolved)) queue.push(imported.resolved);
      }
    }
    const modules = graph.modules.filter((module) => reachable.has(module.path));
    const externalPackages = [...new Set(modules.flatMap((module) => module.imports.filter((entry) => entry.external && !entry.builtin).map((entry) => entry.package)))].sort();
    const missing = graph.missing.filter((record) => reachable.has(record.from));
    const identity = { entry, modules, externalPackages, missing };
    return Object.freeze({
      entry,
      modules: Object.freeze(modules),
      externalPackages: Object.freeze(externalPackages),
      missing: Object.freeze(missing),
      contentHash: contentIntegrity(stableJson(identity))
    });
  }

  return Object.freeze({ create, subgraph });
}

export default createModuleGraphService;
