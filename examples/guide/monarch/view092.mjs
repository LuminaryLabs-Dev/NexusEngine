import {game,start} from "./092.mjs";

export function play(doc) {
  const run = game(doc);
  const byId = id => document.getElementById(id);
  const say = s => { byId("answer").textContent = s; };
  const {period,window:w} = doc.defaults;
  const slot = "bellwake.lesson.1";
  let state = start(), channel = "left", paused = false, busy = false;
  let elapsed = 0, last = performance.now();
  function now() {
    const t = performance.now();
    if (!paused && state.mode === "playing") elapsed += t-last;
    last = t;
    return Math.floor(elapsed*60/1000);
  }
  function draw() {
    const phase = now()%period;
    const d = Math.min(phase,period-phase);
    byId("buoy").value = 1-2*d/period;
    byId("view").textContent = [
      state.mode, paused ? "paused" : d<=w ? "CREST" : "wait",
      "Clear " + state.clear + " / chosen " + channel,
      "Flames " + state.flames + " / lit " + state.lights + " of 2"
    ].join("\n");
    requestAnimationFrame(draw);
  }
  async function restore() {
    const a = JSON.parse(localStorage.getItem(slot));
    if (!a || a.lock!==run.lock || !Array.isArray(a.log) ||
        !["left","right"].includes(a.channel) ||
        !Number.isSafeInteger(a.tick) || a.tick<0) throw Error("Wrong save");
    let next = start(), tick = 0;
    for (const cmd of a.log) {
      if (cmd.tick<tick || cmd.tick>a.tick) throw Error("Bad tick");
      next = (await run.run({state:next,cmd})).state;
      tick = cmd.tick;
    }
    state = next; channel = a.channel;
    elapsed = a.tick*1000/60; paused = true;
    say("Restored. P to resume.");
  }
  addEventListener("blur",()=>{ now(); paused=true; });
  addEventListener("keydown",async e=>{
    if (e.code==="Space") e.preventDefault();
    if (busy || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    const tick = now();
    busy = true;
    try {
      if (e.code==="KeyR") {
        state=start(); elapsed=0; channel="left"; paused=false;
        say("New attempt");
      } else if (e.code==="KeyL") await restore();
      else if (e.code==="KeyS") {
        const log=state.receipts.map(r=>r.cmd);
        localStorage.setItem(slot,JSON.stringify({log,tick,channel,lock:run.lock}));
        say("Saved");
      } else if (e.code==="KeyP") paused=!paused;
      else if (!paused && state.mode==="playing") {
        if (e.code==="KeyQ") channel="left";
        if (e.code==="KeyE") channel="right";
        if (e.code==="Space") {
          const id="r"+(state.receipts.length+1);
          const out=await run.run({state,cmd:{id,tick,channel}});
          state=out.state;
          if (out.cue) say(out.cue + " at tick " + tick);
        }
      }
    } catch (err) { say(err.message); }
    finally { busy=false; }
  });
  draw();
}
