package dev.nexusengine.player;
import android.content.Context;
import android.graphics.*;
import android.view.View;
import org.json.JSONArray;

// UI layout and hit regions share coordinates. Draw the submitted commands on
// the Android UI thread, above the native graphics surface.
final class Panels extends View {
    private final Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private volatile JSONArray commands;
    private volatile Bitmap bitmap;
    void present(Bitmap frame){bitmap=frame;postInvalidateOnAnimation();}
    Panels(Context c){super(c);setFocusable(false);setClickable(false);}
    void drawCommands(String json)throws Exception{
        commands=new JSONArray(json);
        postInvalidateOnAnimation();
    }
    private Bitmap xr;
    private final java.util.Map<Integer,JSONArray> uploaded=new java.util.HashMap<>();
    void resetXR(){uploaded.clear();}
    void uploadXR(int id,int w,int h) {
        if(xr==null||xr.getWidth()!=w||xr.getHeight()!=h){
            xr=Bitmap.createBitmap(w,h,Bitmap.Config.ARGB_8888);
            uploaded.clear();
        }
        if(bitmap==null&&uploaded.containsKey(id)&&uploaded.get(id)==commands)return;
        xr.eraseColor(Color.TRANSPARENT);
        Canvas canvas=new Canvas(xr);
        canvas.translate(0,h);canvas.scale(1,-1);
        onDraw(canvas);
        android.opengl.GLUtils.texSubImage2D(android.opengl.GLES30.GL_TEXTURE_2D,0,0,0,xr);
        uploaded.put(id,commands);
    }
    @Override protected void onDraw(Canvas c){
        Bitmap image=bitmap;
        if(image!=null)c.drawBitmap(image,null,new Rect(0,0,getWidth(),getHeight()),null);
        JSONArray list=commands;
        if(list==null)return;
        for(int i=0;i<list.length();i++){
            JSONArray a=list.optJSONArray(i);
            String kind=a.optString(0);
            float x=(float)a.optDouble(1),y=(float)a.optDouble(2);
            float w=(float)a.optDouble(3),h=(float)a.optDouble(4);
            paint.setColor(Raster.color(a.optString(5)));
            float size=(float)a.optDouble(6);
            switch(kind){
                case "box":c.drawRoundRect(x,y,x+w,y+h,size,size,paint);break;
                case "clip":c.save();c.clipRect(x,y,x+w,y+h);break;
                case "restore":c.restore();break;
                case "text":
                    paint.setTextSize(size);paint.setFakeBoldText(a.optBoolean(8));
                    String content=a.optString(7);
                    if(w>1&&paint.measureText(content)>w)paint.setTextSize(Math.max(8,size*w/paint.measureText(content)));
                    c.drawText(content,x,y+(h-paint.descent()-paint.ascent())/2,paint);break;
            }
        }
    }
}
