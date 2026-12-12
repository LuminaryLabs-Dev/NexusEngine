export function components(input,stride) {
  if (!(Array.isArray(input) || ArrayBuffer.isView(input)) || !input.length || input.length%stride)
    throw new TypeError("Invalid component count");
  for (const x of input) if (!Number.isFinite(x)) throw new TypeError("Expected finite components");
  return input;
}

export function transformProduct(left,right) {
  if (components(left,16).length!==16 || components(right,16).length!==16) throw new TypeError("Expected two matrices");
  const output = Array(16).fill(0);
  for (let col=0;col<4;col++) for (let k=0;k<4;k++) for (let row=0;row<4;row++)
    output[col*4+row]+=left[k*4+row]*right[col*4+k];
  return components(output,16);
}
