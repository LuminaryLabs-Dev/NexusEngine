import { defineDomainServiceKit } from "../../../../manifest-domain-service-kit.js";

import { operationsFor } from "../../../../../foundation/nexus.js";
import { createSequence } from "../../composition.js";

export { createSequence };
export { parseNexusDocument, resolveNexusBindings, nexusInputs, nexusReference } from "../../../../../foundation/nexus.js";

export const SEQUENCE_CORE_KIT_VERSION = "0.1.0";

export function createSequenceKit(config = {}) {
  return defineDomainServiceKit({
    manifestId: "runtime-sequence-kit",
    operations: [
      {
        id:"sequence.read", version:"1", pure:true, intrinsic:"read",
        inputs:{source:"data",path:"array"}, outputs:{value:"data"},
        execute({source,path}) {
          if(path.length>32)throw RangeError("Reference depth exceeded");
          for (const key of path) {
            if((typeof key!=="string" && !Number.isSafeInteger(key)) || !source ||
               typeof source!=="object" || !Object.hasOwn(source,key))throw TypeError("Missing field "+key);
            source=source[key];
          }
          return {value:source};
        },
      },
      {
        id: "sequence.wait", version: "1",
        inputs: { handle: "handle" }, outputs: { result: "object" },
        async execute({ handle }, run) { return { result: await run.wait(handle) }; },
      },
      ...["firstFinished", "firstSuccess"].map(mode => ({
        id: "sequence." + mode, version: "1",
        inputs: { first: "handle", second: "handle" },
        outputs: { firstWon: "boolean", result: "object" },
        async execute({ first, second }, run) {
          const winner = await run.first([first, second], mode === "firstSuccess");
          return { firstWon: winner.index === 0, result: winner.value };
        },
      })),
      {
        id: "sequence.select", version: "1", pure: true, intrinsic:"select",
        inputs: { condition: "boolean", ifTrue: "$T", ifFalse: "$T" },
        outputs: { value: "$T" },
        execute: ({ condition, ifTrue, ifFalse }) => ({ value: condition ? ifTrue : ifFalse }),
      },
      ...(config.operations ?? []),
    ],
    id: config.id ?? "runtime-sequence-kit",
    domain: "sequence",
    domainPath: "n:runtime:sequence",
    parentDomainPath: "n:runtime",
    apiName: config.apiName ?? "sequence",
    visibility: config.visibility ?? "public",
    stability: config.stability ?? "stable",
    version: config.version ?? SEQUENCE_CORE_KIT_VERSION,
    requires: ["n:runtime", ...(config.requires ?? [])],
    provides: config.provides ?? [],
    services: config.services ?? ["composition", "execution", "events", "recording", "reproduction"],
    metadata: {
      name: "Sequence Core Kit",
      summary: "Validate and execute typed operations with optional recording and replay.",
      layer: "core-domain",
      status: "stable",
      ownsLoop: false,
      snapshotPolicy: "sequence-instance",
      resetPolicy: "explicit-sequence-reset",
      descriptors: ["sequence.execution", "sequence.recording"],
      tags: ["core", "sequence", "orchestration", "authoring"],
      ...(config.metadata ?? {})
    },
    createApi({ engine, realtimeEvents: events }) {
      const registry = operationsFor(engine);
      return Object.freeze({
        ...createSequence({
          engine, resolveStep: config.resolveStep,
          resolve: id => config.resolve?.(id) ?? registry.resolve(id),
        }),
        discoverOperations: registry.discover,
        discoverTypes: registry.types,
        dispatch: events.dispatch,
        subscribe: events.subscribe,
        bindOperationEvents: events.bind,
      });
    }
  });
}
