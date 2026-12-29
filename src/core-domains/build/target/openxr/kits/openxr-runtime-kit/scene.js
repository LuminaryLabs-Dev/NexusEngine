import {compileGraphicsScene} from '../../../../../../../kits/render/graphics-language-kit/scene.js';

import {surfaceShader,surfaceStream} from '../../../../../../../kits/render/graphics-language-kit/material.js';

// Bake immutable resources and relative particle samples. Only bounded numbers
// enter C initializers. No authored identifiers, paths, JS or shaders.
export function sceneHeader(bundle) {
  const document=bundle?.manifest.graphics && JSON.parse(bundle.data).document;
  const source=document?.graphics;
  const positions=[...new Set([bundle?.manifest.xr?.position,...(bundle?.manifest.graphics?.positions??[])].filter(Boolean))];
  if(positions.length>128)throw RangeError('Too many XR position bindings');
  const images=new Map(), streams=new Map();
  let bytes=0;
  const imageIndex=resource=>{
    if(!resource)return 0;
    if(!images.has(resource)){
      bytes+=resource.data.rgba.length;
      if(bytes>16*1024*1024)throw RangeError('XR surface texture budget exceeded');
      images.set(resource,images.size+1);
    }
    return images.get(resource);
  };
  const meshes=new Map(), commands=[], offsets=[], samples=[];
  const scene=source && compileGraphicsScene(source,document.playback);
  const outputs=Object.fromEntries(positions.map(name=>[name,[0,0,0]]));
  const instances=Object.create(null);
  for(const draw of source?.draws??[])if(draw.instances){
    if(!scene.particles.has(draw.instances))throw Error('OpenXR needs a particle sample for '+draw.instances);
    instances[draw.instances]=[{position:[0,0,0]}];
  }
  const frame=scene?.frame({outputs,instances});
  let size=0,capacity=0;
  for(const [i,command] of (frame?.commands??[]).entries()){
    const {vertices,position,environment,bind}=command;
    if(!meshes.has(vertices)){
      meshes.set(vertices,size);
      streams.set(vertices,surfaceStream(command,{irradiance:true}));
      size+=vertices.length/6;
    }
    const track=scene.particles.get(source.draws[i].instances);
    let max=track?0:1;
    const first=offsets.length;
    for(const points of track??[]) {
      if(samples.length+points.length>100000 || offsets.length>=100000)throw RangeError('XR particle budget exceeded');
      offsets.push([samples.length,points.length]);samples.push(...points);
      max=Math.max(max,points.length);
    }
    capacity+=vertices.length/6*max;
    if(capacity>1_000_000)throw RangeError('XR frame budget exceeded');
    const maps=command.surface?.maps;
    commands.push([meshes.get(vertices),vertices.length/6,positions.indexOf(bind),+environment,first,track?.length??0,
      ...position,imageIndex(maps?.colorTexture),imageIndex(maps?.normalTexture)]);
  }
  const number=v=>{
    if(!Number.isFinite(Math.fround(v)))throw Error('Invalid XR vertex');
    return String(Math.fround(v));
  };
  const array=(rows,format)=>rows.length?rows.map(row=>'{'+row.map(format).join(',')+'}').join(',\n'):'{0}';
  const light=frame?.lighting;
  const rig=light?[...light.direction,...light.color.map(c=>c*light.intensity),...light.gain,
    light.sky,light.skyGradient,light.exposure,light.toneMapping==='aces'?2:1]:Array(13).fill(0);
  const maps=Array.from(images.keys(),r=>r.data);
  return `#define NX_OUTPUTS ${Math.max(1,positions.length)}
#define NX_REQUIRED ${source?1:0}
#define NX_CAPACITY ${Math.max(1,capacity)}
#define NX_COMMANDS ${commands.length}
static const float nx_clear[]={${(frame?.clear??[0,0,20,255]).map(v=>number(v/255)).join(',')}};
#ifdef __ANDROID__
#define NX_STRIDE 17
#define NX_SURFACE_SHADER ${JSON.stringify(surfaceShader)}
#define NX_IMAGES ${maps.length}
static const float nx_rig[]={${rig.map(number).join(',')}};
${maps.map(({rgba},i)=>'static const unsigned char nx_pixels_'+i+'[]={'+rgba.join(',')+'};').join('\n')}
static const struct {unsigned width,height,normal,filter;const unsigned char *data;} nx_textures[]={
${maps.map((d,i)=>'{'+[d.width,d.height,+!!d.normalMap,d.filter==='nearest'?0:d.filter==='trilinear'?2:1,'nx_pixels_'+i].join(',')+'}').join(',\n')||'{0}'}};
static const float nx_mesh[]={${[...streams.values()].map(v=>Array.from(v,number).join(',')).join(',\n')||'0'}};
#else
#define NX_STRIDE 6
static const float nx_mesh[]={${[...meshes.keys()].map(v=>Array.from(v,number).join(',')).join(',\n')||'0'}};
#endif
static const NxCommand nx_commands[]={${array(commands,number)}};
static const unsigned nx_ticks[][2]={${array(offsets,number)}};
static const float nx_samples[][3]={${array(samples,number)}};
`;
}
