import {compileGraphicsScene} from '../../../../../../../kits/render/graphics-language-kit/scene.js';

// Bake immutable resources and relative particle samples. Only bounded numbers
// enter C initializers. No authored identifiers, paths, JS or shaders.
export function sceneHeader(bundle) {
  const document=bundle?.manifest.graphics && JSON.parse(bundle.data).document;
  const source=document?.graphics;
  const positions=[...new Set([bundle?.manifest.xr?.position,...(bundle?.manifest.graphics?.positions??[])].filter(Boolean))];
  if(positions.length>128)throw RangeError('Too many XR position bindings');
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
    commands.push([meshes.get(vertices),vertices.length/6,positions.indexOf(bind),+environment,first,track?.length??0,...position]);
  }
  const number=v=>{
    if(!Number.isFinite(Math.fround(v)))throw Error('Invalid XR vertex');
    return String(Math.fround(v));
  };
  const array=(rows,format)=>rows.length?rows.map(row=>'{'+row.map(format).join(',')+'}').join(',\n'):'{0}';
  return `#define NX_OUTPUTS ${Math.max(1,positions.length)}
#define NX_REQUIRED ${source?1:0}
#define NX_CAPACITY ${Math.max(1,capacity)}
#define NX_COMMANDS ${commands.length}
static const float nx_clear[]={${(frame?.clear??[0,0,20,255]).map(v=>number(v/255)).join(',')}};
static const float nx_mesh[]={${[...meshes.keys()].map(v=>Array.from(v,number).join(',')).join(',\n')||'0'}};
static const NxCommand nx_commands[]={${array(commands,number)}};
static const unsigned nx_ticks[][2]={${array(offsets,number)}};
static const float nx_samples[][3]={${array(samples,number)}};
`;
}
