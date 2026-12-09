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

    public Ambience(Context context) {}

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
        if(!playing)pendingStep=0;
        if (playing && worker == null) {
            worker = new Thread(this::run, "Vale-Ambience");
            worker.setDaemon(true);
            worker.start();
        }
        lock.notifyAll();
    }

    private void run() {
        Generator sound = new Generator();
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
                sound.stepAge=sound.stepLength;
                synchronized(lock){pendingStep=0;}
                track.play();
                while (playing) {
                    synchronized(lock){
                        if(pendingStep!=0){sound.triggerStep(pendingStep,pendingPan,pendingGain,pendingDepth);pendingStep=0;}
                    }
                    synchronized(lock){System.arraycopy(frogControls,0,frogRead,0,12);}
                    sound.render(samples,rain,daylight,wind,lakeVolume,fallVolume,fallPan,lakePan,spatialBirdPan,birdVolume,transmission,roofCover,frogRead);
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

    private static final class Generator {
        private static final double TAU = 2.0 * Math.PI;
        private int seed = (int) System.nanoTime() | 1;
        private double fast, body, bass, near, far, clockSeconds;
        private double waveTime, nextWave = 1.25, waveDuration = 1.30;
        private double nextBird = 2.4, birdTime, birdDuration, birdFreq, birdPan, phase;
        private int notes;
        double fade;
        private double smoothTransmission=1,smoothRoof,smoothFallPan,smoothLakePan,smoothBirdPan,smoothBirdGain=1;
        private double exteriorL,exteriorR,roofNoise;
        private int stepType;
        private double stepAge,stepLength,stepPan,stepGain,stepPitch,stepPhase,stepLow,stepHigh;

        private void triggerStep(int type,float pan,float gain,float depth){
            stepType=type;stepAge=0;stepPan=pan*.28;stepGain=gain*(.88+.12*noise());
            stepPitch=1+.12*noise();stepPhase=stepLow=stepHigh=0;
            stepLength=type==STEP_WATER?.19+.22*depth:type==STEP_GRASS?.22:.18;
        }
        // Procedural heel impact plus material-specific transient and toe release.
        private double stepSample(double dt){
            if(stepAge>=stepLength)return 0;
            stepAge+=dt;
            double t=stepAge,q=t/stepLength;
            double n=noise();
            stepLow+=.075*(n-stepLow);stepHigh+=.48*(n-stepHigh);
            double grit=stepHigh-stepLow, hiss=n-stepHigh;
            double onset=Math.min(1,t/.004), tail=Math.max(0,1-q);
            double heel=onset*Math.exp(-t*35), toe=Math.exp(-Math.pow((q-.62)*8,2))*tail;
            double freq=stepType==STEP_WOOD?112:stepType==STEP_STONE?178:78;
            stepPhase+=TAU*freq*stepPitch*(1-.28*q)*dt;
            double impact=Math.sin(stepPhase), sample;
            switch(stepType){
                case STEP_WOOD: sample=heel*(.14*impact+.055*grit)+toe*.025*hiss;break;
                case STEP_STONE: sample=heel*(.07*impact+.17*grit+.055*hiss)+toe*.04*grit;break;
                case STEP_WATER: sample=heel*(.07*stepLow+.12*grit)+tail*tail*(.10*hiss+.04*grit)+toe*.075*hiss;break;
                case STEP_GRASS: sample=heel*(.055*impact+.07*grit)+tail*tail*.075*hiss+toe*.045*grit;break;
                default: sample=heel*(.085*impact+.12*grit)+toe*(.07*grit+.024*hiss);
            }
            return sample*stepGain*onset*tail;
        }
        private static short pcm(double value){
            return (short)Math.round(32767*Math.max(-1,Math.min(1,value)));
        }

        private double noise() {
            seed ^= seed << 13;
            seed ^= seed >>> 17;
            seed ^= seed << 5;
            return ((seed >>> 8) / 8388608.0) - 1.0;
        }

        private final double[] frogPhase=new double[4],frogGain=new double[4],frogPan=new double[4];
        private void render(short[] out,float rain,float day,float strength,float lake,float fall,float fallPan,float lakePan,float birdDirection,float birdGain,float transmission,float roof,float[] frogs) {
            final double dt = 1.0 / RATE;
            double wind = strength*(.56 + .23 * Math.sin(clockSeconds * .78) +
                                .12 * Math.sin(clockSeconds * .28 + .4));
            for (int i = 0; i < out.length; i += 2) {
                clockSeconds += dt;
                fade = Math.min(1, fade + dt * 2.8);
                double a = noise(), b = noise(), c = noise();
                fast += .27 * (a - fast);
                body += .039 * (a - body);
                bass += .0038 * (body - bass);
                near += .40 * (b - near);
                far += .21 * (c - far);

                // Slowly evolving wind and grass rustle, with no exact loop.
                double air = wind * (.128 * (body - bass) + .044 * (fast - body));
                double cascade=fall*(.16*(fast-body)+.14*(body-bass));
                double grass = .020 * wind;

                if (clockSeconds >= nextWave) {
                    waveTime = 0;
                    waveDuration = .73 + (noise() + 1) * .52;
                    nextWave = clockSeconds + waveDuration + .15 + (noise() + 1) * .48;
                }
                waveTime += dt;
                double ripple = 0;
                if (waveTime < waveDuration && clockSeconds > 1.25) {
                    double q = waveTime / waveDuration;
                    double lap = Math.sin(Math.PI * q);
                    ripple = .055 * lap * lap * (.77 + .23 * Math.sin(q * 43));
                }

                if (clockSeconds >= nextBird) {
                    notes = 1 + (int) ((noise() + 1) * 1.46);
                    birdTime = 0;
                    birdDuration = .072 + (noise() + 1) * .039;
                    birdFreq = 1830 + 490 * noise();
                    birdPan = noise() * .78;
                    phase = 0;
                    nextBird = clockSeconds + 3.6 + (noise() + 1) * 2.85;
                }
                double bird = 0;
                if (notes > 0) {
                    birdTime += dt;
                    if (birdTime < birdDuration) {
                        double x = birdTime / birdDuration;
                        double envelope = Math.sin(Math.PI * x);
                        phase += TAU * (birdFreq + 820 * x - 1030 * x * x
                                + 24 * Math.sin(x * 26)) * dt;
                        bird = .022 * envelope * envelope *
                                (Math.sin(phase) + .19 * Math.sin(phase * 2)) + .002 * a * envelope;
                    } else if (birdTime >= birdDuration + .084) {
                        notes--;
                        birdTime = 0;
                        phase = 0;
                        birdFreq += 135 + noise() * 225;
                    }
                }
                // Smooth control signals per sample to prevent clicks on head turns or doors.
                smoothTransmission+=.00055*(transmission-smoothTransmission);
                smoothRoof+=.00055*(roof-smoothRoof);
                smoothFallPan+=.0015*(fallPan-smoothFallPan);smoothLakePan+=.0015*(lakePan-smoothLakePan);
                smoothBirdPan+=.0015*(birdDirection-smoothBirdPan);smoothBirdGain+=.00055*(birdGain-smoothBirdGain);
                bird*=day*(1-rain*.9)*smoothBirdGain;ripple*=lake;
                double rainL=rain*.065*(b-near),rainR=rain*.065*(c-far);
                double cricket=(1-day)*(1-rain)*.012*Math.sin(clockSeconds*TAU*4100)*Math.pow(Math.max(0,Math.sin(clockSeconds*7.4)),8);
                double left=air+cascade*(1-.65*smoothFallPan)+rainL*(1-smoothRoof*.85)+cricket+grass*near+
                    ripple*(.82*near+.17*far)*(1-.45*smoothLakePan)+bird*(.75-.45*smoothBirdPan);
                double right=air+cascade*(1+.65*smoothFallPan)+rainR*(1-smoothRoof*.85)+cricket+grass*far+
                    ripple*(.56*far+.28*near)*(1+.45*smoothLakePan)+bird*(.75+.45*smoothBirdPan);
                for(int j=0;j<4;j++){
                    int k=j*3;frogGain[j]+=.0009*(frogs[k]-frogGain[j]);frogPan[j]+=.0015*(frogs[k+1]-frogPan[j]);
                    if(frogGain[j]<.00001)continue;
                    double rate=4.1+j*.6;double pulse=Math.max(0,Math.sin(clockSeconds*TAU*rate+j*1.9));
                    frogPhase[j]+=TAU*Math.max(300,frogs[k+2])*dt;if(frogPhase[j]>TAU)frogPhase[j]-=TAU;
                    double voice=.065*frogGain[j]*pulse*pulse*(Math.sin(frogPhase[j])+.36*Math.sin(2*frogPhase[j])+.12*(fast-body));
                    left+=voice*(1-.7*frogPan[j]);right+=voice*(1+.7*frogPan[j]);
                }
                // Enclosed exterior sound is attenuated and low-pass filtered. Local footsteps stay clear.
                double cutoff=.035+.32*smoothTransmission;
                exteriorL+=cutoff*(left-exteriorL);exteriorR+=cutoff*(right-exteriorR);
                double blend=1-smoothTransmission;
                left=smoothTransmission*(left*(1-blend)+exteriorL*blend);
                right=smoothTransmission*(right*(1-blend)+exteriorR*blend);
                // A separate, dull wooden-roof rain texture uses existing noise streams.
                roofNoise+=.025*(a-roofNoise);
                double roofRain=rain*smoothRoof*(.14*(body-bass)+.075*(fast-roofNoise));
                double step=stepSample(dt);
                out[i]=pcm(fade*(left+roofRain+step*(1-stepPan)));
                out[i+1]=pcm(fade*(right+roofRain+step*(1+stepPan)));
            }
        }
    }
}
