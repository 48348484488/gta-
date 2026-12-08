package com.urbanpixel.gtanative;
import android.content.Context;
import android.content.res.AssetFileDescriptor;
import android.media.AudioAttributes;
import android.media.SoundPool;
import android.os.SystemClock;
import android.util.Log;
import java.util.Random;

// Original RetroSynthAudio gain gate (38 ms), pitch jitter (.92 to 1.08) and tones.
final class RetroAudio {
 private final int[] tones=new int[13];
 private final int[][] engine=new int[4][2];
 private final int[][] streams=new int[2][2];
 private final int[] voiceFamily={-1,-1},voiceCar={-1,-1};
 private final float[] rpm={.18f,.18f},load={0,0},gain={0,0},pan={0,0};
 private final java.util.HashSet<Integer> loaded=new java.util.HashSet<>();
 private final Random rng=new Random();
 private SoundPool pool;
 private long lastTone=-1000;
 private boolean muted=false,paused=false,tonesLogged=false,enginesLogged=false;
 synchronized void init(Context c){
  pool=new SoundPool.Builder().setMaxStreams(12).setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_GAME).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build()).build();
  pool.setOnLoadCompleteListener((p,id,status)->{synchronized(this){if(p!=pool)return;if(status==0)loaded.add(id);else Log.e("GTA","AUDIO_LOAD_FAILED "+id);int ready=0,engineReady=0;for(int t:tones)if(t!=0&&loaded.contains(t))ready++;for(int[] pair:engine)for(int t:pair)if(t!=0&&loaded.contains(t))engineReady++;if(ready==tones.length&&!tonesLogged){tonesLogged=true;Log.i("GTA","AUDIO_READY "+ready);}if(engineReady==8&&!enginesLogged){enginesLogged=true;Log.i("GTA","ENGINE_AUDIO_READY 8");}}});
  for(int i=0;i<tones.length;i++)try(AssetFileDescriptor fd=c.getAssets().openFd("tone_"+i+".wav")){tones[i]=pool.load(fd,1);}catch(Exception e){Log.e("GTA","Tone "+i,e);}
  for(int f=0;f<4;f++)for(int l=0;l<2;l++)try(AssetFileDescriptor fd=c.getAssets().openFd("engine_"+f+"_"+l+".wav")){engine[f][l]=pool.load(fd,1);}catch(Exception e){Log.e("GTA","Engine "+f+"/"+l,e);}
 }
 private void stopVoice(int i){if(pool!=null)for(int l=0;l<2;l++){if(streams[i][l]!=0)pool.stop(streams[i][l]);streams[i][l]=0;}voiceCar[i]=voiceFamily[i]=-1;gain[i]=0;}
 private void stopEngines(){for(int i=0;i<2;i++)stopVoice(i);}
 private static float clamp(float v,float a,float b){return Math.max(a,Math.min(b,v));}
 // Two prioritized voices, each with an idle/load crossfade. Packet: id,family,rpm,load,gain,pan.
 synchronized void updateEngines(float[] data){
  if(pool==null||muted||paused||data==null){stopEngines();return;}
  for(int i=0;i<2;i++){
   int o=i*6;
   if(data.length<o+6||data[o]<0||data[o+4]<.006f){stopVoice(i);continue;}
   int id=(int)data[o],f=(int)data[o+1];
   if(f<0||f>=4||!loaded.contains(engine[f][0])||!loaded.contains(engine[f][1])){stopVoice(i);continue;}
   if(voiceCar[i]!=id||voiceFamily[i]!=f||streams[i][0]==0||streams[i][1]==0){
    stopVoice(i);voiceCar[i]=id;voiceFamily[i]=f;rpm[i]=data[o+2];load[i]=data[o+3];pan[i]=data[o+5];
    for(int l=0;l<2;l++)streams[i][l]=pool.play(engine[f][l],0,0,3,-1,1f);
   }
   rpm[i]+=(data[o+2]-rpm[i])*.28f;load[i]+=(data[o+3]-load[i])*.28f;
   gain[i]+=(data[o+4]-gain[i])*.28f;pan[i]+=(data[o+5]-pan[i])*.28f;
   float rate=clamp(.55f+rpm[i]*1.45f,.5f,2f),p=clamp(pan[i],-1,1);
   float left=(float)Math.sqrt((1-p)*.5f),right=(float)Math.sqrt((1+p)*.5f);
   for(int l=0;l<2;l++){
    float weight=(float)Math.sqrt(l==0?1-load[i]:load[i]),vol=clamp(gain[i]*weight,0,1);
    if(streams[i][l]!=0){pool.setRate(streams[i][l],rate);pool.setVolume(streams[i][l],vol*left,vol*right);}
   }
  }
 }
 synchronized void play(int id){
  if(pool==null||muted||paused||id<0||id>=tones.length||!loaded.contains(tones[id]))return;
  long now=SystemClock.uptimeMillis();
  boolean loud=id==4||id==5||id==9;
  if(!loud&&now-lastTone<38)return;
  lastTone=now;
  pool.play(tones[id],1f,1f,loud?2:1,0,.92f+rng.nextFloat()*.16f);
 }
 synchronized void setMuted(boolean value){if(muted==value)return;muted=value;if(muted)stopEngines();if(pool!=null){if(muted||paused)pool.autoPause();else pool.autoResume();}}
 synchronized void pause(){paused=true;stopEngines();if(pool!=null)pool.autoPause();}
 synchronized void resume(){paused=false;if(pool!=null&&!muted)pool.autoResume();}
 synchronized void release(){stopEngines();if(pool!=null){pool.release();pool=null;}loaded.clear();}
}
