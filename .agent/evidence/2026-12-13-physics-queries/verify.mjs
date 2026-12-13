import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:process.env.NEXUS_CHROMIUM_EXECUTABLE,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try {
for (const [width,height] of [[640,360],[1024,640]]) {
 const page=await browser.newPage({viewport:{width,height}});
 const errors=[];
 page.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});
 page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text())}});
 await page.goto("http://127.0.0.1:4498/TheOpenAbove/");
 await page.waitForFunction(()=>window.GameHost&&window.queryProof?.frames>=2);
 const get=()=>page.evaluate(()=>{const {z,y,x}=GameHost.getState().flight;const {ticks,frames,occlusions,restores,clearance}=queryProof;return {z,y,x,ticks,frames,occlusions,restores,clearance}});
 const initial=await get();
 await page.click('#startButton');await page.keyboard.down('ArrowRight');
 await page.waitForFunction(()=>queryProof.ticks>=18);await page.keyboard.up('ArrowRight');
 await page.evaluate(()=>queryProof.blocked=true);await page.waitForFunction(()=>queryProof.occlusions>=2);
 await page.keyboard.press('p');const paused=await get();
 await page.evaluate(()=>{queryProof.restore();queryProof.blocked=false});
 await page.waitForFunction(f=>queryProof.frames>=f+2,paused.frames);
 assert.equal((await get()).ticks,paused.ticks);
 await page.keyboard.press('p');await page.waitForFunction(t=>queryProof.ticks>t+6,paused.ticks);
 const resumed=await get();assert.ok(resumed.z<initial.z);
 const restart=await page.evaluate(()=>{window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyR'}));return GameHost.getState().flight.z});
 assert.equal(restart,initial.z);assert.deepEqual(errors,[]);
 console.log(JSON.stringify({width,height,initial,paused,resumed,restart,errors}));
 await page.close();
}
} finally {await browser.close()}
