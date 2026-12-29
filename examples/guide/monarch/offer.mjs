import {readFileSync} from "node:fs";
import {createEngine} from "nexusengine";
const file = new URL("./offer.nexus", import.meta.url);
const {sequence} = createEngine().n;
const offer = sequence.prepare(readFileSync(file, "utf8"));
for (const input of [
  {ready:true, yes:"cross", no:"wait"},
  {ready:false, yes:"produce", no:"repair"}
]) console.log((await offer.fork().run(input)).action);
