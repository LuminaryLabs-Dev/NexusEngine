// Native-pixel tiles preserve the full camera projection and pixel density. Each
// guard band is rasterized, not resampled, so the outline kernel sees neighbors.
export function renderNativeTiles(frame, destination, tileSize, render) {
  const {width,height,quality,view}=frame;
  if (!tileSize || quality!=='native' || (width<=tileSize && height<=tileSize)) {
    render(frame,destination); return 1;
  }
  if (!view.projection) throw TypeError('Tiled native rendering requires an explicit camera projection');
  const cols=Math.ceil(width/tileSize), rows=Math.ceil(height/tileSize), guard=8;
  const matrix=view.projection;
  let scratch;
  for(let row=0;row<rows;row++) for(let col=0;col<cols;col++) {
    const left=Math.floor(col*width/cols),right=Math.floor((col+1)*width/cols);
    const top=Math.floor(row*height/rows),bottom=Math.floor((row+1)*height/rows);
    const x=Math.max(0,left-guard),y=Math.max(0,top-guard);
    const w=Math.min(width,right+guard)-x,h=Math.min(height,bottom+guard)-y;
    const sx=width/w,sy=height/h,ox=(width-2*x-w)/w,oy=(2*y+h-height)/h;
    const projection=matrix.slice();
    for(let i=0;i<16;i+=4){projection[i]=sx*matrix[i]+ox*matrix[i+3];projection[i+1]=sy*matrix[i+1]+oy*matrix[i+3];}
    if(scratch?.length!==w*h*4)scratch=new Uint8ClampedArray(w*h*4);
    render({...frame,width:w,height:h,view:{...view,projection}},scratch);
    for(let r=top;r<bottom;r++) {
      const start=((r-y)*w+left-x)*4;
      destination.set(scratch.subarray(start,start+(right-left)*4),(r*width+left)*4);
    }
  }
  return cols*rows;
}
