import { operationsFor, isOperationId } from "../../../../../foundation/nexus.js";
import { CORE_REGISTRY_SHA256 } from "../../../../catalog.js";
import { createDomainKit } from "../../../../domain-kit.js";
import { rawMutation, requireFields } from "../../../contracts/value.js";
import { createAuthoringProjectStore } from "../../store.js";

export function createAuthoringProjectDocumentKit(config = {}) {
  requireFields(
    config,
    ["projectId", "maxHistory", "maxReceipts", "maxHistoryBytes", "historyArchive", "maxReceiptBytes", "receiptArchive"],
    "authoring-project-document-kit configuration",
  );
  function commit(project,operations,requestId,epoch=project.context().epoch) {
    return { receipt: project.execute({operations,requestId,epoch}) };
  }
  const request = {requestId:"string",epoch:"integer"};
  return createDomainKit({
    operations:[{
      id:"authoring.commit", method:"execute", version:"1", inputs:{operations:"array"}, optionalInputs:request,
      outputs:{receipt:"object"},
      execute:({operations, requestId, epoch}, run)=>commit(run.engine.n.authoringProject,operations,requestId??run.operationId,epoch),
    }],
    manifestId: "authoring-project-document-kit",
    id: "authoring-project-document-kit",
    domain: "authoring-project",
    domainPath: "n:authoring:project",
    parentDomainPath: "n:authoring",
    apiName: "authoringProject",
    requires: ["n:authoring"],
    provides: ["n:authoring:project"],
    config: Object.fromEntries(Object.entries(config).filter(([key]) => !["historyArchive","receiptArchive"].includes(key))),
    purpose: "Own project Authoring contracts and typed operations.",
    createApi({ engine, world, State, baseApi }) {
      const api = (() => {
        const store = createAuthoringProjectStore({
          read: () => world.getResource(State).project ?? null,
          write: (project) =>
            world.setResource(State, { ...world.getResource(State), project }),
          projectId: config.projectId,
          maxHistory: config.maxHistory,
          maxReceipts: config.maxReceipts,
          maxHistoryBytes: config.maxHistoryBytes,
          historyArchive: config.historyArchive,
          maxReceiptBytes: config.maxReceiptBytes,
          receiptArchive: config.receiptArchive,
        });
        return { ...store, getState: store.getSnapshot };
      })();
      return {
        ...baseApi,
        ...api,
        registerOperation(definition) {
          const name="authoring."+definition.id;
          if(!isOperationId(name))return api.registerOperation(definition);
          const op={id:name,version:"1",inputs:{args:"object"},optionalInputs:request,
            outputs:{receipt:"object"}, revision:Function.prototype.toString.call(definition.execute),
            execute:({args,requestId,epoch},run)=>commit(api,[{id:definition.id,args}],requestId??run.operationId,epoch)};
          // Retain the Project profile in discovery. A portable call still goes
          // through the very same transaction and revision checks.
          op.contract={domainPath:definition.domainPath,parameters:definition.parameters??{}};
          const publish=operationsFor(engine).prepare({id:"authoring-project-document-kit",operations:[op]},CORE_REGISTRY_SHA256);
          const result=api.registerOperation(definition);
          publish();
          return result;
        },
        update: rawMutation,
        applyCommand: rawMutation,
        configure: rawMutation,
        setDescriptor: rawMutation,
      };
    },
  });
}
