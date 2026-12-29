import {readFile, mkdir, writeFile} from "node:fs/promises";
import {build} from "esbuild";
import {fileURLToPath} from "node:url";

// web-static needs a recognized entry and no network dependency for the rule.
const here = new URL("./",import.meta.url);
const page = await readFile(new URL("index.html",here),"utf8");
await mkdir("stage");
await build({
  stdin:{
    contents: `import {play} from "./view092.mjs";
               import doc from "./Bellwake.nexus";
               play(doc);`,
    resolveDir:fileURLToPath(here),
    sourcefile:"static.mjs"
  },
  loader:{".nexus":"json"}, bundle:true, format:"esm",
  platform:"browser", target:"es2022", outfile:"stage/index.js"
});
await writeFile("stage/index.html",page.replace("./play.js","./index.js"));
