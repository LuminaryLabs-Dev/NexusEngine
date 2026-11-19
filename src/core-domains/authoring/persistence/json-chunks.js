import { fail, utf8 } from '../contracts/io.js';

/** Serialize already validated portable values without constructing a second
 * canonical object or a whole-document JSON string. String slices retain pairs.
 */
function* strings(value) {
  if (typeof value === 'string') {
    yield '"';
    for (let at = 0; at < value.length;) {
      let end = Math.min(at + 8192, value.length);
      const last = value.charCodeAt(end - 1);
      if (end < value.length && last >= 0xd800 && last <= 0xdbff) end++;
      yield JSON.stringify(value.slice(at, end)).slice(1, -1); at = end;
    }
    yield '"';
  } else if (value === null || typeof value === 'boolean' || (typeof value === 'number' && Number.isFinite(value))) {
    yield JSON.stringify(value);
  } else if (Array.isArray(value)) {
    yield '['; let comma = '';
    for (const entry of value) { yield comma; yield* strings(entry); comma = ','; }
    yield ']';
  } else if (value && typeof value === 'object' && [Object.prototype, null].includes(Object.getPrototypeOf(value))) {
    yield '{'; let comma = '';
    for (const key of Object.keys(value).sort()) {
      yield comma; yield* strings(key); yield ':'; yield* strings(value[key]); comma = ',';
    }
    yield '}';
  } else throw fail('AUTHORING_PACKAGE', 'Expected validated portable document data.');
}

export function* jsonChunks(value, chunkBytes) {
  if (!Number.isSafeInteger(chunkBytes) || chunkBytes < 1 || chunkBytes > 16 * 1024 * 1024)
    throw fail('AUTHORING_PACKAGE', 'JSON transfer chunks must be between 1 byte and 16 MiB.');
  let output = new Uint8Array(Math.min(chunkBytes, 8192)), used = 0, pending = '';
  function* emit(text) {
    const bytes = utf8.encode(text);
    for (let at = 0; at < bytes.length;) {
      const count = Math.min(output.length - used, bytes.length - at);
      output.set(bytes.subarray(at, at + count), used); used += count; at += count;
      if (used === output.length) {
        if(output.length < chunkBytes) {
          const larger=new Uint8Array(Math.min(chunkBytes,output.length*2));larger.set(output);output=larger;
        } else {yield output;output=new Uint8Array(Math.min(chunkBytes,8192));used=0;}
      }
    }
  }
  for (const text of strings(value)) {
    pending += text;
    if (pending.length >= 8192) { yield* emit(pending); pending = ''; }
  }
  if (pending) yield* emit(pending);
  // A short view would retain (and IndexedDB would clone) the entire allocation.
  if (used) yield output.slice(0, used);
}
