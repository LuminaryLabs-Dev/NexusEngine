import path from "node:path";
import {writeFile} from "node:fs/promises";
import {inspectDocument} from "../../../source/kits/project-source-kit/bundle.js";

import {
  BUILD_RECEIPT_SCHEMA,
  BUILD_STATE_SCHEMA,
  clone,
  contentIntegrity,
  errorRecord,
  stableJson
} from "../../../contracts.js";

function sourceRecord(value) {
  if (!value?.id) return null;
  const { cached: _cached, ...record } = value;
  return Object.freeze(record);
}

function sourceClosure(projectRecords, targetReceipts) {
  const records = new Map();
  for (const candidate of [
    ...projectRecords,
    ...targetReceipts.flatMap((receipt) => [
      ...(receipt.sourceRecords ?? []),
      receipt.toolchain
    ])
  ]) {
    const record = sourceRecord(candidate);
    if (!record) continue;
    const existing = records.get(record.id);
    if (existing && stableJson(existing) !== stableJson(record)) {
      throw new Error(`Build source identity collision in receipt: ${record.id}.`);
    }
    records.set(record.id, record);
  }
  return Object.freeze([...records.values()].sort((left, right) => left.id.localeCompare(right.id)));
}

function publicInspection(inspection) {
  return Object.freeze({
    schema: "nexusengine.build-inspection/1",
    project: inspection.projectSource.root,
    ...(inspection.bundle && {document:inspection.bundle.manifest}),
    projectSource: inspection.projectSourceService.publicRecord(inspection.projectSource),
    projectFingerprint: inspection.projectFingerprint,
    moduleGraph: inspection.moduleGraph,
    typeAnalysis: inspection.typeAnalysis,
    effects: inspection.effects,
    dependencyAnalysis: inspection.dependencyAnalysis,
    sourceRecords: inspection.sourceRecords,
    kitIr: inspection.kitIr,
    executionIr: inspection.executionIr,
    irValidation: inspection.irValidation,
    sourceMap: inspection.sourceMap,
    classification: inspection.classification,
    executionResolution: inspection.executionResolution,
    javascriptFallback: inspection.javascriptFallback,
    rustLowering: Object.freeze(Object.fromEntries(Object.entries(inspection.rustLowering).filter(([key]) => key !== "source")))
  });
}

export function createBuildExecutionService(services, config = {}) {
  const plans = new Map();
  const inMemoryReceipts = new Map();
  const activeBuilds = new Map();
  const initialSnapshot = config.initialSnapshot ?? null;

  // Shared analysis for the complete project and each reachable entry closure.
  function analyze(inspection,entry) {
    const {projectSource,projectFingerprint,bundle,sourceRecords}=inspection;
    const moduleGraph=entry?services.moduleGraph.subgraph(inspection.moduleGraph,entry):inspection.moduleGraph;
    const reachable=new Set(moduleGraph.modules.map(module=>module.path));
    const parsedModules=inspection.parsedModules.filter(p=>reachable.has(p.record.path));
    const effects=inspection.effects.filter(e=>reachable.has(e.path));
    const typeAnalysis=services.typeAnalysis.analyze({...projectSource,
      sourceFiles:projectSource.sourceFiles.filter(file=>reachable.has(file.path))});
    const dependencyAnalysis=services.dependencyAnalysis.analyze(moduleGraph,sourceRecords);
    const kitIr=services.kitIr.create({projectFingerprint,parsedModules,effects,moduleGraph,typeAnalysis,
      dependencyAnalysis,document:bundle?.calculation});
    const executionIr=services.executionIr.create(kitIr);
    const irValidation=services.irValidation.validate(kitIr,executionIr);
    const sourceMap=services.sourceMap.create(kitIr,executionIr);
    const classification=services.portabilityClassifier.classify(kitIr);
    return Object.freeze({...inspection,targetEntry:entry,parsedModules,effects,moduleGraph,typeAnalysis,
      dependencyAnalysis,kitIr,executionIr,irValidation,sourceMap,classification,
      executionResolution:services.fallbackSelection.resolve({classification,moduleGraph,bundle,entry,
        target:"host-native",profile:"native-preferred",dependencyAnalysis}),
      javascriptFallback:services.javascriptFallback.describe(classification),
      rustLowering:services.rustLowering.lower(executionIr,classification)});
  }

  async function inspectInternal(project,options={}) {
    const projectSource=await services.projectSource.read(project);
    const parsedModules=projectSource.sourceFiles.map(file=>services.javascriptAst.parse(file));
    return analyze({projectSource,parsedModules,projectSourceService:services.projectSource,
      projectFingerprint:services.sourceFingerprint.fingerprint(projectSource),
      effects:parsedModules.map(parsed=>services.effectAnalysis.analyze(parsed)),
      moduleGraph:await services.moduleGraph.create(projectSource,parsedModules),
      sourceRecords:await services.dependencySource.discover(projectSource),
      bundle:await inspectDocument(projectSource,options.document)});
  }

  async function inspect(project) {
    return publicInspection(await inspectInternal(project));
  }

  async function plan(input = {}) {
    const request = services.buildRequest.normalize(input);
    const inspection = await inspectInternal(request.project,request.options);
    const toolchains = request.targets.every(t=>t==="android") ? [] : services.toolchainDiscovery.discover();
    const toolchainSources = services.toolchainSource.list();
    const targets = [];
    const targetContexts = new Map();

    for (const target of request.targets) {
      const provider = services.targetRegistry.get(target);
      if (!provider) throw new RangeError(`Build target has no provider: ${target}.`);
      const androidSurface=target==='android-xr'&&!inspection.bundle&&!inspection.projectSource.buildConfig.entries[target]&&
        !inspection.projectSource.buildConfig.xrScene&&inspection.projectSource.files.some(f=>f.path==='index.html');
      const executionTarget=androidSurface?'android':target;
      const entry = services.projectSource.targetEntry(inspection.projectSource, executionTarget);
      const targetInspection = entry ? analyze(inspection, entry) : inspection;
      const webCompiler=["web-static","web-live"].includes(target)?services.webModuleLinker.wasmCompiler({...targetInspection,request}):undefined;
      // Ordinary canvas projects share Android lowering. Authored XR scenes
      // and native frame entries keep their original stereo projection route.
      const executionResolution = services.fallbackSelection.resolve({webCompiler,bundle:inspection.bundle,entry,classification:targetInspection.classification,moduleGraph:targetInspection.moduleGraph,target:executionTarget,profile:request.profile,dependencyAnalysis:targetInspection.dependencyAnalysis});
      const capabilityResolution=services.capabilityResolution.resolve(targetInspection.classification,target,{
        provider,androidSurface,profile:request.profile,bundle:inspection.bundle,execution:executionResolution,
        requirements:inspection.projectSource.buildConfig.capabilities
      });
      const linking=services.nativeRuntimeLink.resolve(target,capabilityResolution);
      const executionSelection = !linking.ready ?
        {mode:"unsupported",reason:"missing-capabilities",missing:capabilityResolution.missing} : webCompiler ? {mode:"hybrid",reason:"browser-wasm"} : (inspection.bundle?.xr||inspection.bundle?.mixedFrame) && ["pcvr","android-xr"].includes(target) ?
        {mode:executionResolution.mode,reason:"compiled-document-xr"} : target === 'host-native' ? {mode:executionResolution.mode,reason:'explicit-dependency-resolution'} : services.fallbackSelection.select(
        targetInspection.classification,
        executionTarget,
        capabilityResolution,
        request.profile
      );
      const profiles=request.options.deviceProfiles;
      const selected=Array.isArray(profiles) ? profiles : profiles?.[target];
      const deviceProfiles=selected ? services.targetRegistry.resolveDeviceProfiles(selected,{
        target,...(target==="android-xr"?{architecture:"arm64-v8a"}:{})
      }) : null;
      const nativeLink=targetInspection.rustLowering.frame && ["android-xr","pcvr"].includes(target)
        ? services.nativeRuntimeLink.plan({
          target,
          generatedRuntime:{sourceIntegrity:targetInspection.rustLowering.sourceIntegrity,frame:targetInspection.rustLowering.frame},
          openxrSource:services.openxrRuntime.sourceRecord
        }) : null;
      const resolved={...(deviceProfiles&&{deviceProfiles}),...(nativeLink&&{nativeLink})};
      const targetPlan = await provider.plan({
        ...targetInspection,webCompiler,androidSurface,...resolved,
        request,
        capabilityResolution,linking,
        executionSelection,
        executionResolution,
        toolchains,
        toolchainSources
      });
      const blockers=[
        ...(inspection.bundle||request.profile==="strict-native"?executionResolution.requirements:[]),
        ...(!linking.ready&&capabilityResolution.ok?[{code:"provider-contract-mismatch",target}]:[]),
        ...capabilityResolution.missing.map(capability=>({code:"missing-capability-provider",target,capability}))
      ];
      const targetRecord = Object.freeze({
        id: target,
        provider: services.targetRegistry.list().find((record) => record.id === target),
        analysis: Object.freeze({
          entry,
          ...(inspection.bundle && {document:inspection.bundle.manifest}),
          moduleGraphHash: targetInspection.moduleGraph.contentHash,
          kitIrHash: targetInspection.kitIr.contentHash,
          executionIrHash: targetInspection.executionIr.contentHash,
          calculations:targetInspection.executionIr.calculations,
          classificationHash: targetInspection.classification.contentHash,
          sourceMapHash: targetInspection.sourceMap.contentHash
        }),
        capabilityResolution,linking,
        executionSelection,
        executionResolution,
        ...clone(targetPlan),...resolved,
        ...(blockers.length ? {
          status:"blocked", requirements:[...(targetPlan.requirements??targetPlan.errors??[]),...blockers]
        } : {})
      });
      targets.push(targetRecord);
      targetContexts.set(target, Object.freeze({
        ...targetInspection,webCompiler,androidSurface,...resolved,
        request,
        capabilityResolution,linking,
        executionSelection,
        executionResolution,
        toolchains,
        toolchainSources,
        targetPlan: targetRecord
      }));
    }

    const publicPlan = services.buildPlan.create({
      request,
      projectFingerprint: inspection.projectFingerprint.contentHash,
      registryHash: config.registryHash ?? null,
      kitIrHash: inspection.kitIr.contentHash,
      executionIrHash: inspection.executionIr.contentHash,
      classificationHash: inspection.classification.contentHash,
      sourceMapHash: inspection.sourceMap.contentHash,
      sourceRecords: inspection.sourceRecords,
      sharedStages: ["source", "analysis", "ir", "classification"],
      targets
    });
    plans.set(publicPlan.id, Object.freeze({
      publicPlan,
      request,
      inspection,
      targetContexts
    }));
    await services.buildReceipt.putPlan(publicPlan);
    return publicPlan;
  }

  async function getReceipt(planId) {
    if (inMemoryReceipts.has(planId)) return clone(inMemoryReceipts.get(planId));
    const receipt = await services.buildReceipt.get(planId);
    if (receipt) inMemoryReceipts.set(planId, receipt);
    return clone(receipt);
  }

  async function executeApply(planId, approval, options = {}) {
    if(!plans.has(String(planId))) {
      const stored=await services.buildReceipt.getPlan(planId);
      if(stored) {
        const rebuilt=await plan(stored.request);
        if(rebuilt.id!==planId)throw new Error('Build plan changed after review; review the reconstructed plan.');
      }
    }
    const prepared = plans.get(String(planId));
    if (!prepared) throw new RangeError(`Unknown Build plan: ${planId}. Run plan() in the current process first.`);
    if (!prepared.inspection || !prepared.targetContexts) {
      throw new Error(`Build plan ${planId} was restored for inspection only; recompute it before apply.`);
    }
    services.buildApproval.requireApproval(prepared.publicPlan.id, approval);
    const beforeSource = await services.projectSource.read(prepared.request.project);
    const before = services.sourceFingerprint.fingerprint(beforeSource);
    if (before.contentHash !== prepared.publicPlan.projectFingerprint) {
      throw new Error(`Project changed after Build plan review: expected ${prepared.publicPlan.projectFingerprint}, received ${before.contentHash}.`);
    }
    const existing = await getReceipt(prepared.publicPlan.id);
    if (existing?.status === "succeeded") {
      for(const target of existing.targets)if(!(await services.artifactIntegrity.verify(target.destination,target.artifact)).ok)throw new Error('Previously built artifact failed integrity validation.');
      return Object.freeze({ ...existing, noOp: true });
    }

    const outputRoot = options.out
      ? path.resolve(options.out)
      : path.join(config.artifactRoot, path.basename(prepared.request.project));
    const targetReceipts = [];

    for (const target of prepared.publicPlan.targets) {
      if(options.signal?.aborted) {
        targetReceipts.push({schema:'nexusengine.build-target-receipt/1',planId,target:target.id,status:'cancelled',cached:false});continue;
      }
      const provider = services.targetRegistry.get(target.id);
      const context = prepared.targetContexts.get(target.id);
      const stage = await services.isolatedStage.create(prepared.request.project, prepared.publicPlan.id, target.id);
      const cached = await services.artifactCache.read(stage);
      if (cached?.status === "succeeded" && cached.planId === prepared.publicPlan.id) {
        if(!(await services.artifactIntegrity.verify(cached.destination,cached.artifact)).ok)throw new Error('Cached artifact failed integrity validation.');
        targetReceipts.push(Object.freeze({ ...cached, cached: true }));
        continue;
      }
      if (target.status !== "ready") {
        targetReceipts.push(Object.freeze({
          schema: "nexusengine.build-target-receipt/1",
          planId: prepared.publicPlan.id,
          target: target.id,
          status: "blocked",
          cached: false,
          requirements: clone(target.requirements ?? target.errors ?? [target.executionSelection])
        }));
        continue;
      }
      try {
        const result = await provider.execute({
          ...context,
          plan: prepared.publicPlan,
          stage
          ,signal:options.signal
        });
        if (!result?.ok) throw new Error(result?.error ?? `${target.id} target execution failed.`);
        if (context.bundle) {
          await writeFile(path.join(stage,"nexus-dependencies.json"),stableJson({
            ...context.bundle.manifest,plan:prepared.publicPlan.id,project:context.projectFingerprint.contentHash,
            target:target.id,execution:target.executionResolution,packages:context.sourceRecords,
            application:result.entry,arguments:result.arguments??[],toolchain:result.toolchain
          })+"\n",{flag:"wx"});
        }
        const manifest = await services.artifactManifest.create({
          root: stage,
          target: target.id,
          planId: prepared.publicPlan.id,
          metadata: result
        });
        const integrity = await services.artifactIntegrity.verify(stage, manifest);
        if (!integrity.ok) throw new Error(`${target.id} artifact failed integrity validation.`);
        const validation = await services.targetValidation.validate(provider, {
          ...context,
          plan: prepared.publicPlan,
          stage,
          manifest,
          result
        });
        if (!validation.ok) throw new Error(`${target.id} target validation failed.`);
        const destination = await services.artifactOutput.publish({
          projectRoot: prepared.request.project,
          stage,
          outputRoot,
          target: target.id,
          planId: prepared.publicPlan.id,
          manifest
        });
        const targetReceipt = Object.freeze({
          schema: "nexusengine.build-target-receipt/1",
          planId: prepared.publicPlan.id,
          target: target.id,
          status: "succeeded",
          cached: false,
          ...(target.deviceProfiles?{deviceProfiles:clone(target.deviceProfiles)}:{}),
          executionMode: result.executionMode ?? target.executionSelection.mode,
          providers:target.capabilityResolution,
          executionResolution: result.executionResolution ?? target.executionResolution,
          proof: result.proof ?? null,
          sourceRecords: Object.freeze(clone(result.sourceRecords ?? prepared.inspection.sourceRecords)),
          toolchain: sourceRecord(result.toolchain),
          toolchainCached: result.toolchain?.cached === true,
          artifact: manifest,
          artifactHash: manifest.contentHash,
          destination,
          validation,
          packageValidation: result.packageValidation ?? validation
        });
        await services.artifactCache.write(stage, targetReceipt);
        targetReceipts.push(targetReceipt);
      } catch (error) {
        targetReceipts.push(Object.freeze({
          schema: "nexusengine.build-target-receipt/1",
          planId: prepared.publicPlan.id,
          target: target.id,
          status: options.signal?.aborted ? 'cancelled' : "failed",
          cached: false,
          error: errorRecord(error, `target:${target.id}`)
        }));
      }
    }

    const afterSource = await services.projectSource.read(prepared.request.project);
    const after = services.sourceFingerprint.fingerprint(afterSource);
    const immutability = services.projectImmutability.compare(before, after);
    if (!immutability.ok) {
      throw new Error(`Build mutated the source project: ${immutability.changes.map((change) => change.path).join(", ")}.`);
    }
    const succeeded = targetReceipts.every((receipt) => receipt.status === "succeeded");
    const sources = sourceClosure(prepared.publicPlan.sourceRecords, targetReceipts);
    const receipt = Object.freeze({
      schema: BUILD_RECEIPT_SCHEMA,
      planId: prepared.publicPlan.id,
      status: options.signal?.aborted ? 'cancelled' : succeeded ? "succeeded" : "failed",
      noOp: false,
      project: prepared.request.project,
      projectFingerprint: before.contentHash,
      registryHash: prepared.publicPlan.registryHash,
      sourceRecords: prepared.publicPlan.sourceRecords,
      sourceClosure: sources,
      sourceClosureHash: contentIntegrity(stableJson(sources)),
      artifactHashes: Object.freeze(Object.fromEntries(targetReceipts
        .filter((target) => target.artifactHash)
        .map((target) => [target.target, target.artifactHash])
        .sort(([left], [right]) => left.localeCompare(right)))),
      targets: Object.freeze(targetReceipts),
      immutability,
      sequence: Number(existing?.sequence ?? 0) + 1
    });
    await services.buildReceipt.put(receipt);
    inMemoryReceipts.set(receipt.planId, receipt);
    return receipt;
  }

  async function apply(planId,approval,options={}) {
    services.buildApproval.requireApproval(planId,approval);
    if(activeBuilds.has(planId))return activeBuilds.get(planId).promise;
    const controller=new AbortController();
    const promise=(async()=>{
      await services.buildReceipt.putJob({planId,status:'running'});
      try {
        const receipt=await executeApply(planId,approval,{...options,signal:controller.signal});
        await services.buildReceipt.putJob({planId,status:controller.signal.aborted?'cancelled':receipt.status});
        return receipt;
      } catch(error) {
        await services.buildReceipt.putJob({planId,status:controller.signal.aborted?'cancelled':'failed',error:errorRecord(error,'apply')});throw error;
      } finally { activeBuilds.delete(planId); }
    })();
    activeBuilds.set(planId,{controller,promise});return promise;
  }
  async function getJob(planId) {
    const job=await services.buildReceipt.getJob(planId);
    return job?.status==='running'&&!activeBuilds.has(planId)?{...job,status:'interrupted',canResume:true}:job;
  }
  async function cancel(planId) {
    const active=activeBuilds.get(planId);
    if(!active)return {planId,cancelled:false,job:await getJob(planId)};
    active.controller.abort();return {planId,cancelled:true};
  }

  function snapshot() {
    return Object.freeze({
      schema: BUILD_STATE_SCHEMA,
      plans: Object.freeze([...plans.values()].map((entry) => clone(entry.publicPlan)).sort((left, right) => left.id.localeCompare(right.id))),
      receipts: Object.freeze([...inMemoryReceipts.values()].map(clone).sort((left, right) => left.planId.localeCompare(right.planId)))
    });
  }

  function loadSnapshot(input) {
    if (input?.schema !== BUILD_STATE_SCHEMA) throw new TypeError("Unsupported Build snapshot.");
    plans.clear();
    for (const publicPlan of input.plans ?? []) {
      plans.set(publicPlan.id, Object.freeze({ publicPlan: Object.freeze(clone(publicPlan)), restored: true }));
    }
    inMemoryReceipts.clear();
    for (const receipt of input.receipts ?? []) inMemoryReceipts.set(receipt.planId, Object.freeze(clone(receipt)));
    return snapshot();
  }

  if (initialSnapshot) loadSnapshot(initialSnapshot);

  return Object.freeze({
    listTargets: services.targetRegistry.list,
    inspect,
    plan,
    apply,
    getJob,
    cancel,
    async shutdown() {
      const running=[...activeBuilds.values()];running.forEach(job=>job.controller.abort());
      await Promise.allSettled(running.map(job=>job.promise));
    },
    getReceipt,
    snapshot,
    loadSnapshot,
    reset() {
      plans.clear();
      inMemoryReceipts.clear();
      services.targetRegistry.reset();
      if (initialSnapshot) loadSnapshot(initialSnapshot);
      return snapshot();
    }
  });
}

export default createBuildExecutionService;
