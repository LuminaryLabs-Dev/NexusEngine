# NexusEngine shared Android toolchain (Build Domain)

Scope: build-time only. Android SDK and NDK discovery/provisioning now serves Android XR and is designed for reuse by a future ordinary Android target; no runtime Domain imports it.

## Inspect

```sh
nexusengine toolchain inspect android --json
```

The output includes the selected complete SDK root (not merely the first directory found), NDK revision, required package presence, required host commands, toolchain identity and explicit blockers. It prefers complete existing installations over empty managed directories, then looks in `$NEXUSENGINE_HOME/toolchains/android/sdk` and standard user SDK locations. Missing tools do not masquerade as ready.

The initial compatibility baseline matches Android XR's current settings: Android API 29, compile SDK 35, Build Tools 35.0.0, AGP 8.7.3 and arm64-v8a. Android NDK must have an exact revision, selected from an installed toolchain or supplied explicitly for provisioning.

## Provision missing SDK packages

```sh
nexusengine toolchain provision android \
  --ndk-version <exact-installed-or-approved-version> \
  --allow-network \
  --accept-license android-sdk-license
```

Provisioning is not silent: it requires explicit network and license approval, an existing verified `sdkmanager` command-line-tools installation, and writes only within the managed Nexus state root. `sdkmanager` may still need licenses accepted interactively through its own official workflow; the Build Domain does not fabricate acceptance. Packages are pinned to `platforms;android-35`, `build-tools;35.0.0`, `ndk;<exact-version>` and `cmake;3.22.1`. An installation receipt is written only after the expected files and NDK revision are re-inspected. A complete installation with a matching receipt returns `cached` without network access. Failed or incomplete installs are reported rather than deleted or claimed ready.

**Current limitation:** Official command-line tools bootstrap, independent archive SHA-256 verification, full JDK/Gradle provisioning, clean-host APK compilation, release signing, and end-device execution are separate acceptance gates. This pass does not implement them or claim a produced Android package.

## Android XR

The existing `android-xr` target consumes the same discovered toolchain identity at planning and execution. It no longer assumes `ANDROID_SDK_ROOT` and `ANDROID_NDK_HOME` must be populated if a complete managed installation is discovered. If tools change between plan approval and execution, packaging fails rather than silently substituting another SDK/NDK.

`nexusengine build ... --target android-xr` still requires compatible portable native sources, the actual Android SDK/NDK/JDK/Gradle/CMake/Ninja/Rust compiler, exact source dependencies, and independent package/device validation. A browser-based WebXR game is not automatically a native OpenXR application.

## Remaining full-plan work

The ordinary `android` Build target is **not yet implemented**. It must be registered as a proper manifest-owned target Kit and subdomain, compiled with the same toolchain service and shared package/signing contract, and validated with standard and OpenXR APK fixtures before claiming the whole unified Android plan complete. New Kit registration requires regenerating and validating the canonical Core catalog and public exports. This file records the work boundary; it does not change GitHub Actions.

## Shared package validation

`src/core-domains/build/target/android-package.js` supplies validated application metadata, XML escaping, and common APK verification (required archive entries, zipalign, and apksigner). Unlike checking for the legacy `META-INF/CERT.RSA` entry, this verifies modern APK signing schemes. It is exercised with isolated mocked package-tool tests; a real signed APK still requires the toolchain and hardware validation.
