"""Optional provider proof. Requires Chromium, Playwright, glslangValidator and wgpu."""
import json, os, struct, subprocess, tempfile, math
from pathlib import Path
from playwright.sync_api import sync_playwright
import wgpu

tests = Path(__file__).parent
cases = json.loads(subprocess.check_output(["node", tests / "spatial-vectors.mjs"]))
vertex = """#version 300 es
void main() {
  gl_Position = vec4(gl_VertexID==1?3.0:-1.0, gl_VertexID==2?3.0:-1.0,0.,1.);
}"""
renderer = """({vertex,fragment,count})=>{
 const canvas=document.createElement('canvas');canvas.width=count;canvas.height=1;
 const g=canvas.getContext('webgl2');
 if(!g.getExtension('EXT_color_buffer_float')) throw Error('Floating target required');
 const program=g.createProgram();
 for(const [type,source] of [[g.VERTEX_SHADER,vertex],[g.FRAGMENT_SHADER,fragment]]){
   const s=g.createShader(type);g.shaderSource(s,source);g.compileShader(s);
   if(!g.getShaderParameter(s,g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(s));
   g.attachShader(program,s);
 }
 g.linkProgram(program);if(!g.getProgramParameter(program,g.LINK_STATUS)) throw Error(g.getProgramInfoLog(program));
 g.useProgram(program);
 const tex=g.createTexture();g.bindTexture(g.TEXTURE_2D,tex);
 g.texStorage2D(g.TEXTURE_2D,1,g.RGBA32F,count,1);
 g.bindFramebuffer(g.FRAMEBUFFER,g.createFramebuffer());
 g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,tex,0);
 if(g.checkFramebufferStatus(g.FRAMEBUFFER)!==g.FRAMEBUFFER_COMPLETE)throw Error('invalid framebuffer');
 g.drawArrays(g.TRIANGLES,0,3);const out=new Float32Array(count*4);
 g.readPixels(0,0,count,1,g.RGBA,g.FLOAT,out);
 if(g.getError())throw Error('readback failed');
 g.getExtension('WEBGL_lose_context').loseContext();
 return Array.from(out.filter((v,i)=>i%4===0));
}"""
def dispatch(code, n):
    module = device.create_shader_module(code=code)
    pipeline = device.create_compute_pipeline(layout="auto",compute={"module":module,"entry_point":"main"})
    buf = device.create_buffer(size=n*4,usage=wgpu.BufferUsage.STORAGE|wgpu.BufferUsage.COPY_SRC)
    try:
        group = device.create_bind_group(layout=pipeline.get_bind_group_layout(0),
            entries=[{"binding":0,"resource":{"buffer":buf,"offset":0,"size":n*4}}])
        enc = device.create_command_encoder()
        step = enc.begin_compute_pass()
        step.set_pipeline(pipeline)
        step.set_bind_group(0,group)
        step.dispatch_workgroups(n)
        step.end()
        device.queue.submit([enc.finish()])
        return struct.unpack("<%df"%n, device.queue.read_buffer(buf))
    finally:
        buf.destroy()

adapter = wgpu.gpu.request_adapter_sync()
device = adapter.request_device_sync()
peaks = {}
with tempfile.TemporaryDirectory() as folder, sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get("CHROME"),args=["--enable-unsafe-swiftshader","--use-angle=swiftshader","--no-sandbox"])
    page = browser.new_page()
    for case in cases:
        count = len(case["samples"])
        path = Path(folder)/"parity.comp.hlsl"
        path.write_text(case["hlsl"])
        binary = path.with_suffix(".spv")
        subprocess.run(["glslangValidator","-D","-V","-S","comp","-e","main","-o",binary,path],check=True,stdout=subprocess.DEVNULL)
        for name,actual in [
            ("glsl",page.evaluate(renderer,dict(vertex=vertex,fragment=case["glsl"],count=count))),
            ("hlsl",dispatch(binary.read_bytes(),count)),("wgsl",dispatch(case["wgsl"],count))]:
            assert len(actual)==count and all(math.isfinite(x) for x in actual)
            err=max(abs(a-b) for a,b in zip(actual,case["samples"]))
            assert err < 0.0001, (case["name"],name,err,actual[:4],case["samples"][:4])
            peaks[name]=max(err,peaks.get(name,0))
    browser.close()
print(json.dumps(dict(cases=len(cases),samples=sum(len(x["samples"]) for x in cases),maxAbsoluteError=peaks,adapter=adapter.info["device"])))
with tempfile.TemporaryDirectory() as folder:
    shaders = json.loads(subprocess.check_output(["node",tests/"spatial-material.mjs"]))
    for target, source in shaders.items():
        path = Path(folder)/("crystal.frag."+target)
        path.write_text(source)
        args = ["-D","-V","-e","main","-o",path.with_suffix(".spv")] if target=="hlsl" else []
        subprocess.run(["glslangValidator",*args,"-S","frag",path],check=True)
print("Molten Crystal fragment stages compiled in HLSL and GLSL")
