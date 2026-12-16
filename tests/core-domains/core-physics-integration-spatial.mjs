import assert from "node:assert/strict";
import { composePose, projectTransforms } from "nexusengine/domains/physics/integration";
const pose = composePose({rotation:[0,0,1,1]}, {position:[2,0,0]});
assert(Math.abs(pose.position[1]-2)<1e-12);
assert.throws(()=>composePose({rotation:[0,0,0,0]},{}));
assert.throws(()=>composePose({scale:[1,2,1]},{}));
assert.throws(()=>projectTransforms([{targetId:"x",pose},{targetId:"x",pose}]));
