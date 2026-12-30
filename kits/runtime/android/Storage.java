package dev.nexusengine.player;
import android.content.Context;
import android.content.SharedPreferences;
import java.nio.charset.StandardCharsets;
import org.json.JSONArray;
final class Storage {
    private final SharedPreferences data;
    Storage(Context context){data=context.getSharedPreferences("nexus.save",Context.MODE_PRIVATE);}
    byte[] perform(String command)throws Exception{
        JSONArray a=new JSONArray(command);
        String key=a.optString(1);
        switch(a.getString(0)){
            case "get":String v=data.getString(key,null);return v==null?null:v.getBytes(StandardCharsets.UTF_8);
            case "list":return new JSONArray(data.getAll().keySet()).toString().getBytes(StandardCharsets.UTF_8);
            case "set":if(!data.edit().putString(key,a.getString(2)).commit())throw new java.io.IOException("Save failed");break;
            case "remove":if(!data.edit().remove(key).commit())throw new java.io.IOException("Remove failed");break;
            case "clear":if(!data.edit().clear().commit())throw new java.io.IOException("Clear failed");break;
            default:throw new IllegalArgumentException();
        }
        return null;
    }
}
