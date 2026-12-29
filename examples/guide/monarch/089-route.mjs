import assert from "node:assert/strict";
import {createAStarPathfinder} from "nexusengine/domains/world/navigation/pathfinding";
function route(rail) {
  const links = {road:["pier"],pier:rail?[]:["bell"],bell:[]};
  const adapter = {key:n=>n.id,heuristic:()=>0,cost:()=>1,
    neighbors:n=>links[n.id].map(id=>({id}))};
  return createAStarPathfinder({adapter})
    .findPath({start:{id:"road"},goal:{id:"bell"}});
}
assert.deepEqual(route(false).nodes.map(n=>n.id),["road","pier","bell"]);
assert.equal(route(true).reason,"no-path");
assert.equal(route(false).cost,2);
