import { check, count, id, distinct } from "../execution-values.js";

export function renderReadback({width,height,data,stride=width*4,flipY=false}) {
  check(typeof flipY==="boolean","Invalid readback orientation");
  const row=count(width,1)*4;
  count(stride,row);
  check((Array.isArray(data) || data instanceof Uint8Array || data instanceof Uint8ClampedArray)
    && data.length===stride*count(height,1),"Invalid RGBA8 readback");
  const pixels=[];
  for(let y=0;y<height;y++) {
    const offset=(flipY?height-y-1:y)*stride;
    for(let i=0;i<row;i++) {
      const byte=count(data[offset+i]);
      check(byte<=255,"Invalid byte");
      pixels.push(byte);
    }
  }
  return {width,height,data:pixels};
}
// CRC32 detects accidental damage. Release receipts use SHA-256 separately.
export function captureIntegrity(image) {
  const {width,height,data}=renderReadback(image);
  let crc=-1;
  for(const byte of data) {
    crc^=byte;
    for(let i=0;i<8;i++) crc=(crc>>>1)^((crc&1)?0xedb88320:0);
  }
  return {width,height,bytes:data.length,crc32:((~crc)>>>0).toString(16).padStart(8,"0")};
}
export function renderCapture(frame,image,viewId) {
  check(distinct(frame.viewIds).includes(id(viewId)),"Unknown view");
  check((image.viewId === undefined || image.viewId === viewId) &&
    (image.frameId === undefined || image.frameId === frame.frameId) &&
    (image.sequence === undefined || image.sequence === frame.sequence),"Mismatched capture");
  return {viewId,frameId:id(frame.frameId),sequence:count(frame.sequence),...renderReadback(image)};
}
export function multiViewCapture(frame,images) {
  distinct(frame.viewIds);
  check(images.length===frame.viewIds.length,"Incomplete views");
  return frame.viewIds.map(key=>renderCapture(frame,images.find(i=>i.viewId===key),key));
}
export function screenshot(image,{x=0,y=0,width=image.width,height=image.height}={}) {
  const src=renderReadback(image);
  check(count(x)+count(width,1)<=src.width && count(y)+count(height,1)<=src.height,"Crop outside image");
  const data=[];
  for(let j=y;j<y+height;j++) {
    const offset=(j*src.width+x)*4;
    for(let i=0;i<width*4;i++)data.push(src.data[offset+i]);
  }
  return {width,height,data};
}
export function videoFrame(image,timestamp,previous=null) {
  count(timestamp);
  if(previous) check(timestamp>previous.timestamp && image.width===previous.width &&
    image.height===previous.height,"Incompatible video frame");
  return {timestamp,...renderReadback(image)};
}
