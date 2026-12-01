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
 private final java.util.HashSet<Integer> loaded=new java.util.HashSet<>();
 private final Random rng=new Random();
 private SoundPool pool;
 private long lastTone=-1000;
 private boolean muted=false,paused=false;
 synchronized void init(Context c){
  pool=new SoundPool.Builder().setMaxStreams(8).setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_GAME).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build()).build();
  pool.setOnLoadCompleteListener((p,id,status)->{synchronized(this){if(p!=pool)return;if(status==0)loaded.add(id);else Log.e("GTA","AUDIO_LOAD_FAILED "+id);if(loaded.size()==tones.length)Log.i("GTA","AUDIO_READY "+loaded.size());}});
  for(int i=0;i<tones.length;i++)try(AssetFileDescriptor fd=c.getAssets().openFd("tone_"+i+".wav")){tones[i]=pool.load(fd,1);}catch(Exception e){Log.e("GTA","Tone "+i,e);}
 }
 synchronized void play(int id){
  if(pool==null||muted||paused||id<0||id>=tones.length||!loaded.contains(tones[id]))return;
  long now=SystemClock.uptimeMillis();
  boolean loud=id==4||id==5||id==9;
  if(!loud&&now-lastTone<38)return;
  lastTone=now;
  pool.play(tones[id],1f,1f,loud?2:1,0,.92f+rng.nextFloat()*.16f);
 }
 synchronized void setMuted(boolean value){if(muted==value)return;muted=value;if(pool!=null){if(muted||paused)pool.autoPause();else pool.autoResume();}}
 synchronized void pause(){paused=true;if(pool!=null)pool.autoPause();}
 synchronized void resume(){paused=false;if(pool!=null&&!muted)pool.autoResume();}
 synchronized void release(){if(pool!=null){pool.release();pool=null;}loaded.clear();}
}
