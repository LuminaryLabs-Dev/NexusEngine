import assert from "node:assert/strict";
import { createEngine, defineComponent, defineEvent, defineResource } from "nexusengine";

const action = defineEvent("Action"), score = defineResource("Score"), actor = defineComponent("Actor");
const engine = createEngine({ realtime:{ writableResources:{ score } } });
const { sequence } = engine.n;
const observed = [];
const stop = sequence.bindOperationEvents(engine.eventSurface(action),"entered");
const off = sequence.subscribe("entered", event => observed.push(event.payload));
engine.resourceSurface(score);
engine.querySurface([actor]);
const watch = config => sequence.run({id:"wait",version:"1",inputs:{},
  steps:[{id:"watch",use:"realtime.watch",config}],outputs:{event:"watch.event"}});
const jobs = [
  watch({event:"entered"}),watch({surface:"Score",where:{path:"event.payload.value.points",gte:3}}),
  watch({surface:"Actor",where:{path:"event.payload.entered.0",exists:true}}),
];
await new Promise(resolve => setImmediate(resolve));
engine.world.emit(action,{id:1});
engine.world.emit(action,{id:2});
const entity = engine.world.addEntity();
engine.world.setComponent(entity, actor, {});
await sequence.run({id:"score",version:"1",inputs:{},outputs:{},
  steps:[{id:"write",use:"realtime.write",config:{resource:"score",write:{points:"+3"}}}]});
engine.tick();
assert.deepEqual((await Promise.all(jobs)).map(row=>row.event.type),["entered","Score","Actor"]);
assert.deepEqual(observed,[{id:1},{id:2}]);
stop();
off();
const order = [];
sequence.subscribe("nested", () => {order.push(1); sequence.dispatch("delayed");});
sequence.subscribe("nested", () => order.push(2));
sequence.subscribe("delayed", () => order.push(3));
sequence.dispatch("nested");
assert.deepEqual(order,[1,2,3]);
