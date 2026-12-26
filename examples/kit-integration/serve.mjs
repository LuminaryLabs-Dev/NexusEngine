import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, extname, resolve, sep } from "node:path";
import { createRequire } from "node:module";

const root = fileURLToPath(new URL("../../", import.meta.url));
const three = dirname(createRequire(import.meta.url).resolve("three"));
const pkg = JSON.parse(await readFile(resolve(root, "package.json"), "utf8"));
const imports = { three: "/three/three.module.js" };
for (const [key, module] of Object.entries(pkg.exports))
  if (typeof module === "string" && !module.includes("*")) imports[pkg.name + key.slice(1)] = module.slice(1);
const types = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".nexus": "application/json" };

const server = createServer(async (req, res) => {
  try {
    let route = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    if (route === "/") route = "/examples/kit-integration/index.html";
    const outside = /^\/three\/three\.(core|module)\.js$/.test(route);
    const file = outside ? resolve(three,route.slice(7)) : resolve(root,"." + route);
    const mime = types[extname(file)];
    if (!mime || (!outside && !["src","examples/kit-integration"].some(dir => file.startsWith(resolve(root,dir) + sep))))
      return res.writeHead(404).end();
    let data = await readFile(file);
    if (extname(file) === ".html") data = data.toString().replace("__IMPORTS__",JSON.stringify({ imports }));
    res.writeHead(200, { "Content-Type": mime, "Cache-Control": "no-cache" }).end(data);
  } catch { res.writeHead(404).end(); }
});
server.listen(Number(process.env.PORT ?? 4186), "127.0.0.1", () =>
  console.log("http://127.0.0.1:" + server.address().port + "/"));
