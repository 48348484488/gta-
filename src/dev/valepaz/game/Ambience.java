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
    void environment(float r,float d,float w,float x,float z){rain=r;daylight=d;wind=w;float dx=(x-10)/27,dz=(z+13)/17;lakeVolume=Math.max(.08f,1-Math.max(0,(float)Math.sqrt(dx*dx+dz*dz)-1)*.8f);float fdx=x-10,fdz=z+31;fallVolume=1/(1+(fdx*fdx+fdz*fdz)/81f);}
    private volatile boolean closed;
    private boolean foreground;
    private boolean muted;
    private Thread worker;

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
            lock.notifyAll();
        }
    }

    private void apply() {
        playing = foreground && !muted && !closed;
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
                track.play();
                while (playing) {
                    sound.render(samples,rain,daylight,wind,lakeVolume,fallVolume);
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

        private double noise() {
            seed ^= seed << 13;
            seed ^= seed >>> 17;
            seed ^= seed << 5;
            return ((seed >>> 8) / 8388608.0) - 1.0;
        }

        private void render(short[] out,float rain,float day,float strength,float lake,float fall) {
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
                air += fall*(.16*(fast-body)+.14*(body-bass));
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
                bird*=day*(1-rain*.9);ripple*=lake;double rainL=rain*.065*(b-near),rainR=rain*.065*(c-far);double cricket=(1-day)*(1-rain)*.012*Math.sin(clockSeconds*TAU*4100)*Math.pow(Math.max(0,Math.sin(clockSeconds*7.4)),8);
                out[i] = (short) (32767 * fade * (air + rainL + cricket + grass * near + ripple * (.82 * near + .17 * far)
                        + bird * (.75 - .35 * birdPan)));
                out[i + 1] = (short) (32767 * fade * (air + rainR + cricket + grass * far + ripple * (.56 * far + .28 * near)
                        + bird * (.75 + .35 * birdPan)));
            }
        }
    }
}
