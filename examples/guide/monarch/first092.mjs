import {readFile} from "node:fs/promises";
import {game,start} from "./092.mjs";
const run = game(await readFile(new URL("Bellwake.nexus",import.meta.url),"utf8"));
const cmd = {id:"R17",tick:120,channel:"left"};
const {reply,state} = await run.run({state:start(),cmd});
console.log(reply,state.segment,state.flames,state.clear);
