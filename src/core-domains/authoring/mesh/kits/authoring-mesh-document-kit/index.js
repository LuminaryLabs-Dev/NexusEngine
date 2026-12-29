import { authoringServiceLifecycle } from "../../../contracts/service-lifecycle.js";
import { createDomainKit } from "../../../../domain-kit.js";
import { rawMutation, requireFields } from "../../../contracts/value.js";
import { createAuthoringPrimitive } from "../../primitives.js";
import { fractureOperation } from "../../fracture.js";
import { installAuthoringMeshServices } from "../../services.js";
import { inspectGeometry, selectGeometry, validateSelection, bindSelection } from "../../inspection.js";
import { resolveAuthoringSelection } from "../../geometry.js";

export function createAuthoringMeshDocumentKit(config = {}) {
  requireFields(config, [], "authoring-mesh-document-kit configuration");
  return createDomainKit({
    manifestId: "authoring-mesh-document-kit",
    operations: [fractureOperation,{
      id:"geometry.primitive",version:"1",pure:true,inputs:{parameters:"object"},outputs:{mesh:"mesh"},
      execute:({parameters})=>({mesh:createAuthoringPrimitive(parameters)})
    }],
    id: "authoring-mesh-document-kit",
    domain: "authoring-mesh",
    domainPath: "n:authoring:mesh",
    parentDomainPath: "n:authoring",
    apiName: "authoringMesh",
    requires: ["n:authoring:project"],
    provides: ["n:authoring:mesh"],
    config,
    purpose: "Own mesh Authoring contracts and typed operations.",
    createApi({ engine, world, State, baseApi }) {
      const api = (() => {
        return {
          ...installAuthoringMeshServices(engine.n.authoringProject),
          inspectGeometry: input => inspectGeometry(engine, input),
          selectGeometry: input => selectGeometry(engine, input),
          validateSelection: input => validateSelection(engine, input),
          bindSelection: (request, selection) => bindSelection(engine, request, selection),
          resolveContentSelection: resolveAuthoringSelection,
        };
      })();
      return {
        ...baseApi,
        ...api,
        ...authoringServiceLifecycle("authoring-mesh-document-kit", () => {
          api.dispose?.();
          api.clearCache?.();
        }),
        update: rawMutation,
        applyCommand: rawMutation,
        configure: rawMutation,
        setDescriptor: rawMutation,
      };
    },
  });
}

export { evaluateAuthoringMesh } from "../../evaluate.js";
