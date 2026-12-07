package com.urbanpixel.gtanative;
import android.app.Activity;
import android.os.Bundle;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.opengl.GLSurfaceView;
import android.opengl.GLUtils;
import android.view.*;
import android.widget.*;
import javax.microedition.khronos.egl.EGLConfig;
import javax.microedition.khronos.opengles.GL10;
import java.io.InputStream;
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.util.ArrayList;

public class MainActivity extends Activity {
 static {System.loadLibrary("gtanative");}
 static native void nativeInit(int road,int roof,int player);
 static native void nativeRig(int[] ids);
 static native void nativeLoadAdrian(android.content.res.AssetManager assets);
 static native void nativeSize(int w,int h);
 static native void nativeInput(float x,float y,boolean run,boolean jump,boolean fire);
 static native void nativeFrame();
 static native void nativeAim(float x,float y);
 static native void nativeReleaseAim();
 NativeHud hud; long lastHudMs=0; int lastPhase=-1; final java.util.concurrent.atomic.AtomicBoolean hudQueued=new java.util.concurrent.atomic.AtomicBoolean(false);
 static native void nativeBest(int best); volatile int bestSaved=500; static native int[] nativeStatus(); static native String[] nativeText(); static native String[] nativeLabels(); final RetroAudio audio=new RetroAudio(); View gameControls,joystick,topControls,titleControls,pauseControls,endControls;
 static native int[] nativeSounds();
 static native float[] nativeEngineMix();
 long lastEngineMixMs=0;
 static native void nativeToggle(int action);
 GLSurfaceView gl;
 float x,y; boolean run,jump,fire;
 void send(){final float a=x,b=y;final boolean r=run,j=jump,f=fire;gl.queueEvent(()->nativeInput(a,b,r,j,f));}
 int texture(GL10 g,String name) {
  try(InputStream s=getAssets().open(name+".png")){
   BitmapFactory.Options o=new BitmapFactory.Options();o.inScaled=false;
   Bitmap b=BitmapFactory.decodeStream(s,null,o);if(b==null)return 0;
   int[] id=new int[1];g.glGenTextures(1,id,0);g.glBindTexture(GL10.GL_TEXTURE_2D,id[0]);
   g.glTexParameterf(GL10.GL_TEXTURE_2D,GL10.GL_TEXTURE_MIN_FILTER,GL10.GL_NEAREST);
   g.glTexParameterf(GL10.GL_TEXTURE_2D,GL10.GL_TEXTURE_MAG_FILTER,GL10.GL_NEAREST);
   g.glTexParameterf(GL10.GL_TEXTURE_2D,GL10.GL_TEXTURE_WRAP_S,GL10.GL_CLAMP_TO_EDGE);
   g.glTexParameterf(GL10.GL_TEXTURE_2D,GL10.GL_TEXTURE_WRAP_T,GL10.GL_CLAMP_TO_EDGE);
   GLUtils.texImage2D(GL10.GL_TEXTURE_2D,0,b,0);b.recycle();return id[0];
  }catch(Exception e){android.util.Log.e("GTA","Texture "+name,e);return 0;}
 }
 int[] rigTextures(GL10 g){
  ArrayList<Integer> list=new ArrayList<>();java.util.HashMap<String,Integer> cache=new java.util.HashMap<>();
  try(BufferedReader reader=new BufferedReader(new InputStreamReader(getAssets().open("original_names.txt")))){
   String line;while((line=reader.readLine())!=null){Integer id=cache.get(line);if(id==null){id=texture(g,line);cache.put(line,id);}list.add(id);}android.util.Log.i("GTA","Textures: "+list.size()+" logical / "+cache.size()+" unique");
  }catch(Exception e){android.util.Log.e("GTA","Original sprite atlas",e);}
  int[] ids=new int[list.size()];for(int i=0;i<ids.length;i++)ids[i]=list.get(i);
  return ids;
 }
 void styleButton(Button b,String label){b.setText(label);b.setContentDescription(label);b.setSingleLine(true);b.setTextSize(11);b.setTextColor(0xffe2e8f0);b.setAllCaps(false);b.setMinHeight(dp(32));b.setMinimumHeight(dp(32));b.setMinWidth(dp(46));b.setMinimumWidth(dp(46));b.setPadding(dp(4),0,dp(4),0);android.graphics.drawable.GradientDrawable bg=new android.graphics.drawable.GradientDrawable();bg.setColor(0xcc0b101a);bg.setCornerRadius(dp(8));bg.setStroke(dp(1),0xff64748b);b.setBackground(bg);}
 int dp(int n){return Math.round(n*getResources().getDisplayMetrics().density);}
 Button action(String label,int code){
  Button b=new Button(this);styleButton(b,label);b.setOnClickListener(v->{android.util.Log.i("GTA","UI_ACTION "+code);gl.queueEvent(()->nativeToggle(code));});if(code==23)b.setOnLongClickListener(v->{gl.queueEvent(()->nativeToggle(24));return true;});return b;
 }
 Button hold(String label,int code){
  Button b=new Button(this);styleButton(b,label);b.setOnTouchListener((v,e)->{
   int a=e.getActionMasked();if(a==MotionEvent.ACTION_DOWN||a==MotionEvent.ACTION_UP||a==MotionEvent.ACTION_CANCEL){if(a==MotionEvent.ACTION_DOWN)android.util.Log.i("GTA","UI_HOLD "+code);
    boolean on=a==MotionEvent.ACTION_DOWN;if(code==0)run=on;else if(code==1)jump=on;else fire=on;send();
   }return true;
  });return b;
 }
 @Override public void onCreate(Bundle saved){
  super.onCreate(saved);bestSaved=getPreferences(MODE_PRIVATE).getInt("vice_pixel_best_money",500);audio.init(this);getWindow().getDecorView().setSystemUiVisibility(5894);
  gl=new GLSurfaceView(this);gl.setEGLContextClientVersion(1);gl.setEGLConfigChooser(8,8,8,8,16,0);gl.setPreserveEGLContextOnPause(true);
  gl.setRenderer(new GLSurfaceView.Renderer(){
   public void onSurfaceCreated(GL10 g,EGLConfig c){nativeInit(0,0,0);nativeRig(rigTextures(g));nativeLoadAdrian(getAssets());}
   public void onSurfaceChanged(GL10 g,int w,int h){nativeSize(w,h);}
   public void onDrawFrame(GL10 g){
    nativeBest(bestSaved);nativeFrame();int[] state=nativeStatus();audio.setMuted(state[18]!=0);
    for(int id:nativeSounds())audio.play(id);
    long audioNow=android.os.SystemClock.uptimeMillis();if(audioNow-lastEngineMixMs>=50){lastEngineMixMs=audioNow;audio.updateEngines(nativeEngineMix());}
    long now=android.os.SystemClock.uptimeMillis();int phase=state[16];
    if((phase!=lastPhase||now-lastHudMs>=100)&&hudQueued.compareAndSet(false,true)){
     lastHudMs=now;lastPhase=phase;String[] words=nativeText(),labels=nativeLabels();
     runOnUiThread(()->{try{
      if(hud!=null)hud.update(state,words,labels);
      if(state[20]>bestSaved){bestSaved=state[20];getPreferences(MODE_PRIVATE).edit().putInt("vice_pixel_best_money",bestSaved).apply();}
      if(gameControls!=null){gameControls.setVisibility(phase==0?View.VISIBLE:View.GONE);joystick.setVisibility(phase==0?View.VISIBLE:View.GONE);topControls.setVisibility(phase==0?View.VISIBLE:View.GONE);titleControls.setVisibility(phase==5?View.VISIBLE:View.GONE);pauseControls.setVisibility(phase==2?View.VISIBLE:View.GONE);endControls.setVisibility(phase==3?View.VISIBLE:View.GONE);}
     }finally{hudQueued.set(false);}});
    }
   }
  });
  FrameLayout root=new FrameLayout(this);root.addView(gl);
  hud=new NativeHud(this);root.addView(hud,new FrameLayout.LayoutParams(-1,-1));
  View pad=new View(this);pad.setContentDescription("Joystick");joystick=pad;android.graphics.drawable.GradientDrawable circle=new android.graphics.drawable.GradientDrawable();circle.setShape(1);circle.setColor(0x66334455);circle.setStroke(dp(2),0x99ffffff);pad.setBackground(circle);
  FrameLayout.LayoutParams p=new FrameLayout.LayoutParams(dp(112),dp(112),Gravity.BOTTOM|Gravity.LEFT);p.setMargins(dp(18),0,0,dp(18));root.addView(pad,p);
  pad.setOnTouchListener((v,e)->{int a=e.getActionMasked();if(a==MotionEvent.ACTION_UP||a==MotionEvent.ACTION_CANCEL){x=y=0;}else{
   x=Math.max(-1,Math.min(1,(e.getX()-v.getWidth()/2f)/(v.getWidth()/2f)));
   y=Math.max(-1,Math.min(1,(e.getY()-v.getHeight()/2f)/(v.getHeight()/2f)));
  }send();return true;});
  LinearLayout buttons=new LinearLayout(this);gameControls=buttons;buttons.setOrientation(LinearLayout.VERTICAL);
  for(int k=0;k<3;k++){LinearLayout row=new LinearLayout(this);row.addView(k==0?hold("Correr",0):k==1?action("Carro",1):action("Usar",7),new LinearLayout.LayoutParams(dp(76),dp(36)));row.addView(k==0?hold("Atirar",2):k==1?action("Arma",3):action("Recarga",2),new LinearLayout.LayoutParams(dp(76),dp(36)));buttons.addView(row);}
  LinearLayout postureRow=new LinearLayout(this);postureRow.addView(action("Pular",17),new LinearLayout.LayoutParams(dp(76),dp(36)));postureRow.addView(action("Agachar",18),new LinearLayout.LayoutParams(dp(76),dp(36)));buttons.addView(postureRow);
  LinearLayout cameraRow=new LinearLayout(this);cameraRow.addView(action("Câmera",19),new LinearLayout.LayoutParams(dp(76),dp(36)));cameraRow.addView(action("Girar",23),new LinearLayout.LayoutParams(dp(76),dp(36)));buttons.addView(cameraRow);
  LinearLayout vehicleRow=new LinearLayout(this);vehicleRow.addView(action("Cabine",25),new LinearLayout.LayoutParams(dp(76),dp(36)));vehicleRow.addView(action("Porta",28),new LinearLayout.LayoutParams(dp(76),dp(36)));buttons.addView(vehicleRow);
  LinearLayout panelsRow=new LinearLayout(this);panelsRow.addView(action("Capô",26),new LinearLayout.LayoutParams(dp(76),dp(36)));panelsRow.addView(action("Bagageiro",27),new LinearLayout.LayoutParams(dp(76),dp(36)));buttons.addView(panelsRow);
  FrameLayout.LayoutParams bp=new FrameLayout.LayoutParams(dp(156),-2,Gravity.RIGHT|Gravity.BOTTOM);bp.setMargins(0,0,dp(10),dp(10));root.addView(buttons,bp);
  LinearLayout top=new LinearLayout(this);topControls=top;top.addView(action("Pausa",0));top.addView(action("Dia/noite",4));top.addView(action("Zoom",6));top.addView(action("Reiniciar",5));top.addView(action("Som",10));top.addView(action("Mapa",11));
  FrameLayout.LayoutParams tp=new FrameLayout.LayoutParams(-2,-2,Gravity.CENTER_HORIZONTAL|Gravity.TOP);tp.topMargin=dp(12);root.addView(top,tp);
  gl.setOnTouchListener((v,e)->{if(e.getActionMasked()==MotionEvent.ACTION_DOWN||e.getActionMasked()==MotionEvent.ACTION_MOVE){float ax=e.getX()-v.getWidth()/2f,ay=e.getY()-v.getHeight()/2f;gl.queueEvent(()->nativeAim(ax,ay));return true;}if(e.getActionMasked()==MotionEvent.ACTION_UP||e.getActionMasked()==MotionEvent.ACTION_CANCEL)gl.queueEvent(()->nativeReleaseAim());return true;});
  LinearLayout title=new LinearLayout(this);title.addView(action("Jogar Agora",13));titleControls=title;FrameLayout.LayoutParams titleP=new FrameLayout.LayoutParams(-2,-2,Gravity.LEFT|Gravity.BOTTOM);titleP.setMargins(dp(32),0,0,dp(50));root.addView(title,titleP);
  LinearLayout pause=new LinearLayout(this);pause.addView(action("Continuar",0));pause.addView(action("Reiniciar",15));pause.addView(action("Visual 2D/3D",12));pause.addView(action("Voltar ao Menu",14));pauseControls=pause;FrameLayout.LayoutParams modalP=new FrameLayout.LayoutParams(-2,-2,Gravity.BOTTOM|Gravity.CENTER_HORIZONTAL);modalP.bottomMargin=dp(40);root.addView(pause,modalP);
  LinearLayout end=new LinearLayout(this);end.addView(action("Jogar Novamente",15));end.addView(action("Menu",14));endControls=end;FrameLayout.LayoutParams endP=new FrameLayout.LayoutParams(-2,-2,Gravity.BOTTOM|Gravity.CENTER_HORIZONTAL);endP.bottomMargin=dp(40);root.addView(end,endP);
  gameControls.setVisibility(View.GONE);joystick.setVisibility(View.GONE);topControls.setVisibility(View.GONE);pauseControls.setVisibility(View.GONE);endControls.setVisibility(View.GONE);
  setContentView(root);root.setFocusableInTouchMode(true);root.requestFocus();
 }
 boolean gameKey(int code,boolean down){
  switch(code){
   case KeyEvent.KEYCODE_W: case KeyEvent.KEYCODE_DPAD_UP:y=down?-1:(y<0?0:y);break;
   case KeyEvent.KEYCODE_S: case KeyEvent.KEYCODE_DPAD_DOWN:y=down?1:(y>0?0:y);break;
   case KeyEvent.KEYCODE_A: case KeyEvent.KEYCODE_DPAD_LEFT:x=down?-1:(x<0?0:x);break;
   case KeyEvent.KEYCODE_D: case KeyEvent.KEYCODE_DPAD_RIGHT:x=down?1:(x>0?0:x);break;
   case KeyEvent.KEYCODE_SHIFT_LEFT:run=down;break;
   case KeyEvent.KEYCODE_V:if(down)gl.queueEvent(()->nativeToggle(19));return true;
   case KeyEvent.KEYCODE_Q:if(down)gl.queueEvent(()->nativeToggle(23));return true;
   case KeyEvent.KEYCODE_J:if(down)gl.queueEvent(()->nativeToggle(17));return true;
   case KeyEvent.KEYCODE_C:if(down)gl.queueEvent(()->nativeToggle(18));return true;
   case KeyEvent.KEYCODE_SPACE:case KeyEvent.KEYCODE_BUTTON_R2:fire=down;break;
   case KeyEvent.KEYCODE_B:if(down)gl.queueEvent(()->nativeToggle(25));return true;
   case KeyEvent.KEYCODE_H:if(down)gl.queueEvent(()->nativeToggle(26));return true;
   case KeyEvent.KEYCODE_T:if(down)gl.queueEvent(()->nativeToggle(27));return true;
   case KeyEvent.KEYCODE_G:if(down)gl.queueEvent(()->nativeToggle(28));return true;
   case KeyEvent.KEYCODE_F:if(down)gl.queueEvent(()->nativeToggle(1));return true;
   case KeyEvent.KEYCODE_E:if(down)gl.queueEvent(()->nativeToggle(7));return true;
   case KeyEvent.KEYCODE_R:if(down)gl.queueEvent(()->nativeToggle(2));return true;
   case KeyEvent.KEYCODE_1:case KeyEvent.KEYCODE_2:case KeyEvent.KEYCODE_3:if(down)gl.queueEvent(()->nativeToggle(20+code-KeyEvent.KEYCODE_1));return true;
   case KeyEvent.KEYCODE_ENTER:if(down)gl.queueEvent(()->{int p=nativeStatus()[16];if(p==5)nativeToggle(13);else if(p==2)nativeToggle(0);else if(p==3)nativeToggle(15);});return true;
   case KeyEvent.KEYCODE_ESCAPE:if(down)gl.queueEvent(()->nativeToggle(0));return true;
   default:return false;
  }send();return true;
 }
 @Override public boolean dispatchKeyEvent(KeyEvent e){if(e.getAction()==KeyEvent.ACTION_DOWN&&e.getRepeatCount()>0)return true;if(gameKey(e.getKeyCode(),e.getAction()==KeyEvent.ACTION_DOWN))return true;return super.dispatchKeyEvent(e);}
 @Override public void onBackPressed(){gl.queueEvent(()->nativeToggle(0));}
 @Override protected void onPause(){x=y=0;run=jump=fire=false;send();gl.onPause();audio.pause();super.onPause();}
 @Override protected void onDestroy(){audio.release();super.onDestroy();}
 @Override protected void onResume(){super.onResume();audio.resume();gl.onResume();}
}
