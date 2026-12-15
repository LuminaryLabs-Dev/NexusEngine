// In-process static host for a clean checkout. No service or network access needed.
import {chromium} from "playwright";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {resolve,sep,extname} from "node:path";
const browser = await chromium.launch({executablePath:process.env.NEXUS_CHROMIUM_EXECUTABLE,
  args:["--enable-unsafe-swiftshader","--use-angle=swiftshader"]});
try {
  const page = await browser.newPage({viewport:{width:1100,height:900}});
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.route("**/*",async route=>{
    const url = new URL(route.request().url());
    const file = resolve("."+url.pathname);
    const type = {".js":"application/javascript",".html":"text/html"}[extname(file)];
    if (!file.startsWith(process.cwd()+sep) || url.origin!=="http://spatial.test" || !type) return route.abort();
    await route.fulfill({contentType:type,body:await readFile(file)});
  });
  await page.goto("http://spatial.test/examples/spatial/index.html");
  for (const view of ["island","noise","crystal"]) {
    if (view!=="island") await page.locator("#"+view).click();
    await page.waitForFunction(()=>document.querySelector("output").innerText.startsWith("Seed"),null,{timeout:60000});
    const colors = await page.locator("canvas").evaluate(canvas=>{
      const bytes=canvas.getContext("2d").getImageData(0,0,canvas.width,canvas.height).data;
      return new Set(new Uint32Array(bytes.buffer)).size;
    });
    assert(colors>100,view+" blank");
    if(process.env.SPATIAL_IMAGES) await page.locator("canvas").screenshot({path:resolve(process.env.SPATIAL_IMAGES,view+".png")});
    console.log(view,colors,"colors");
  }
  await page.locator("#noise").click();
  const result=await page.evaluate(async()=>{
    const {spatialWebGLProvider}=await import("/kits/render/graphics-language-kit/spatial/webgl.js");
    const {spatialCompute,spatialCpuProvider}=await import("/kits/simulation/spatial/compute.js");
    const {spatial:s}=await import("/src/core-domains/spatial/expression.js");
    const gl=document.createElement("canvas").getContext("webgl2");
    const host=spatialCompute([spatialCpuProvider(),spatialWebGLProvider(gl)]);
    try {
      const expr=s.fractal.fbm({source:s.noise.perlin({dimensions:3,seed:48271}),octaves:6,frequency:0.004});
      const points=Array.from({length:1053},(_,i)=>[0.25*i-83,7.25,2.5-i*0.5]);
      const cpu=await host.sample(expr,points),gpu=await host.sample(expr,points,{backend:"webgl2"});
      const delta=Math.max(...gpu.values.map((x,i)=>Math.abs(x-cpu.values[i])));
      const vec=s.field.vector({components:[s.noise.perlin(),s.noise.value()]});
      const probe=await host.sample(vec,[[0.1,0.2]],{backend:"webgl2"});
      const expected=vec.sample(0.1,0.2);
      if(probe.values[0].some((x,i)=>Math.abs(x-expected[i])>0.0001))throw Error("vector divergence");
      return {delta,count:points.length,cpu:cpu.provider,gpu:gpu.provider};
    } finally { host.dispose(); }
  });
  assert(result.delta<0.0001);assert.deepEqual(errors,[]);
  console.log(JSON.stringify(result));
} finally { await browser.close(); }
