import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { PNG } from 'pngjs';
import { serveNexus } from '../../../../examples/kit-integration/serve.mjs';
import { mkdir, writeFile } from 'node:fs/promises';
import { startServer } from '../../../../examples/graphics-language/server.mjs';
const {server,url}=await startServer();
const browser=await chromium.launch({headless:true, executablePath:process.env.NEXUS_CHROMIUM_EXECUTABLE || undefined});
const page=await browser.newPage({viewport:{width:1024,height:850}});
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
    scene.on('console',event=>{if(event.type()==='error')errors.push(event.text());});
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
    assert(Math.abs(framing.pixel[0]-137)<=1 && framing.pixel[1]===0 && framing.pixel[2]===255);
    assert.deepEqual(errors,[]);
    await scene.close();
    console.log('Scene context recovery passed, pixels changed by more than five levels:',changed);
  }finally{host.closeAllConnections();host.close();}
  await writeFile('build/graphics-evidence/browser-result.json',JSON.stringify({url,viewport:{width:1024,height:850},outcome,surface,pacing,errors},null,2)+'\n');
  console.log('Browser visible handover, movement, material update, rejection, resize, keyboard and canvas replacement: passed');
}finally{await browser.close();await new Promise(r=>server.close(r));}
