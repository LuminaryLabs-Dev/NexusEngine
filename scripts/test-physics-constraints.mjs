import { spawnSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const tests = [
  "tests/core-domains/core-physics-constraints-descriptors.mjs",
  "tests/core-domains/core-physics-constraints-registry.mjs",
  "tests/core-domains/core-physics-constraints-integration.mjs",
  "tests/core-domains/core-physics-constraints-public.mjs"
];

for (const test of tests) {
  console.log(`\n[physics:constraints] ${test}`);
  const result = spawnSync(process.execPath, [resolve(root, test)], {
    cwd: root,
    stdio: "inherit"
  });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

console.log(`Passed ${tests.length} Physics Constraints test suites.`);
