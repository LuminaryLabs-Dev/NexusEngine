import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { PNG } from 'pngjs';
import { serveNexus } from '../../../../examples/kit-integration/serve.mjs';
import { mkdir, writeFile } from 'node:fs/promises';
import { startServer } from '../../../../examples/graphics-language/server.mjs';
const {server,url}=await startServer();
const browser=await chromium.launch({headless:true, executablePath:process.env.NEXUS_CHROMIUM_EXECUTABLE || undefined});
const page=await browser.newPage({viewport:{width:1024,height:850}});
let reflectionProof;
const errors=[];page.on('pageerror',e=>errors.push(e.message));
try {
  await mkdir('build/graphics-evidence',{recursive:true});
  await page.goto(url);await page.waitForFunction(()=>window.graphicsProof?.graphics.getState().status==='ready');
  await page.getByRole('button',{name:'Replace renderer'}).waitFor({state:'visible'});
  await page.waitForFunction(()=>!document.querySelector('#swap').disabled);
  const pixels=()=>page.evaluate(()=>Array.from(window.graphicsProof.graphics.capture().pixels));
  const before=await pixels();
  await page.screenshot({path:'build/graphics-evidence/browser-initial.png'});
  await page.getByRole('button',{name:'Move camera'}).click();
  await page.waitForFunction(()=>!document.querySelector('#move').disabled);
  const moved=await pixels();assert.notDeepEqual(moved,before);
  await page.screenshot({path:'build/graphics-evidence/browser-moved.png'});
  await page.getByRole('button',{name:'Change material'}).click();
  await page.waitForFunction(()=>!document.querySelector('#change').disabled);
  const changed=await pixels();assert.notDeepEqual(changed,moved);
  await page.getByRole('button',{name:'Replace renderer'}).click();
  await page.waitForFunction(()=>window.graphicsProof.graphics.getState().generation===1&&!document.querySelector('#swap').disabled);
  assert.deepEqual(await pixels(),changed);
  await page.screenshot({path:'build/graphics-evidence/browser-swapped.png'});
  await page.getByRole('button',{name:'Try failed candidate'}).click();
  await page.waitForFunction(()=>document.querySelector('#error').textContent.includes('injected startup failure'));
  assert.deepEqual(await pixels(),changed);
  await page.screenshot({path:'build/graphics-evidence/browser-failed-candidate.png'});
  for(const value of ['guided-half','gaussian-half','native']) {
    await page.getByRole('combobox',{name:'Quality',exact:true}).selectOption(value);await page.waitForFunction(()=>!document.querySelector('#swap').disabled);
    assert.equal(await page.evaluate(()=>window.graphicsProof.graphics.capture().width),480);
  }
  await page.evaluate(()=>window.graphicsProof.resize(360,240));
  assert.equal(await page.evaluate(()=>window.graphicsProof.graphics.capture().width),360);
  await page.locator('canvas').focus();await page.keyboard.press('ArrowRight');
  await page.waitForFunction(()=>!document.querySelector('#move').disabled);
  for(let i=0;i<5;i++){await page.getByRole('button',{name:'Replace renderer'}).click();await page.waitForFunction(()=>!document.querySelector('#swap').disabled);}
  const outcome=await page.evaluate(()=>({generation:window.graphicsProof.graphics.getState().generation,revision:window.graphicsProof.graphics.getState().resourceRevision,status:document.querySelector('#status').textContent}));
  assert.equal(outcome.generation,6);
  // The host opts into cadence; it neither queues frames nor ticks simulation.
  await page.evaluate(()=>{
    const p=window.graphicsProof, render=p.graphics.render.bind(p.graphics),tick=p.engine.tick.bind(p.engine);
    window.pacingProof={running:0,maximum:0,calls:0,ticks:0};
    p.graphics.render=async(...args)=>{const s=window.pacingProof;s.calls++;s.maximum=Math.max(s.maximum,++s.running);try{return await render(...args);}finally{s.running--;}};
    p.engine.tick=(...args)=>{window.pacingProof.ticks++;return tick(...args);};
  });
  assert.equal(await page.getByRole('checkbox',{name:'Animate (optional)'}).isChecked(),false);
  await page.getByRole('combobox',{name:'Target FPS',exact:true}).selectOption('15');
  await page.getByRole('checkbox',{name:'Animate (optional)'}).check();
  await page.waitForFunction(()=>window.graphicsProof.pacer.getDiagnostics().completed>=4);
  await page.getByRole('combobox',{name:'Target FPS',exact:true}).selectOption('30');
  await page.waitForFunction(()=>window.graphicsProof.pacer.getDiagnostics().completed>=6);
  // Synthetic visibility exercises the browser listener deterministically; the
  // report does not call this an operating-system background-tab qualification.
  await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'));});
  await page.waitForFunction(()=>!window.graphicsProof.pacer.getDiagnostics().inFlight);
  const hiddenCalls=await page.evaluate(()=>window.pacingProof.calls);
  await page.waitForTimeout(180);
  assert.equal(await page.evaluate(()=>window.pacingProof.calls),hiddenCalls);
  assert.equal(await page.evaluate(()=>window.graphicsProof.pacer.getDiagnostics().paused),true);
  await page.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'));});
  await page.waitForFunction(count=>window.pacingProof.calls>count,hiddenCalls);
  await page.getByRole('checkbox',{name:'Animate (optional)'}).uncheck();
  await page.waitForFunction(()=>!window.graphicsProof.pacer.getDiagnostics().inFlight);
  const pacing=await page.evaluate(()=>({...window.pacingProof,...window.graphicsProof.pacer.getDiagnostics(),runtime:window.graphicsProof.graphics.getState().diagnostics,visibilityProof:'synthetic visibilitychange'}));
  assert.equal(pacing.maximum,1);assert.equal(pacing.queuedFrames,0);assert.equal(pacing.ticks,0);
  assert(pacing.runtime.framePool.slots<=3);assert.equal(pacing.runtime.host.stagedFrames,0);
  await page.screenshot({path:'build/graphics-evidence/browser-paced.png'});

  // Real incompatible-context handling: reject safely, then explicitly replace
  // the canvas while rebinding input and retaining dimensions/attributes.
  const surface=await page.evaluate(async()=>{
    const {createCanvasHost}=await import('nexusengine/domains/render/graphics-language');
    const old=document.createElement('canvas');old.width=16;old.height=12;old.id='replacement-test';old.tabIndex=0;document.body.append(old);
    const gl=old.getContext('webgl');if(!gl)return {unavailable:true};
    let rejected=false;try{createCanvasHost(old);}catch{rejected=true;}
    let inputs=0,unbound=false;
    const host=createCanvasHost(old,{allowReplacement:true,bindSurface(next){const listener=()=>inputs++;next.addEventListener('click',listener);return()=>{next.removeEventListener('click',listener);unbound=true;};}});
    const frame={width:16,height:12,stride:64,pixels:new Uint8ClampedArray(16*12*4)};
    host.commit(host.prepare(frame,{generation:1,operationId:'replace'}));
    const current=document.querySelector('#replacement-test');current.click();const replaced=current!==old;host.dispose();current.remove();return {rejected,replaced,inputs,unbound};
  });
  assert.deepEqual(surface,{rejected:true,replaced:true,inputs:1,unbound:true});
  assert.deepEqual(errors,[]);
  await page.screenshot({path:'build/graphics-evidence/browser-final.png'});
  if(process.argv.includes('--soak')) {
    const started=Date.now(), samples=[];let frames=0;const timings=[];
    const cdp=await page.context().newCDPSession(page);
    while(Date.now()-started<60000) {
      const frameStarted=performance.now();await page.evaluate(async()=>{const p=window.graphicsProof;p.engine.tick(1/60);await p.graphics.render(p.spec());});timings.push(performance.now()-frameStarted);frames++;
      if(frames%40===0) {
        await page.getByRole('button',{name:'Replace renderer'}).click();await page.waitForFunction(()=>!document.querySelector('#swap').disabled);
        await cdp.send('HeapProfiler.collectGarbage');
        samples.push({elapsedMs:Date.now()-started,frames,heap:await cdp.send('Runtime.getHeapUsage'),runtime:await page.evaluate(()=>window.graphicsProof.graphics.getState().diagnostics)});
      }
      await new Promise(r=>setTimeout(r,40));
    }
    assert(frames>=100);assert.deepEqual(errors,[]);
    await writeFile('build/graphics-evidence/browser-soak.json',JSON.stringify({durationMs:Date.now()-started,frames,samples,errors,frameMs:timings,workload:{width:360,height:240,quality:'native',scene:'graphics-language-three-panels',cadence:'explicit one frame then 40ms delay'}},null,2)+'\n');
    console.log(`Browser soak: ${frames} responsive frames over 60 seconds`);
  }
  await page.evaluate(()=>window.dispatchEvent(new Event('pagehide')));
  await page.waitForFunction(()=>window.graphicsProof.graphics.getState().phase==='installed');
  assert.equal(await page.evaluate(()=>window.graphicsProof.pacer.getDiagnostics().disposed),true);
  const afterDispose=await page.evaluate(()=>window.pacingProof.calls);await page.waitForTimeout(100);
  assert.equal(await page.evaluate(()=>window.pacingProof.calls),afterDispose);
  await page.reload();await page.waitForFunction(()=>window.graphicsProof?.graphics.getState().status==='ready'&&!document.querySelector('#swap').disabled);
  assert.equal(await page.getByRole('checkbox',{name:'Animate (optional)'}).isChecked(),false);
  await page.evaluate(()=>window.graphicsProof.graphics.dispose());
  // Check an actual paused scene. Seeing geometry return alone is insufficient
  // because WebGL also resets clear state and discards render targets.
  const host=await serveNexus();
  try{
    const scene=await browser.newPage({viewport:{width:800,height:600}});
    scene.on('pageerror',e=>errors.push(e.message));
    scene.on('console',event=>{
      if(event.type()==='error' || /GL_INVALID_|WebGL: INVALID_/.test(event.text()))errors.push(event.text());
    });
    await scene.goto('http://127.0.0.1:'+host.address().port+'/examples/kit-integration/composition.html?file=EclipseDial&tick=24',{timeout:90000});
    await scene.waitForFunction(()=>document.querySelector('output').value.startsWith('24 /'),null,{timeout:60000});
    const capture=async label=>PNG.sync.read(await scene.screenshot({path:'build/graphics-evidence/scene-'+label+'.png'})).data;
    const initial=await capture('initial');
    assert.notDeepEqual(initial.subarray(0,3),initial.subarray((300*800+400)*4,(300*800+400)*4+3));
    await scene.evaluate(async()=>{
      const canvas=document.querySelector('canvas');
      const loss=canvas.getContext('webgl2').getExtension('WEBGL_lose_context');
      if(!loss)throw Error('Expected context loss support');
      await new Promise((resolve,reject)=>{
        const timer=setTimeout(()=>reject(Error('Context restoration timed out')),15000);
        canvas.addEventListener('webglcontextrestored',()=>{clearTimeout(timer);resolve();},{once:true});
        canvas.addEventListener('webglcontextlost',e=>{
          e.preventDefault();setTimeout(()=>loss.restoreContext(),150);
        },{once:true});
        loss.loseContext();
      });
    });
    const restored=await capture('restored');
    assert.deepEqual(restored.subarray(0,4),initial.subarray(0,4));
    assert.equal(restored.length,initial.length);
    let changed=0;
    for(let i=0;i<initial.length;i+=4)
      if([0,1,2].some(j=>Math.abs(initial[i+j]-restored[i+j])>5))changed++;
    assert(changed<800*600*.01,'Too many pixels changed across recovery: '+changed);
    const framing=await scene.evaluate(async()=>{
      const {createView}=await import('/kits/simulation/configured-scene-runtime-kit/browser/view.js');
      const host=document.createElement('div');
      host.style.cssText='position:absolute;width:320px;height:160px';
      document.body.append(host);
      const view=createView(host,undefined,{backgroundColor:[.25,0,1],camera:{view:[0,0,1]},
        material:{baseColor:[1,.06,.03,.2]},quality:{effects:false,shadows:false,adaptive:false}});
      try{
        const worldMatrix=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
        const wait=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
        const gl=host.querySelector('canvas').getContext('webgl2');
        const read=(x,y)=>{
          const pixel=new Uint8Array(4);
          gl.readPixels(x,y,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
          return Array.from(pixel);
        };
        const draw=async pbr=>{
          view.load({assembly:{nodes:[{id:'a',visible:true,included:true,worldMatrix,meshId:'tri',materials:['paint']}]},
            meshes:[{id:'tri',positions:[-1,-1,0,1,-1,0,0,1,0]}],materials:[{id:'paint',pbr}]});
          await wait();
          return read(gl.drawingBufferWidth/2,gl.drawingBufferHeight/2);
        };
        view.environment(false);
        const pixel=await draw({alphaMode:'MASK',alphaCutoff:.5});
        const corner=read(1,1);
        const zero=await draw({alphaMode:'MASK',baseColor:[1,0,0,0]});
        const edge=await draw({alphaMode:'MASK',alphaCutoff:.2});
        const blend=await draw({alphaMode:'BLEND'});
        const opaque=await draw({alphaMode:'OPAQUE'});
        const before=view.camera.position.length();
        host.style.width='80px';
        await wait();
        const portrait=view.camera.position.length();
        view.camera.position.set(1,2,3);
        host.style.width='320px';
        await wait();
        return {before,portrait,position:view.camera.position.toArray(),pixel,corner,zero,edge,blend,opaque};
      }finally{view.dispose();host.remove();}
    });
    assert.deepEqual(framing.pixel,framing.corner);
    assert.deepEqual(framing.zero,framing.corner);
    assert.deepEqual(framing.edge,framing.opaque);
    assert.notDeepEqual(framing.opaque,framing.corner);
    assert.notDeepEqual(framing.blend,framing.opaque);
    assert.notDeepEqual(framing.blend,framing.corner);
    assert(framing.portrait>framing.before);
    assert.deepEqual(framing.position,[1,2,3]);
    const physical=await scene.evaluate(async()=>{
      const {resolveScenePresentation}=await import('/kits/simulation/configured-scene-runtime-kit/presentation.js');
      const {surfaceLibrary,meshGeometry}=await import('/kits/simulation/configured-scene-runtime-kit/browser/presentation.js');
      const {createWebGLRenderer,compileGraphicsScene}=await import('nexusengine/domains/render/graphics-language');
      const settings=resolveScenePresentation({quality:{surfaceDetail:.3,detailSeed:1337},
        probe:{materialIds:["gold"],qualityBudget:{updateIntervalFrames:8}}});
      const library=surfaceLibrary(settings);
      const mesh=meshGeometry({positions:[0,0,0,1,0,0,0,1,0],uvs:[0,0,0,0,0,0]});
      const uv=mesh.getAttribute("uv").array.every(v=>v===0) && mesh.getAttribute("uv1").array.some(v=>v!==0);
      mesh.dispose();
      const glass=library.surface({transmission:.6,ior:1.47,thickness:.2,clearcoat:.4,detail:0});
      const rough=library.surface({roughness:.7});
      const repeat=library.surface({roughness:.5});
      const graph=library.surface({graph:{nodes:[{type:"constant",value:[.25,.5,1,1],id:"tint"}],output:"tint"}});
      const canvas=document.createElement("canvas");canvas.width=canvas.height=64;
      const gl=canvas.getContext("webgl2"),renderer=createWebGLRenderer(gl);
      const render=rgba=>{
        const stage=compileGraphicsScene({quality:{shadowSize:256},resources:[
          {kind:"geometry",id:"geo",data:{positions:[-1,-1,0,1,-1,0,0,1,0],uvs:[0,0,1,0,.5,1]}},
          {kind:"texture",id:"image",data:{width:1,height:1,rgba}},
          {kind:"texture",id:"grain",data:{width:1,height:1,rgba:[128,128,255,255],normalMap:true}},
          {kind:"material",id:"color",data:{shading:"pbr",colorTexture:"image",normalTexture:"grain",roughness:.7,metallic:0}}
        ],draws:[{id:"face",materialId:"color",geometryId:"geo"}]},{camera:{view:[0,0,1]}});
        renderer.render(stage.frame({width:64,height:64}));
        const pixel=new Uint8Array(4);
        gl.readPixels(32,32,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
        return [...pixel];
      };
      try{
        return {uv,shared:!!rough.bumpMap && rough.bumpMap.channel===1 && rough.bumpMap===repeat.bumpMap,
          glass:[glass.isMeshPhysicalMaterial,glass.transmission,glass.ior,glass.clearcoat,!!glass.bumpMap],
          texel:[...graph.map.image.data.slice(0,4)],interval:settings.probe.qualityBudget.updateIntervalFrames,
          red:render([255,0,0,255]),green:render([0,255,0,255]),error:gl.getError()};
      }finally{library.dispose();renderer.dispose();}
    });
    assert.equal(physical.error,0);
    assert(physical.uv && physical.shared);
    assert.equal(physical.interval,8);
    assert.deepEqual(physical.glass,[true,.6,1.47,.4,false]);
    assert.deepEqual(physical.texel,[64,128,255,255]);
    assert(physical.red[0]>physical.green[0] && physical.green[1]>physical.red[1]);
    assert(Math.abs(framing.pixel[0]-137)<=1 && framing.pixel[1]===0 && framing.pixel[2]===255);
    // Both receivers use the same authored metal. Their off-axis emitters
    // are visible in the mirrors but outside the camera rays to the centers.
    const reflections=await scene.evaluate(async()=>{
      const T=await import("three");
      const {resolveScenePresentation}=await import("/kits/simulation/configured-scene-runtime-kit/presentation.js");
      const {configureView,surfaceLibrary}=await import("/kits/simulation/configured-scene-runtime-kit/browser/presentation.js");
      const {sceneRadiance}=await import("/kits/simulation/configured-scene-runtime-kit/browser/reflections.js");
      const settings=resolveScenePresentation({lights:[{kind:"ambient",intensity:.1}],lighting:false,
        quality:{adaptive:false,shadows:false,surfaceDetail:0,bloom:0,ambientOcclusion:0,pixelRatioLimit:1},
        probe:{materialIds:["chrome"],resolution:64,influenceRadius:2,
          qualityBudget:{updateIntervalFrames:1,maximumDynamicProbes:2,maximumUpdatesPerFrame:1}}});
      const renderer=new T.WebGLRenderer({preserveDrawingBuffer:true});
      renderer.setSize(128,64);
      const world=new T.Scene(),camera=new T.PerspectiveCamera(2*Math.atan(.5)*180/Math.PI,2,.01,20);
      camera.position.z=4;
      const library=surfaceLibrary(settings),geometry=new T.PlaneGeometry(1,1);
      function plate(name,position,material,data){
        const m=library.surface({...data,doubleSided:true},{},false,material,name);
        const object=new T.Mesh(geometry,m);
        object.name=name;object.position.fromArray(position);world.add(object);
        return m;
      }
      const mirror={baseColor:[1,1,1,1],metallic:1,roughness:.04};
      const left=plate("left",[-2,0,0],"chrome",mirror);
      const right=plate("right",[2,0,0],"chrome",mirror);
      const lamp=plate("red",[-2.5,0,1],"lamp",{emissive:[1,0,0]});
      plate("green",[2.5,0,1],"lamp",{emissive:[0,1,0]});
      const excluded=plate("muted",[0,0,0],"chrome",{...mirror,environmentIntensity:0});
      const view=configureView(renderer,world,settings),gl=renderer.getContext();
      const read=x=>{
        const pixel=new Uint8Array(4);
        gl.readPixels(x,32,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
        return [...pixel];
      };
      try{
        view.fit(new T.Vector3(),4);
        view.draw(camera);
        const initial=view.reflections.inspect();
        view.draw(camera);view.draw(camera);
        const cached=view.reflections.inspect(),pair=[read(32),read(96)];
        const independent=!!left.envMap && !!right.envMap && left.envMap!==right.envMap && !excluded.envMap;
        lamp.emissive.setRGB(0,0,1);view.draw(camera);
        const edited=view.reflections.inspect(),changed=[read(32),read(96)];
        const off=view.setReflections("off"),disabled=read(32);
        const detached=!left.envMap&&!right.envMap;
        view.setReflections("on");view.draw(camera);
        const on=view.reflections.inspect(),resumed=read(32);
        view.setReflections("off");
        // Supply both pacing outcomes directly to the same provider, without
        // depending on how quickly the test host's graphics device runs.
        const pressure=sceneRadiance(renderer,world,settings);
        pressure.update(false);
        const reduced=pressure.inspect();
        pressure.update(true);
        const recovered=pressure.inspect();
        pressure.dispose();
        return {initial,cached,independent,pair,edited,changed,off,disabled,detached,on,resumed,
          reduced,recovered,error:gl.getError()};
      }finally{view.dispose();geometry.dispose();library.dispose();renderer.dispose();}
    });
    reflectionProof=reflections;
    assert.equal(reflections.error,0);
    assert.equal(reflections.initial.mode,"auto");
    assert.equal(reflections.initial.captures,1);
    assert.equal(reflections.initial.pending,1);
    assert.equal(reflections.cached.captures,2);
    assert.equal(reflections.cached.cached,2);
    assert(reflections.independent);
    const [red,green]=reflections.pair;
    assert(red[0]>red[1]+40 && green[1]>green[0]+40,JSON.stringify(reflections.pair));
    assert.equal(reflections.edited.captures,3);
    assert.deepEqual(reflections.edited.assignments.map(a=>[a.anchor,a.captures]),[["left",2],["right",1]]);
    assert.deepEqual(reflections.changed[1],green);
    assert(reflections.changed[0][2]>red[2]+40);
    assert(reflections.detached && !reflections.off.cached && !reflections.off.bytes);
    assert(reflections.disabled[2]<reflections.changed[0][2]-40);
    assert.equal(reflections.on.cached,2);
    assert.deepEqual(reflections.resumed,reflections.changed[0]);
    assert.equal(reflections.reduced.resolution,32);
    assert.equal(reflections.recovered.resolution,64);
    assert(reflections.reduced.bytes<reflections.recovered.bytes);
    console.log("Independent local reflection pixels, cache, switches and scale",reflections);
    // A valid GL frame can still be black if a nonfinite reflection was
    // filtered into every roughness level. Check the terrain at a fixed tick.
    await scene.goto('http://127.0.0.1:'+host.address().port+'/examples/kit-integration/composition.html?file=VolcanicIsland&tick=17',{timeout:90000});
    await scene.waitForFunction(()=>document.querySelector('output').value.startsWith('17 /'),null,{timeout:90000});
    const island=await capture('island');
    let black=0;
    for(let i=0;i<island.length;i+=4)if(island[i]+island[i+1]+island[i+2]<12)black++;
    assert(black<800*600*.01,'Unexpected black terrain pixels: '+black);
    assert.deepEqual(errors,[]);
    const lighting=await scene.evaluate(async()=>{
      const {createEngine}=await import("nexusengine");
      const {createSceneView}=await import("/kits/simulation/configured-scene-runtime-kit/browser/scene.js");
      const {precomputeSceneLighting}=await import("nexusengine/kits/simulation/configured-scene-runtime");
      const source={id:"Studio",version:"1",inputs:{},steps:[
        {id:"box",use:"geometry.primitive",bind:{parameters:{value:{type:"box",width:1,height:1,depth:1}}}},
        {id:"build",use:"scene.compose",bind:{meshes:{fields:{box:"box.mesh"}},
          materials:{value:{paper:{baseColor:[.95,.92,.83,1],roughness:.6,metallic:0}}},
          lights:{value:[{id:"lamp",nodeId:"post",type:"point",color:[1,.5,.1],range:3,intensity:2}]},
          nodes:{value:["floor","post"].map((id,i)=>({id,name:id,materials:["paper"],meshId:"box",
            transform:{translation:[0,i?.6:0,0],scale:i?[.75,1,.75]:[4,.2,4]}}))}}}],
        outputs:{scene:"build.scene"},playback:{quality:{effects:false,environment:0,indirect:.7},
          lighting:{cache:false,nodes:{floor:{mode:"baked"},post:{mode:"probe"}},blendFrames:0,
            budgetMs:8,samplesPerFrame:2048}}};
      const engine=createEngine(),first=await engine.open(source);
      const invalid=structuredClone(source);
      invalid.playback.lighting.keyframes=[{tick:0,lights:[]}];
      let mismatched=false;
      try{(await createEngine().open(invalid)).dispose();}
      catch(error){mismatched=/light IDs/.test(error.message);}
      const records=precomputeSceneLighting(first.scene,source.playback);
      const prior=precomputeSceneLighting(first.scene,source.playback,records);
      if(!records.every((r,i)=>prior[i]===r))throw Error("Identical assembly failed to reuse saved lightmaps");
      const deferred=structuredClone(source.playback);
      deferred.lighting.meshes={box:{tileSize:3}};
      const fixed=precomputeSceneLighting(first.scene,deferred);
      if(fixed[0].rgb.length!==12*9*6||records[0].rgb.length===fixed[0].rgb.length)
        throw Error("Expected adaptive and fixed surface sampling");
      first.dispose();
      const session=await engine.open(source,{lightingRecords:records});
      const mount=document.createElement("div");
      mount.style.cssText="position:fixed;inset:0;z-index:99";
      document.body.append(mount);
      const view=createSceneView(session,mount);
      const finish=async()=>{
        for(let i=0;i<100;i++){
          view.draw();
          const state=view.lighting.inspect();
          if(!state.pending&&!state.refresh&&!state.blending&&state.maps===1&&state.probes===1)return state;
          await new Promise(requestAnimationFrame);
        }
        throw Error(JSON.stringify(view.lighting.inspect()));
      };
      const initial=await finish();
      session.setLights(undefined,{cloudiness:1});
      view.draw();
      // A paused scene must publish its final batch without a gameplay tick.
      for(let i=0;i<180;i++){
        const state=view.lighting.inspect();
        if(!state.pending&&!state.refresh&&!state.blending)break;
        await new Promise(requestAnimationFrame);
      }
      const updated=view.lighting.inspect();
      view.setReflections("off");view.setReflections("on");
      const mode=view.reflections.inspect().mode;
      const tick=session.frame.tick;
      view.dispose();session.dispose();mount.remove();
      return {initial,updated,tick,mismatched,mode,sourceMode:source.playback.quality.reflections??null};
    });
    assert(lighting.mismatched);
    assert.equal(lighting.mode,"on");
    assert.equal(lighting.sourceMode,null);
    assert.equal(lighting.initial.bundled,9);
    assert.equal(lighting.initial.completed,0);
    assert.equal(lighting.updated.pending,0);
    assert(!lighting.updated.refresh);
    assert.equal(lighting.updated.maps,1);
    assert.equal(lighting.updated.probes,1);
    assert(lighting.updated.completed>=9);
    assert.equal(lighting.tick,0);
    assert.deepEqual(errors,[]);
    console.log("Lighting reopen and live update",lighting);
    await scene.close();
    console.log('Scene context recovery passed, pixels changed by more than five levels:',changed);
  }finally{host.closeAllConnections();host.close();}
  await writeFile('build/graphics-evidence/browser-result.json',JSON.stringify({url,viewport:{width:1024,height:850},outcome,surface,pacing,errors,reflections:reflectionProof},null,2)+'\n');
  console.log('Browser visible handover, movement, material update, rejection, resize, keyboard and canvas replacement: passed');
}finally{await browser.close();await new Promise(r=>server.close(r));}
