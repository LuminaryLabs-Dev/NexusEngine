package dev.nexusengine.player;
import android.view.*;
final class Touch implements View.OnTouchListener {
    interface Dispatch{void send(String e,int id,float x,float y,int key);}
    private final Dispatch dispatcher;
    Touch(Dispatch sink){dispatcher=sink;}
    @Override public boolean onTouch(View v, MotionEvent e){
        int action=e.getActionMasked();
        String kind;
        switch(action){
            case MotionEvent.ACTION_DOWN:case MotionEvent.ACTION_POINTER_DOWN:kind="pointerdown";break;
            case MotionEvent.ACTION_UP:case MotionEvent.ACTION_POINTER_UP:kind="pointerup";break;
            case MotionEvent.ACTION_CANCEL:kind="pointercancel";break;
            case MotionEvent.ACTION_MOVE:kind="pointermove";break;
            default:return false;
        }
        for(int i=0;i<e.getPointerCount();++i)
            if(action==MotionEvent.ACTION_MOVE||action==MotionEvent.ACTION_CANCEL||i==e.getActionIndex())
                dispatcher.send(kind,e.getPointerId(i)+1,e.getX(i),e.getY(i),0);
        return true;
    }
    boolean key(KeyEvent e){
        int k=e.getKeyCode();
        if(!(k>=29&&k<=54||k>=19&&k<=22||k==62||k==66||k==59||k==111))return false;
        dispatcher.send(e.getAction()==0?"keydown":"keyup",0,0,0,k);
        return true;
    }
}
