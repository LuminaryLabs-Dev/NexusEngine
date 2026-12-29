import assert from "node:assert/strict";

import {
  createDependencySourceService,
  normalizeBuildSourceRecord,
  parseLockedGitSource
} from "../source/kits/dependency-source-kit/services.js";

assert.throws(() => normalizeBuildSourceRecord({
  id: "npm:test@latest",
  sourceKind: "npm",
  package: "test",
  canonicalLocator: "https://registry.npmjs.org/test/-/test.tgz",
  exactVersion: "latest",
  integrity: "sha512:test",
  license: "MIT"
}), /exact and immutable/);

assert.throws(() => normalizeBuildSourceRecord({
  id: "git:test",
  sourceKind: "git",
  canonicalLocator: "https://github.com/example/test.git",
  exactVersion: "main",
  license: "MIT",
  resolutionStatus: "unresolved"
}), /exact and immutable/);

const exact = normalizeBuildSourceRecord({
  id: "git:test@commit",
  sourceKind: "git",
  canonicalLocator: "https://github.com/example/test.git",
  exactVersion: "0123456789abcdef0123456789abcdef01234567",
  license: "MIT",
  resolutionStatus: "unresolved"
});
assert.equal(exact.resolutionStatus, "unresolved");

const commit = "0123456789abcdef0123456789abcdef01234567";
const httpsSource = parseLockedGitSource(`git+https://github.com/example/test.git#${commit}`);
const sshSource = parseLockedGitSource(`git+ssh://git@github.com/example/test.git#${commit}`);
assert.deepEqual(sshSource, httpsSource);
assert.deepEqual(httpsSource, {
  canonicalLocator: "https://github.com/example/test.git",
  exactCommit: commit
});
assert.equal(parseLockedGitSource("git+ssh://git@example.com/example/test.git#" + commit), null);
assert.equal(parseLockedGitSource("git+ssh://git@github.com/example/test.git#main"), null);

const dependencySource = createDependencySourceService();
function discover(packageName, overrides = {}) {
  const entry = {
    version: "16.3.4",
    resolved: `https://registry.npmjs.org/${packageName}/-/${packageName.split("/").at(-1)}-16.3.4.tgz`,
    integrity: "sha512-test",
    license: "MIT",
    ...overrides
  };
  return dependencySource.discover({
    root: "/nonexistent-build-dependency-fixture",
    files: [
      { path: "package.json", bytes: Buffer.from(JSON.stringify({ dependencies: { [packageName]: entry.version } })) },
      { path: "package-lock.json", bytes: Buffer.from(JSON.stringify({ packages: { [`node_modules/${packageName}`]: entry } })) }
    ]
  });
}
for (const name of ["next", "latest", "@next/env", "@latest/next"]) {
  const records = await discover(name);
  assert.equal(records[0].package, name);
  assert.equal(records[0].exactVersion, "16.3.4");
}
for (const resolved of [
  "https://registry.npmjs.org/next/latest",
  "https://registry.npmjs.org/next/-/next-16.3.3.tgz",
  "https://registry.npmjs.org/next/-/next-16.3.4.tgz?tag=latest",
  "https://example.com/releases/next/archive.tgz",
  "https://example.com/releases/%6eext/archive.tgz",
  "https://user:password@example.com/next/-/next-16.3.4.tgz"
]) await assert.rejects(discover("next", { resolved }), /locator|artifact/);
await assert.rejects(discover("next", { integrity: undefined }), /exact registry artifact/);
await assert.rejects(discover("next", { version: "latest", resolved: "https://registry.npmjs.org/next/-/next-latest.tgz" }), /exact and immutable/);
const gitNamedNext = await discover("next", { resolved: `git+https://github.com/example/next/repository.git#${commit}` });
assert.equal(gitNamedNext[0].sourceKind, "git");
const alias = await discover("@typescript/old", {
  name: "typescript", resolved: "https://registry.npmjs.org/typescript/-/typescript-16.3.4.tgz"
});
assert.equal(alias[0].package, "@typescript/old");
console.log("Build dependency source identity accepts exact named tarballs and rejects moving references");
