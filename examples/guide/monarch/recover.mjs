import assert from "node:assert/strict";
import {mkdtemp, readFile, writeFile, rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {createHash} from "node:crypto";
import {openPost} from "./080.mjs";
const dir = await mkdtemp(join(tmpdir(), "bellwake-"));
const journal = join(dir,"R7.json");
const dest = join(dir,"post.json");
const hash = data => createHash("sha256").update(data).digest("hex");
const once = {flag:"wx"};
try {
  const run = await openPost().run({height:2}, {record:true});
  const bytes = JSON.stringify(run.outputs);
  await writeFile(journal, JSON.stringify({
    id:"R7", dest, expected:hash(bytes), receipt:run.receipt
  }), once);
  await writeFile(dest, bytes, once);
  // Simulate losing the reply. Resume from the journal.
  const saved = JSON.parse(await readFile(journal,"utf8"));
  assert.equal(saved.id, "R7");
  assert.equal(saved.dest, dest);
  const replay = await openPost(true).reproduce(saved.receipt);
  assert.equal(hash(JSON.stringify(replay.outputs)), saved.expected);
  const received = await readFile(dest);
  assert.equal(hash(received), saved.expected);
  // A changed payload is a conflict. Keep the first file.
  assert.notEqual(hash("other"), saved.expected);
  await assert.rejects(writeFile(dest,"other",once),
    {code:"EEXIST"});
  assert.equal(hash(await readFile(dest)),saved.expected);
  console.log("R7 reconciled once");
} finally {
  await rm(dir,{recursive:true,force:true});
}
