package dev.valepaz.experimental;

import android.app.Activity;
import android.os.Bundle;
import android.os.SystemClock;
import android.view.Choreographer;
import android.view.MotionEvent;
import android.view.SurfaceHolder;
import android.view.SurfaceView;
import android.widget.FrameLayout;
import android.widget.TextView;
import android.view.Gravity;
import android.view.WindowManager;
import android.graphics.Color;
import com.google.android.filament.*;
import com.google.android.filament.gltfio.Gltfio;
import java.io.InputStream;
import java.nio.ByteBuffer;
import dev.valepaz.game.FilamentWalk;
import dev.valepaz.game.FilamentSteps;
import dev.valepaz.game.FilamentQuality;
import dev.valepaz.game.Ambience;

/** Standalone Android validation app; no changes to the original gameplay renderer. */
public final class FilamentActivity extends Activity implements SurfaceHolder.Callback, Choreographer.FrameCallback {
    private Engine engine;
    private Renderer renderer;
    private com.google.android.filament.View view;
    private Scene scene;
    private Camera camera;
    private SwapChain swap;
    private ValeSky atmosphere;
    private IndirectLight ambient;
    private ValeFilamentWorld world;
    private ValeLake lake;
    private ValePuddles puddles;
    private ValeReflection reflection;
    private boolean reflectionAllowed;
    private float currentRain;
    private final dev.valepaz.game.FilamentWetness surfaceWetness=new dev.valepaz.game.FilamentWetness();
    private final float[] lakeSunVisibility={1,1,1,1};
    private float lastSunReport=-100;
    private double measuredFps;
    private final FilamentQuality quality=new FilamentQuality();
    private android.os.PowerManager power;
    private int callbacks,skipped,metricWindows;
    private long cpuTotalNs,cpuMaxNs;
    private ValeFauna fauna;
    private boolean saveEcology;
    private void saveEcology(){
        if(!saveEcology||fauna==null)return;
        android.util.AtomicFile file=new android.util.AtomicFile(new java.io.File(getFilesDir(),"ecosystem-v1.bin"));
        java.io.FileOutputStream out=null;
        try{byte[] bytes=fauna.snapshot();if(bytes==null)return;out=file.startWrite();out.write(bytes);file.finishWrite(out);out=null;android.util.Log.i("ValeFilament","ECOSYSTEM_SAVED bytes="+bytes.length);}
        catch(java.io.IOException ex){if(out!=null)file.failWrite(out);android.util.Log.w("ValeFilament","Ecology save failed",ex);}
    }
    private ValeRain rainEffect;
    private TextView status,doorButton;
    private int cameraEntity,sun,lamp;
    private int pose,weather;
    private int doorEndpoint=1;
    private final com.google.android.filament.View.FogOptions fog=new com.google.android.filament.View.FogOptions();
    private float lastClimate=-1;
    private final dev.valepaz.game.FilamentExposure eyeAdaptation=new dev.valepaz.game.FilamentExposure();
    private float cabinFloor,appliedExposure=-100,lastExposureReport=-100;
    private final float[] birdAudioPose=new float[3],frogAudioPose=new float[20],frogAudioControls=new float[12],domesticPose=new float[3],domesticControls=new float[4];
    private float lastAudioUpdate=-100;
    private final float[] moon=new float[5];
    private float lastMoonReport=-100;
    private boolean resumed,posted;
    private int width,height,frames;
    private SurfaceView renderSurface;
    private int requestedW,requestedH;
    private boolean lastFrameAccepted=true;
    private int rejectedRun,maxRejectedRun;
    private long movementNs;
    private int surfaceChanges,cameraUpdates;
    private String activeBackend="vulkan";
    private boolean preparingShaders;
    private int warmRemaining;
    private final android.os.Handler warmHandler=new android.os.Handler(android.os.Looper.getMainLooper());
    private long warmStarted;
    private void finishWarmup(boolean timeout){
        if(!preparingShaders)return;
        preparingShaders=false;
        android.util.Log.i("ValeFilament","SHADER_WARMUP "+(timeout?"timeout":"complete")+" remaining="+warmRemaining+" ms="+(SystemClock.elapsedRealtime()-warmStarted));
        if(ready){status.setText("Filament | iniciando...");resetMetrics();schedule();}
    }
    private float gestureYaw,gesturePitch;
    private float renderedYaw=Float.NaN,renderedPitch;
    private double renderedX,renderedY,renderedZ;
    private long lastCameraInput;
    private void commitCamera(){
        // Preserve input yaw/pitch for interactions; reflections use the rendered pose.
        float visualPitch=Math.max(-1.48f,Math.min(1.48f,pitch+steps.pitchOffset()));
        if(yaw==renderedYaw&&visualPitch==renderedPitch&&eye[0]==renderedX&&eye[1]==renderedY&&eye[2]==renderedZ)return;
        double cp=Math.cos(visualPitch);
        camera.lookAt(eye[0],eye[1],eye[2],eye[0]+Math.sin(yaw)*cp,eye[1]+Math.sin(visualPitch),eye[2]-Math.cos(yaw)*cp,0,1,0);
        renderedX=eye[0];renderedY=eye[1];renderedZ=eye[2];renderedYaw=yaw;renderedPitch=visualPitch;cameraUpdates++;
    }
    private long simulationNs,reflectionNs,renderNs;
    private int profileFrames;
    private void resizeRenderBuffer(){
        if(renderSurface==null)return;
        int w=renderSurface.getWidth(),h=renderSurface.getHeight();if(w<=0||h<=0)return;
        int limit=FilamentQuality.bufferLongEdge(quality.mode()==FilamentQuality.AUTO?FilamentQuality.MEDIUM:quality.tier());float scale=Math.min(1f,limit/(float)Math.max(w,h));
        int rw=Math.max(2,Math.round(w*scale)),rh=Math.max(2,Math.round(h*scale));
        if(rw==requestedW&&rh==requestedH)return;
        requestedW=rw;requestedH=rh;renderSurface.getHolder().setFixedSize(rw,rh);
        android.util.Log.i("ValeFilament","RENDER_BUFFER "+rw+"x"+rh+" display="+w+"x"+h);
    }
    private long submittedFrames;
    private boolean ready,firstFrameComplete;
    private long start,windowStart;
    private float yaw=.24f,pitch=-.105f,lastX,lastY;
    private final FilamentWalk walk=new FilamentWalk();
    private final FilamentSteps steps=new FilamentSteps();
    private final dev.valepaz.game.FilamentWaterSteps waterSteps=new dev.valepaz.game.FilamentWaterSteps();
    private final float[] waterImpulses=new float[12];
    private Ambience audio;
    private int walkPointer=-1,lookPointer=-1;
    private float stickX,stickY,forward,strafe,gestureStartX,gestureStartZ;
    private boolean walking;
    private long lastWalkNanos;
    private final double[] eye={-26,4.22,29};
    private void selectPose(int index){
        pose=Math.max(0,Math.min(5,index));
        double[][] poses={{-26,4.22,29,.24,-.105},{-29.8,3.82,8.3,.12,-.24},{-29.35,3.97,4.05,-.30,-.20},{-14,3.45,6,1.02,-.40},{-29.05,4,6.2,0,-.15},{-30.6,4,6.12,-Math.PI/2,-.20}};
        double[] p=poses[pose];
        eye[0]=p[0];eye[1]=p[1];eye[2]=p[2];yaw=(float)p[3];pitch=(float)p[4];
        walk.reset((float)eye[0],(float)eye[2],(float)eye[1]);walking=false;steps.reset();waterSteps.reset();
    }
    private static float smooth(float a,float b,float x){
        float t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);
    }
    private float applyClimate(float seconds){
        float hour=(17+seconds/30)%24,phase=(seconds%210)/210;
        float rain=smooth(.32f,.46f,phase)*(1-smooth(.72f,.90f,phase));
        float seasonDays=fauna==null?0:fauna.calendarDays();
        if(weather==0)rain=dev.valepaz.game.Fauna.seasonalRain(seasonDays,rain);
        if(weather==1){hour=12;rain=0;}else if(weather==2){hour=17;rain=0;}else if(weather==3){hour=22;rain=0;}else if(weather==4){hour=15;rain=1;}
        currentRain=rain;
        double a=(hour-6)*Math.PI/12;
        float x=(float)(.45*Math.cos(a)-.10*Math.sin(a)),y=(float)(.85*Math.sin(a)),z=(float)(.88*Math.cos(a)-.12*Math.sin(a));
        float l=(float)Math.sqrt(x*x+y*y+z*z);x/=l;y/=l;z/=l;
        float day=smooth(-.15f,.22f,y),warm=(1-smooth(.12f,.65f,y))*day*(1-rain);
        float r=((.18f*(1-rain)+.16f*rain)*(1-warm*.6f)+.48f*warm*.6f)*day+.009f*(1-day);
        float g=((.27f*(1-rain)+.19f*rain)*(1-warm*.6f)+.20f*warm*.6f)*day+.015f*(1-day);
        float b=((.42f*(1-rain)+.23f*rain)*(1-warm*.6f)+.075f*warm*.6f)*day+.032f*(1-day);
        // Update slow atmospheric parameters at 5 Hz, wind at frame rate.
        if(lastClimate<0||seconds-lastClimate>=.2f){
            dev.valepaz.game.FilamentMoon.sample(hour,weather==0?(17+seconds/30)/24:0,moon);
            float moonlight=dev.valepaz.game.FilamentMoon.light(moon,day,rain);
            if(atmosphere!=null){atmosphere.update(seconds,r,g,b,x,y,z,day,rain,warm);atmosphere.setMoon(moon);}
            if(seconds-lastMoonReport>=10){lastMoonReport=seconds;android.util.Log.i("ValeFilament",String.format(java.util.Locale.US,"MOON_STATE elevation=%.3f illumination=%.3f phase=%.3f",moon[1],moonlight,.5f+.5f*moon[3]));}
            LightManager lm=engine.getLightManager();int li=lm.getInstance(sun);
            float solar=80000*smooth(0,.12f,y)*(1-.76f*rain);
            // One existing light and shadow map; artistic night exposure, not calibrated lunar lux.
            if(y<=0){lm.setDirection(li,-moon[0],-moon[1],-moon[2]);lm.setColor(li,.59f,.73f,1);lm.setIntensity(li,180*moonlight);}
            else {lm.setDirection(li,-x,-y,-z);lm.setColor(li,1,.94f-.27f*warm,.84f-.43f*warm);lm.setIntensity(li,solar);}
            ambient.setIntensity(1000+1200*moonlight+25000*day*(1-.30f*rain));
            lm.setIntensity(lm.getInstance(lamp),1200+1800*(1-day));
            fog.enabled=true;fog.distance=7f;fog.cutOffDistance=350;fog.maximumOpacity=.70f+.12f*rain;fog.height=0;
            fog.inScatteringSize=-1;fog.inScatteringStart=0; // Directional scattering ignores terrain occlusion.
            fog.heightFalloff=.10f;fog.density=.0038f+.012f*rain;
            fog.color[0]=r;fog.color[1]=g;fog.color[2]=b;
            view.setFogOptions(fog);
            // Camera exposure is adapted smoothly below, independently of the climate tick.
            float wet=surfaceWetness.update(seconds,rain,weather==4);
            if(world!=null){world.updateFarLighting(day,rain);world.updateWetness(wet);world.updateInterior(day,rain,walk.doorOpen());}
            if(puddles!=null)puddles.setWetness(wet);
            dev.valepaz.game.FilamentSunVisibility.lake(x,y,z,lakeSunVisibility);
            if(lake!=null)lake.setSunVisibility(lakeSunVisibility);
            if(seconds-lastSunReport>=10){lastSunReport=seconds;if(fauna!=null)android.util.Log.i("ValeFilament",String.format(java.util.Locale.US,"SEASON_STATE days=%.3f wet=%.3f tempC=%.1f waterReserve=%.3f",seasonDays,dev.valepaz.game.Fauna.seasonalWetness(seasonDays),fauna.temperature(),fauna.waterReserve()));android.util.Log.i("ValeFilament",String.format(java.util.Locale.US,"SUN_HORIZON lake=%.2f,%.2f,%.2f,%.2f elevation=%.3f",lakeSunVisibility[0],lakeSunVisibility[1],lakeSunVisibility[2],lakeSunVisibility[3],y));}
            lastClimate=seconds;
        }
        float inside=dev.valepaz.game.FilamentExposure.interior((float)eye[0],(float)eye[1],(float)eye[2],cabinFloor);
        float target=dev.valepaz.game.FilamentExposure.target(day,rain,inside,walk.doorOpen());
        float stops=eyeAdaptation.update(seconds,target);
        if(Math.abs(stops-appliedExposure)>.01f){appliedExposure=stops;camera.setExposure(16,1f/125,dev.valepaz.game.FilamentExposure.iso(stops));}
        if(seconds-lastExposureReport>=5){lastExposureReport=seconds;android.util.Log.i("ValeFilament",String.format(java.util.Locale.US,"EYE_ADAPTATION inside=%.3f stops=%.3f target=%.3f",inside,stops,target));}
        float wind=.36f+.17f*(float)Math.sin(seconds*.29f)+.43f*rain;
        if(world!=null)world.updateCascade(seconds,day,rain);

        if(rainEffect!=null)rainEffect.update((float)eye[0],(float)eye[1],(float)eye[2],yaw,seconds,wind,rain);
        if(fauna!=null)fauna.update(seconds,day,rain,(float)eye[0],(float)eye[2]);
        if(audio!=null&&seconds-lastAudioUpdate>=.1f){
            lastAudioUpdate=seconds;
            float px=(float)eye[0],pz=(float)eye[2],birdPan=0,birdGain=0;
            if(fauna!=null&&fauna.nearestBird(px,pz,birdAudioPose)){
                float dx=birdAudioPose[0]-px,dy=birdAudioPose[1]-(float)eye[1],dz=birdAudioPose[2]-pz;
                birdGain=dev.valepaz.game.FilamentAcoustics.gain(dx*dx+dy*dy+dz*dz,24);
                birdPan=dev.valepaz.game.FilamentAcoustics.pan(px,pz,birdAudioPose[0],birdAudioPose[2],yaw);
            }
            audio.environment(rain,day,wind,px,pz,yaw,inside,walk.doorOpen(),birdPan,birdGain);
            if(fauna!=null){fauna.frogCalls(px,pz,frogAudioPose);for(int j=0;j<4;j++){int fa=j*5,k=j*3;float dx=frogAudioPose[fa]-px,dz=frogAudioPose[fa+1]-pz;frogAudioControls[k]=frogAudioPose[fa+2]*dev.valepaz.game.FilamentAcoustics.gain(dx*dx+dz*dz,8);frogAudioControls[k+1]=dev.valepaz.game.FilamentAcoustics.pan(px,pz,frogAudioPose[fa],frogAudioPose[fa+1],yaw);frogAudioControls[k+2]=frogAudioPose[fa+3];}audio.frogs(frogAudioControls);
                for(int j=0;j<2;j++){int k=j*2;domesticControls[k]=0;domesticControls[k+1]=0;if(fauna.nearestDomestic(j==0?0:4,px,pz,domesticPose)){float dx=domesticPose[0]-px,dz=domesticPose[2]-pz;domesticControls[k]=dev.valepaz.game.FilamentAcoustics.gain(dx*dx+dz*dz,6);domesticControls[k+1]=dev.valepaz.game.FilamentAcoustics.pan(px,pz,domesticPose[0],domesticPose[2],yaw);}}audio.domestic(domesticControls);}
        }
        if(lake!=null&&fauna!=null){lake.setLevel(fauna.lakeLevel());walk.setWaterLevel(lake.level());lake.setCatchment(fauna.turbidity(),fauna.discharge());}
        if(lake!=null){lake.setWaterSteps(waterSteps.sample(seconds,waterImpulses),waterImpulses);lake.update(seconds,wind,day,rain,x,y,z,(float)eye[0],(float)eye[1],(float)eye[2]);}
        if(puddles!=null)puddles.update(seconds,day,rain,(float)eye[0],(float)eye[1],(float)eye[2]);
        return wind;
    }
    @Override public void onCreate(Bundle b){
        super.onCreate(b);
        selectPose(getIntent().getIntExtra("pose",0));
        cabinFloor=dev.valepaz.game.FilamentExposure.cabinFloor();
        weather=Math.max(0,Math.min(4,getIntent().getIntExtra("weather",0)));
        reflectionAllowed=getIntent().getIntExtra("reflection",1)!=0;
        quality.setMode(getIntent().getIntExtra("quality",FilamentQuality.AUTO));
        power=(android.os.PowerManager)getSystemService(POWER_SERVICE);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        getWindow().getDecorView().setSystemUiVisibility(5894);
        FrameLayout root=new FrameLayout(this);
        SurfaceView surface=new SurfaceView(this);renderSurface=surface;
        surface.addOnLayoutChangeListener((v,l,t,r,bottom,ol,ot,or,ob)->resizeRenderBuffer());
        root.addView(surface,new FrameLayout.LayoutParams(-1,-1));
        status=new TextView(this);status.setTextColor(Color.WHITE);status.setBackgroundColor(0x99000000);
        status.setPadding(12,8,12,8);status.setText("Filament | carregando...");
        FrameLayout.LayoutParams p=new FrameLayout.LayoutParams(-2,-2,Gravity.TOP|Gravity.LEFT);root.addView(status,p);
        doorButton=new TextView(this);doorButton.setTextColor(Color.WHITE);doorButton.setBackgroundColor(0xaa202020);doorButton.setPadding(24,16,24,16);
        FrameLayout.LayoutParams dp=new FrameLayout.LayoutParams(-2,-2,Gravity.BOTTOM|Gravity.RIGHT);dp.setMargins(0,0,24,24);root.addView(doorButton,dp);
        doorButton.setVisibility(android.view.View.GONE);doorButton.setOnClickListener(v->{
            if(!ready)return;
            int action=walk.interact(yaw);
            if(action==FilamentWalk.DOOR&&audio!=null)audio.door(walk.doorLabel().equals("Fechar porta"));
            if(action==FilamentWalk.DOOR)android.util.Log.i("ValeFilament","DOOR_TARGET "+walk.doorLabel());
            else if(action!=FilamentWalk.NONE){
                clearInput();walking=true;
                if(walk.seated()){yaw=(float)Math.PI;pitch=0;}
                android.util.Log.i("ValeFilament",String.format(java.util.Locale.US,"SEAT_ACTION %d seated=%s x=%.4f z=%.4f",action,walk.seated(),walk.x(),walk.z()));
            }
        });
        status.setOnLongClickListener(v->{if(ready)showQuality();return true;});
        setContentView(root);
        try{
            Filament.init();Gltfio.init();
            String backend=getIntent().getStringExtra("backend");
            if(backend==null)backend=getPreferences(MODE_PRIVATE).getString("backend","POCO".equalsIgnoreCase(android.os.Build.BRAND)?"opengl":"vulkan");
            activeBackend="opengl".equals(backend)?"opengl":"vulkan";
            Engine.Backend selected="opengl".equals(activeBackend)?Engine.Backend.OPENGL:Engine.Backend.VULKAN;
            android.util.Log.i("ValeFilament","Requested backend "+selected);
            engine=Engine.create(selected);
            android.util.Log.i("ValeFilament","Engine created: "+selected);
            renderer=engine.createRenderer();view=engine.createView();scene=engine.createScene();
            cameraEntity=EntityManager.get().create();camera=engine.createCamera(cameraEntity);
            camera.setExposure(16,1f/125,100);
            view.setScene(scene);view.setCamera(camera);view.setVisibleLayers(255,15);
            view.setAntiAliasing(com.google.android.filament.View.AntiAliasing.FXAA);
            com.google.android.filament.View.AmbientOcclusionOptions ao=new com.google.android.filament.View.AmbientOcclusionOptions();
            ao.enabled=true;view.setAmbientOcclusionOptions(ao);
            com.google.android.filament.View.BloomOptions bloom=new com.google.android.filament.View.BloomOptions();
            bloom.enabled=true;view.setBloomOptions(bloom);
            try(InputStream in=getAssets().open("sky.filamat")){
                java.io.ByteArrayOutputStream bytes=new java.io.ByteArrayOutputStream();byte[] buf=new byte[16384];int n;
                while((n=in.read(buf))!=-1){bytes.write(buf,0,n);if(bytes.size()>8*1024*1024)throw new IllegalStateException("Sky material too large");}
                ByteBuffer payload=ByteBuffer.allocateDirect(bytes.size());payload.put(bytes.toByteArray()).flip();atmosphere=new ValeSky(engine,scene,payload);
            }
            ambient=new IndirectLight.Builder().irradiance(1,new float[]{.7f,.8f,1}).intensity(22000).build(engine);scene.setIndirectLight(ambient);
            sun=EntityManager.get().create();
            LightManager.ShadowOptions shadowOptions=new LightManager.ShadowOptions();
            shadowOptions.mapSize=512;shadowOptions.shadowFar=150;shadowOptions.shadowFarHint=55;
            // Keep one map, but prioritize useful near-field shadow resolution.
            shadowOptions.lispsm=true;
            new LightManager.Builder(LightManager.Type.SUN).shadowOptions(shadowOptions).direction(-.45f,-.8f,-.35f)
                .color(1,.94f,.84f).intensity(80000).castShadows(true).build(engine,sun);
            scene.addEntity(sun);
            lamp=EntityManager.get().create();
            new LightManager.Builder(LightManager.Type.POINT).position(-26.76f,3.34f,.64f).color(1,.63f,.31f).intensity(1200).falloff(4.0f).lightChannel(0,false).lightChannel(1,true).castShadows(false).build(engine,lamp);
            scene.addEntity(lamp);
            try(android.content.res.AssetFileDescriptor afd=getAssets().openFd("vale.glb");
                InputStream in=afd.createInputStream()){
                long size=afd.getLength();if(size<=0||size>128L*1024*1024)throw new IllegalStateException("GLB size");
                ByteBuffer data=ByteBuffer.allocateDirect((int)size);
                byte[] buffer=new byte[65536];int n;
                while((n=in.read(buffer))!=-1)data.put(buffer,0,n);
                if(data.position()!=size)throw new IllegalStateException("Truncated GLB");
                data.flip();world=new ValeFilamentWorld(engine,scene);world.load(data);
                android.util.Log.i("ValeFilament","World loaded: "+world.renderableCount()+" renderables, "+size+" GLB bytes");
            }
            try(InputStream in=getAssets().open("cascade.filamat")){
                java.io.ByteArrayOutputStream bytes=new java.io.ByteArrayOutputStream();byte[] buf=new byte[16384];int n;
                while((n=in.read(buf))!=-1){bytes.write(buf,0,n);if(bytes.size()>8*1024*1024)throw new IllegalStateException("Cascade material too large");}
                ByteBuffer payload=ByteBuffer.allocateDirect(bytes.size());payload.put(bytes.toByteArray()).flip();world.attachCascade(payload);
            }
            try(InputStream in=getAssets().open("lake.filamat")){
                java.io.ByteArrayOutputStream bytes=new java.io.ByteArrayOutputStream();
                byte[] buffer=new byte[16384];int n;
                while((n=in.read(buffer))!=-1){bytes.write(buffer,0,n);if(bytes.size()>8*1024*1024)throw new IllegalStateException("Lake material too large");}
                ByteBuffer payload=ByteBuffer.allocateDirect(bytes.size());payload.put(bytes.toByteArray()).flip();
                lake=new ValeLake(engine,scene,payload);
                reflection=new ValeReflection(engine,scene,lake);
                android.util.Log.i("ValeFilament","Lake material loaded");
            }
            try(InputStream in=getAssets().open("puddles.filamat")){
                java.io.ByteArrayOutputStream bytes=new java.io.ByteArrayOutputStream();byte[] buf=new byte[16384];int n;
                while((n=in.read(buf))!=-1){bytes.write(buf,0,n);if(bytes.size()>8*1024*1024)throw new IllegalStateException("Puddles material too large");}
                ByteBuffer payload=ByteBuffer.allocateDirect(bytes.size());payload.put(bytes.toByteArray()).flip();puddles=new ValePuddles(engine,scene,payload);
            }
            try(InputStream in=getAssets().open("rain.filamat")){
                java.io.ByteArrayOutputStream bytes=new java.io.ByteArrayOutputStream();byte[] buf=new byte[16384];int n;
                while((n=in.read(buf))!=-1){bytes.write(buf,0,n);if(bytes.size()>8*1024*1024)throw new IllegalStateException("Rain material too large");}
                ByteBuffer payload=ByteBuffer.allocateDirect(bytes.size());payload.put(bytes.toByteArray()).flip();rainEffect=new ValeRain(engine,scene,payload);
            }
            try(InputStream in=getAssets().open("fauna.filamat")){
                java.io.ByteArrayOutputStream bytes=new java.io.ByteArrayOutputStream();
                byte[] buffer=new byte[16384];int n;
                while((n=in.read(buffer))!=-1){bytes.write(buffer,0,n);if(bytes.size()>8*1024*1024)throw new IllegalStateException("Fauna material too large");}
                ByteBuffer payload=ByteBuffer.allocateDirect(bytes.size());payload.put(bytes.toByteArray()).flip();
                fauna=new ValeFauna(engine,scene,payload,getAssets());
                // Test scenarios must always start from the same initial ecosystem.
                saveEcology=!getIntent().hasExtra("pose")&&!getIntent().hasExtra("weather");
                if(saveEcology){android.util.AtomicFile file=new android.util.AtomicFile(new java.io.File(getFilesDir(),"ecosystem-v1.bin"));
                    try{byte[] ecologyBytes=file.readFully();android.util.Log.i("ValeFilament","ECOSYSTEM_RESTORED "+fauna.restore(ecologyBytes));}
                    catch(java.io.FileNotFoundException fresh){}catch(java.io.IOException ex){android.util.Log.w("ValeFilament","Ecology load failed",ex);}
                }
            }
            try(InputStream in=getAssets().open("obstacles.bin")){walk.loadObstacles(in);}
            android.util.Log.i("ValeFilament","Collision proxies loaded: "+walk.obstacleCount());
            audio=new Ambience(this);
            applyQuality();
            start=windowStart=SystemClock.elapsedRealtime();
            ready=true;
            // Only real ARM64 OpenGL devices: the software CI OpenGL driver has known shader-link failures.
            boolean physicalArm=java.util.Arrays.asList(android.os.Build.SUPPORTED_ABIS).contains("arm64-v8a")&&!android.os.Build.FINGERPRINT.contains("generic");
            if("opengl".equals(activeBackend)&&physicalArm&&getIntent().getIntExtra("warmup",1)!=0){
                preparingShaders=true;warmStarted=SystemClock.elapsedRealtime();
                warmRemaining=world.prepareShaders(quality.tier(),warmHandler,()->{if(--warmRemaining<=0)finishWarmup(false);});
                android.util.Log.i("ValeFilament","SHADER_WARMUP start materials="+warmRemaining);
                if(warmRemaining==0)finishWarmup(false);else {engine.flush();warmHandler.postDelayed(()->finishWarmup(true),4000);}
            }
            surface.getHolder().addCallback(this);
            surface.setOnTouchListener((v,event)->{
                if(preparingShaders)return true;
                int action=event.getActionMasked(),i=event.getActionIndex();
                if(action==MotionEvent.ACTION_DOWN||action==MotionEvent.ACTION_POINTER_DOWN){
                    int id=event.getPointerId(i);float px=event.getX(i),py=event.getY(i);
                    if(px<v.getWidth()*.40f&&walkPointer<0){
                        walkPointer=id;stickX=px;stickY=py;forward=strafe=0;
                        gestureStartX=walk.x();gestureStartZ=walk.z();
                    }else if(lookPointer<0){lookPointer=id;lastX=px;lastY=py;gestureYaw=yaw;gesturePitch=pitch;lastCameraInput=SystemClock.elapsedRealtime();}
                }else if(action==MotionEvent.ACTION_MOVE){
                    int w=event.findPointerIndex(walkPointer),l=event.findPointerIndex(lookPointer);
                    if(w>=0){
                        float range=52*getResources().getDisplayMetrics().density;
                        float dx=(event.getX(w)-stickX)/range,dy=(stickY-event.getY(w))/range;
                        float norm=(float)Math.hypot(dx,dy);
                        float magnitude=Math.min(1,Math.max(0,(norm-.12f)/.88f));
                        strafe=norm>0?dx/norm*magnitude:0;forward=norm>0?dy/norm*magnitude:0;
                        if(magnitude>0)walking=true;
                    }
                    if(l>=0){float px=event.getX(l),py=event.getY(l);
                        yaw=(float)Math.IEEEremainder(yaw+(px-lastX)*.003f,2*Math.PI);pitch=Math.max(-1.35f,Math.min(1.35f,pitch-(py-lastY)*.003f));
                        lastCameraInput=SystemClock.elapsedRealtime();
                        lastX=px;lastY=py;
                    }
                }else if(action==MotionEvent.ACTION_UP||action==MotionEvent.ACTION_POINTER_UP){
                    int id=event.getPointerId(i);
                    if(id==walkPointer){walkPointer=-1;forward=strafe=0;
                        android.util.Log.i("ValeFilament",String.format(java.util.Locale.US,"WALK_RELEASE dx=%.4f dz=%.4f meters=%.4f",walk.x()-gestureStartX,walk.z()-gestureStartZ,Math.hypot(walk.x()-gestureStartX,walk.z()-gestureStartZ)));
                    }
                    if(id==lookPointer){lookPointer=-1;
                        android.util.Log.i("ValeFilament",String.format(java.util.Locale.US,"LOOK_RELEASE yawDelta=%.4f pitchDelta=%.4f submitted=%d",Math.IEEEremainder(yaw-gestureYaw,2*Math.PI),pitch-gesturePitch,submittedFrames));
                    }
                }else if(action==MotionEvent.ACTION_CANCEL){clearInput();}
                return true;
            });
            status.setText(preparingShaders?"Preparando gráficos...":"Filament | "+world.renderableCount()+" renderizáveis | esquerda: andar | direita: olhar");
        }catch(Throwable error){
            android.util.Log.e("ValeFilament","Initialization failed",error);
            status.setText("Falha Filament: "+error.toString());
        }
    }
    private int thermal(){return android.os.Build.VERSION.SDK_INT>=29&&power!=null?power.getCurrentThermalStatus():0;}
    private void showQuality(){
        new android.app.AlertDialog.Builder(this).setTitle("Qualidade gráfica")
            .setSingleChoiceItems(new String[]{"Automático","Economia","Equilibrado","Alta"},quality.mode(),(dialog,which)->{
                quality.setMode(which);applyQuality();dialog.dismiss();
            }).setNegativeButton("Cancelar",null).setNeutralButton("Trocar API gráfica",(dialog,which)->{
                String next="vulkan".equals(activeBackend)?"opengl":"vulkan";
                getPreferences(MODE_PRIVATE).edit().putString("backend",next).apply();
                getIntent().putExtra("backend",next);recreate();
            }).show();
    }
    private void applyQuality(){
        int tier=quality.tier();
        com.google.android.filament.View.DynamicResolutionOptions dr=new com.google.android.filament.View.DynamicResolutionOptions();
        // Native Filament GPU timing selects a resolution within the chosen profile.
        dr.enabled=false; // Fixed native buffer cap is reliable even without GPU timing support.dr.homogeneousScaling=true;
        dr.minScale=FilamentQuality.minScale(tier);dr.maxScale=FilamentQuality.maxScale(tier);
        dr.quality=com.google.android.filament.View.QualityLevel.MEDIUM;view.setDynamicResolutionOptions(dr);
        com.google.android.filament.View.AmbientOcclusionOptions ao=new com.google.android.filament.View.AmbientOcclusionOptions();
        ao.enabled=tier>=3;view.setAmbientOcclusionOptions(ao);
        com.google.android.filament.View.BloomOptions bloom=new com.google.android.filament.View.BloomOptions();
        bloom.enabled=tier>=3;bloom.resolution=192;bloom.levels=4;bloom.strength=.045f;view.setBloomOptions(bloom);
        view.setShadowingEnabled(tier>=3);
        if(tier>=3){com.google.android.filament.View.RenderQuality rq=new com.google.android.filament.View.RenderQuality();rq.hdrColorBuffer=com.google.android.filament.View.QualityLevel.MEDIUM;view.setRenderQuality(rq);}
        else {com.google.android.filament.View.RenderQuality rq=new com.google.android.filament.View.RenderQuality();view.setRenderQuality(rq);}
        if(fauna!=null)fauna.setRate(FilamentQuality.faunaHz(tier));
        if(rainEffect!=null)rainEffect.setRate(FilamentQuality.rainHz(tier));
        if(reflection!=null)reflection.setRate(tier>=3?4:2);
        resizeRenderBuffer();
        android.util.Log.i("ValeFilament","QUALITY mode="+quality.mode()+" tier="+tier+" minScale="+dr.minScale+" maxScale="+dr.maxScale+" dynamic="+dr.enabled);
    }
    private void resetMetrics(){frames=callbacks=skipped=0;cpuTotalNs=cpuMaxNs=0;simulationNs=reflectionNs=renderNs=movementNs=0;profileFrames=0;maxRejectedRun=rejectedRun;windowStart=SystemClock.elapsedRealtime();}
    private void clearInput(){walkPointer=lookPointer=-1;forward=strafe=0;walk.stop();steps.reset();lastWalkNanos=0;}
    private void schedule(){if(ready&&!preparingShaders&&resumed&&swap!=null&&world!=null&&width>0&&height>0&&!posted){posted=true;Choreographer.getInstance().postFrameCallback(this);}}
    @Override public void surfaceCreated(SurfaceHolder h){if(ready&&engine!=null&&world!=null){swap=engine.createSwapChain(h.getSurface());firstFrameComplete=false;android.util.Log.i("ValeFilament","Swap chain created");schedule();}}
    @Override public void surfaceChanged(SurfaceHolder h,int format,int w,int hgt){
        width=w;height=hgt;if(reflection!=null)reflection.invalidate();
        android.util.Log.i("ValeFilament","SURFACE_CHANGED "+(++surfaceChanges)+" buffer="+w+"x"+hgt);
        if(view!=null&&w>0&&hgt>0){view.setViewport(new Viewport(0,0,w,hgt));camera.setProjection(57,(double)w/hgt,.22,360,Camera.Fov.VERTICAL);}
        schedule();
    }
    @Override public void surfaceDestroyed(SurfaceHolder h){
        if(posted){Choreographer.getInstance().removeFrameCallback(this);posted=false;}
        if(swap!=null){engine.destroySwapChain(swap);swap=null;engine.flushAndWait();}
    }
    @Override public void doFrame(long nanos){
        posted=false;
        if(!ready||!resumed||swap==null||world==null)return;
        long cpuStart=System.nanoTime();callbacks++;
        long now=SystemClock.elapsedRealtime();
        long movementStart=System.nanoTime();
        float dt=lastWalkNanos==0?0:(nanos-lastWalkNanos)*1e-9f;lastWalkNanos=nanos;
        walk.animateDoor(dt);
        int endpoint=walk.doorOpen()<.001f?0:walk.doorOpen()>.999f?1:-1;
        if(endpoint!=doorEndpoint){
            doorEndpoint=endpoint;
            if(endpoint>=0)android.util.Log.i("ValeFilament","DOOR_ENDPOINT "+endpoint);
        }
        String label=walk.interactionLabel(yaw);
        int visibility=label.isEmpty()?android.view.View.GONE:android.view.View.VISIBLE;
        if(doorButton.getVisibility()!=visibility)doorButton.setVisibility(visibility);
        if(!label.isEmpty()&&!doorButton.getText().toString().equals(label))doorButton.setText(label);
        if(walking){
            float oldX=walk.x(),oldZ=walk.z();
            walk.update(forward,strafe,yaw,dt);
            float d=(float)Math.hypot(walk.x()-oldX,walk.z()-oldZ);
            if(steps.advance(d,dt,walk.travelGrade())){
                int surface=FilamentSteps.surface(walk.x(),walk.z(),walk.waterLevel());
                float speed=FilamentSteps.moving(d,Math.min(.1f,dt));
                float depth=surface==FilamentSteps.WATER?dev.valepaz.game.FilamentLakeDepth.depth(walk.x(),walk.z(),walk.waterLevel()):0;
                if(surface==FilamentSteps.WATER)waterSteps.step(walk.x(),walk.z(),(now-start)/1000f,depth,speed);
                float strength=dev.valepaz.game.FilamentWaterSteps.depthFactor(depth);
                if(audio!=null)audio.footstep(surface,steps.pan(),(.4f+.6f*speed)*(surface==FilamentSteps.WATER?.65f+.35f*strength:1),strength);
            }
            eye[0]=walk.x();eye[1]=walk.eye()+steps.bob();eye[2]=walk.z();
        }
        float seconds=(now-start)/1000f;
        movementNs+=System.nanoTime()-movementStart;
        // Never enqueue secondary passes while the main swap chain is backpressured.
        long reflectionStart=System.nanoTime();
        boolean turning=lookPointer>=0||now-lastCameraInput<450;
        if(reflection!=null){
            if(lastFrameAccepted&&firstFrameComplete)
                reflection.render(renderer,camera,fog,seconds,(float)renderedX,(float)renderedY,(float)renderedZ,renderedYaw,renderedPitch,reflectionAllowed&&FilamentQuality.reflections(quality.tier()),submittedFrames,currentRain,measuredFps);
        }
        reflectionNs+=System.nanoTime()-reflectionStart;
        long renderStart=System.nanoTime();
        if(renderer.beginFrame(swap,nanos)){
            lastFrameAccepted=true;rejectedRun=0;
            long simulationStart=System.nanoTime();
            commitCamera();world.updateDoor(walk.doorOpen());
            if(reflection!=null)reflection.updateBlend((float)eye[0],(float)eye[1],(float)eye[2],reflectionAllowed&&FilamentQuality.reflections(quality.tier()));
            int visible=world.updateVisibility(seconds,(float)eye[0],(float)eye[2],quality.tier());
            if(visible>=0&&metricWindows==0)android.util.Log.i("ValeFilament","VISIBLE_SECTORS "+visible);
            world.updateWind(seconds,applyClimate(seconds));
            long simulationCost=System.nanoTime()-simulationStart;simulationNs+=simulationCost;renderStart+=simulationCost;
            renderer.render(view);renderer.endFrame();frames++;submittedFrames++;
            if(!firstFrameComplete){
                engine.flushAndWait();firstFrameComplete=true;
                android.util.Log.i("ValeFilament","FIRST_FRAME_COMPLETE "+width+"x"+height+" submitted="+submittedFrames);
                resetMetrics();cpuStart=System.nanoTime();
            }
        }else {skipped++;lastFrameAccepted=false;maxRejectedRun=Math.max(maxRejectedRun,++rejectedRun);}
        renderNs+=System.nanoTime()-renderStart;profileFrames++;
        long cpu=System.nanoTime()-cpuStart;cpuTotalNs+=cpu;cpuMaxNs=Math.max(cpuMaxNs,cpu);
        now=SystemClock.elapsedRealtime();
        if(now-windowStart>=2000){
            double fps=frames*1000.0/(now-windowStart);measuredFps=fps;int heat=thermal();
            status.setText(String.format(java.util.Locale.US,"Filament | %.1f FPS | %d x %d | %s | %s",fps,width,height,FilamentQuality.label(quality.tier()),activeBackend));
            android.util.Log.i("ValeFilament",status.getText().toString()+" submitted="+submittedFrames);
            android.util.Log.i("ValeFilament",String.format(java.util.Locale.US,"PERF fps=%.2f callbacks=%d skipped=%d cpuMeanMs=%.2f cpuMaxMs=%.2f thermal=%d tier=%d heapMiB=%.2f",
                fps,callbacks,skipped,cpuTotalNs/1e6/Math.max(1,callbacks),cpuMaxNs/1e6,heat,quality.tier(),
                (Runtime.getRuntime().totalMemory()-Runtime.getRuntime().freeMemory())/1048576.0));
            android.util.Log.i("ValeFilament",String.format(java.util.Locale.US,"FRAME_PACING accepted=%d rejected=%d maxRejectRun=%d moving=%s walkCpuMs=%.3f surfaces=%d",frames,skipped,maxRejectedRun,walkPointer>=0||lookPointer>=0,movementNs/1e6/Math.max(1,callbacks),surfaceChanges));
            android.util.Log.i("ValeFilament","CAMERA_PACING transforms="+cameraUpdates+" accepted="+frames+" turning="+turning+" api="+activeBackend);
            cameraUpdates=0;
            if(++metricWindows%5==0){android.os.Debug.MemoryInfo mem=new android.os.Debug.MemoryInfo();android.os.Debug.getMemoryInfo(mem);
                android.util.Log.i("ValeFilament","MEMORY totalPssKiB="+mem.getTotalPss()+" nativePssKiB="+mem.nativePss);}
            android.util.Log.i("ValeFilament",String.format(java.util.Locale.US,"STAGE_CPU_MS simulation=%.2f reflection=%.2f renderer=%.2f callbacks=%d",simulationNs/1e6/Math.max(1,profileFrames),reflectionNs/1e6/Math.max(1,profileFrames),renderNs/1e6/Math.max(1,profileFrames),profileFrames));
            simulationNs=reflectionNs=renderNs=0;profileFrames=0;
            if(quality.sample(fps,heat))applyQuality();
            resetMetrics();
        }
        schedule();
    }
    @Override protected void onResume(){super.onResume();if(audio!=null)audio.start();resumed=true;resetMetrics();schedule();}
    @Override protected void onPause(){saveEcology();if(audio!=null)audio.stop();clearInput();resumed=false;if(posted){Choreographer.getInstance().removeFrameCallback(this);posted=false;}super.onPause();}
    @Override protected void onDestroy(){
        if(audio!=null){audio.close();audio=null;}
        preparingShaders=false;warmHandler.removeCallbacksAndMessages(null);
        ready=false;resumed=false;if(posted){Choreographer.getInstance().removeFrameCallback(this);posted=false;}
        if(engine!=null){
            if(swap!=null){engine.destroySwapChain(swap);swap=null;}
            engine.flushAndWait();
            if(rainEffect!=null){rainEffect.close();rainEffect=null;}
            if(fauna!=null){fauna.close();fauna=null;}
            if(puddles!=null){puddles.close();puddles=null;}
            if(lake!=null){lake.close();lake=null;}
            if(reflection!=null){reflection.close();reflection=null;}
            if(world!=null){world.close();world=null;}
            if(scene!=null){scene.setSkybox(null);scene.setIndirectLight(null);if(sun!=0)scene.removeEntity(sun);}
            if(sun!=0){engine.destroyEntity(sun);EntityManager.get().destroy(sun);}
            if(lamp!=0){if(scene!=null)scene.removeEntity(lamp);engine.destroyEntity(lamp);EntityManager.get().destroy(lamp);}
            if(atmosphere!=null){atmosphere.close();atmosphere=null;}
            if(ambient!=null)engine.destroyIndirectLight(ambient);
            if(view!=null)engine.destroyView(view);
            if(cameraEntity!=0){engine.destroyCameraComponent(cameraEntity);EntityManager.get().destroy(cameraEntity);}
            if(scene!=null)engine.destroyScene(scene);
            if(renderer!=null)engine.destroyRenderer(renderer);
            engine.destroy();engine=null;
        }
        super.onDestroy();
    }
}
