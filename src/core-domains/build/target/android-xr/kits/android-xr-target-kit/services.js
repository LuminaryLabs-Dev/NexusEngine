import {writeMixedFrame} from "../../../../compile/kits/javascript-fallback-kit/services.js";
import { copyFile, mkdir, mkdtemp, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import {createAndroidTargetProvider} from '../../../android/kits/android-target-kit/services.js';
import {nativeBindings} from '../../../android/kits/android-target-kit/native.js';
import { normalizeAndroidApplication, escapeAndroidXml, validateAndroidApk } from "../../../android-package.js";

import { contentIntegrity, stableJson, stableValue } from "../../../../contracts.js";
import { defineBuildTargetProvider, xrBindings } from "../../../kits/target-registry-kit/services.js";
import { executeNativeTarget, nativeTargetPlan } from "../../../native-target-helpers.js";

const OPENXR_SOURCE_ID = "git:openxr-sdk-source@1.1.58";
const ANDROID_API = 29;
const COMPILE_SDK = 35;

function commandToolchain(context, commands) {
  const records = context.toolchains.filter((record) => commands.includes(record.command));
  return Object.freeze({
    id: `toolchain:android-xr:${contentIntegrity(stableJson(records)).slice("sha256:".length, 16)}`,
    platform: process.platform,
    arch: process.arch,
    androidApi: ANDROID_API,
    compileSdk: COMPILE_SDK,
    commands: Object.freeze(records)
  });
}

function cmakeProject(options) {
  return `cmake_minimum_required(VERSION 3.22.1)
project(NexusEngineAndroidXR C CXX)
if(NOT DEFINED OPENXR_SOURCE_ROOT OR NOT DEFINED OPENXR_INCLUDE_ROOT)
  message(FATAL_ERROR "OPENXR source and include roots are required")
endif()
set(BUILD_LOADER ON CACHE BOOL "" FORCE)
set(DYNAMIC_LOADER ON CACHE BOOL "" FORCE)
set(BUILD_API_LAYERS OFF CACHE BOOL "" FORCE)
set(BUILD_TESTS OFF CACHE BOOL "" FORCE)
set(BUILD_CONFORMANCE_TESTS OFF CACHE BOOL "" FORCE)
set(BUILD_SDK_TESTS OFF CACHE BOOL "" FORCE)
add_subdirectory("\${OPENXR_SOURCE_ROOT}" openxr-sdk EXCLUDE_FROM_ALL)
add_library(nexus_openxr_host SHARED nexus_openxr_runtime.c nexus_openxr_input.c nexus_openxr_render.c)
target_compile_features(nexus_openxr_host PRIVATE c_std_11)
target_include_directories(nexus_openxr_host PRIVATE . "\${OPENXR_INCLUDE_ROOT}")
target_link_libraries(nexus_openxr_host PRIVATE openxr_loader android log dl EGL GLESv3 m)
${options.quickJs ? `set(BUILD_SHARED_LIBS OFF CACHE BOOL "" FORCE)
if(NOT QUICKJS_ROOT OR NOT EXISTS "\${QUICKJS_ROOT}/quickjs.h")
  message(FATAL_ERROR "A resolved QuickJS source is required")
endif()
set(QJS_ENABLE_INSTALL OFF CACHE BOOL "" FORCE)
set(QJS_BUILD_EXAMPLES OFF CACHE BOOL "" FORCE)
set(QJS_BUILD_CLI_STATIC OFF CACHE BOOL "" FORCE)
set(QJS_BUILD_LIBC OFF CACHE BOOL "" FORCE)
add_subdirectory("\${QUICKJS_ROOT}" quickjs EXCLUDE_FROM_ALL)
${options.mixed?`target_sources(nexus_openxr_host PRIVATE nexus_mixed.c)
target_compile_definitions(nexus_openxr_host PRIVATE NEXUS_MIXED_FRAME)
target_link_libraries(nexus_openxr_host PRIVATE qjs)`:`add_library(nexus_quickjs_host SHARED nexus_quickjs_host.c)
target_compile_definitions(nexus_quickjs_host PRIVATE NEXUS_QUICKJS_LIBRARY)
target_link_libraries(nexus_quickjs_host PRIVATE qjs log)`}` : ""}
`;
}

function gradleFiles(options) {
  const app = options.app ?? normalizeAndroidApplication();
  const quickJsArgument = options.quickJsRoot ? `, "-DQUICKJS_ROOT=${options.quickJsRoot.replaceAll("\\", "/")}"` : "";
  return Object.freeze({
    "settings.gradle": `pluginManagement { repositories { google(); mavenCentral(); gradlePluginPortal() } }\ndependencyResolutionManagement { repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS); repositories { google(); mavenCentral() } }\nrootProject.name = "NexusEngineAndroidXR"\ninclude ":app"\n`,
    "build.gradle": `plugins { id "com.android.application" version "8.7.3" apply false }\n`,
    "gradle.properties": `org.gradle.daemon=false\norg.gradle.caching=false\nandroid.useAndroidX=false\n`,
    "app/build.gradle": `plugins { id "com.android.application" }\n\nandroid {\n  namespace "dev.luminarylabs.nexusengine"\n  compileSdk ${app.compileSdk}\n  ndkVersion "${options.ndkVersion}"\n  defaultConfig {\n    applicationId "${app.applicationId}"\n    minSdk ${app.minSdk}\n    targetSdk ${app.targetSdk}\n    versionCode ${app.versionCode}\n    versionName "${app.versionName}"\n    ndk { abiFilters "arm64-v8a" }\n    externalNativeBuild { cmake { arguments "-DOPENXR_SOURCE_ROOT=${options.openxrRoot.replaceAll("\\", "/")}", "-DOPENXR_INCLUDE_ROOT=${options.includeRoot.replaceAll("\\", "/")}"${quickJsArgument} } }\n  }\n  externalNativeBuild { cmake { path "src/main/cpp/CMakeLists.txt"; version "3.22.1" } }\n  sourceSets { main { jniLibs.srcDirs = ["src/main/jniLibs"] } }\n}\n`
  });
}

function androidManifest(app) {
  return `<manifest xmlns:android="http://schemas.android.com/apk/res/android">
  <uses-permission android:name="android.permission.SCENE_UNDERSTANDING_COARSE" />
  <uses-permission android:name="com.oculus.permission.USE_SCENE" />
  <uses-permission android:name="android.permission.HAND_TRACKING" />
  <uses-feature android:name="android.hardware.vr.headtracking" android:required="true" />
  <uses-permission android:name="org.khronos.openxr.permission.OPENXR" />
  <uses-permission android:name="org.khronos.openxr.permission.OPENXR_SYSTEM" />
  <queries><provider android:authorities="org.khronos.openxr.runtime_broker;org.khronos.openxr.system_runtime_broker" /></queries>
  <application android:label="${escapeAndroidXml(app.label)}" android:theme="@android:style/Theme.Black.NoTitleBar.Fullscreen" android:hasCode="true">
    ${app.supportedDevices?.length ? `<meta-data android:name="com.oculus.supportedDevices" android:value="${escapeAndroidXml(app.supportedDevices.join("|"))}" />` : ""}
    <activity android:name="dev.luminarylabs.nexusengine.MainActivity" android:exported="true" android:screenOrientation="landscape" android:configChanges="keyboardHidden|orientation|screenSize">
      <intent-filter>
        <action android:name="android.intent.action.MAIN" />
        <category android:name="org.khronos.openxr.intent.category.IMMERSIVE_HMD" />
        <category android:name="android.intent.category.LAUNCHER" />
      </intent-filter>
    </activity>
  </application>
</manifest>
`;
}

function mainActivity(mode) {
  const runtimeLibrary = mode === "javascript" ? "nexus_quickjs_host" : "nexus_generated_runtime";
  const fallbackDeclaration = mode === "javascript" ? "  private static native int nativeValidateQuickJs();\n" : "";
  const fallbackValidation = mode === "javascript" ? " && nativeValidateQuickJs() == 1" : "";
  return `package dev.luminarylabs.nexusengine;

import android.app.Activity;
import android.os.Bundle;
import android.util.Log;

public final class MainActivity extends Activity {
  static {
    System.loadLibrary("${runtimeLibrary}");
    System.loadLibrary("nexus_openxr_host");
  }
  private static native int nativeValidatePackage();
  private native int nativeRun(boolean ar);
  private native void nativeStop();
  private native void nativePrepare();
  private final java.util.concurrent.ExecutorService worker=java.util.concurrent.Executors.newSingleThreadExecutor();
  private volatile int revision;
  private boolean asked;
  private boolean awaiting;
  @Override public void onRequestPermissionsResult(int id,String[] names,int[] grants){
    super.onRequestPermissionsResult(id,names,grants);
    if(id==8){
      awaiting=false;
      for(int i=0;i<grants.length;i++)if(grants[i]!=0)Log.w("NexusEngine","Unavailable optional feature "+names[i]);
      if(hasWindowFocus())startSession();
    }
  }
  @Override protected void onResume() {
    super.onResume();
    if(getIntent().getBooleanExtra("validatePackage",false))return;
    if(awaiting)return;
    if(!asked && android.os.Build.VERSION.SDK_INT>=23 && getIntent().getBooleanExtra("ar",false)){
      asked=true;
      java.util.ArrayList<String> names=new java.util.ArrayList<>();
      for(String name:new String[]{"android.permission.SCENE_UNDERSTANDING_COARSE","com.oculus.permission.USE_SCENE","android.permission.HAND_TRACKING"}){
        try{
          getPackageManager().getPermissionInfo(name,0);
          if(checkSelfPermission(name)!=0)names.add(name);
        }catch(android.content.pm.PackageManager.NameNotFoundException ignored){}
      }
      if(!names.isEmpty()){awaiting=true;requestPermissions(names.toArray(new String[0]),8);return;}
    }
    startSession();
  }
  private boolean running;
  private void startSession(){
    if(running||isFinishing())return;
    running=true;
    final int ticket=++revision;
    final boolean ar=getIntent().getBooleanExtra("ar",false);
    worker.execute(()->{
      nativePrepare();
      if(ticket!=revision)return;
      int result=nativeRun(ar);
      if(result<0)Log.e("NexusEngine","OpenXR session failed: "+result);
    });
  }
  @Override protected void onPause() { running=false;revision++;nativeStop();super.onPause(); }
  @Override protected void onDestroy() { worker.shutdown();super.onDestroy(); }
${fallbackDeclaration}  @Override protected void onCreate(Bundle state) {
    super.onCreate(state);
    boolean valid = nativeValidatePackage() == 1${fallbackValidation};
    Log.i("NexusEngine", valid ? "package-proven" : "package-invalid");
    if (!valid) throw new IllegalStateException("NexusEngine native package validation failed");
  }
}
`;
}

async function androidLinker(ndkRoot) {
  const prebuiltRoot = path.join(ndkRoot, "toolchains", "llvm", "prebuilt");
  const entries = (await readdir(prebuiltRoot, { withFileTypes: true })).filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort();
  if (entries.length !== 1) throw new Error(`Expected one Android NDK prebuilt toolchain, received ${entries.length}.`);
  return path.join(prebuiltRoot, entries[0], "bin", `aarch64-linux-android${ANDROID_API}-clang`);
}

async function createAndroidPackage(context, config) {
  const approved = context.targetPlan?.androidToolchain;
  if (!approved || approved.status !== "ready") return { ok:false, error:"Approved Android toolchain is required." };
  const current = config.toolchainDiscovery?.inspectAndroid({
    sdkRoot:approved.sdkRoot,ndkRoot:approved.ndkRoot,ndkVersion:approved.ndkVersion,restrictRoots:true
  });
  if (!current || current.id !== approved.id) return {ok:false,error:"Android toolchain identity changed after plan approval."};
  const { sdkRoot, ndkRoot, ndkVersion } = current;
  const processExecution = config.processExecution;
  const sourceRecord = config.toolchainSource.get(OPENXR_SOURCE_ID);
  const openxr = await config.toolchainProvision.materialize(sourceRecord, {
    allowNetwork: true,
    acceptedLicenses: ["Apache-2.0"],
    destination: path.join(config.stateRoot, "toolchains", "openxr", sourceRecord.exactVersion)
  });
  if (!["cached", "provisioned"].includes(openxr.status)) return { ok: false, error: `OpenXR source provisioning stopped: ${openxr.status}.` };
  const workRoot = path.join(config.stateRoot, "native-work");
  await mkdir(workRoot, { recursive: true });
  const work = await mkdtemp(path.join(workRoot, `${context.plan.id.slice("sha256:".length, 16)}-android-xr-`));
  const includeRoot = path.join(work, "openxr-include");
  const appRoot = path.join(work, "android");
  const cppRoot = path.join(appRoot, "app", "src", "main", "cpp");
  await config.openxrRuntime.prepareHeaders(openxr.path, includeRoot);
  await config.openxrRuntime.writeNative(cppRoot,context.bundle);
  await config.openxrInput.writeNative(cppRoot);
  await config.openxrRender.writeNative(cppRoot,context.projectSource,false,context.bundle ? null : context.rustLowering.frame);

  const mixed=context.executionSelection.mode==="hybrid"?await writeMixedFrame(config,context,cppRoot):null;
  const sourceRecords = [sourceRecord,...(mixed?[mixed.source]:[])];
  let quickJsRoot = mixed?.path??null;
  if (context.executionSelection.mode === "native" || mixed) {
    const generated = await config.rustLowering.write(work,mixed?.lowering??context.rustLowering,context.bundle);
    const linker = await androidLinker(ndkRoot);
    const rust = await processExecution.run("cargo", [
      "build",
      "--manifest-path", path.join(generated, "Cargo.toml"),
      "--target", "aarch64-linux-android",
      "--release",
      "--locked"
    ], {
      cwd: generated,
      env: { CARGO_TARGET_AARCH64_LINUX_ANDROID_LINKER: linker }
    });
    if (!rust.ok) return { ok: false, error: rust.stderr || rust.error };
    const jniRoot = path.join(appRoot, "app", "src", "main", "jniLibs", "arm64-v8a");
    await mkdir(jniRoot, { recursive: true });
    await copyFile(path.join(generated, "target", "aarch64-linux-android", "release", "libnexus_generated_runtime.so"), path.join(jniRoot, "libnexus_generated_runtime.so"));
  } else if (context.executionSelection.mode === "javascript") {
    const quickJsSource = config.toolchainSource.get("git:quickjs-ng@v0.15.0");
    const quickJs = await config.javascriptFallback.materialize({
      allowNetwork: true,
      destination: path.join(config.stateRoot, "toolchains", "quickjs-ng", quickJsSource.exactVersion)
    });
    if (!["cached", "provisioned"].includes(quickJs.status)) return { ok: false, error: `QuickJS source provisioning stopped: ${quickJs.status}.` };
    sourceRecords.push(quickJsSource);
    quickJsRoot = quickJs.path;
    const fallback = await config.javascriptFallback.writeHost(work, { program: "" });
    await copyFile(path.join(fallback.root, "nexus_quickjs_host.c"), path.join(cppRoot, "nexus_quickjs_host.c"));
  }

  await writeFile(path.join(cppRoot, "CMakeLists.txt"), cmakeProject({ quickJs: context.executionSelection.mode === "javascript"||mixed, mixed }));
  const gradle = gradleFiles({ openxrRoot: openxr.path, includeRoot, quickJsRoot, ndkVersion, app: context.targetPlan.androidApp });
  for (const [relative, contents] of Object.entries(gradle)) {
    const destination = path.join(appRoot, relative);
    await mkdir(path.dirname(destination), { recursive: true });
    await writeFile(destination, contents);
  }
  const javaRoot = path.join(appRoot, "app", "src", "main", "java", "dev", "luminarylabs", "nexusengine");
  await mkdir(javaRoot, { recursive: true });
  await writeFile(path.join(appRoot, "app", "src", "main", "AndroidManifest.xml"), androidManifest(context.targetPlan.androidApp));
  await writeFile(path.join(javaRoot, "MainActivity.java"), mainActivity(context.executionSelection.mode));
  const built = await processExecution.run(process.platform === "win32" ? "gradle.bat" : "gradle", ["--no-daemon", "--stacktrace", "assembleDebug"], {
    cwd: appRoot,
    env: { ANDROID_HOME: sdkRoot, ANDROID_SDK_ROOT: sdkRoot, ANDROID_NDK_HOME: ndkRoot }
  });
  if (!built.ok) return { ok: false, error: built.stderr || built.error };
  const apk = path.join(appRoot, "app", "build", "outputs", "apk", "debug", "app-debug.apk");
  const packageRoot = path.join(context.stage, "package");
  await mkdir(packageRoot, { recursive: true });
  const packagedApk = path.join(packageRoot, "NexusEngine-Android-XR-debug.apk");
  await copyFile(apk, packagedApk);
  const required = [
    "AndroidManifest.xml",
    "classes.dex",
    "lib/arm64-v8a/libnexus_openxr_host.so",
    "lib/arm64-v8a/libopenxr_loader.so",
    context.executionSelection.mode === "javascript"
      ? "lib/arm64-v8a/libnexus_quickjs_host.so"
      : "lib/arm64-v8a/libnexus_generated_runtime.so"
  ];
  const verified = await validateAndroidApk({
    processExecution, apk: packagedApk, stage: appRoot, toolchain: current, requiredEntries: required
  });
  if (!verified.ok) return { ok: false, error: verified.error, missingEntries: verified.missingEntries };
  const toolchain = Object.freeze({...commandToolchain(context, ["cargo","cmake","gradle","java","rustc"]),android:current.id});
  const packageValidation = Object.freeze({
    schema: "nexusengine.android-xr-package-validation/1",
    ...verified,
    apk: "package/NexusEngine-Android-XR-debug.apk"
  });
  await writeFile(path.join(context.stage, "nexusengine-android-xr-package.json"), `${JSON.stringify(stableValue({
    schema: "nexusengine.android-xr-package/1",
    planId: context.plan.id,
    registryHash: context.plan.registryHash,
    executionMode: context.executionSelection.mode,
    sourceRecords,
    toolchain,
    packageValidation
  }), null, 2)}\n`);
  return { ok: true, proof: "package-proven", executionMode: context.executionSelection.mode, sourceRecords, toolchain, packageValidation };
}

export function createAndroidXrTargetProvider(config = {}) {
  const canvas=createAndroidTargetProvider({...config,xrSurface:true});
  const packageBuilder = config.packageBuilder ?? ((context) => createAndroidPackage(context, config));
  return defineBuildTargetProvider({
    id: "android-xr",
    label: "Android XR",
    environments: ["android-arm64", "node-build", "openxr"],
    bindings: xrBindings("OpenGL ES"),
    bindingsForProfile:(_profile,options)=>options?.androidSurface?nativeBindings:xrBindings("OpenGL ES"),
    capabilities: ["apk", "no-runtime-validation", "openxr-loader", "openxr-stereo"],
    sourceRecords: config.sourceRecords ?? [],
    plan(context) {
      if(context.androidSurface)return canvas.plan(context);
      const baseline = nativeTargetPlan(context, {
        id: "android-xr",
        commands: ["cargo", "cmake", "rustc"],
        packageBuilder
      });
      const androidToolchain = config.toolchainDiscovery?.inspectAndroid() ?? {
        status:"blocked",requirements:[{code:"android-toolchain-service-unavailable"}]
      };
      const packaging=context.deviceProfiles?.packaging;
      const androidApp = normalizeAndroidApplication({...config.androidApp,
        ...(packaging?.supportedDevices ? {supportedDevices:packaging.supportedDevices} : {})});
      const requirements = [...baseline.requirements,...androidToolchain.requirements];
      if (packaging && ((packaging.format && packaging.format!=="apk") || androidApp.minSdk<packaging.minSdk))
        requirements.push({code:"device-packaging-incompatible",packaging});
      const plan=Object.freeze({...baseline,androidToolchain,androidApp,requirements:Object.freeze(requirements),
        status:requirements.length?"blocked":"ready"});
      if (typeof config.planExtension !== "function") return plan;
      return Promise.resolve(config.planExtension(context,structuredClone(plan))).then(extra=>{
        if (!extra || typeof extra!=="object" || Array.isArray(extra) ||
          (extra.requirements!==undefined && !Array.isArray(extra.requirements)))
          throw new TypeError("Invalid Android application plan extension");
        const combined=[...requirements];
        for (const item of extra.requirements??[])
          if (!combined.some(existing=>JSON.stringify(existing)===JSON.stringify(item))) combined.push(item);
        return Object.freeze({...extra,...plan,requirements:Object.freeze(combined),
          status:combined.length || extra.status==="blocked" ? "blocked":"ready"});
      });
    },
    execute(context) {
      if(context.targetPlan.xrSurface)return canvas.execute(context);
      return executeNativeTarget(context, packageBuilder);
    },
    validate(context) {
      return Promise.resolve(Object.freeze({
        ok: context.result?.packageValidation?.status === "package-proven",
        status: context.result?.packageValidation?.status ?? "missing-package-proof",
        hardware: false
      }));
    }
  });
}

export default createAndroidXrTargetProvider;
