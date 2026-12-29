import {createEngine} from "nexusengine";
import {createObjectRegistryKit} from "nexusengine/domains/object/registry";
import {createObjectPlacementKit} from "nexusengine/domains/object/placement";
const {object,objectPlacement} = createEngine({
  kits:[createObjectRegistryKit(),createObjectPlacementKit()]
}).n;
const post = object.register({id:"post",objectType:"fixture",
  bounds:{min:[-.1,0,-.1],max:[.1,2.25,.1]},
  pivot:[0,0,0],groundAnchor:[0,0,0]});
for (const id of ["east","west"]) {
  const p = objectPlacement.create({id,objectId:post.id});
  console.log(p.id,p.objectId);
}
