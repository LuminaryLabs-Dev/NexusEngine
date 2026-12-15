import {createFactoryService,defineProducer} from "../../../src/core-domains/factory/services.js";
import {spatial,spatialDigest} from "../../../src/core-domains/spatial/expression.js";

const version = "1.0.0";
const inputs = {seed:"integer",recipe:"object",revision:"string"};
const outputs = {definition:"object",validation:"object"};
const producer = defineProducer({id:"spatialProduction",version,inputs,outputs,steps:[
  {id:"result",use:"assembleSpatial",version,bind:{seed:"input.seed",recipe:"input.recipe",revision:"input.revision"}}
],publish:{definition:"result.definition",validation:"result.validation"}});

export function spatialFactory(revision) {
  if (typeof revision!=="string" || !revision.trim()) throw new Error("Supply a pinned engine revision");
  const operation = {id:"assembleSpatial",version,inputs,outputs,execute(input,{random}) {
    if (input.revision!==revision) throw new Error("Engine revision drift");
    const {recipe,seed} = input;
    if (!Number.isInteger(seed) || seed<0 || seed>0xffffffff) throw new TypeError("Invalid production seed");
    let expression;
    if (recipe.definition) {
      expression = spatial.restore(recipe.definition);
      if (recipe.mutate) expression = expression.fork({seed,id:recipe.mutate.id,...recipe.mutate.parameters});
    } else {
      const choose = list => list[Math.floor(random.next()*list.length)];
      const dimensions = recipe.dimensions ?? 2;
      const noise = recipe.noise ?? choose(["perlin","gradient","value","worley"]);
      const kind = recipe.fractal ?? choose(["fbm","ridged","billow","hybrid","turbulence"]);
      if (!Object.hasOwn(spatial.noise,noise) || !Object.hasOwn(spatial.fractal,kind)) throw new TypeError("Unknown factory operation");
      const source = spatial.noise[noise]({dimensions,seed});
      expression = spatial.fractal[kind]({source,octaves:recipe.octaves ?? choose([2,3,4,5]),
        frequency:recipe.frequency ?? 0.5+random.next()*2,gain:0.25+random.next()*0.45});
    }
    const definition = expression.descriptor;
    const samples = Array.from({length:4},(_,i)=>expression.sample(Array.from({length:definition.dimensions},(_,j)=>(i-2)*0.375+j*0.125)));
    const validation = {hash:expression.hash,operations:expression.metadata.capabilities,profile:definition.precision,
      dependencies:definition.dependencies,revision,seed,samples,probeHash:spatialDigest(samples)};
    return {definition,validation};
  }};
  const registry = new Map([producer,operation].map(x=>[x.id,x]));
  const service = createFactoryService(id=>registry.get(id)), session = service.open(producer);
  const pack = ({receipt,outputs}) => ({...outputs,receipt});
  return {
    async manufacture(seed,recipe={}) {return pack(await session.produce({seed,recipe,revision},{force:true}));},
    async replay(record) {
      const fresh = pack(await service.reproduce(record.receipt));
      if (spatialDigest(fresh)!==spatialDigest(record)) throw new Error("Spatial record drift");
      return fresh;
    }
  };
}
