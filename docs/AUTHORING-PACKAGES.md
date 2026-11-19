# Indexed and chunked Authoring packages

Owner: `n:authoring:persistence`, existing Project Package, Load, Save and Storage Provider Registry Kits. These local changes are part of run `2026-10-26-lightkeeper-scale`; they are not yet Studio’s pinned Engine distribution.

## Indexed access

```js
const provider = engine.n.authoringStorageRegistry.get('filesystem');
const bundle = await provider.open({path: '/chosen/project'}, {signal});
const reader = await engine.n.authoringProjectPackage.open(bundle, {
  signal, cacheBytes: 32 * 1024 * 1024, onProgress,
});
try {
  const ids = reader.listDocuments();
  const document = await reader.getDocument(ids[0]);
} finally { reader.close(); }
```

Opening reads the committed checkpoint and reference index; requested documents and image tiles are verified on access. Cache accounting estimates encoded document/tile bytes, not actual JavaScript heap or total caller-held references. An oversized decoded document is returned without being retained by the reader. Close releases cache references and revokes reads. Deferred data is not reported as fully validated.

`authoringLoad.load({source,signal,cacheBytes,onProgress})` uses this reader but still materializes and validates the complete candidate before replacing Project state. Cancellation or stale-source rejection preserves the active writer. This is not yet a lazy editable Project store. Legacy `provider.read()` and package `decode()` remain available. `decode(bundle,{maxDecodedBytes})` permits an explicit operation budget; the old fixed 512 MiB aggregate budget no longer applies by default. Individual buffers remain bounded.

## Version 2 chunks

```js
await engine.n.authoringPersistence.save({
  requestId: 'save-generation', target: {storage: 'filesystem', path: '/chosen/project'},
  expectedGeneration: 0, packageVersion: 2, documentChunkBytes: 1024 * 1024, signal,
});
```

Default saves retain package v1. Explicit v2 saves stream portable document JSON into hashed chunks and store a hashed descriptor for each document; image blobs and history references are preserved. Each transfer chunk is configurable from 1 byte to 16 MiB. This is a transfer constraint, not a document-count or aggregate project-byte ceiling. Readers support both versions; older Engine versions cannot read v2. Use a new destination for format upgrades to preserve the original package.

Filesystem and IndexedDB providers stage immutable objects and commit a generation-checked manifest last. Unchanged filesystem objects are verified and reused without staging writes. IndexedDB upgrades the database schema to v2 without rewriting old whole-bundle records; explicit saves write objects separately and replace the selected record only after CAS succeeds. Older applications opening that database with a fixed v1 schema will need the coordinated Engine upgrade. Failed staging may leave unreachable immutable objects; garbage collection is still pending.

V2 serialization avoids a whole-document JSON string while writing. A requested document is still decoded as a complete JavaScript value. Chunked binary/geometry views, lazy writable graphs and durable scalable history remain separate pending work. No API claims all project-size ceilings have been removed.

## Focused evidence

See `.agent/runs/2026-10-26-lightkeeper-scale/` for existing Authoring test results, browser IndexedDB checks, ownership/boundary checks and current limitations. These checks do not establish complete game or scalability acceptance.

## Continued implementation

V2 document references now include compact summaries. `reader.planRead(ids)` plans dependency closure without fetching payloads when those summaries exist, explicitly returning `documentsVerified:false`; `reader.readDocuments(ids)` fetches the closure and checks summaries against actual data. Legacy packages fall back to document reads to discover dependencies. This does not add a writable lazy Project store.

IndexedDB writes stage bounded batches and retain a connection for each reader instead of reopening the database for every object. `reader.close()` owns connection cleanup, including failed opening. Short JSON chunks use exact-sized backing buffers to avoid cloning/retaining padded transfer allocations.

Project history and receipt counts default to `null` (no count ceiling). Explicit finite policies remain available; finite hot-byte budgets still require archive providers. The existing Node archive provider passed 150-entry cold undo/redo, idempotent retry and streamed package checks. Browser/native Studio automatic archive wiring is still pending. Snapshot validation now preserves shared document aliases while maintaining cycle/accessor/identity rejection.

SceneProject portable chunks capture immutable source at the call boundary. Studio uses them for capable Engine builds and uses Engine persistence for Recent content. Mutable document residency and runtime region streaming remain outstanding; v2 checkpoint metadata paging and current-packet static export are implemented as described below.

## Paged metadata and current-packet static export

V2 streams now write content-addressed metadata pages under metadata/. Undo/redo
and receipts in the root are typed page indexes instead of expanded histories.
V1 and earlier v2 packages remain readable. The indexed reader exposes
historyCounts(), readHistory("undo", {offset,limit}) and getReceipt(id). A history
window verifies and loads only its selected pages/document versions; receipt lookup
scans bounded pages. materialize() and synchronous decode still explicitly assemble
all records and documents. This does not make the editable Project store lazy.

Configured Scene Runtime's exportGameFiles(data,runtime,options) streams a static
directory with hashed runtime/content, dependency licenses, release.json and an
index.html readiness marker written last. The relative loader checks content and
runtime hashes, reports failure and allows Retry. It requires a static HTTP host
and Web Crypto. Callers hold source stable while consuming entries. The exported
current packet is reassembled on load; region streaming is separate pending work.
JSON composition checks are semantic across property-order changes.

SceneProject no longer imposes 500-object/30-scene/100-prefab aggregate caps. Its
normalizer/reference constraints remain, and lower-level bounded geometry/input
profiles are not removed by this change. Native/browser folder services remain
consumer host responsibilities, outside Core.
