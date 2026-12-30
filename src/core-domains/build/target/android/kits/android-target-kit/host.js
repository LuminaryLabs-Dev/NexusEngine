import {escapeAndroidXml} from '../../../android-package.js';

// Only packaged assets are served. Keeping a stable HTTPS origin preserves Web Storage,
// Web Workers and Wasm across restarts without file access, network permission or a JS bridge.
const activity = String.raw`package dev.nexusengine.player;

import android.app.*;
import android.content.*;
import android.graphics.Color;
import android.net.Uri;
import android.os.*;
import android.util.Log;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import java.io.*;
import java.net.URLConnection;
import java.util.*;

public final class MainActivity extends Activity {
  private static final String HOST = "appassets.androidplatform.net";
  private static final String ORIGIN = "https://" + HOST + "/";
  private static final String TAG = "NexusPlayer";
  private WebView view;
  private boolean suspended;
  private int recoveries;
  private String quality = "__QUALITY__";

  private static boolean local(Uri uri) {
    return "https".equals(uri.getScheme()) && HOST.equals(uri.getAuthority());
  }

  private static String mime(String path) {
    if (path.endsWith(".js") || path.endsWith(".mjs")) return "text/javascript";
    if (path.endsWith(".wasm")) return "application/wasm";
    if (path.endsWith(".json") || path.endsWith(".nexus")) return "application/json";
    if (path.endsWith(".css")) return "text/css";
    if (path.endsWith(".svg")) return "image/svg+xml";
    if (path.endsWith(".woff2")) return "font/woff2";
    if (path.endsWith(".webp")) return "image/webp";
    if (path.endsWith(".html")) return "text/html";
    String type = URLConnection.guessContentTypeFromName(path);
    return type == null ? "application/octet-stream" : type;
  }

  private static WebResourceResponse reject() {
    return new WebResourceResponse("text/plain","utf-8",404,"Not Found",
      Collections.emptyMap(),new ByteArrayInputStream(new byte[0]));
  }

  private final WebViewClient assets = new WebViewClient() {
    @Override public boolean shouldOverrideUrlLoading(WebView w, WebResourceRequest r) {
      return !local(r.getUrl());
    }
    @Override public WebResourceResponse shouldInterceptRequest(WebView w, WebResourceRequest r) {
      Uri uri = r.getUrl();
      if (!local(uri) || !"GET".equals(r.getMethod())) return reject();
      String path = uri.getPath();
      if (path == null || !path.startsWith("/") || path.contains("\\") || path.contains("//")
          || Arrays.asList(path.split("/")).contains("..")) return reject();
      if (path.endsWith("/")) path += "index.html";
      try {
        String type = mime(path);
        InputStream stream = getAssets().open("site" + path);
        Map<String,String> headers = new HashMap<>();
        headers.put("X-Content-Type-Options","nosniff");
        headers.put("Content-Security-Policy","default-src 'self' data: blob:; script-src 'self' blob: 'unsafe-inline' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'self'; frame-src 'none'");
        return new WebResourceResponse(type,type.startsWith("text/")?"utf-8":null,200,"OK",headers,stream);
      } catch (IOException ex) {
        Log.w(TAG,"Missing packaged asset: "+path);
        return reject();
      }
    }
    @Override public void onPageFinished(WebView w, String url) {
      if (local(Uri.parse(url))) Log.i(TAG,"Document loaded");
    }
    @Override public boolean onRenderProcessGone(WebView w,RenderProcessGoneDetail detail) {
      Log.e(TAG,"Renderer exited; crashed="+detail.didCrash());
      release(w);
      if (++recoveries <= 1) {
        quality = "low";
        startPlayer();
      } else error("Graphics stopped. Tap to retry.");
      return true;
    }
    @Override public void onReceivedError(WebView w,WebResourceRequest r,WebResourceError e) {
      if (r.isForMainFrame()) error("Unable to open the game. Tap to retry.");
    }
  };

  private void error(String message) {
    Button retry = new Button(this);
    retry.setText(message);
    retry.setOnClickListener(v -> { if (view != null) release(view); recoveries=0; startPlayer(); });
    setContentView(retry);
  }

  private void release(WebView w) {
    if (view == w) view=null;
    if (w.getParent() instanceof ViewGroup) ((ViewGroup)w.getParent()).removeView(w);
    w.destroy();
  }

  @Override protected void onCreate(Bundle state) {
    super.onCreate(state);
    getWindow().setFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON,WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    ActivityManager memory = (ActivityManager)getSystemService(ACTIVITY_SERVICE);
    if (quality.equals("auto") && (memory.isLowRamDevice() || memory.getMemoryClass()<256)) quality="low";
    startPlayer();
  }

  private void startPlayer() {
    WebView w = new WebView(this);
    view = w;
    w.setBackgroundColor(Color.BLACK);
    WebSettings settings = w.getSettings();
    settings.setAllowFileAccess(false);
    settings.setAllowContentAccess(false);
    settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
    settings.setJavaScriptEnabled(true);
    settings.setDomStorageEnabled(true);
    settings.setMediaPlaybackRequiresUserGesture(true);
    settings.setUseWideViewPort(true);
    settings.setSupportZoom(false);
    w.setWebViewClient(assets);
    w.setWebChromeClient(new WebChromeClient() {
      @Override public boolean onConsoleMessage(ConsoleMessage msg) {
        if (msg.messageLevel()==ConsoleMessage.MessageLevel.ERROR)
          Log.e(TAG,"Page error at line "+msg.lineNumber()+": "+msg.message());
        return true;
      }
    });
    setContentView(w);
    w.requestFocus();
    w.loadUrl(ORIGIN+"index.html"+(quality.equals("auto")?"":"?quality="+Uri.encode(quality)));
    if (suspended) w.onPause();
  }

  @Override public void onWindowFocusChanged(boolean focus) {
    super.onWindowFocusChanged(focus);
    if (!focus) return;
    if (Build.VERSION.SDK_INT >= 30) {
      WindowInsetsController bars = getWindow().getInsetsController();
      if (bars != null) {
        bars.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        bars.hide(WindowInsets.Type.systemBars());
      }
    } else getWindow().getDecorView().setSystemUiVisibility(5894);
  }
  @Override protected void onResume() {
    super.onResume();
    suspended=false;
    if(view!=null) { view.resumeTimers(); view.onResume(); view.requestFocus(); }
  }
  @Override protected void onPause() {
    suspended=true;
    if(view!=null) { view.onPause(); view.pauseTimers(); }
    super.onPause();
  }
  @Override public void onTrimMemory(int level) {
    super.onTrimMemory(level);
    if (view!=null && level>=TRIM_MEMORY_RUNNING_LOW) view.freeMemory();
  }
  @Override protected void onDestroy() {
    if(view!=null) release(view);
    super.onDestroy();
  }
}`;

export function androidPlayerFiles(app, tools, quality, source=activity, xr=false) {
  if (!['low','auto','high'].includes(quality)) throw TypeError('Invalid Android quality');
  const label=escapeAndroidXml(app.label);
  return {
    'settings.gradle': 'pluginManagement { repositories { google(); mavenCentral(); gradlePluginPortal() } }\ndependencyResolutionManagement { repositories { google(); mavenCentral() } }\nrootProject.name = "NexusPlayer"\n',
    'gradle.properties':'org.gradle.daemon=false\norg.gradle.jvmargs=-Xmx1536m\nandroid.builtInKotlin=false\nandroid.builder.sdkDownload=false\n',
    'build.gradle':`plugins { id 'com.android.application' version '${tools.androidGradlePlugin}' }
android {
  namespace 'dev.nexusengine.player'
  compileSdk ${app.compileSdk}
  buildToolsVersion '${tools.buildTools}'
  defaultConfig {
    applicationId '${app.applicationId}'
    minSdk ${app.minSdk}
    targetSdk ${app.targetSdk}
    versionCode ${app.versionCode}
    versionName '${app.versionName}'
  }
  androidResources { noCompress += ['wasm', 'glb', 'ogg'] }
}
`,
    'src/main/AndroidManifest.xml':`<manifest xmlns:android="http://schemas.android.com/apk/res/android">
  ${xr?'<uses-feature android:name="android.hardware.vr.headtracking" android:version="1" android:required="true"/><uses-permission android:name="org.khronos.openxr.permission.OPENXR"/><queries><provider android:authorities="org.khronos.openxr.runtime_broker;org.khronos.openxr.system_runtime_broker"/></queries>':''}
  <uses-feature android:glEsVersion="0x00030000" android:required="true"/>
  <application android:allowBackup="false" android:hardwareAccelerated="true" android:usesCleartextTraffic="false"
      android:label="${label}" android:theme="@android:style/Theme.Material.NoActionBar.Fullscreen">
    ${xr&&app.supportedDevices?.length?'<meta-data android:name="com.oculus.supportedDevices" android:value="'+escapeAndroidXml(app.supportedDevices.join('|'))+'"/>':''}
    <activity android:name="dev.nexusengine.player.MainActivity" android:exported="true"
        android:screenOrientation="sensorLandscape" android:configChanges="keyboardHidden|orientation|screenSize|smallestScreenSize|uiMode">
      <intent-filter>
        <action android:name="android.intent.action.MAIN"/>
        ${xr?'<category android:name="org.khronos.openxr.intent.category.IMMERSIVE_HMD"/><category android:name="com.oculus.intent.category.VR"/>':''}
        <category android:name="android.intent.category.LAUNCHER"/>
      </intent-filter>
    </activity>
  </application>
</manifest>\n`,
    'src/main/java/dev/nexusengine/player/MainActivity.java':source.replace('__QUALITY__',quality)
  };
}
