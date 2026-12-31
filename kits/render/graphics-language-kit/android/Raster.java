package dev.nexusengine.player;
import android.graphics.*;
import android.util.SparseArray;
import org.json.*;
import java.nio.ByteBuffer;

final class Raster {
    private final SparseArray<Bitmap> cache=new SparseArray<>();
    private static float f(JSONArray a,int i){return (float)a.optDouble(i,0);}
    static int color(String value){
        String s=value.trim();
        try{
            if(s.startsWith("rgb")){
                String[] parts=s.substring(s.indexOf('(')+1,s.indexOf(')')).split("[ ,/]+");
                return Color.argb(parts.length==4?Math.round(255*Float.parseFloat(parts[3])):255,
                  component(parts[0]),component(parts[1]),component(parts[2]));
            }
            if(s.equals("transparent"))return 0;
            if(s.startsWith("#")){
                if(s.length()==4||s.length()==5)s=s.replaceAll("([0-9a-fA-F])","$1$1");
                if(s.length()==9)s="#"+s.substring(7)+s.substring(1,7);
            }
            return Color.parseColor(s);
        }catch(Exception e){return Color.WHITE;}
    }
    static int component(String v){return Math.min(255,Math.max(0,Math.round(Float.parseFloat(v))));}
    static void style(Paint p,JSONArray a)throws JSONException{
        p.setShader(null);
        JSONObject gradient=a.optJSONObject(1);
        if(gradient==null)p.setColor(color(a.optString(1)));
        else{
            JSONArray v=gradient.getJSONArray("points"),stops=gradient.getJSONArray("colors");
            int[] colors=new int[stops.length()];float[] offsets=new float[colors.length];
            for(int i=0;i<colors.length;i++){
                colors[i]=color(stops.getJSONArray(i).getString(1));offsets[i]=f(stops.getJSONArray(i),0);
            }
            p.setColor(Color.WHITE);
            if(colors.length>=2)p.setShader(new LinearGradient(f(v,0),f(v,1),f(v,2),f(v,3),colors,offsets,Shader.TileMode.CLAMP));
        }
        p.setStyle(a.optString(0).startsWith("stroke")?Paint.Style.STROKE:Paint.Style.FILL);
        p.setAlpha(Math.round(f(a,2)*p.getAlpha()));p.setStrokeWidth(f(a,3));
    }
    Bitmap frame(int id){
        Bitmap image=cache.get(id);
        if(image==null)throw new IllegalArgumentException("Missing raster image");
        return image;
    }
    void upload(String command,byte[] data){
        String[] parts=command.split("/");
        int id=Integer.parseInt(parts[1]),w=Integer.parseInt(parts[2]),h=Integer.parseInt(parts[3]);
        upload(id,w,h,data);
    }
    void upload(int id,int w,int h,byte[] data){
        if(w<1||h<1||w>16384||h>16384||(long)w*h*4!=data.length)throw new IllegalArgumentException("Pixel bounds");
        Bitmap image=Bitmap.createBitmap(w,h,Bitmap.Config.ARGB_8888);
        image.copyPixelsFromBuffer(ByteBuffer.wrap(data));
        if(cache.size()>16)cache.clear();
        cache.put(id,image);
    }
    byte[] execute(String source)throws Exception{
        JSONArray spec=new JSONArray(source),ops=spec.getJSONArray(3);
        int id=spec.getInt(0),w=spec.getInt(1),h=spec.getInt(2);
        if(w<1||h<1||(long)w*h>16777216)throw new IllegalArgumentException("Texture bounds");
        Bitmap b=Bitmap.createBitmap(w,h,Bitmap.Config.ARGB_8888);
        Canvas canvas=new Canvas(b);Path path=new Path();Paint p=new Paint(Paint.ANTI_ALIAS_FLAG|Paint.FILTER_BITMAP_FLAG);
        for(int i=0;i<ops.length();i++){
            JSONArray a=ops.getJSONArray(i);String op=a.getString(0);
            float x=f(a,1),y=f(a,2),u=f(a,3),v=f(a,4);
            switch(op){
                case "save":canvas.save();break;
                case "restore":if(canvas.getSaveCount()>1)canvas.restore();break;
                case "translate":canvas.translate(x,y);break;
                case "scale":canvas.scale(x,y);break;
                case "rotate":canvas.rotate((float)Math.toDegrees(x));break;
                case "beginPath":path.reset();break;
                case "closePath":path.close();break;
                case "moveTo":path.moveTo(x,y);break;
                case "lineTo":path.lineTo(x,y);break;
                case "rect":path.addRect(x,y,x+u,y+v,Path.Direction.CW);break;
                case "clip":canvas.clipPath(path);break;
                case "bezierCurveTo":path.cubicTo(x,y,u,v,f(a,5),f(a,6));break;
                case "quadraticCurveTo":path.quadTo(x,y,u,v);break;
                case "arc":case "ellipse":path.addOval(x-u,y-(op.equals("arc")?u:v),x+u,y+(op.equals("arc")?u:v),Path.Direction.CW);break;
                case "fill":case "stroke":style(p,a);canvas.drawPath(path,p);break;
                case "fillRect":case "strokeRect":style(p,a);canvas.drawRect(v,f(a,5),v+f(a,6),f(a,5)+f(a,7),p);break;
                case "clearRect":canvas.save();canvas.clipRect(x,y,x+u,y+v);canvas.drawColor(0,PorterDuff.Mode.CLEAR);canvas.restore();break;
                case "fillText":case "strokeText":style(p,a);canvas.drawText(a.optString(4),f(a,5),f(a,6),p);break;
                case "drawImage":
                    Bitmap image=cache.get((int)x);
                    if(image!=null){
                        boolean crop=a.length()==10;int k=crop?6:2;
                        Rect src=crop?new Rect((int)y,(int)u,(int)(y+v),(int)(u+f(a,5))):null;
                        canvas.drawBitmap(image,src,new RectF(f(a,k),f(a,k+1),f(a,k)+(float)a.optDouble(k+2,image.getWidth()),f(a,k+1)+(float)a.optDouble(k+3,image.getHeight())),null);
                    }break;
                default:throw new IllegalArgumentException(op);
            }
        }
        if(cache.size()>16)cache.clear();
        cache.put(id,b);
        if(spec.optBoolean(4))return null;
        ByteBuffer data=ByteBuffer.allocate(b.getByteCount());b.copyPixelsToBuffer(data);return data.array();
    }
}
