import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

// Generate synthetic location/credential patterns at runtime so this test source
// does not itself contain machine identities or secret-looking strings.
const script = fileURLToPath(new URL("../scripts/sanitize-publish-history.mjs", import.meta.url));
const root = mkdtempSync(join(tmpdir(), "nexus-publish-safety-"));
const slash = "/", backslash = String.fromCharCode(92), home = "${HOME}", temp = "${TMPDIR}";
const unix = (segments) => ["", ...segments].join(slash);
const mac = unix(["Users", "synthetic-user", "project"]);
const linux = unix(["home", "synthetic-user", "project"]);
const win = ["C:", "Users", "synthetic-user", "project"].join(backslash);
const winSlash = ["D:", "Users", "synthetic-user", "project"].join(slash);
const privateTemp = unix(["private", "tmp", "project"]);
const varTemp = unix(["var", "folders", "aa", "synthetic", "T", "project"]);
const macBare = unix(["Users", "synthetic-user"]);
const linuxBare = unix(["home", "synthetic-user"]);
const winBare = ["C:", "Users", "synthetic-user"].join(backslash);
const source = { mac, linux, win, winSlash, privateTemp, varTemp, macBare, linuxBare, winBare, keep: "quoted \"value\", slash " + backslash + " and newline\nend" };
const expected = { mac: home + slash + "project", linux: home + slash + "project", win: home + backslash + "project", winSlash: home + slash + "project", privateTemp: temp + slash + "project", varTemp: temp, macBare: home, linuxBare: home, winBare: home, keep: source.keep };
const triple = (value) => JSON.stringify({ stdout: JSON.stringify({ log: JSON.stringify(value) }), unchanged: "keep" });
const expectedPlain = [expected.mac, expected.linux, expected.win, expected.winSlash, expected.privateTemp, expected.varTemp].map(s => `"${s}"`).join("\n") + "\nunchanged\n";
const inputPlain = [mac, linux, win, winSlash, privateTemp, varTemp].map(s => `"${s}"`).join("\n") + "\nunchanged\n";
const credentials = [
  "gh" + "p_" + "A".repeat(25),
  "github_" + "pat_" + "B".repeat(25),
  "s" + "k-proj-" + "C".repeat(25),
  "AK" + "IA" + "D".repeat(16),
  "AI" + "za" + "E".repeat(25),
  ["-----BEGIN", "PRIVATE", "KEY-----"].join(" "),
  ["https:", "", "fixture-user:fixture-password@example.invalid"].join(slash),
  ["Authorization:", "Bearer", "F".repeat(20)].join(" ")
];
const credentialNames = ["github-classic-token", "github-fine-token", "openai-token", "aws-access-key", "google-api-key", "private-key", "url-userinfo", "authorization-header"];
const locationNames = ["mac-home", "linux-home", "windows-home", "mac-private-temp", "mac-var-folders"];
const report = join(root, "..", `${root.split(slash).pop()}.report.json`);
function git(...args) {
  const result = spawnSync("git", args, { cwd: root, encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
  return result.stdout.trim();
}
function run(mode, range, expectedCode) {
  const result = spawnSync(process.execPath, [script, "--root", root, "--range", range, "--mode", mode, "--report", report], { encoding: "utf8" });
  assert.equal(result.status, expectedCode, result.stdout + result.stderr);
  return JSON.parse(readFileSync(report, "utf8"));
}
const put = (name, value) => writeFileSync(join(root, name), value);
const get = (name) => readFileSync(join(root, name), "utf8");
try {
  git("init", "-q"); git("config", "user.name", "Synthetic Fixture"); git("config", "user.email", "fixture@example.invalid");
  put("README.md", "clean baseline\n"); git("add", "."); git("commit", "-qm", "baseline");
  const base = git("rev-parse", "HEAD");
  put("direct.json", JSON.stringify(source, null, 2) + "\n");
  put("nested.json", triple(source) + "\n");
  put("records.jsonl", JSON.stringify(source) + "\n" + triple(source) + "\n");
  put("output.log", inputPlain);
  const dirty = run("scan", `${base}..HEAD`, 1);
  for (const name of locationNames) assert.ok(dirty.tree.findings[name] > 0, name);
  const cleaned = run("rewrite-tree", `${base}..HEAD`, 0);
  assert.equal(cleaned.rewrite.filesChanged, 4);
  assert.deepEqual(JSON.parse(get("direct.json")), expected);
  assert.deepEqual(JSON.parse(JSON.parse(JSON.parse(get("nested.json")).stdout).log), expected);
  const [row, nested] = get("records.jsonl").trim().split("\n").map(JSON.parse);
  assert.deepEqual(row, expected);
  assert.deepEqual(JSON.parse(JSON.parse(nested.stdout).log), expected);
  assert.equal(get("output.log"), expectedPlain);
  assert.equal(JSON.parse(get("nested.json")).unchanged, "keep");
  assert.equal(get("README.md"), "clean baseline\n");
  const second = run("rewrite-tree", `${base}..HEAD`, 0);
  assert.deepEqual(second.rewrite, { filesChanged: 0, replacements: 0 });
  git("add", "."); git("commit", "-qm", "sanitized files");
  assert.equal(run("scan", `${base}..HEAD`, 0).findingCount, 0);
  console.log("PASS location detection, direct/nested JSON, JSONL, logs, escaping, content preservation, idempotence, clean history");
  // Verify all credential detectors remain active, and rewriting does not delete them.
  const overlappingCredential = `${varTemp}/${credentials[0]}`;
  put("credential-path.txt", overlappingCredential);
  const overlapReport = run("rewrite-tree", `${base}..HEAD`, 1);
  assert.equal(overlapReport.tree.findings["github-classic-token"], 1);
  assert.equal(overlapReport.tree.findings["mac-var-folders"], 1);
  assert.equal(get("credential-path.txt"), overlappingCredential);
  rmSync(join(root, "credential-path.txt"));
  console.log("PASS overlapping credential cannot be masked by location rewrite");
  put("credentials.txt", credentials.join("\n") + "\n");
  const secretReport = run("rewrite-tree", `${base}..HEAD`, 1);
  for (const name of credentialNames) assert.equal(secretReport.tree.findings[name], 1, name);
  assert.equal(get("credentials.txt"), credentials.join("\n") + "\n");
  git("add", "."); git("commit", "-qm", "synthetic dirty credentials");
  rmSync(join(root, "credentials.txt")); git("add", "-u"); git("commit", "-qm", "remove synthetic credentials");
  const secretHistory = run("scan", `${base}..HEAD`, 1);
  for (const name of credentialNames) assert.ok(secretHistory.history.findings[name].commits > 0, name);
  console.log("PASS all eight credential detectors, content preservation, dirty history rejection");
  // Scan the encoded Windows path in history independently of the worktree.
  const cleanBase = git("rev-parse", "HEAD");
  put("windows.json", triple({ path: win })); git("add", "."); git("commit", "-qm", "synthetic encoded Windows path");
  rmSync(join(root, "windows.json")); git("add", "-u"); git("commit", "-qm", "remove synthetic Windows path");
  const windowsHistory = run("scan", `${cleanBase}..HEAD`, 1);
  assert.equal(windowsHistory.tree.findings["windows-home"], 0);
  assert.equal(windowsHistory.history.findings["windows-home"].commits, 1);
  console.log("PASS nested Windows history detection; worktree cleanliness does not erase historical findings");
} finally {
  rmSync(root, { recursive: true, force: true });
  rmSync(report, { force: true });
}
