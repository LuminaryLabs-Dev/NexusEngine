# NexusEngine shared Android toolchain (Build Domain)

## Phone and tablet builds

```sh
nexusengine build ./project --target android
nexusengine toolchain inspect android-app --json
nexusengine build ./project --target android --quality low --install
```

Point Build at the application directory. A locked npm project with an index.html
and a build script runs npm ci with install scripts disabled and then the explicit
build script in an isolated copy. Its dist directory becomes the application.
The approved script runs with the user's host permissions. Build only trusted
projects. A self-contained static directory can supply index.html directly.
A configured Nexus document uses the existing web linker. Keep custom kit
registration in the application's own entry point.

The default Android player targets ARM64 on API 29 and newer. Build rewrites
supported ambient references after bundling. Lexical variables and application
logic stay in the modules. The NDK links QuickJS-NG, OpenGL ES 3 and AAudio.
Compute owns worker queues. Presentation converts supported templates and CSS
into local drawing commands. Interaction delivers touch and Runtime stores
application data in private preferences. The activity has no internet permission.
The generated module mapping and library identity are in the package receipt.

Use `--profile compatible` for the existing WebView target including browser
WebAssembly. Strict native rejects JavaScript. The native player supports a
subset of the platform APIs. It cannot run arbitrary DOM, CSS, remote services,
or general Wasm programs. An unbound Wasm asset stops packaging. The graphics
kit uses GLES for the native surface. For NexusGL ABI 2 the compiler links the
kit’s C++ renderer in place of the browser software distribution. Unsupported dynamic calls can still fail at runtime.
Use `--quality low`, `--quality high` or the default auto.

### Native execution and Quest

Build recognizes straight-line arithmetic, bounded procedural Uint8Array
generators and counted Float32Array transforms. Compute executes eligible
loops as native kernels. A transform stages the affected range and commits
only after every access succeeds. Unsupported calls, dynamic values and
out-of-range accesses keep the original JavaScript behavior.
Closed numeric constants are folded at build time. The pinned QuickJS provider
precompiles local modules on supported 64-bit hosts with a C compiler. Source
remains available for fallback. Only the signed compiler output is loaded as
bytecode. The receipt lists compiled modules, kernels and the subset operating on buffers.

Render batches ordered draws, respects partial buffer ranges and scales the
scene independently of the HUD. Auto quality adjusts the backing resolution.
Compute transfers explicitly listed worker buffers separately from message
metadata. Native logs separate initial load, evaluation and pending work.

For a conventional canvas use `nexusengine build ./project --target android-xr`.
The native player submits a shared game view and transparent HUD to OpenXR on
a tracked screen. The right stick moves the cursor and trigger selects. The
left stick sends movement keys. A, B, X and Y map to Space, Escape, E and Enter.
Explicit XR entries and XR documents retain their stereo projection renderer.
Measure submitted game frames on hardware separately from compositor refresh.
This is a separate application ID by default. Initial setup needs the approved
OpenXR source download and Python 3 to generate Khronos headers.

The portable CLI contains Node 24.14.0 and npm. Create it with
`node scripts/package-android-cli.mjs <node-archive.tar.gz> <new-directory>`
on a supported host with cached npm dependencies. Move the complete directory
together and invoke its `nexusengine` launcher. Build can also reuse an installed
Node CLI. The native profile uses NDK 28.2.13676358, CMake 3.22.1 with Ninja,
and a Rust toolchain with the aarch64-linux-android target. Managed Rust uses
1.89.0. A compatible phone build does not require these tools.

The phone profile requires Java 17–25, Gradle 9.3.1 or later
in the 9.x series, Android platform 35 and Build Tools 36.0.0. The generated
project uses Android Gradle Plugin 9.1.1. The native Android XR profile below
retains its own NDK requirements.

Interactive builds ask before downloading tools or dependencies and prompt for missing licenses. Use `--allow-network` to allow npm and Gradle dependency downloads. For a new host,
run `nexusengine toolchain provision android-app --allow-network` and review
the missing license identifiers. Supply `--accept-license` once per approved
identifier. The build command accepts the same options and can run setup before
planning. Managed downloads cover Node 24, Temurin 21, Gradle and Android
command-line tools on macOS arm64, macOS x64 and Linux x64. Pinned SHA-256
archives are cached under the Build state root. Android SDK packages use
sdkmanager. A valid SDK license is required. Private dependencies still need
authorized access or a populated package cache.

The interactive CLI confirms the exact build plan. For automation, provision
first, run plan and supply the same options and `--approve-plan` hash to build.
Read the target destination and packageValidation.apk in the receipt. The APK
uses the local debug signing identity. Keep that identity for updates and saves.
Use `--device SERIAL` to select among multiple authorized devices. Deployment
uses adb install -r, starts the activity and collects process and console
diagnostics. Check cold launch offline, steering, sound after a gesture,
pause and resume, save and reload, and sustained frame pacing on the device.
Packaging and launch alone do not establish gameplay or release signing.

## Native Android XR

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

The native XR profile uses the installed host compilers. Release signing and headset execution have separate acceptance gates.

## Android XR

The existing `android-xr` target consumes the same discovered toolchain identity at planning and execution. It no longer assumes `ANDROID_SDK_ROOT` and `ANDROID_NDK_HOME` must be populated if a complete managed installation is discovered. If tools change between plan approval and execution, packaging fails rather than silently substituting another SDK/NDK.

The stereo projection path requires compatible portable native sources,
the Android toolchain, Rust and pinned dependencies. A conventional canvas
uses the tracked screen described above. Verify headset presentation,
controls and frame pacing independently for each build.

## Shared package validation

`src/core-domains/build/target/android-package.js` supplies validated application metadata, XML escaping, and common APK verification (required archive entries, zipalign, and apksigner). Both targets use the same signature, alignment and archive checks.
