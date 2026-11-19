import { jsonChunks } from '../../../src/core-domains/authoring/persistence/json-chunks.js';
import { sha256Integrity } from '../../../src/foundation/sha256.js';

// Shared browser/native export template. Source documents remain separate from
// the bundled runtime; no Studio UI or filesystem bridge enters the game.
export function exportGameHTML(data, runtime) {
  const title = String(data.title ?? "NexusEngine Game").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
  const encoded = JSON.stringify(data).replaceAll("<", "\\u003c");
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><style>body{margin:0;background:#101e2c;color:#e4f4ff;font:15px system-ui}#game{height:100vh;position:relative}#hud{position:absolute;top:20px;left:20px;pointer-events:none;white-space:pre-line;text-shadow:0 2px 5px #001a32}button{padding:10px 18px;background:linear-gradient(135deg,#9bdfff,#174c7a);border:1px solid #9bddff;color:#061f37;cursor:pointer}#restart{position:absolute;right:20px;top:20px}.game-controls{position:absolute;bottom:20px;left:50%;transform:translateX(-50%);display:flex;gap:10px}.game-controls button{touch-action:none}.game-options{position:absolute;right:20px;bottom:20px;display:flex;gap:8px;flex-wrap:wrap}.game-options button{font:12px system-ui;padding:7px}.game-toast{position:absolute;top:75px;left:50%;transform:translateX(-50%);color:#bcefff;pointer-events:none;background:#082a47dd;padding:8px 12px}@media(pointer:fine){.game-controls{display:none}}canvas{display:block}</style><div id="game"></div><div id="hud" aria-live="polite"></div><button id="restart">Restart</button><script>${runtime.replaceAll("</script", "<\\/script")}\nNexusSceneGame.boot(${encoded});<\/script></html>`;
}

/** Streaming static-directory output. Caller holds the source stable while
 * consuming entries. This exports the current game packet, not region streaming.
 * Each JSON byte chunk has an independent hash; no giant serialized game string.
 */
export function exportGameFiles(data, runtime, { chunkBytes = 1024 * 1024, source = null, licenses = [] } = {}) {
  if (typeof runtime !== 'string' || !runtime.trim()) throw Error('Bundled game runtime is required.');
  if (!Number.isSafeInteger(chunkBytes) || chunkBytes < 1 || chunkBytes > 16 * 1024 * 1024)
    throw Error('Use a bounded static content chunk size.');
  const encoder = new TextEncoder(), hash = bytes => sha256Integrity(bytes).slice(7);
  const runtimeBytes = encoder.encode(runtime), runtimePath = `runtime/${hash(runtimeBytes)}.js`;
  const metadata = structuredClone(source), licenseFiles = licenses.map(item => {
    if (!['nexusengine', 'three'].includes(item.name) || typeof item.text !== 'string' || !item.text.trim())
      throw Error('Expected bundled dependency licenses.');
    const bytes = encoder.encode(item.text);
    return {path: `licenses/${item.name}.txt`, bytes};
  });
  return (function* () {
    const files = {}, chunks = [], emitted = new Set();
    const record = (path, bytes) => { files[path] = {sha256: hash(bytes), bytes: bytes.length}; return {path, bytes}; };
    yield record(runtimePath, runtimeBytes);
    for (const entry of licenseFiles) yield record(entry.path, entry.bytes);
    for (const bytes of jsonChunks(data, chunkBytes)) {
      const path = `content/${hash(bytes)}.bin`;
      chunks.push({path, sha256: hash(bytes), bytes: bytes.length});
      if (!emitted.has(path)) { emitted.add(path); yield record(path, bytes); }
    }
    const manifest = {schema:'nexusengine.scene-static-release/1', title:String(data.title ?? 'NexusEngine Game'),
      source:metadata, runtime:runtimePath, chunks, files};
    yield {path:'release.json', bytes:encoder.encode(JSON.stringify(manifest))};
    // Readiness marker written last. Missing/corrupt files show a recoverable
    // error and Retry; the runtime itself is also checked before it executes.
    const boot = `let loading=false;async function start(){if(loading)return;loading=true;document.querySelector('#retry').disabled=true;document.querySelector('#load-error').hidden=true;try{
      const get=async(path,expected)=>{const url=new URL(path,location.href);if(url.origin!==location.origin||url.search||url.hash||!url.pathname.startsWith(new URL('.',location.href).pathname))throw Error('Unsafe release path');const r=await fetch(url,{cache:'no-store'});if(!r.ok)throw Error('Missing '+path);const b=await r.arrayBuffer();const h=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');if(b.byteLength!==expected.bytes||h!==expected.sha256)throw Error('Integrity check failed: '+path);return b};
      const response=await fetch('./release.json',{cache:'no-store'});if(!response.ok)throw Error('Missing release.json');const m=await response.json();if(m.schema!=='nexusengine.scene-static-release/1'||!Array.isArray(m.chunks))throw Error('Unsupported release');
      const decoder=new TextDecoder('utf-8',{fatal:true}),text=[];for(const c of m.chunks){text.push(decoder.decode(await get(c.path,c),{stream:true}))}text.push(decoder.decode());const data=JSON.parse(text.join(''));const script=await get(m.runtime,m.files[m.runtime]);const url=URL.createObjectURL(new Blob([script],{type:'text/javascript'}));try{await new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=url;s.onload=resolve;s.onerror=()=>reject(Error('Runtime could not load'));document.head.append(s)})}finally{URL.revokeObjectURL(url)}NexusSceneGame.boot(data);document.querySelector('#loading').hidden=true;
      }catch(e){document.querySelector('#load-error').textContent='Unable to load game: '+e.message;document.querySelector('#load-error').hidden=false}finally{loading=false;document.querySelector('#retry').disabled=false}}document.querySelector('#retry').onclick=start;start();`;
    const shell = exportGameHTML({title:data.title}, '');
    const index = shell.replace('</style>', '#loading{position:fixed;inset:0;z-index:10;background:#101e2c;padding:15vh 10vw}#loading[hidden]{display:none}</style>').replace(/<script>[\s\S]*<\/script>/, `<div id="loading" role="status">Loading game… <button id="retry">Retry</button><p id="load-error" hidden></p></div><script>${boot}<\/script>`);
    yield {path:'index.html',bytes:encoder.encode(index)};
  })();
}
