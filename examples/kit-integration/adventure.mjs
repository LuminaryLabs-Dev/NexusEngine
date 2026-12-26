import { readFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { createEngine } from "nexusengine";
import { createScheduleKit } from "nexusengine/domains/runtime/schedule";
import * as interaction from "nexusengine/domains/interaction";

const entry = interaction.interactionDomainManifest.publicKits.find(kit => kit.id === "interaction-kit");
const { n } = createEngine({ kits: [createScheduleKit(), interaction[entry.source.exportName]()] });
const story = n.sequence.prepare(readFileSync(new URL("./Crossing.nexus", import.meta.url), "utf8"));
const player = { id: "scout" };
const paths = {
  bridge: "You pull the last villager across. The bridge gives way behind you.",
  tunnel: "You find a hidden landing. A ferryman takes you to the far bank.",
  ledge: "The ledge crumbles. Your rope catches you, but the village is cut off.",
  deadline: "The water rises above the bridge. The crossing is lost.",
};
const play = story.run({ player, bridge: { id: "bridge" }, tunnel: { id: "tunnel" },
  ledge: { id: "ledge" }, seconds: 20 });
const terminal = createInterface({ input: process.stdin, output: process.stdout });
console.log("The river is rising. You have 20 seconds. Choose bridge, tunnel, ledge or quit.");
let frame = 0;
const clock = setTimeout(() => n.schedule.advance({ operationId: "flood", delta: 20 }), 20000);
terminal.on("line", line => {
  const targetId = line.trim().toLowerCase();
  if (targetId === "quit") return story.cancel();
  if (!["bridge", "tunnel", "ledge"].includes(targetId)) return console.log("Choose bridge, tunnel, ledge or quit.");
  for (const pressed of [true, false])
    n.interaction.stepInteractor({ id: player.id, frame: ++frame, targetId, pressed });
});
terminal.on("SIGINT", () => story.cancel());
try {
  console.log(paths[(await play).route]);
} catch (error) {
  if (error.name !== "AbortError") throw error;
  console.log("Crossing cancelled.");
} finally {
  clearTimeout(clock);
  terminal.close();
}
