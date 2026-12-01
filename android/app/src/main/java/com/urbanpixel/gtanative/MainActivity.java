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
 static native void nativeSize(int w,int h);
 static native void nativeInput(float x,float y,boolean run,boolean jump,boolean fire);
 static native void nativeFrame();
 static native String nativeHud();
 static native void nativeAim(float x,float y);
 TextView title; int frames; android.media.SoundPool audio; int[] tones=new int[13]; View storyControls,gameControls,joystick;
 static native int[] nativeSounds(); static native boolean nativeStory();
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
 int dp(int n){return Math.round(n*getResources().getDisplayMetrics().density);}
 Button action(String label,int code){
  Button b=new Button(this);b.setText(label);b.setOnClickListener(v->gl.queueEvent(()->nativeToggle(code)));return b;
 }
 Button hold(String label,int code){
  Button b=new Button(this);b.setText(label);b.setOnTouchListener((v,e)->{
   int a=e.getActionMasked();if(a==MotionEvent.ACTION_DOWN||a==MotionEvent.ACTION_UP||a==MotionEvent.ACTION_CANCEL){
    boolean on=a==MotionEvent.ACTION_DOWN;if(code==0)run=on;else if(code==1)jump=on;else fire=on;send();
   }return true;
  });return b;
 }
 @Override public void onCreate(Bundle saved){
  super.onCreate(saved);audio=new android.media.SoundPool.Builder().setMaxStreams(8).setAudioAttributes(new android.media.AudioAttributes.Builder().setUsage(android.media.AudioAttributes.USAGE_GAME).setContentType(android.media.AudioAttributes.CONTENT_TYPE_SONIFICATION).build()).build();for(int i=0;i<tones.length;i++){try(android.content.res.AssetFileDescriptor fd=getAssets().openFd("tone_"+i+".wav")){tones[i]=audio.load(fd,1);}catch(Exception e){android.util.Log.e("GTA","Tone",e);}}getWindow().getDecorView().setSystemUiVisibility(5894);
  gl=new GLSurfaceView(this);gl.setEGLContextClientVersion(1);gl.setEGLConfigChooser(8,8,8,8,16,0);gl.setPreserveEGLContextOnPause(true);
  gl.setRenderer(new GLSurfaceView.Renderer(){
   public void onSurfaceCreated(GL10 g,EGLConfig c){nativeInit(0,0,0);nativeRig(rigTextures(g));}
   public void onSurfaceChanged(GL10 g,int w,int h){nativeSize(w,h);}
   public void onDrawFrame(GL10 g){nativeFrame();for(int id:nativeSounds())if(id>=0&&id<tones.length&&audio!=null)audio.play(tones[id],1,1,1,0,1);if(++frames%12==0){String s=nativeHud();boolean story=nativeStory();runOnUiThread(()->{if(title!=null)title.setText(s);if(storyControls!=null){storyControls.setVisibility(story?View.VISIBLE:View.GONE);gameControls.setVisibility(story?View.GONE:View.VISIBLE);joystick.setVisibility(story?View.GONE:View.VISIBLE);}});}}
  });
  FrameLayout root=new FrameLayout(this);root.addView(gl);
  title=new TextView(this);title.setText("VICE PIXEL NATIVE");title.setTextSize(12);title.setBackgroundColor(0x99091018);title.setTextColor(-1);title.setPadding(dp(12),dp(6),0,0);root.addView(title);
  View pad=new View(this);joystick=pad;android.graphics.drawable.GradientDrawable circle=new android.graphics.drawable.GradientDrawable();circle.setShape(1);circle.setColor(0x66334455);circle.setStroke(dp(2),0x99ffffff);pad.setBackground(circle);
  FrameLayout.LayoutParams p=new FrameLayout.LayoutParams(dp(140),dp(140),Gravity.BOTTOM|Gravity.LEFT);p.setMargins(dp(18),0,0,dp(18));root.addView(pad,p);
  pad.setOnTouchListener((v,e)->{int a=e.getActionMasked();if(a==MotionEvent.ACTION_UP||a==MotionEvent.ACTION_CANCEL){x=y=0;}else{
   x=Math.max(-1,Math.min(1,(e.getX()-v.getWidth()/2f)/(v.getWidth()/2f)));
   y=Math.max(-1,Math.min(1,(e.getY()-v.getHeight()/2f)/(v.getHeight()/2f)));
  }send();return true;});
  LinearLayout buttons=new LinearLayout(this);gameControls=buttons;buttons.setOrientation(LinearLayout.VERTICAL);
  buttons.addView(hold("Correr",0));buttons.addView(action("Carro",1));buttons.addView(action("Usar",7));buttons.addView(hold("Atirar",2));buttons.addView(action("Arma",3));buttons.addView(action("Recarregar",2));
  FrameLayout.LayoutParams bp=new FrameLayout.LayoutParams(dp(120),-2,Gravity.RIGHT|Gravity.BOTTOM);root.addView(buttons,bp);
  LinearLayout top=new LinearLayout(this);top.addView(action("Pausa",0));top.addView(action("Dia/noite",4));top.addView(action("Zoom",6));top.addView(action("Reiniciar",5));top.addView(action("Som",10));
  root.addView(top,new FrameLayout.LayoutParams(-2,-2,Gravity.RIGHT|Gravity.TOP));
  gl.setOnTouchListener((v,e)->{if(e.getActionMasked()==MotionEvent.ACTION_DOWN||e.getActionMasked()==MotionEvent.ACTION_MOVE){float ax=e.getX()-v.getWidth()/2f,ay=e.getY()-v.getHeight()/2f;gl.queueEvent(()->nativeAim(ax,ay));return true;}return true;});
  LinearLayout story=new LinearLayout(this);story.addView(action("Continuar",8));story.addView(action("Pular história",9));storyControls=story;root.addView(story,new FrameLayout.LayoutParams(-2,-2,Gravity.BOTTOM|Gravity.CENTER_HORIZONTAL));
  setContentView(root);
 }
 @Override protected void onPause(){x=y=0;run=jump=fire=false;send();gl.onPause();super.onPause();}
 @Override protected void onDestroy(){if(audio!=null){audio.release();audio=null;}super.onDestroy();}
 @Override protected void onResume(){super.onResume();gl.onResume();}
}
