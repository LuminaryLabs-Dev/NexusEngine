import { createServer } from "node:http";
import { readFile, realpath } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, extname, resolve, sep } from "node:path";
import { createRequire } from "node:module";

const root = fileURLToPath(new URL("../../", import.meta.url));
const three = dirname(createRequire(import.meta.url).resolve("three"));
const pkg = JSON.parse(await readFile(resolve(root, "package.json"), "utf8"));
const imports = { three: "/three/three.module.js", "three/addons/lights/": "/three/lights/" };
for (const [key, module] of Object.entries(pkg.exports))
  if (typeof module === "string" && !module.includes("*")) imports[pkg.name + key.slice(1)] = module.slice(1);
const types = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".mjs": "text/javascript", ".nexus": "application/json" };

export async function serveNexus({source,port=0,handle}={}) {
const files=new Map();
if(source) {
  // Only expose resources actually linked by this bundle, never the parent directory.
  const {readBundle}=await import("../../kits/simulation/configured-scene-runtime-kit/documents.js");
  const bundle=await readBundle(await realpath(source),{},{n:{}});
  files.set("/bundle/document.nexus",bundle.document);
  for(const [ref,data] of [...bundle.documents,...bundle.assets])files.set("/bundle/"+ref,data);
}
const server = createServer(async (req, res) => {
  try {
    if (handle?.(req,res)) return;
    let route = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    if (route === "/") route = "/examples/kit-integration/composition.html";
    if (route==="/examples/kit-integration/index.html")route="/examples/kit-integration/composition.html";
    if(files.has(route))return res.writeHead(200,{"Content-Type":"application/json","Cache-Control":"no-store"}).end(JSON.stringify(files.get(route)));
    const sun=/^\/three\/lights\/SunLight(Shadow)?\.js$/.test(route);
    const outside = sun || /^\/three\/three\.(core|module)\.js$/.test(route);
    const file = sun ? resolve(three,"../examples/jsm",route.slice(7)) : outside ? resolve(three,route.slice(7)) : resolve(root,"." + route);
    const mime = types[extname(file)];
    if (!mime || (!outside && !["src","kits","examples/kit-integration"].some(dir => file.startsWith(resolve(root,dir) + sep))))
      return res.writeHead(404).end();
    let data = await readFile(file);
    if (extname(file) === ".html") data = data.toString().replace("__IMPORTS__",JSON.stringify({ imports })).replace("__SOURCE__",source?"/bundle/document.nexus":"");
    res.writeHead(200, { "Content-Type": mime, "Cache-Control": "no-cache" }).end(data);
  } catch { res.writeHead(404).end(); }
});
await new Promise((ok,fail)=>server.once("error",fail).listen(port,"127.0.0.1",ok));
console.log("http://127.0.0.1:" + server.address().port + (source?"/examples/kit-integration/composition.html":"/"));
return server;
}
if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url))
  await serveNexus({port:Number(process.env.PORT??4186)});
