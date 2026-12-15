import { check, fill, integer, number, only, positive, vector } from "../validation.js";

function fractal(kind) {
  return {dimensions: [1,2,3,4], inputs: {source: "scalar"}, compile(d, params, {source}) {
    only(params, ["octaves","frequency","amplitude","lacunarity","gain","rotation","seedStep","normalize","layers"]);
    const {octaves = 4, frequency = 1, amplitude = 1, lacunarity = 2, gain = 0.5,
      rotation = 0, seedStep = 1, normalize = true, layers = []} = params;
    integer(octaves,1,24); positive(frequency); number(amplitude); positive(lacunarity); number(gain,0,4);
    integer(seedStep,0,0xffffffff); number(rotation);
    check(typeof normalize === "boolean" && Array.isArray(layers) && layers.length <= octaves, "Invalid octave configuration");
    const steps = Array.from({length: octaves}, (_, i) => {
      const layer = i < layers.length ? layers[i] : {};
      only(layer, ["frequency","amplitude","offset","rotation","weight","seedOffset"]);
      const {frequency: scale = frequency*lacunarity**i, amplitude: strength = amplitude*gain**i,
        rotation: angle = rotation*i, offset = fill(d), weight = 1, seedOffset = Math.imul(seedStep,i) >>> 0} = layer;
      check(d > 1 || angle === 0, "Rotation requires a plane");
      return {frequency:positive(scale), amplitude:number(strength), offset:vector(offset,d), rotation:number(angle),
        weight:number(weight,0,1000), seedOffset:integer(seedOffset,0,0xffffffff)};
    });
    const divisor = normalize ? steps.reduce((sum,l) => sum + Math.abs(l.weight*l.amplitude),0) || 1 : 1;
    return {parameters:{octaves,frequency,amplitude,lacunarity,gain,rotation,seedStep,normalize,layers},
      cost: octaves*(source.cost+1),
      evaluate(p, salt) {
        let sum = 0, feedback = 1;
        for (const l of steps) {
          const q = p.map(x => x*l.frequency);
          if (l.rotation) {
            const c = Math.cos(l.rotation), s = Math.sin(l.rotation);
            [q[0],q[1]] = [q[0]*c-q[1]*s, q[0]*s+q[1]*c];
          }
          for (let j = 0; j < d; j++) q[j] += l.offset[j];
          let signal = source.evaluate(q, salt ^ l.seedOffset);
          if (kind === "turbulence") signal = Math.abs(signal);
          if (kind === "billow") signal = 2*Math.abs(signal)-1;
          if (kind === "ridged") signal = (1 - Math.abs(signal)) ** 2 * feedback;
          if (kind === "hybrid") signal = (signal+1)*0.5*feedback;
          if (kind === "ridged" || kind === "hybrid") feedback = Math.min(1, Math.max(0,signal*2));
          sum += signal*l.amplitude*l.weight;
        }
        return sum/divisor;
      }};
  }};
}
export const fractalOperations = Object.fromEntries(["fbm","turbulence","billow","ridged","hybrid"].map(name => [name, fractal(name)]));
