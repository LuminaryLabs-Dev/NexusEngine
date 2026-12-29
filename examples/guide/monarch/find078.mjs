import {createEngine} from "nexusengine";
import {createCompositionDomain} from "nexusengine/domains/composition";
const {composition:c, objectPlacement} =
  createEngine({kits:createCompositionDomain()}).n;
const kit = c.registry.search("placement")
  .find(k => k.id === "object-placement-kit");
console.log(kit.domainPath, kit.apiName, typeof objectPlacement);
for (const token of kit.requires) {
  console.log(token, c.registry.findProviders(token).map(k => k.id));
}
const plan = c.planning.validate({kits:[kit.id]});
console.log(plan.ok, plan.order);
const group = c.planning.validate({recipes:["management-operations"]});
console.log(group.requested.length, group.selected.length);
