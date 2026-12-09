package dev.valepaz.game;

import android.content.Context;
import android.media.AudioAttributes;
import android.media.AudioFormat;
import android.media.AudioTrack;

/** Offline, continuous stereo soundscape. All AudioTrack calls stay on the worker. */
public final class Ambience {
    private static final int RATE = 24000;
    private static final int FRAMES = 480;
    private final Object lock = new Object();
    private volatile boolean playing;
    private volatile float rain,daylight=1,wind=.4f,lakeVolume=.5f,fallVolume;
    private volatile float fallPan,lakePan,spatialBirdPan,birdVolume=1,transmission=1,roofCover;
    private final float[] frogControls=new float[12],frogRead=new float[12];
    private final float[] animalControls=new float[4],animalRead=new float[4];
    private int pendingDoor;
    public void domestic(float[] values){synchronized(lock){System.arraycopy(values,0,animalControls,0,4);}}
    public void door(boolean opening){synchronized(lock){if(playing)pendingDoor=opening?1:2;}}
    public void frogs(float[] values){synchronized(lock){System.arraycopy(values,0,frogControls,0,12);}}
    public void environment(float r,float d,float w,float x,float z){
        environment(r,d,w,x,z,0,0,1,0,1);
    }
    public void environment(float r,float d,float w,float x,float z,float yaw,float inside,float door,float birdPan,float birdGain){
        rain=r;daylight=d;wind=w;float dx=(x-10)/27,dz=(z+13)/17;
        lakeVolume=Math.max(.08f,1-Math.max(0,(float)Math.sqrt(dx*dx+dz*dz)-1)*.8f);
        float fdx=x-10,fdz=z+31;fallVolume=FilamentAcoustics.gain(fdx*fdx+fdz*fdz,9);
        fallPan=FilamentAcoustics.pan(x,z,10,-31,yaw);lakePan=FilamentAcoustics.pan(x,z,10,-13,yaw);
        spatialBirdPan=birdPan;birdVolume=birdGain;transmission=FilamentAcoustics.transmission(inside,door);
        roofCover=FilamentAcoustics.roof(x,z,inside);
    }
    private volatile boolean closed;
    private boolean foreground;
    private boolean muted;
    private Thread worker;
    static final int STEP_EARTH=1,STEP_WOOD=2,STEP_STONE=3,STEP_WATER=4,STEP_GRASS=5;
    // Single-slot mailbox: do not queue stale steps if audio falls behind.
    private int pendingStep;
    private float pendingPan,pendingGain,pendingDepth;

    public void footstep(int surface,float pan,float gain){footstep(surface,pan,gain,.5f);}
    public void footstep(int surface,float pan,float gain,float depth) {
        synchronized(lock) {
            if(!playing)return;
            pendingStep=surface;
            pendingPan=Math.max(-1f,Math.min(1f,pan));
            pendingGain=Math.max(0f,Math.min(1f,gain));
            pendingDepth=Math.max(0f,Math.min(1f,depth));
        }
    }

    private final android.content.res.AssetManager assets;
    public Ambience(Context context) {assets=context.getAssets();}

    public void start() {
        synchronized (lock) {
            if (closed) return;
            foreground = true;
            apply();
        }
    }

    public void stop() {
        synchronized (lock) {
            foreground = false;
            apply();
        }
    }

    public void toggle() {
        synchronized (lock) {
            if (closed) return;
            muted = !muted;
            apply();
        }
    }

    public void close() {
        synchronized (lock) {
            closed = true;
            playing = false;
            pendingStep=0;
            lock.notifyAll();
        }
    }

    private void apply() {
        playing = foreground && !muted && !closed;
        if(!playing){pendingStep=0;pendingDoor=0;}
        if (playing && worker == null) {
            worker = new Thread(this::run, "Vale-Ambience");
            worker.setDaemon(true);
            worker.start();
        }
        lock.notifyAll();
    }

    private void run() {
        Generator sound = new Generator(assets);
        short[] samples = new short[FRAMES * 2];
        final int channelOut = AudioFormat.CHANNEL_OUT_STEREO;
        final int format = AudioFormat.ENCODING_PCM_16BIT;
        while (!closed) {
            synchronized (lock) {
                while (!playing && !closed) {
                    try { lock.wait(); } catch (InterruptedException ignored) {}
                }
            }
            if (closed) return;
            AudioTrack track = null;
            try {
                int minimum = AudioTrack.getMinBufferSize(RATE, channelOut, format);
                if (minimum <= 0) throw new IllegalStateException("Audio output unavailable");
                track = new AudioTrack.Builder()
                    .setAudioAttributes(new AudioAttributes.Builder()
                        .setUsage(AudioAttributes.USAGE_GAME)
                        .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build())
                    .setAudioFormat(new AudioFormat.Builder()
                        .setSampleRate(RATE).setEncoding(format).setChannelMask(channelOut).build())
                    .setTransferMode(AudioTrack.MODE_STREAM)
                    .setBufferSizeInBytes(Math.max(minimum, FRAMES * 4 * 3)).build();
                if (track.getState() != AudioTrack.STATE_INITIALIZED) {
                    throw new IllegalStateException("AudioTrack not initialized");
                }
                sound.fade = 0;
                sound.step=null;
                synchronized(lock){pendingStep=0;}
                track.play();
                while (playing) {
                    synchronized(lock){
                        if(pendingStep!=0){sound.triggerStep(pendingStep,pendingPan,pendingGain,pendingDepth);pendingStep=0;}
                        if(pendingDoor!=0){sound.triggerDoor(pendingDoor);pendingDoor=0;}
                    }
                    synchronized(lock){System.arraycopy(frogControls,0,frogRead,0,12);System.arraycopy(animalControls,0,animalRead,0,4);}
                    sound.render(samples,rain,daylight,wind,lakeVolume,fallVolume,fallPan,lakePan,spatialBirdPan,birdVolume,transmission,roofCover,frogRead,animalRead);
                    int offset = 0;
                    while (offset < samples.length && playing) {
                        int wrote = track.write(samples, offset, samples.length - offset, AudioTrack.WRITE_BLOCKING);
                        if (wrote <= 0) throw new IllegalStateException("Audio output stopped");
                        offset += wrote;
                    }
                }
            } catch (RuntimeException unavailable) {
                // Play can be temporarily unavailable during a device/route switch.
                // Retry slowly; never crash or stall gameplay.
                synchronized (lock) {
                    if (playing) {
                        try { lock.wait(1250); } catch (InterruptedException ignored) {}
                    }
                }
            } finally {
                if (track != null) {
                    try { track.pause(); track.flush(); } catch (RuntimeException ignored) {}
                    try { track.release(); } catch (RuntimeException ignored) {}
                }
            }
        }
    }

    /** Recorded samples only. Missing assets are silent, never synthetic substitutes. */
    private static final class Generator {
        private final short[][] loops=new short[5][];
        private final short[][] calls=new short[3][],doors=new short[2][];
        private final int[] callCursor=new int[6],callWait=new int[6];
        private final float[] callGain=new float[6],callPan=new float[6];
        private short[] doorSample;private int doorCursor;
        private final short[][][] steps=new short[5][4][];
        private final int[] cursor=new int[5];
        private final int[] variation=new int[5];
        private final float[] gain=new float[5],pan=new float[5],target=new float[5],direction=new float[5];
        private short[] step;
        private int stepCursor;
        private float stepGain,stepPan,stepRate=1,stepPosition,exteriorL,exteriorR,room=1;
        double fade;
        Generator(android.content.res.AssetManager assets){
            String[] names={"rain","river","wind","birds","cricket"};
            int loaded=0;
            for(int i=0;i<names.length;i++){loops[i]=load(assets,names[i]);if(loops[i]!=null)loaded++;}
            String[] callNames={"frog","cow","hen"};for(int i=0;i<3;i++){calls[i]=load(assets,callNames[i]);if(calls[i]!=null)loaded++;}
            doors[0]=load(assets,"door_open");doors[1]=load(assets,"door_close");for(short[] d:doors)if(d!=null)loaded++;
            java.util.Arrays.fill(callCursor,-1);
            for(int i=0;i<5;i++)for(int j=0;j<4;j++){steps[i][j]=load(assets,"step"+(i+1)+"_"+j);if(steps[i][j]!=null)loaded++;}
            android.util.Log.i("ValeAudio","RECORDED_AUDIO clips="+loaded+" expected=30");
        }
        private static short[] load(android.content.res.AssetManager assets,String name){
            try(java.io.InputStream in=assets.open("recorded/"+name+".pcm")){
                java.io.ByteArrayOutputStream out=new java.io.ByteArrayOutputStream();
                byte[] b=new byte[8192];int n;
                while((n=in.read(b))!=-1){out.write(b,0,n);if(out.size()>24000*2*65)throw new java.io.IOException("Audio clip too long");}
                byte[] bytes=out.toByteArray();if(bytes.length<200||(bytes.length&1)!=0)throw new java.io.IOException("Invalid PCM");
                short[] pcm=new short[bytes.length/2];
                for(int i=0;i<pcm.length;i++)pcm[i]=(short)((bytes[i*2]&255)|(bytes[i*2+1]<<8));
                return pcm;
            }catch(java.io.IOException e){android.util.Log.w("ValeAudio","Missing recording "+name);return null;}
        }
        private void triggerStep(int type,float pan,float gain,float depth){
            if(type<1||type>5)return;int k=type-1,j=variation[k]++&3;step=steps[k][j];
            stepPosition=0;stepCursor=0;stepGain=gain*.72f;stepPan=pan*.16f;stepRate=.96f+.026f*j;
        }
        private void triggerDoor(int type){doorSample=doors[type-1];doorCursor=0;}
        private static short pcm(float v){return (short)Math.round(32767*Math.max(-1,Math.min(1,v)));}
        private float sample(int i){
            short[] data=loops[i];if(data==null)return 0;
            float v=data[cursor[i]]/32768f;if(++cursor[i]>=data.length)cursor[i]=0;return v;
        }
        private void render(short[] out,float rain,float day,float strength,float lake,float fall,float fallPan,float lakePan,float birdDirection,float birdGain,float transmission,float roof,float[] frogs,float[] animals){
            target[0]=rain*.58f*(1-.48f*roof);
            target[1]=Math.max(fall*.65f,lake*.12f);
            target[2]=strength*.28f*(1-rain*.25f);
            target[3]=day*(1-rain*.9f)*(.09f+.24f*birdGain);
            direction[0]=0;direction[1]=fall>.15f?fallPan:lakePan;direction[2]=0;direction[3]=birdDirection;
            target[4]=(1-day)*(1-rain*.75f)*.20f;direction[4]=0;
            for(int k=0;k<out.length;k+=2){
                room+=.00055f*(transmission-room);
                float left=0,right=0;
                for(int i=0;i<5;i++){
                    gain[i]+=.00055f*(target[i]-gain[i]);pan[i]+=.0015f*(direction[i]-pan[i]);
                    float v=sample(i)*gain[i];left+=v*(1-.56f*pan[i]);right+=v*(1+.56f*pan[i]);
                }
                for(int j=0;j<6;j++){
                    float wanted=j<4?frogs[j*3]*.40f:animals[(j-4)*2]*.45f;
                    float dir=j<4?frogs[j*3+1]:animals[(j-4)*2+1];
                    short[] clip=calls[j<4?0:j-3];
                    callGain[j]+=.0006f*(wanted-callGain[j]);callPan[j]+=.0015f*(dir-callPan[j]);
                    if(callWait[j]>0)callWait[j]--;
                    if(clip!=null&&wanted>.012f&&callCursor[j]<0&&callWait[j]<=0){callCursor[j]=0;callWait[j]=RATE*(j<4?4+j:12+j*3);}
                    if(clip!=null&&callCursor[j]>=0){float v=clip[callCursor[j]++]/32768f*callGain[j];left+=v*(1-.7f*callPan[j]);right+=v*(1+.7f*callPan[j]);if(callCursor[j]>=clip.length)callCursor[j]=-1;}
                }
                float cutoff=.035f+.32f*room;exteriorL+=cutoff*(left-exteriorL);exteriorR+=cutoff*(right-exteriorR);
                left=room*(room*left+(1-room)*exteriorL);right=room*(room*right+(1-room)*exteriorR);
                if(step!=null&&stepPosition<step.length-1){
                    stepCursor=(int)stepPosition;float frac=stepPosition-stepCursor;
                    float v=(step[stepCursor]*(1-frac)+step[stepCursor+1]*frac)/32768f*stepGain;
                    float end=Math.min(1,(step.length-stepPosition)/120f);v*=Math.min(1,stepPosition/48f)*end;
                    left+=v*(1-stepPan);right+=v*(1+stepPan);stepPosition+=stepRate;
                }
                if(doorSample!=null&&doorCursor<doorSample.length){float v=doorSample[doorCursor++]/32768f*.55f;left+=v;right+=v;}
                fade=Math.min(1,fade+.00012);out[k]=pcm((float)(left*fade));out[k+1]=pcm((float)(right*fade));
            }
        }
    }
}
