import {spatial,spatialDigest} from "../../../src/core-domains/spatial/expression.js";
import {createTerrainProviderAdapter} from "../../../src/core-domains/world/adapters/terrain-provider-adapter/index.js";
import {normalizeBodyForce} from "../../../src/core-domains/physics/body/kits/body-force-kit/contracts.js";
import {normalizeMaterialParameterValue as parameter} from "../../../src/core-domains/material/material-contracts.js";

export function spatialTerrain(generation, definition, {resolution=32, spacing=1}={}) {
  const e = spatial.restore(definition.descriptor ?? definition);
  if (!Number.isSafeInteger(resolution) || resolution<1 || resolution>2048 || !(spacing>0 && Number.isFinite(spacing))) {
    throw new TypeError("Invalid terrain resolution or spacing");
  }
  function chunk(x,z) {
    return generation.sampleHeightfield(e.descriptor,{index:[x*resolution,z*resolution],shape:[resolution+1,resolution+1],step:spacing});
  }
  const terrain = {id:e.hash,chunkSize:resolution*spacing,prepareCell({x,z}) {
    const heights = chunk(x,z);
    return {descriptor:{x,z,resolution,spacing,expression:e.hash,heights:Array.from(heights)}};
  }};
  return {chunk,provider:createTerrainProviderAdapter({terrain,id:"spatial-"+e.hash})};
}

// Physics owns application to bodies. Host timing never enters the field definition.
export function fieldSimulation(definition, {position=[0,0,0],step=1/60,tick=0,hash}={}) {
  const field = spatial.restore(definition.descriptor ?? definition);
  if (field.descriptor.output!=="vector" || field.descriptor.dimensions!==3 || (hash && field.hash!==hash) ||
      !Number.isSafeInteger(tick) || tick<0 || !Number.isFinite(step) || step<=0) throw new TypeError("Invalid field simulation");
  let point = normalizeBodyForce({force:position}).force;
  const flow = spatial.field.flow({source:field,step});
  return {
    advance() {
      const force = normalizeBodyForce({force:field.sample(point)});
      point = flow.sample(point);
      tick++;
      return force;
    },
    snapshot:()=>({hash:field.hash,position:point.slice(),step,tick})
  };
}

export function moltenCrystal(seed=48271) {
  const perlin = i => spatial.noise.perlin({dimensions:3,seed:(seed+i)>>>0});
  const detail = spatial.fractal.fbm({source:perlin(0),octaves:3,frequency:1.3});
  const distortion = spatial.field.vector({components:[detail,perlin(1),perlin(2)]});
  const source = spatial.noise.worley({seed,dimensions:3,frequency:2.5,output:"difference"});
  const height = spatial.distortion.warp({source,distortion,strength:0.22});
  const normals = spatial.field.gradient({source:height,epsilon:0.002});
  function sample(point,time=0,heat=1) {
    const value = height.sample(point), fracture = Math.exp(-14*value);
    const emission = fracture*(1+0.25*Math.sin(time+point[1]*4))*heat;
    const normal = normals.sample(point);
    return {baseColor:parameter([0.07+0.1*value,0.05,0.12],"vec3"),height:value,displacement:value*0.03,
      roughness:0.32,metallic:0.45,opacity:1,normal:parameter(normal,"vec3"),emission:parameter([emission,emission*0.3,0],"vec3")};
  }
  return {height,normals,sample};
}

// A portable recipe shared by chunk construction, material masks and ambient motion.
export function volcanicIsland(seed=48271) {
  const noise = (i,dimensions=2) => spatial.noise.perlin({dimensions,seed:(seed+i)>>>0});
  const ridges = spatial.fractal.ridged({source:noise(0),frequency:0.015,octaves:5});
  const elevation = spatial.field.combine({source:ridges,other:spatial.distance.circle({radius:64}),
    weights:[14,-38/64],bias:-9,id:"island.elevation"});
  const temperature = spatial.fractal.fbm({source:noise(1),frequency:0.025});
  const moisture = spatial.fractal.fbm({source:noise(2),frequency:0.02});
  const fractures = spatial.noise.worley({seed,frequency:0.09,output:"difference"});
  const wind = spatial.field.vector({components:[noise(3,3),noise(4,3),noise(5,3)]});
  const caverns = spatial.noise.cellular({seed,dimensions:3,frequency:0.08});
  const fields = {elevation,temperature,moisture,fractures,wind,caverns};
  const descriptor = Object.fromEntries(Object.entries(fields).map(([key,e])=>[key,e.descriptor]));
  function sample(x,z,y=0) {
    const coast = 1-Math.hypot(x,z)/64;
    const height = elevation.sample(x,z);
    const temp = temperature.sample(x,z)+coast, humidity = moisture.sample(x,z);
    const fracture = fractures.sample(x,z), ocean = height<0;
    const lava = !ocean && temp>0.35 && fracture<0.12;
    const velocity = wind.sample(x/20,y/20,z/20);
    return {height,ocean,coast:Math.abs(height)<1.5,basalt:!ocean&&!lava,
      crystal:!ocean&&fracture<0.2&&!lava,cave:y<height-2&&caverns.sample(x,y,z)<0.3&&humidity>0,
      lava,ash:lava&&temp>0.65,cloud:humidity>0.08,smoke:lava&&y>height,
      velocity,current:ocean ? [velocity[0],0,velocity[2]] : [0,0,0]};
  }
  return {fields,descriptor,hash:spatialDigest(descriptor),sample};
}

export function mountainTerrain(seed=48271) {
  const base = spatial.noise.perlin({seed,frequency:0.002});
  const ridges = spatial.fractal.ridged({source:base,octaves:5,frequency:4});
  const detail = spatial.fractal.fbm({source:spatial.noise.simplex({seed}),octaves:4,frequency:0.05});
  const shape = spatial.field.combine({source:base,other:ridges,weights:[120,42]});
  const source = spatial.field.combine({source:shape,other:detail,weights:[1,4]});
  const distortion = spatial.field.vector({components:[detail,base]});
  return spatial.distortion.warp({source,distortion,strength:4});
}
