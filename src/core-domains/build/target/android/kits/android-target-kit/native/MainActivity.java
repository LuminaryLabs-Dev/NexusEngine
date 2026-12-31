package dev.nexusengine.player;
import android.app.Activity;
import android.os.Bundle;
import android.opengl.GLSurfaceView;
import android.view.*;
import android.widget.FrameLayout;
import android.content.res.AssetManager;
import android.util.Log;
import java.nio.charset.StandardCharsets;
import javax.microedition.khronos.opengles.GL10;
import javax.microedition.khronos.egl.EGLConfig;

public final class MainActivity extends Activity implements GLSurfaceView.Renderer {
    static { System.loadLibrary("nexus_player"); }
    private native long start(AssetManager assets);
    private native boolean frame(long id);
    private native void signal(long id,String event,int pointer,float x,float y,int key);
    private native void dispose(long id);
    private static final boolean XR=__XR_SURFACE__;
    private long id;
    private void drawXRHUD(int id,int w,int h){panels.uploadXR(id,w,h);}
    private GLSurfaceView surface;
    private Panels panels;
    private Storage storage;
    private Touch input;
    private final Raster raster = new Raster();
    private int width,height;
    private boolean closing,firstSwap;
    private long since;
    private int frames;
    private android.widget.TextView loading;
    private String budget;
    private byte[] rasterize(String data)throws Exception{return raster.execute(data);}
    private void uploadPixels(int id,int w,int h,byte[] data){raster.upload(id,w,h,data);}
    private void presentBitmap(int id){panels.present(raster.frame(id));}
    private byte[] persist(String request)throws Exception{return storage.perform(request);}
    private void renderPanels(String commands)throws Exception{panels.drawCommands(commands);}
    private volatile android.app.AlertDialog activePrompt;
    private final java.util.concurrent.atomic.AtomicReference<java.util.concurrent.CountDownLatch> waiting =
        new java.util.concurrent.atomic.AtomicReference<>();
    private boolean confirmAction(String prompt)throws InterruptedException{
        java.util.concurrent.CountDownLatch done=new java.util.concurrent.CountDownLatch(1);
        java.util.concurrent.atomic.AtomicBoolean accepted=new java.util.concurrent.atomic.AtomicBoolean();
        if(!waiting.compareAndSet(null,done))return false;
        try{
            runOnUiThread(()->{
                if(isFinishing()||isDestroyed()||waiting.get()!=done){done.countDown();return;}
                activePrompt=new android.app.AlertDialog.Builder(this).setMessage(prompt)
                    .setPositiveButton(android.R.string.ok,(d,id)->accepted.set(true))
                    .setNegativeButton(android.R.string.cancel,null)
                    .setOnDismissListener(d->done.countDown()).show();
            });
            done.await();
            return accepted.get();
        }finally{waiting.compareAndSet(done,null);}
    }
    private void dismissPrompt(){
        java.util.concurrent.CountDownLatch done=waiting.getAndSet(null);
        if(done!=null)done.countDown();
        if(activePrompt!=null){activePrompt.dismiss();activePrompt=null;}
    }

    @Override protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        getWindow().getDecorView().setSystemUiVisibility(5894);
        FrameLayout root=new FrameLayout(this);
        android.app.ActivityManager manager=getSystemService(android.app.ActivityManager.class);
        budget=manager.isLowRamDevice()||manager.getMemoryClass()<256||Runtime.getRuntime().availableProcessors()<=4?"low":"auto";
        panels=new Panels(this);
        storage=new Storage(this);
        surface=new GLSurfaceView(this);
        surface.setEGLContextClientVersion(3);
        surface.setEGLConfigChooser(8,8,8,8,24,0);
        surface.setPreserveEGLContextOnPause(true);
        input=new Touch((event,i,x,y,k)->surface.queueEvent(()->signal(id,event,i,x,y,k)));
        surface.setOnTouchListener(input);
        root.addView(surface);
        if(!XR)root.addView(panels);
        loading=new android.widget.TextView(this);
        loading.setText(getTitle()+"\nLoading…");
        loading.setTextSize(20);
        loading.setGravity(Gravity.CENTER);
        loading.setTextColor(android.graphics.Color.WHITE);
        loading.setBackgroundColor(0xff102528);
        loading.setClickable(true);
        root.addView(loading);
        setContentView(root);
        surface.setRenderer(this);
    }
    @Override public void onSurfaceCreated(GL10 gl,EGLConfig cfg){
        if(id!=0){signal(id,"pause",0,0,0,0);dispose(id);id=0;}
        panels.resetXR();firstSwap=true;frames=0;
        Log.i("NexusNative","Device "+gl.glGetString(GL10.GL_RENDERER));
    }
    @Override public void onSurfaceChanged(GL10 gl,int w,int h){
        width=XR?1280:w;height=XR?720:h;
        if(id!=0)signal(id,"resize",0,width,height,0);
    }
    @Override public void onDrawFrame(GL10 gl) {
        // Let the UI thread complete SurfaceView creation before loading a world.
        if(firstSwap){firstSwap=false;return;}
        if(closing)return;
        if(id==0){id=start(getApplicationContext().getAssets());since=System.nanoTime();}
        if(id==0)return;
        if(!frame(id))return;
        if(frames==0)loading.post(()->loading.setVisibility(View.GONE));
        if(++frames%60==0&&!XR){
            long now=System.nanoTime();
            Log.i("NexusNative","Presented "+frames+" frames, last 60 in "+((now-since)/1000000)+" ms");
            since=now;
        }
    }
    @Override protected void onResume(){super.onResume();surface.onResume();surface.queueEvent(()->signal(id,"resume",0,0,0,0));}
    @Override protected void onPause(){
        dismissPrompt();
        boolean finish=isFinishing();
        surface.queueEvent(()->{
            signal(id,"pause",0,0,0,0);
            if(finish){closing=true;dispose(id);id=0;}
        });
        surface.onPause();super.onPause();
    }
    @Override protected void onDestroy(){
        if(id!=0){dispose(id);id=0;}
        super.onDestroy();
    }
    @Override public boolean dispatchKeyEvent(KeyEvent e){
        return input!=null && input.key(e) || super.dispatchKeyEvent(e);
    }
}
