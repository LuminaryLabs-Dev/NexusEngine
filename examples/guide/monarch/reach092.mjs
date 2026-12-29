import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {game,start} from "./092.mjs";
const posts = JSON.parse(await readFile("placements.json","utf8"));
const run = game(await readFile(new URL("Bellwake.nexus",import.meta.url),"utf8"));
for (const id of ["low","tall"]) {
  const p = posts.find(x=>x.id===id);
  assert.ok(p?.revision && p.colliderId);
  const cmd = {id,tick:120,channel:"left"};
  const out = await run.run({state:start(),cmd,grip:p.grip});
  assert.equal(out.reply,id==="low" ? "crossed" : "too far");
  console.log(p.revision,p.colliderId,out.reply);
}
