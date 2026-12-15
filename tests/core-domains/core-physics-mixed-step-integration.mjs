import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createEngine } from "nexusengine";
import * as p from "nexusengine/domains/physics";

const step = 1/120, g = 9.81, radius = 0.125, seam = 2.1, impact = 420;
const make = () => createEngine({kits:["Contracts","Lifecycle","World","Body","Shape","Material",
  "Collider","Detection","Queries","Contact","Constraints","Surfaces","Solver"]
  .flatMap(key => p["createPhysics"+key+"Domain"]())});
const close = (actual, expected) => assert.ok(Math.abs(actual-expected) <= 1e-10, actual+" != "+expected);
const digest = value => createHash("sha256").update(JSON.stringify(value, (_, x) => {
  if (typeof x === "number") assert.ok(Number.isFinite(x));
  if (x && typeof x === "object" && !Array.isArray(x))
    return Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]]));
  return x;
})).digest("hex");
const fixed = (id,position) => ({id,position,velocity:[0,0,0],inverseMass:0,inverseInertia:0});
const link = (id,bodyA,bodyB,half) => ({id,type:"fixed",bodyA,bodyB,
  frames:{bodyA:{position:[0,half,0]},bodyB:{position:[0,-half,0]}}});
const proxy = (id,position,size) => ({id,colliderId:id,bodyId:id,shapeId:id,
  bounds:{min:position.map(x=>x-size),max:position.map(x=>x+size)},filter:{layer:0,maskLayers:[0]}});
const sensor = fixed("sensor",[2.25,radius,0.5]);
const terrain = fixed("0floor",[0,0,0]);

// Independent semi-implicit position oracle for the two unit masses. The initial
// drop is exactly ten free-fall steps. The first support impulse is on tick 11.
function oracle() {
  let x = 0, vx = 1, inside = false, wet = false;
  return Array.from({length:600}, (_,i) => {
    const immersed = x >= 1.5 && x <= 3.1;
    const overlap = Math.abs(x-sensor.position[0]) <= 0.5+radius;
    const phase = overlap ? (inside ? "stay" : "enter") : (inside ? "exit" : null);
    const water = immersed === wet ? null : immersed ? "in" : "out";
    inside = overlap;
    wet = immersed;
    const east = x > seam;
    if (immersed) vx *= Math.exp(-0.2*step);
    x += vx*step;
    const k = Math.min(10,i+1);
    return {x,vx,y:radius+(55-k*(k+1)/2)*g*step**2,east,phase,water,immersed};
  });
}

function simulate(reverse) {
  const engine = make(), {n} = engine;
  const registry = n.physicsBodyRegistry, constraints = n.physicsConstraintRegistry, lifecycle = n.physicsStep;
  const providerId = "portable-test";
  n.physicsInstallation.install({operationId:"install",providerId});
  n.physicsStartup.begin({operationId:"start"});
  n.physicsStartup.complete({operationId:"ready",providerReceipt:{providerId,ready:true}});
  const ordered = items => reverse ? [...items].reverse() : items;
  for (const id of ordered(["a","b"])) {
    const y = (id === "a" ? radius : 3*radius) + 55*g*step**2;
    registry.defineBody({operationId:"add-"+id,body:{identity:{id},type:{kind:"dynamic"},
      pose:{position:[0,y,0.5]},velocity:{linear:[1,0,0]}}});
  }
  constraints.defineConstraint({operationId:"attach",constraint:{
    ...link("link","a","b",radius),breakPolicy:{enabled:true,force:200}
  }});
  const tiles = [22,32].map(columns => n.physicsHeightfieldCollision.prepare({
    id:"tile"+columns,columns,rows:2,cellSize:[0.1,1],samples:Array(columns*2).fill(0)
  }));
  const expected = oracle();
  // Restore endpoints before their references. Keep pending events private
  // until engine.tick returns, including on a later system's failure.
  let pending = {manifolds:[],events:[]}, failure = null;
  const hooks = [
    ...[constraints,registry,lifecycle].map((api,i)=>({id:"registry-"+i,
      capture:()=>api.getSnapshot(),restore:snapshot=>api.loadSnapshot(snapshot)})),
    {id:"pending",capture:()=>structuredClone(pending),restore:value=>{ pending=structuredClone(value); }}
  ];
  // The registries are ECS resources already included in world.atomic.
  // Only the external pending frame needs a per-tick rollback participant.
  engine.registerTickCheckpoint(hooks.at(-1));
  const capture = () => [engine.getTickSnapshot(),...hooks.map(hook=>hook.capture())];
  const restore = ([clock,...snapshots]) => {
    assert.deepEqual(engine.world.pendingMutations(),{journalRecords:0,queuedEvents:0});
    for (let i=hooks.length-1;i>=0;i--) hooks[i].restore(snapshots[i]);
    engine.loadTickSnapshot(clock);
    // Snapshot installation uses ECS setters. Its writes are outside simulation.
    engine.world.drainJournal();
  };
  const inject = stage => { if (failure === stage) throw new Error("injected "+stage); };
  engine.scheduler.addSystem("simulate", () => {
    const tick = engine.clock.frame, stepId = tick-1, target = expected[stepId];
    const records = ["a","b"].map(id=>registry.getRecord(id)).filter(Boolean);
    const movers = records.map(({body}) => {
      const {identity:{id},pose:{position,rotation},velocity:{linear,angular},mass,inertia} = body;
      const [x,y] = position;
      const level = x>=1.5 && x<=3.1 ? 0.8 : -1;
      const {fraction} = n.physicsWaterContact.evaluate({depth:2},level,y-radius,y+radius);
      close(fraction,Number(target.immersed));
      const lift = n.physicsBuoyancyQuery.evaluate(0.0002,fraction)[1];
      close(lift,target.immersed ? 0.2*g : 0);
      const velocity = n.physicsDragResponse.evaluate(linear,{current:{x:0,y:0},drag:0.2},fraction,step);
      velocity[1] += (lift*mass.inverseMass-g)*step;
      if (tick === impact && id === "b") velocity[1] -= 3;
      return {id,position,rotation,velocity,angularVelocity:angular,
        inverseMass:mass.inverseMass,inverseInertia:inertia.inversePrincipal[0]};
    });
    const {position} = movers[0], [x,y,z] = position, east = x > seam;
    assert.equal(east,target.east);
    const ground = east ? tiles[1](x-seam,z) : tiles[0](x,z);
    close(ground.height,0);
    const manifolds = [];
    if (y-radius-ground.height <= 1e-10) {
      manifolds.push(n.physicsContactManifold.build({
        proxyAId:terrain.id,proxyBId:"a",colliderAId:"terrain",colliderBId:"moving"
      },[{intersects:true,status:"touching",normal:ground.normal,
        pointA:[x,ground.height,z],pointB:[x,y-radius,z]}]));
    }
    const candidates = p.sweepAndPrunePairs(ordered([proxy("a",position,radius),proxy("sensor",sensor.position,0.5)]));
    for (const pair of candidates) {
      const hit = p.detectNarrowPhase({
        shapeA:{type:"sphere",id:"a",radius},shapeB:{type:"sphere",id:"sensor",radius:0.5},
        poseA:{position},poseB:{position:sensor.position}
      });
      const manifold = n.physicsContactManifold.build(pair,[hit],true);
      if (manifold) manifolds.push(manifold);
    }
    const events = n.physicsContactPersistence.diff(pending.manifolds,ordered(manifolds));
    assert.deepEqual(events.filter(e=>e.sensor).map(e=>e.phase),target.phase ? [target.phase] : []);
    assert.deepEqual(events.filter(e=>!e.sensor).map(e=>e.phase),tick<=10 ? [] : [tick===11 ? "enter" : "stay"]);
    const contacts = manifolds.flatMap(({pair,sensor,points}) => points.map(({point,normal})=>({
      id:pair.id,a:pair.proxyAId,b:pair.proxyBId,normal,point,sensor
    })));
    const joint = constraints.getRecord("link");
    const out = n.physicsFixedStepSolver.solveCoupled({step,tickId:tick,bodies:ordered([terrain,sensor,...movers]),
      contacts:ordered(contacts),joints:joint ? [joint] : []});
    assert.ok(out.ok,JSON.stringify(out.steps[0]));
    const result = out.steps[0];
    assert.equal(result.contacts.length,Number(tick>10));
    assert.equal(result.joints.length,Number(tick<=impact));
    const solved = out.bodies.filter(b=>b.inverseMass);
    const updates = solved.map(({id,position,rotation,velocity,angularVelocity},i)=>{
      assert.equal(id,records[i].body.identity.id);
      close(position[0],target.x);
      close(velocity[0],target.vx);
      // A detached endpoint falls freely on the removal frame.
      close(position[1],target.y+i*2*radius-(i && tick>impact ? g*step**2 : 0));
      return {bodyId:id,expectedRevision:records[i].revision,pose:{position,rotation},
        velocity:{linear:velocity,angular:angularVelocity},sleeping:false,idleSeconds:0,consumeImpulses:true};
    });
    const batch = {stepId,updates};
    if (tick===impact) {
      const before = registry.getSnapshot();
      assert.throws(()=>registry.commitStep({stepId,updates:[updates[0],{...updates[1],expectedRevision:1}]}),/Stale/);
      assert.deepEqual(registry.getSnapshot(),before);
    }
    const receipt = registry.commitStep(batch);
    inject("bodies");
    if (tick===impact) {
      assert.deepEqual(registry.commitStep(batch),receipt);
      assert.throws(()=>registry.commitStep({stepId,updates:[]}),/Conflicting/);
    }
    if (result.joints.length) {
      const {evaluation,impulse} = result.joints[0];
      close(evaluation.measurement.force,Math.hypot(...impulse)/step);
      close(impulse[1],solved[1].velocity[1]-movers[1].velocity[1]);
      assert.equal(evaluation.shouldBreak,tick===impact);
      if (evaluation.shouldBreak) {
        const request = {constraintId:"link",expectedRevision:joint.revision,operationId:"impact",measurement:evaluation.measurement};
        const broken = constraints.breakConstraint(request);
        inject("break");
        assert.deepEqual(constraints.breakConstraint(request),broken);
        events.push({phase:"break",id:"link"});
      }
    }
    if (tick===impact+1) {
      assert.throws(()=>constraints.assertBodyDetachable("b"),/referenced/);
      assert.throws(()=>constraints.removeConstraint({operationId:"stale",constraintId:"link",expectedRevision:1}));
      constraints.removeConstraint({operationId:"detach",constraintId:"link",expectedRevision:2});
      inject("detach");
      constraints.assertBodyDetachable("b");
      registry.removeBody({operationId:"remove",bodyId:"b"});
      inject("remove");
      events.push({phase:"detach",id:"b"});
    }
    assert.ok(constraints.validateReferences().valid);
    const ids = ["a","b"].filter(id=>registry.getRecord(id));
    assert.deepEqual(ids,tick<=impact ? ["a","b"] : ["a"]);
    const command = {operationId:"frame:"+stepId,stepId,providerId,frame:{bodyIds:ids}};
    const frame = lifecycle.commitFrame(command);
    inject("frame");
    if (tick===impact) {
      assert.deepEqual(lifecycle.commitFrame(command),frame);
      assert.throws(()=>lifecycle.commitFrame({...command,frame:{bodyIds:[]}}),/Conflicting/);
    }
    pending = {manifolds,events,result,records:ids.map(id=>registry.getRecord(id)),joint:constraints.getRecord("link"),frame,east};
  });
  engine.scheduler.addSystem("simulate",()=>inject("later"));
  const sequence = start => Array.from({length:300},(_,index)=>{
    const tick = start+index;
    try {
      const stages = tick===impact ? ["bodies","break","frame","later"] : tick===impact+1 ? ["detach","remove","later"] : [];
      if (!reverse) for (failure of stages) {
        const before = capture(), queues = engine.world.pendingMutations();
        assert.throws(()=>engine.tick(step),new RegExp("injected "+failure));
        assert.deepEqual(capture(),before);
        assert.deepEqual(engine.world.pendingMutations(),queues);
      }
      failure = null;
      engine.tick(step);
      assert.equal(engine.clock.frame,tick);
      return {tick,hash:digest([engine.getTickSnapshot(),pending]),transitions:pending.events.filter(e=>e.phase!=="stay").map(e=>e.phase)};
    } catch (error) {
      throw new Error("Mixed step "+tick+" (reversed="+reverse+")",{cause:error});
    }
  });
  const first = sequence(1);
  assert.ok(pending.east && pending.events.some(e=>e.sensor));
  const checkpoint = JSON.parse(JSON.stringify(capture()));
  const second = sequence(301);
  restore(checkpoint);
  const replay = sequence(301);
  second.forEach((item,i)=>assert.deepEqual(replay[i],item));
  const all = [...first,...second];
  assert.deepEqual(all.flatMap(item=>item.transitions),["enter","enter","exit","break","detach"]);
  return all;
}

// A unit mass arriving at 1 m/s stops against a fixed anchor in one step.
// The threshold is inclusive and no broken row may reappear in this batch.
function breakBatch() {
  const {n} = make();
  const moving = {...fixed("b",[0,0,0]),inverseMass:1,inverseInertia:1,velocity:[0,-1,0]};
  for (const force of [119,120,121]) {
    const joints = [{...link("lock","a","b",0),breakPolicy:{enabled:true,force}}];
    const out = n.physicsFixedStepSolver.solveCoupled({
      bodies:[fixed("a",[0,0,0]),moving],joints,step,delta:2*step
    });
    assert.ok(out.ok);
    const {evaluation} = out.steps[0].joints[0];
    close(evaluation.measurement.force,120);
    assert.equal(evaluation.shouldBreak,force<=120);
    assert.equal(out.steps[1].joints.length,force>120 ? 1 : 0);
  }
}
breakBatch();

const clean = simulate(true), retried = simulate(false);
clean.forEach((item,i)=>assert.deepEqual(retried[i],item));
console.log("Mixed step 600 ticks at 120 Hz, checkpoint 300, reversed input and rollback",digest(clean));

// Two lower contacts support a three-body chain. Opposing angular velocities
// exercise the locked orientation rows without introducing net angular momentum.
function stability() {
  const {n} = make();
  const ids = ["a","b","c","d"];
  const joints = [link("bc","b","c",0.5),link("cd","c","d",0.5)];
  let bodies = ids.map((id,i)=>({id,position:[0,i+0.5,0],velocity:[0,0,0],
    inverseMass:1,inverseInertia:1,angularVelocity:[0,i===1 ? 0.2 : i===3 ? -0.2 : 0,0]}));
  const worst = {penetration:0,separation:0,angle:0,residual:0};
  const distance = (u,v)=>Math.hypot(...u.map((x,i)=>x-v[i]));
  for (let tickId=0;tickId<120000;tickId++) {
    const falling = bodies.map(b=>({...b,velocity:[b.velocity[0],b.velocity[1]-g*step,b.velocity[2]]}));
    const contacts = [];
    for (let i=0;i<2;i++) {
      const y = bodies[i].position[1]-0.5;
      const support = i ? bodies[0].position[1]+0.5 : 0;
      if (y-support<=1e-8) contacts.push({id:"support"+i,a:i ? "a" : terrain.id,b:ids[i],
        normal:[0,1,0],point:[0,support,0]});
    }
    const inputs = {step,tickId,bodies:[terrain,...falling],contacts,joints};
    const out = n.physicsFixedStepSolver.solveCoupled(inputs);
    assert.ok(out.ok,JSON.stringify(out.steps[0]));
    if (tickId===0) {
      assert.deepEqual(n.physicsFixedStepSolver.solveCoupled({...inputs,bodies:[...inputs.bodies].reverse(),
        contacts:[...contacts].reverse(),joints:[...joints].reverse()}),out);
    }
    bodies = out.bodies.filter(b=>b.inverseMass);
    const result = out.steps[0];
    assert.equal(result.contacts.length,2);
    assert.equal(result.joints.length,2);
    assert.equal(result.islands.length,1);
    worst.residual = Math.max(worst.residual,result.islands[0].residual);
    const [a,b] = bodies;
    worst.penetration = Math.max(worst.penetration,0.5-a.position[1],1+a.position[1]-b.position[1]);
    for (let i=2;i<4;i++) {
      const previous = bodies[i-1], current = bodies[i];
      // Only spin about Y is present, so the local Y anchor offsets stay vertical.
      const [x,y,z] = previous.position;
      worst.separation = Math.max(worst.separation,distance([x,y+1,z],current.position));
      const dot = previous.rotation.reduce((s,x,j)=>s+x*current.rotation[j],0);
      worst.angle = Math.max(worst.angle,2*Math.acos(Math.min(1,Math.abs(dot))));
    }
    if (!(worst.penetration<=1e-3 && worst.separation<=1e-3 && worst.angle<=1e-3 && worst.residual<=1e-10))
      assert.fail(JSON.stringify({tickId,worst,result}));
  }
  digest(bodies);
  console.log("Mixed stack and chain, 120000 ticks at 120 Hz",worst);
}
stability();
