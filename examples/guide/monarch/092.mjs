import {createSequence} from "nexusengine/domains/runtime/sequence";

export const start = () => ({
  segment: 0, clear: "left", flames: 3, mode: "playing",
  receipts: [], lights: 0
});

export function decide(s, cmd, ready, period=120, window=4) {
  const {id, tick, channel} = cmd;
  if (!id || typeof id !== "string" || !Number.isSafeInteger(tick)
      || tick < 0 || !["left","right"].includes(channel)
      || Object.keys(cmd).length !== 3) throw Error("bad command");
  const prior = s.receipts.find(r => r.cmd.id === id);
  if (prior) {
    if (prior.cmd.tick !== tick || prior.cmd.channel !== channel)
      throw Error("identity conflict");
    return {state:s, reply:prior.reply, cue:null};
  }
  if (s.mode !== "playing") return {state:s, reply:s.mode, cue:null};
  if (period < 1 || window < 0 || window*2 >= period)
    throw Error("bad tide");
  const phase = tick % period;
  const open = Math.min(phase, period-phase) <= window;
  const reply = !ready ? "too far" : channel !== s.clear ? "blocked"
    : open ? "crossed" : "mistimed";
  const t = structuredClone(s);
  if (reply === "crossed") {
    t.segment++;
    t.lights++;
    t.clear = "right";
  } else if (ready) t.flames--;
  if (t.segment === 2) t.mode = "dawn";
  else if (!t.flames) t.mode = "dark";
  t.receipts.push({cmd:{id,tick,channel}, reply});
  return {state:t, reply, cue:reply};
}

export function game(source) {
  const ops = [
    {id:"keeper.reach", version:"1", pure:true,
     inputs:{grip:"vector3",rail:"boolean"}, outputs:{ok:"boolean"},
     execute({grip:[x,y,z],rail}) {
       const dx = x - Math.max(0, Math.min(1,x));
       return {ok:!rail && Math.hypot(dx,y-1.5,z) <= 0.05};
     }},
    {id:"keeper.decide", version:"1", pure:true,
     fingerprint:"Bellwake/decide/1",
     inputs:{s:"object",cmd:"object",ready:"boolean",
       period:"integer",window:"integer"},
     outputs:{state:"object",reply:"string",cue:"data"},
     execute: a => decide(a.s,a.cmd,a.ready,a.period,a.window)}
  ];
  const api = createSequence({resolve:id => ops.find(o => o.id===id)});
  const report = api.lint(source);
  if (!report.ok) throw Error(JSON.stringify(report.diagnostics));
  return api.prepare(source);
}
