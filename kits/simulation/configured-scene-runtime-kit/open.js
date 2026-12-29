import { describeSceneLights } from "nexusengine/domains/lighting";
import { compileGraphicsScene } from '../../render/graphics-language-kit/scene.js';
import { createEngine, CORE_DOMAIN_CATALOG } from "nexusengine";
import { nexusInputs } from "nexusengine/domains/runtime/sequence";
import { readBundle } from "./documents.js";
import { owners } from "./owners.js";
import { matchingLights,resolveScenePresentation } from "./presentation.js";
import { mountScene } from "./mount.js";

const active = new WeakMap();
const manifests = new Map(CORE_DOMAIN_CATALOG.kits.map(k => [k.id,k]));
const providers = new Map();
for (const kit of manifests.values())
  for (const token of kit.provides) if (!providers.has(token)) providers.set(token, kit.id);

// Locate known factories by their signed-off manifest, never by a document URL.
function installation(engine, options) {
  const present = new Set(engine.kits.map(k=>k.id));
  const capabilities = new Set(engine.kits.flatMap(k=>k.provides ?? []));
  const deps = new Set();
  async function install(id) {
    if (present.has(id) || engine.kits.some(k=>k.id===id)) return;
    const item = manifests.get(id);
    if (!item || deps.has(id)) throw Error("Unresolved kit dependency " + id);
    deps.add(id);
    for (const token of item.requires) {
      if (capabilities.has(token)) continue;
      if (!providers.has(token)) throw Error("Missing provider for " + token + " required by " + id);
      await install(providers.get(token));
    }
    const factory = options.factories?.get(id) ?? (await import(new URL("../../../"+item.source.module,import.meta.url)))[item.source.exportName];
    const kit = factory(nexusInputs(item.defaults,options.config?.[id]));
    engine.installKit(kit);
    for (const name of kit.provides ?? []) capabilities.add(name);
    present.add(id);
    deps.delete(id);
  }
  async function activate(role, values) {
    const kits = [...manifests.values()].filter(kit=>kit.activation?.includes(role));
    if (!kits.length) throw Error("No installed capability for " + role);
    for (const kit of kits) {
      if (values) options.config[kit.id]=nexusInputs(values,options.config[kit.id]);
      await install(kit.id);
    }
  }
  return {install,activate};
}

export async function prepareNexus(host, source, options = {}) {
  const {document,documents,assets,uses} = await readBundle(source,options,host);
  // Each open has its own state, timers and subscriptions. The caller can
  // explicitly supply additional host capabilities and per-kit configuration.
  const engine = createEngine({kits:options.kits ?? host.kits.filter(k=>!manifests.has(k.id))});
  const {n} = engine;
  const settings = nexusInputs(document.defaults,options.inputs);
  const playback = document.playback ?? {};
  // Authored playback supplies data only. Kit factories and callbacks stay
  // host-owned and the host can override individual playback parameters.
  const particleSettings = {...playback.particles,...(playback.particleInput ? settings[playback.particleInput] : {})};
  const {install,activate} = installation(engine,{factories:options.factories,config:{...options.config}});
  const needsParticles = [...uses].some(name=>name==="effects.play" ||
    manifests.get(owners.get(name))?.activation?.includes("particles"));
  if (needsParticles) await activate("particles",particleSettings);
  const supplied = new Set(n.sequence.discoverOperations().map(op=>op.id));
  for (const use of uses) {
    if (supplied.has(use)) continue;
    const owner = owners.get(use);
    if (owner) await install(owner);
  }
  // Sampling may execute while constructing the scene, even without a mount.
  // Effects discovered on the assembled scene can also install particles later.
  async function bindCompute() {
    if (!options.computeProvider) return;
    await activate("compute");
    n.compute.setProvider(options.computeProvider);
    n.particleSystem.useCompute();
  }
  if (n.particleSystem) await bindCompute();
  const links = {documents,assets,context:options.context};
  const inputs = options.inputs ?? {};
  const prepared = n.sequence.prepare(document,{...links,inputs:options.compileOnly ? undefined : inputs,lock:options.lock});
  // The compiler already checked imported versions, aliases and data hashes.
  // Use its resolved members and avoid loading an import a second time.
  function member(id) {
    const definitions=prepared.identity.definition.definitions??[];
    function inline(def) {
      const {imports,definitions:children,...value}=def;
      if(children)value.definitions=children.map(inline);
      return value;
    }
    const target=definitions.find(d=>d.id===id);
    return target && inline(target);
  }
  function prepareScene(){
    const display = document.display && member(document.display);
    if (document.display && !display) throw Error("Missing display definition " + document.display);
    const running = !!display || options.background || document.playback?.background;
    const build = display ? n.sequence.prepare(display,{...links,context:nexusInputs(document.context,options.context,true)}) : running ? null : prepared;
    const displayInputs=display && Object.fromEntries(Object.keys(display.inputs??{})
      .filter(key=>Object.hasOwn(settings,key)).map(key=>[key,settings[key]]));
    return {member,running,build,values:display?{...displayInputs,...options.displayInputs}:inputs};
  }
  return {engine,document,links,inputs,prepared,settings,playback,activate,bindCompute,particleSettings,install,uses,prepareScene};
}

export async function openNexus(host, source, options = {}) {
  const {engine,document,links,inputs,prepared,settings,playback,activate,bindCompute,particleSettings,install,prepareScene} =
    await prepareNexus(host,source,{...options,compileOnly:false});
  const {n}=engine;
  const {member,running,build,values}=prepareScene();
  const result = build ? await build.run(values,{record:options.record}) : {};
  const outputs = build && options.record ? result.outputs : result;
  const scene = outputs.scene ?? Object.values(outputs).find(v=>v?.assembly?.nodes && v?.meshes);
  const actions = new Map();
  // Prepare authored actions once. Each delivery still gets an isolated fork.
  const components=scene?.components??{};
  // An instance can point to a sibling using the prefab's local node name.
  const targets=new Map();
  const nodeIds=new Set(scene?.instances?.map(node=>node.id));
  for(const [id,component] of Object.entries(components)) {
    if(component.target!=null) {
      const local=id.slice(0,id.lastIndexOf("/")+1)+component.target;
      const target=nodeIds.has(local)?local:component.target;
      if(!nodeIds.has(target))throw TypeError("Unknown interaction target for "+id);
      targets.set(id,target);
    }
  }
  for(const id of Object.values(playback.bindings?.targets??{}))
    if(!nodeIds.has(id))throw TypeError("Missing input target "+id);
  const commands = [...Object.values(scene?.components??{}).flatMap(b=>[b.onActivate,b.onEnter]),
    ...(playback.events??[]),...Object.values(playback.result?.cases??{})];
  for (const command of commands) {
    if(command?.effect!=null && command.effect!=="attached" &&
       (!Number.isInteger(command.effect) || !scene?.effects?.[command.effect]))
      throw TypeError("Invalid scene effect "+command.effect);
    const id=command?.sequence;
    if (!id) continue;
    const definition = member(id);
    if (!definition) throw Error("Unknown activation sequence " + id);
    const preparedAction=actions.get(id)??n.sequence.prepare(definition,links);
    for(const key of Object.keys(command.bind??{}))
      if(!Object.hasOwn(definition.inputs,key))throw TypeError("Unknown event binding "+key);
    actions.set(id,preparedAction);
  }
  const live = options.mount !== false && (scene || running);
  if (live) {
    await activate("clock");
    if (Object.keys(scene?.animations ?? {}).length) await install(owners.get("animation.sample"));
    if (scene?.effects?.length || n.particleSystem) {
      if (!n.particleSystem) {
        await activate("particles", particleSettings);
        await bindCompute();
      }
      await activate("particleView");
    }
    if (Object.values(scene?.components ?? {}).some(c=>c.sensor)) {
      await activate("sensors");
    }
  }
  if(live && (options.xr || playback.xr)) await activate("tracking",settings.player?.id ? {playerId:settings.player.id} : {});
  if(options.computeProvider && !n.particleSystem) throw Error("Requested particle compute without a particle system");
  const graphics=document.graphics ? compileGraphicsScene(document.graphics,playback) : null;
  // The portable stream owns its overrides, even when it accompanies a live scene.
  const appearance=live || (graphics && options.mount!==false)
    ? resolveScenePresentation(playback,graphics?.profile) : undefined;
  if(appearance)appearance.lightingHost={
    cache:options.lightingCache??n.asset?.getCacheProvider?.(),provider:options.lightingProvider,
    records:options.lightingRecords
  };
  const playbackSession = live ? mountScene({engine,document,scene,actions,targets,options,appearance}) : null;
  let disposed = false, completion, generation = 0;
  const start = saved => {
    const current=++generation;
    if (!running) return;
    completion = saved ? prepared.restore(saved) : prepared.run(inputs,{record:options.record});
    completion.then(value=>{
      if(!disposed && current===generation)playbackSession?.finish(options.record ? value.outputs : value);
    }).catch(error=>{
      if(!disposed && current===generation && error.name!=="AbortError")options.onError?.(error);
    });
  };
  const session = {
    ...(graphics && {graphics}),
    engine,document,scene,outputs,prepared,receipt:options.record ? result.receipt : undefined,
    get completion(){return completion ?? Promise.resolve(outputs);},
    get presentation(){return playbackSession?.presentation ?? appearance;},
    setLights(lights,weather=playback.weather) {
      requireLive();
      if(appearance.rigs.length)throw TypeError("Cannot override a keyframed light rig");
      const next=matchingLights(appearance.lights,describeSceneLights(lights,weather));
      appearance.lights.splice(0,appearance.lights.length,...next);
    },
    get message(){return playbackSession?.message??"";},
    cancel(){
      requireLive();
      ++generation;
      if(running) prepared.cancel();
      playbackSession.cancel();
    },
    get disposed(){return disposed;},
    get state(){return playbackSession?.state;},
    get frame(){return playbackSession?.frame;},
    activate(id, input){requireLive();return playbackSession.activate(id,input);},
    step(delta,input){requireLive();return playbackSession.step(delta,input);},
    pause(){requireLive();playbackSession.pause(true);if(running)prepared.pause();},
    resume(){requireLive();playbackSession.pause(false);if(running)prepared.resume();},
    getSnapshot(){
      requireLive();
      return {lock:prepared.lock, play:playbackSession.snapshot(), run:running && ["running","paused"].includes(prepared.inspect().state) ? prepared.snapshot() : null};
    },
    async loadSnapshot(saved) {
      requireLive();
      if (saved?.lock!==prepared.lock || saved.run && saved.run.lock!==prepared.lock) throw Error("Incompatible session");
      ++generation;
      if (running) {prepared.cancel();await completion.catch(()=>{});prepared.resume();}
      playbackSession.restore(saved.play);
      if(saved.run)start(saved.run);
      if (playbackSession.state.paused && running) prepared.pause();
    },
    async reset() {
      requireLive();
      ++generation;
      if (running) {prepared.cancel();await completion.catch(()=>{});prepared.resume();}
      playbackSession.reset();start();
    },
    async export(format,settings) {
      if(disposed || !scene) throw Error("Expected an open scene");
      await install("authoring-publishing-service-kit");
      await install("authoring-export-service-kit");
      return n.authoringExport.exportScene(scene,format,settings);
    },
    dispose() {
      if(disposed)return;
      disposed=true;
      if(running)prepared.cancel();
      playbackSession?.dispose();
      if(options.computeProvider)n.compute?.disposeProvider();
      if(active.get(host)===session)active.delete(host);
    }
  };
  function requireLive() {
    if (disposed || !playbackSession) throw Error("Expected a mounted Nexus session");
  }
  start();
  if(options.replace!==false) {
    active.get(host)?.dispose();
    active.set(host,session);
  }
  return session;
}
