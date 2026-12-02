package com.urbanpixel.characterlab;
import android.app.Activity;
import android.os.Bundle;
import android.opengl.GLSurfaceView;
import android.opengl.GLUtils;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.view.*;
import android.widget.*;
import javax.microedition.khronos.egl.EGLConfig;
import javax.microedition.khronos.opengles.GL10;
import java.io.*;
import java.util.*;
import java.util.concurrent.atomic.AtomicBoolean;
public class MainActivity extends Activity {
 static{System.loadLibrary("characterlab");}
 static native void init(int[] ids);
 static native void size(int w,int h);
 static native void draw();
 static native void control(int key,float val);
 static native float time();
 static native float length();
 GLSurfaceView gl;
 LinearLayout panel;
 TextView status;
 SeekBar timeline;
 boolean playing=true,dragging=false;
 float yaw=180,duration=2;
 long lastUpdate=0;
 final AtomicBoolean queued=new AtomicBoolean(false);
 int dp(int n){return Math.round(n*getResources().getDisplayMetrics().density);}
 void send(int k,float v){gl.queueEvent(()->control(k,v));}
 TextView label(String s){TextView t=new TextView(this);t.setText(s);t.setTextColor(0xffe2e8f0);t.setTextSize(12);t.setPadding(dp(4),dp(5),dp(4),dp(3));return t;}
 Button button(String s,Runnable action){Button b=new Button(this);b.setText(s);b.setAllCaps(false);b.setTextSize(12);b.setContentDescription(s);b.setMinHeight(dp(32));b.setMinimumHeight(dp(32));b.setPadding(dp(3),0,dp(3),0);b.setOnClickListener(v->action.run());return b;}
 void choice(String title,String[] values,int initial,java.util.function.IntConsumer callback){
 panel.addView(label(title));Spinner spinner=new Spinner(this);spinner.setContentDescription(title);
 ArrayAdapter<String> a=new ArrayAdapter<>(this,android.R.layout.simple_spinner_item,values);a.setDropDownViewResource(android.R.layout.simple_spinner_dropdown_item);spinner.setAdapter(a);spinner.setSelection(initial);
 spinner.setOnItemSelectedListener(new AdapterView.OnItemSelectedListener(){boolean first=true;public void onNothingSelected(AdapterView<?> p){}public void onItemSelected(AdapterView<?> p,View v,int i,long id){if(first){first=false;if(i==initial)return;}callback.accept(i);}});panel.addView(spinner,new LinearLayout.LayoutParams(-1,dp(34)));
 }
 void slider(String title,int max,int initial,java.util.function.IntConsumer callback){panel.addView(label(title));SeekBar b=new SeekBar(this);b.setContentDescription(title);b.setMax(max);b.setProgress(initial);b.setOnSeekBarChangeListener(new SeekBar.OnSeekBarChangeListener(){public void onStartTrackingTouch(SeekBar s){}public void onStopTrackingTouch(SeekBar s){}public void onProgressChanged(SeekBar s,int v,boolean user){if(user)callback.accept(v);}});panel.addView(b);}
 int[] load(GL10 g){
 ArrayList<Integer> out=new ArrayList<>();
 try(BufferedReader r=new BufferedReader(new InputStreamReader(getAssets().open("names.txt")))){
 for(String name;(name=r.readLine())!=null;){
 int[] ids=new int[1];try(InputStream in=getAssets().open(name)){BitmapFactory.Options o=new BitmapFactory.Options();o.inScaled=false;Bitmap b=BitmapFactory.decodeStream(in,null,o);if(b!=null){g.glGenTextures(1,ids,0);g.glBindTexture(GL10.GL_TEXTURE_2D,ids[0]);g.glTexParameterf(GL10.GL_TEXTURE_2D,GL10.GL_TEXTURE_MIN_FILTER,GL10.GL_NEAREST);g.glTexParameterf(GL10.GL_TEXTURE_2D,GL10.GL_TEXTURE_MAG_FILTER,GL10.GL_NEAREST);g.glTexParameterf(GL10.GL_TEXTURE_2D,GL10.GL_TEXTURE_WRAP_S,GL10.GL_CLAMP_TO_EDGE);g.glTexParameterf(GL10.GL_TEXTURE_2D,GL10.GL_TEXTURE_WRAP_T,GL10.GL_CLAMP_TO_EDGE);GLUtils.texImage2D(GL10.GL_TEXTURE_2D,0,b,0);b.recycle();}}out.add(ids[0]);}
 }catch(Exception e){android.util.Log.e("LAB","texture load",e);}int[] arr=new int[out.size()];for(int i=0;i<arr.length;i++)arr[i]=out.get(i);return arr;
 }
 @Override public void onCreate(Bundle b){super.onCreate(b);getWindow().getDecorView().setSystemUiVisibility(5894);
 int a=getIntent().getIntExtra("anim",0),m=getIntent().getIntExtra("view",0),d=getIntent().getIntExtra("debug",0),s=getIntent().getIntExtra("scene",0);
 boolean fixed=getIntent().hasExtra("time");float start=getIntent().getFloatExtra("time",0);yaw=getIntent().getFloatExtra("yaw",180);playing=!fixed;
 LinearLayout root=new LinearLayout(this);root.setOrientation(LinearLayout.HORIZONTAL);root.setBackgroundColor(0xff202b36);
 LinearLayout left=new LinearLayout(this);left.setOrientation(LinearLayout.VERTICAL);root.addView(left,new LinearLayout.LayoutParams(0,-1,1));
 status=label("ADRIAN CHARACTER LAB  /  V4");left.addView(status);
 gl=new GLSurfaceView(this);gl.setEGLContextClientVersion(1);gl.setEGLConfigChooser(8,8,8,8,16,0);gl.setPreserveEGLContextOnPause(true);
 final float initialYaw=yaw;
 gl.setRenderer(new GLSurfaceView.Renderer(){
 public void onSurfaceCreated(GL10 g,EGLConfig c){init(load(g));control(0,a);control(6,m);control(5,d);control(8,s);control(3,initialYaw);control(1,fixed?0:1);control(2,start);}
 public void onSurfaceChanged(GL10 g,int w,int h){size(w,h);}
 public void onDrawFrame(GL10 g){draw();long now=android.os.SystemClock.uptimeMillis();if(now-lastUpdate>100&&queued.compareAndSet(false,true)){lastUpdate=now;float t=time(),len=length();runOnUiThread(()->{try{duration=len;if(!dragging)timeline.setProgress(Math.round(t/len*1000));status.setText(String.format(java.util.Locale.US,"ADRIAN LAB V4   |   %.2f / %.2f s   |   Frame %d",t,len,(int)(t*30)));}finally{queued.set(false);}});}}
 });
 left.addView(gl,new LinearLayout.LayoutParams(-1,0,1));
 timeline=new SeekBar(this);timeline.setContentDescription("Timeline");timeline.setMax(1000);left.addView(timeline);timeline.setOnSeekBarChangeListener(new SeekBar.OnSeekBarChangeListener(){public void onStartTrackingTouch(SeekBar b){dragging=true;playing=false;send(1,0);}public void onStopTrackingTouch(SeekBar b){dragging=false;}public void onProgressChanged(SeekBar b,int p,boolean user){if(user)send(2,Math.min(p/1000f*duration,duration-.0001f));}});
 LinearLayout actions=new LinearLayout(this);left.addView(actions);actions.addView(button("Play / pausa",()->{playing=!playing;send(1,playing?1:0);}));actions.addView(button("-1 frame",()->{playing=false;send(10,-1);}));actions.addView(button("+1 frame",()->{playing=false;send(10,1);}));actions.addView(button("Reiniciar",()->send(2,0)));
 ScrollView scroll=new ScrollView(this);root.addView(scroll,new LinearLayout.LayoutParams(dp(192),-1));panel=new LinearLayout(this);panel.setOrientation(LinearLayout.VERTICAL);panel.setPadding(dp(6),0,dp(6),dp(4));scroll.addView(panel);
 choice("Animação",new String[]{"Parado","Andar","Correr","Pular","Andar agachado","Mira / disparo","Recarga","Andar armado"},a,i->send(0,i));
 choice("Renderizador",new String[]{"V11 - malha","Projeção antiga","Arte inteira (estática)","Comparar: projeção | V11","Comparar: marcha V1 | V2","Comparar: arte antiga | V3","Comparar: juntas antigas | V4"},m,i->send(6,i));
 choice("Arte",new String[]{"V3 modular","V11 antiga"},1,i->send(13,i==0?1:0));
 choice("Articulação",new String[]{"V4 - malha contínua","V11 - segmentos separados"},0,i->send(14,i==0?1:0));
 choice("Movimento",new String[]{"V2 - poses chave","V1 - procedural"},0,i->send(12,i==0?1:0));
 choice("Diagnóstico",new String[]{"Desligado","Ossos + pivôs","Ossos","Pivôs","Malha de textura"},d,i->send(5,i));
 slider("Órbita 360°",360,Math.round(yaw),i->{yaw=i;send(3,i);});slider("Distância",125,25,i->send(4,85+i));slider("Direção do personagem",360,90,i->send(11,i));
 choice("Velocidade",new String[]{"0.25x","0.5x","1x","2x"},2,i->send(7,new float[]{.25f,.5f,1,2}[i]));
 choice("Cenário",new String[]{"Grade livre","Parede e blocos"},s,i->send(8,i));
 CheckBox sh=new CheckBox(this);sh.setText("Sombra");sh.setChecked(true);sh.setTextColor(0xffe2e8f0);sh.setOnCheckedChangeListener((v,on)->send(9,on?1:0));panel.addView(sh);
 setContentView(root);
 }
 @Override protected void onPause(){super.onPause();if(gl!=null)gl.onPause();}
 @Override protected void onResume(){super.onResume();if(gl!=null)gl.onResume();}
}
