import { defineDomainServiceKit } from "../../../manifest-domain-service-kit.js";
import { createFactoryService } from "../../services.js";
export * from "../../services.js";
export function createFactoryKit({ resolve = () => undefined } = {}) {
  if (typeof resolve !== "function")
    throw TypeError("Supply an executable resolver");
  return defineDomainServiceKit({
    id: "factory-kit",
    domain: "factory",
    stability: "experimental",
    domainPath: "n:factory",
    apiName: "factory",
    version: "0.1.0",
    requires: ["n:runtime:sequence"],
    services: ["producer", "production"],
    createApi: () => createFactoryService(resolve),
  });
}
