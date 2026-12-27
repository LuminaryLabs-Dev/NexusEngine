// Reusable for an installed backend with the metre / right-handed runtime profile.
// Inject factories from the consumer so this suite never resolves a source-tree engine.
import assert from "node:assert/strict";

export async function verifyPhysicsRuntime({
  makeEngine, buildScene, addBody, createProvider, createAdapter,
  fallback = "reject", fixedDelta = 1/120, memoryBytes
}) {
  const engine = makeEngine(), {n} = engine;
  buildScene(engine, {gravity:[0,-9.81,0]});
  addBody(engine,{id:"floor",type:"static",position:[0,-0.5,0],
    shape:{type:"box",halfExtents:[8,0.5,8]}});
  addBody(engine,{id:"sensor",type:"static",position:[0,1.75,0],sensor:true,
    shape:{type:"box",halfExtents:[2,0.05,2]}});
  addBody(engine,{id:"ball",position:[0,2.75,0],shape:{type:"sphere",radius:0.5},sleep:false});
  const raw = await createProvider(engine);
  const provider = n.physicsProviderContract.createRuntimeProvider(raw,{fixedDelta,fallback,queries:["raycast"]});
  let runtime;
  try {
    const receipt = provider.initialize();
    n.physicsInstallation.install({operationId:"install",providerId:provider.id});
    n.physicsStartup.begin({operationId:"start"});
    n.physicsStartup.complete({operationId:"ready",providerReceipt:receipt});
    runtime = createAdapter({engine,provider,worldId:"world",fixedDelta});
    const ball = ()=>n.physicsBodyRegistry.getBody("ball");
    const tick = ()=>engine.tick(fixedDelta);
    const events = [], times = [], memory = [];
    const checkpoint = runtime.getSnapshot();
    assert.throws(()=>engine.tick(fixedDelta/2));
    assert.deepEqual(runtime.getSnapshot(),checkpoint);
    tick();
    assert.ok(Math.abs(ball().velocity.linear[1]+9.81*fixedDelta)<1e-5);
    const first = ball();
    // Compare steady-state allocation after warmup, not initial module allocation.
    for (let i=0;i<40;i++) {
      runtime.reset();
      tick();
      assert.deepEqual(ball(),first);
      if (i%10===9 && memoryBytes) memory.push(memoryBytes());
    }
    if (memory.length) {
      assert.ok(memory.every(Number.isSafeInteger));
      assert.ok(memory.at(-1) <= memory[0]+65536,"backend storage grew by more than one WASM page");
    }
    runtime.reset();
    let mid;
    for (let i=0;i<180;i++) {
      const begin = performance.now();
      tick();
      times.push(performance.now()-begin);
      events.push(...runtime.getFrame().events.map(e=>e.type));
      assert.equal(provider.getFrame().stepId,i);
      if (i===59) mid = JSON.parse(JSON.stringify(runtime.getSnapshot()));
    }
    for (const type of ["sensor.enter","sensor.exit","contact.enter"])
      assert.equal(events.filter(e=>e===type).length,1,type);
    assert.ok(events.indexOf("sensor.enter")<events.indexOf("sensor.exit"));
    assert.ok(Math.abs(ball().pose.position[1]-0.5)<0.015);
    assert.ok(Math.abs(ball().velocity.linear[1])<0.01);
    assert.deepEqual(runtime.getTransforms().ball.position,ball().pose.position);
    const ray = runtime.query({type:"raycast",origin:[0,5,0],direction:[0,-1,0],maxDistance:8});
    assert.equal(ray.bodyId,"ball");
    const expected = {state:ball(), frame:provider.getFrame()};
    const damaged = structuredClone(mid);
    damaged.provider.bodies.pop();
    assert.throws(()=>runtime.loadSnapshot(damaged));
    assert.deepEqual({state:ball(),frame:provider.getFrame()},expected);
    runtime.loadSnapshot(mid);
    for (let i=60;i<180;i++) tick();
    assert.deepEqual({state:ball(),frame:provider.getFrame()},expected);
    times.sort((a,b)=>a-b);
    return {profile:provider.getProfile(),ticks:180,replayTicks:120,resets:40,
      events:events.filter(t=>!t.endsWith(".stay")),backendBytes:memory,
      hostTickMedianMs:times[89],hostTickP95Ms:times[170]};
  } finally {
    if (runtime) {
      assert.equal(runtime.dispose(),true);
      assert.equal(runtime.dispose(),false);
      assert.throws(()=>provider.getFrame());
    } else provider.dispose();
  }
}

// All imports injected by the external-kit validator come from the isolated
// consumer install. A simulated provider or fallback cannot meet this profile.
export async function measureNativeConstraints({createEngine,physics,provider,createProvider}) {
  const dt=1/120, cases={};
  const rest=[0,0,0], unit=[0,0,0,1];
  async function sample(name,type,parameters,initial={},steps=60) {
    const engine=createEngine({kits:[
      ...physics.createPhysicsContractsDomain(),...physics.createPhysicsBodyDomain(),
      ...physics.createPhysicsConstraintsDomain(),...provider.createPhysicsProviderDomain()
    ]});
    const {n}=engine, constraints=n.physicsConstraintRegistry, bodies=n.physicsBodyRegistry;
    const fixed=type==="fixed";
    function body(id,kind,position=rest,linear=rest,angular=rest,force=rest) {
      bodies.defineBody({operationId:"create-"+id,body:{
        identity:{id},type:{kind},pose:{position,rotation:unit},velocity:{linear,angular},
        force:{force},sleep:{allowSleep:false}
      }});
    }
    const joint={type,id:"joint",bodyA:"base",bodyB:"part",parameters,
      ...(fixed?{breakPolicy:{enabled:true,force:180}}:{})};
    assert.throws(()=>constraints.defineConstraint({operationId:"missing",constraint:joint}),/body/i);
    body("base","static");
    body("part","dynamic",initial.position,initial.linear,initial.angular,initial.force);
    const colliders=[];
    if(fixed) {
      // A projectile loads one latch while an independent latch stays closed.
      // Neither receives a commanded break or a synthetic force sample.
      body("shot","dynamic",[-.44,0,0],[6,0,0]);
      body("anchor","static",[0,3,0]);body("other","dynamic",[0,3,0]);
      constraints.defineConstraint({operationId:"witness",constraint:{...joint,id:"witness",bodyA:"anchor",bodyB:"other"}});
      for(const id of ["part","shot"])colliders.push({
        collider:{identity:{id},attachment:{bodyId:id,shapeId:id},material:{materialId:id},sensor:{enabled:false}},
        shape:{type:"sphere",id,radius:.2},material:{id}
      });
    }
    const {result}=constraints.defineConstraint({operationId:"joint",constraint:joint});
    const entry=fixed?"physicsConstraintBreak":"physics"+type.split("-").map(s=>s[0].toUpperCase()+s.slice(1)).join("")+"Constraint";
    const data=fixed?joint.breakPolicy:joint;
    const doc={id:"Joint",version:"1",inputs:{},steps:[{id:"normalize",use:entry+".normalize",
      bind:{args:{value:[data]}}}],outputs:{descriptor:"normalize.value"}};
    const recorded=await n.sequence.run(doc,{}, {record:true});
    assert.deepEqual(recorded.outputs.descriptor,n[entry].normalize(data));
    assert.deepEqual((await n.sequence.reproduce(recorded.receipt)).outputs,recorded.outputs);
    const providers=n.physicsProviderRegistry.createProviderRegistry();
    const descriptor=providers.register(createProvider(n),{fixedDelta:dt});
    assert.throws(()=>providers.open({native:["nonexistent"]}));
    const h=providers.open({native:[type],constraints:[type],breakMeasurement:"native-joint-impulse",fixedDelta:dt});
    try {
      const profile=h.profile;
      assert.equal(profile.fallback,"reject");assert.deepEqual(profile.projected,[]);
      assert.equal(profile.providerId,descriptor.id);
      const input={bodies:bodies.listRecords(),constraints:constraints.listRecords(),colliders};
      h.run(r=>{r.syncBodies(input.bodies);r.syncColliders(colliders);r.syncConstraints(input.constraints);});
      const readings=[], breaks=[];
      const tick=i=>h.run(r=>{r.submitMotionRequests([]);return r.step({stepId:i,deltaSeconds:dt});});
      for(let i=0;i<steps;i++){
        const saved=i===0?h.capture():null;
        const frame=tick(i);
        if(saved){h.restore(saved);assert.deepEqual(tick(i),frame);}
        const records=constraints.listRecords();
        assert.deepEqual(n.physicsProviderCapability.nativeReactions(profile,records,frame),frame.measurements);
        if(i===0)assert.throws(()=>n.physicsProviderCapability.nativeReactions(profile,records,{...frame,stepId:i+1}));
        const b=frame.bodies.find(b=>b.identity.id==="part");
        readings.push({step:i,position:b.pose.position,rotation:b.pose.rotation,velocity:b.velocity,
          impulses:frame.impulses,measurements:frame.measurements,contacts:frame.contacts});
        for(const m of frame.measurements) {
          const record=constraints.getRecord(m.id);
          const {id,...measurement}=m;
          if(n.physicsConstraintBreak.evaluate(record.constraint.breakPolicy,measurement).shouldBreak) {
            constraints.breakConstraint({operationId:"break-"+id,constraintId:id,expectedRevision:record.revision,measurement});
            breaks.push({id,step:i});
            h.run(r=>r.syncConstraints(constraints.listRecords()));
          }
        }
      }
      if(fixed){
        assert.equal(constraints.getRecord("joint").status,"broken");
        assert.equal(constraints.getRecord("witness").status,"enabled");
      }
      h.reset();
      cases[name]={input,profile,owner:entry,sequenceLock:recorded.receipt.lock,readings,breaks};
    } finally {h.dispose();providers.dispose();}
  }
  const angles={coneAngle:.35,twistMinimum:-.22,twistMaximum:.22};
  await sample("swing","cone-twist",angles,{angular:[0,3,0]},52);
  await sample("twist","cone-twist",angles,{angular:[3,0,0]},52);
  for(const damping of [0,8])
    await sample(damping?"damped":"free","spring",{rest:0,stiffness:64,damping},{position:[.75,0,0]},144);
  for(const sign of [1,-1])
    await sample(sign>0?"upper":"lower","limit",{minimum:-.4,maximum:.4},{linear:[sign*3,0,0]},48);
  await sample("motor","motor",{targetVelocity:2,maxForce:40},{},40);
  await sample("drive","drive",{targetPosition:.65,targetVelocity:1.5,maxForce:75},{position:[-.25,0,0]},122);
  await sample("break","fixed",{}, {force:[22,0,0]},36);
  return cases;
}
