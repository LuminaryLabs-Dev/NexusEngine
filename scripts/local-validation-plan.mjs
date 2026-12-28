// Local, read-only qualification orchestration. Individual existing checks remain authoritative.
const node = (id, ...args) => ({ id, tool: 'node', args });
const npm = (id, script) => ({ id, tool: 'npm', args: ['run', script] });
const test = (name, path) => node(name, path);
const gate = (id, gates) => ({...node(id,"scripts/check-release-inventory.mjs","--gates",gates),evidence:true});
const cd = 'tests/core-domains/';
const ck = 'tests/core-kits/';
const objectShape = ['object-shape-domain','capture-shape-visual','object-shape-skinned-qualification']
  .map(name=>test(name, cd+'core-'+name+'-smoke.mjs'));
const camel = 'src/core-domains/camel/tests';
export const suites = Object.freeze({
  'object-shape': objectShape,
  core: [
    node('pdf-proof-tools','scripts/validate-local-semantics.mjs','preflight'),
    npm('qualification-review','qualify:self-test'),
    npm('core-catalog', 'core:check'), npm('manifest-execution', 'core:contracts'),
    npm('ownership-generate', 'ownership:generate'), npm('ownership-check', 'ownership:check'),
    npm('protokits', 'protokits:check'), npm('migrations', 'migrations:check'),
    npm('release-manifest', 'release:manifest'), npm('release-manifest-check', 'release:manifest:check'),
    { id: 'generated-drift', tool: 'git', args: ['diff', '--exit-code', 'HEAD', '--'] },
    { id: 'full-smoke', tool: 'npm', args: ['test'] },
    npm('historical-release-regression', 'test:release'), npm('boundaries', 'boundaries:check'),
    npm('documentation', 'docs:check'), npm('guide-examples', 'guide:examples'),
    { id: 'package-dry-run', tool: 'npm', args: ['pack', '--dry-run', '--json'] },
    node('responsibility-inventory', 'scripts/check-release-inventory.mjs'),
    node('camel-node', camel+'/run-node-bridge.mjs'),
    ...['webkit','firefox'].map(browser=>({...node('camel-'+browser,camel+'/run-browser.mjs'),browser})),
    node('local-validation-self-test', '--test', 'tests/local-validation-runner.mjs'),
  ],
  physics: [
    ...['integration-actor','integration-motion','integration-object','integration-spatial','integration-output','integration-terrain','integration-world','integration-tick','integration-public','execution-workers','determinism','recovery','articulation','provider-integration','diagnostics','qualification-public'].map(n=>test('physics-'+n,cd+'core-physics-'+n+'.mjs')),
    ...['canonical-domain-contract-smoke','domain-smoke','body-smoke','shape-smoke','collider-smoke','detection-smoke','constraints-descriptors','constraints-registry','constraints-integration','constraints-public','linear-solver','coupled-joint','mixed-solver','mixed-step-integration','solver-tick','provider-runtime','streaming-smoke'].map(n => test('physics-'+n, cd+'core-physics-'+n+'.mjs')),
    test('physics-foundations', cd+'core-physics-foundations-integration.mjs'),
    test('five-package-public-surface', cd+'core-0.0.5-five-goal-public-surface-smoke.mjs'),
    npm('physics-streaming-transactions', 'test:physics:streaming'),
    node('portable-five-package-boundary', 'scripts/validate-local-semantics.mjs', 'portable'),
  ],
  render: [
    test("render-flight", cd+"core-render-flight.mjs"),
    test('render-surface', cd+'core-render-surface-smoke.mjs'),
    test('render-layer-contract', ck+'core-graphics-render-layer-graph-contract.mjs'),
    test('render-layer-smoke', ck+'core-graphics-render-layer-graph-smoke.mjs'),
    node('shared-gpu-semantics', 'scripts/validate-local-semantics.mjs', 'gpu'),
    ...['visual-contribution','gpu-host','gpu-shared-resource','compute-domain'].map(n=>test(n, cd+'core-'+n+'-smoke.mjs')),
    {...node('gpu-unified-frame','scripts/validate-external-kits.mjs'), externalKits:true},
    npm('graphics-source-check', 'graphics:check'), npm('graphics-runtime', 'test:graphics'), npm('graphics-browser', 'test:graphics:browser'),
  ],
  integration: [
    node('compute-semantics', 'scripts/validate-local-semantics.mjs', 'compute'),
    test('compute-model', ck+'core-mlnn-kit-smoke.mjs'), test('domain-kits', 'tests/core-domain-kits-smoke.mjs'),
    test('agent-composition', ck+'core-agent-loop-composition-smoke.mjs'),
    node('authoring-harnesses', '--test', ...['harness-contracts','harness-safety','creative-harnesses','creative-install'].map(n=>cd+'core-authoring-'+n+'.mjs'), ck+'core-authoring-creative-loops.mjs'),
    npm('authoring-generated', 'authoring:check'), npm('authoring-consolidation', 'test:authoring:consolidation'),
    ...objectShape,
  ],
  build: [npm('quickjs-build', 'test:build:quickjs'), npm('openxr-source-build', 'test:build:openxr'), npm('host-native-build', 'test:build:host-native')],
  'android-xr': [{...npm('android-xr-native-package', 'test:build:android-xr'), nativeTarget:'android-xr', platforms: ['linux','darwin','win32']}],
  pcvr: [{...npm('pcvr-native-package','test:build:pcvr'), nativeTarget:'pcvr', platforms:['win32']}],
  performance: [npm('scene-benchmark','benchmark:scene'), npm('graphics-benchmark','benchmark:graphics'), gate('performance-acceptance','representative-performance')],
  providers: [{...node('external-physics-runtime','scripts/validate-external-kits.mjs'), externalKits:true, providerSuite:'physics'}, test('physics-provider-contract', ck+'core-physics-provider-smoke.mjs'), gate('provider-acceptance','actual-physics-providers,actual-render-providers')],
  consumer: [node('clean-package-consumer','scripts/validate-clean-consumer.mjs'), gate('open-above-acceptance','the-open-above')],
  security: [node('sanitizer-regression','tests/publish-history-sanitizer.mjs'), { id: 'publish-safety', tool:'node', args:['scripts/sanitize-publish-history.mjs','--mode','scan'], security:true }],
  inventory: [node('inventory-graph','scripts/check-release-inventory.mjs')],
  'release-gates': [{...node('all-required-actions','scripts/check-release-inventory.mjs','--require-complete'),evidence:true}, gate('native-and-cross-host-proof','native-and-cross-host,local-checks,particle-parity')]
});
export const groups = Object.freeze({
  ...Object.fromEntries(Object.keys(suites).map(k=>[k,[k]])),
  default: ['core','physics','render','integration','inventory','security'],
  'workflow-parity': ['core','physics','render','integration','inventory','security'],
  // Native packages are built on their own hosts and verified together at release.
  release: ['core','physics','render','integration','inventory','security','build','performance','providers','consumer','release-gates']
});
export function selectSteps(group, groupMap=groups, suiteMap=suites) {
  if (!Object.hasOwn(groupMap,group)) throw new Error(`Unknown validation group: ${group}`);
  const ids = new Set();
  return groupMap[group].flatMap(suite=>{
    if (!Object.hasOwn(suiteMap,suite)) throw new Error(`Unknown suite ${suite}`);
    return suiteMap[suite].filter(step=>{ if(ids.has(step.id)) return false; ids.add(step.id); return true; }).map(step=>({...step,suite}));
  });
}

// Use the same setup and command order for execution and evidence review.
export function installedSteps(steps) {
  const setup = (id,...args) => ({id,suite:'setup',tool:'npm',args});
  const ci = ['ci','--ignore-scripts','--no-audit','--no-fund'];
  const browsers = ['exec','--offline','--','playwright','install'];
  const plan = [setup('locked-install',...ci)];
  if (steps.some(step=>step.suite==='core' || step.suite==='render')) {
    plan.push(setup('pinned-browser-install',...browsers,'chromium'));
  }
  if (steps.some(step=>step.browser)) {
    // Camel has its own lockfile under src. Keep its installed packages out of source scans.
    plan.push({...setup('camel-install','--prefix',camel,...ci),isolated:true},
      {...setup('camel-browsers','--prefix',camel,...browsers,'webkit','firefox'),isolated:true});
  }
  return [...plan,...steps.map(step=>step.browser ? {...step,isolated:true} : step)];
}
