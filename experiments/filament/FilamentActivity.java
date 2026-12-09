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

/** Standalone Android validation app; no changes to the original gameplay renderer. */
public final class FilamentActivity extends Activity implements SurfaceHolder.Callback, Choreographer.FrameCallback {
    private Engine engine;
    private Renderer renderer;
    private com.google.android.filament.View view;
    private Scene scene;
    private Camera camera;
    private SwapChain swap;
    private Skybox sky;
    private IndirectLight ambient;
    private ValeFilamentWorld world;
    private TextView status;
    private int cameraEntity,sun;
    private boolean resumed,posted;
    private int width,height,frames;
    private long start,windowStart;
    private float yaw=.24f,pitch=-.105f,lastX,lastY;
    private final double[] eye={-26,4.22,29};
    @Override public void onCreate(Bundle b){
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        getWindow().getDecorView().setSystemUiVisibility(5894);
        FrameLayout root=new FrameLayout(this);
        SurfaceView surface=new SurfaceView(this);
        root.addView(surface,new FrameLayout.LayoutParams(-1,-1));
        status=new TextView(this);status.setTextColor(Color.WHITE);status.setBackgroundColor(0x99000000);
        status.setPadding(12,8,12,8);status.setText("Filament | carregando...");
        FrameLayout.LayoutParams p=new FrameLayout.LayoutParams(-2,-2,Gravity.TOP|Gravity.LEFT);root.addView(status,p);
        setContentView(root);
        try{
            Filament.init();Gltfio.init();
            engine=Engine.create(Engine.Backend.OPENGL);
            renderer=engine.createRenderer();view=engine.createView();scene=engine.createScene();
            cameraEntity=EntityManager.get().create();camera=engine.createCamera(cameraEntity);
            camera.setExposure(16,1f/125,100);
            view.setScene(scene);view.setCamera(camera);
            view.setAntiAliasing(com.google.android.filament.View.AntiAliasing.FXAA);
            com.google.android.filament.View.AmbientOcclusionOptions ao=new com.google.android.filament.View.AmbientOcclusionOptions();
            ao.enabled=true;view.setAmbientOcclusionOptions(ao);
            com.google.android.filament.View.BloomOptions bloom=new com.google.android.filament.View.BloomOptions();
            bloom.enabled=true;view.setBloomOptions(bloom);
            sky=new Skybox.Builder().color(.18f,.27f,.42f,1).build(engine);scene.setSkybox(sky);
            ambient=new IndirectLight.Builder().irradiance(1,new float[]{.7f,.8f,1}).intensity(22000).build(engine);scene.setIndirectLight(ambient);
            sun=EntityManager.get().create();
            new LightManager.Builder(LightManager.Type.SUN).direction(-.45f,-.8f,-.35f)
                .color(1,.94f,.84f).intensity(80000).castShadows(true).build(engine,sun);
            scene.addEntity(sun);
            try(android.content.res.AssetFileDescriptor afd=getAssets().openFd("vale.glb");
                InputStream in=afd.createInputStream()){
                long size=afd.getLength();if(size<=0||size>128L*1024*1024)throw new IllegalStateException("GLB size");
                ByteBuffer data=ByteBuffer.allocateDirect((int)size);
                byte[] buffer=new byte[65536];int n;
                while((n=in.read(buffer))!=-1)data.put(buffer,0,n);
                if(data.position()!=size)throw new IllegalStateException("Truncated GLB");
                data.flip();world=new ValeFilamentWorld(engine,scene);world.load(data);
            }
            start=windowStart=SystemClock.elapsedRealtime();
            surface.getHolder().addCallback(this);
            surface.setOnTouchListener((v,event)->{
                if(event.getActionMasked()==MotionEvent.ACTION_DOWN){lastX=event.getX();lastY=event.getY();return true;}
                if(event.getActionMasked()==MotionEvent.ACTION_MOVE){
                    yaw+=(event.getX()-lastX)*.003f;
                    pitch=Math.max(-1.35f,Math.min(1.35f,pitch-(event.getY()-lastY)*.003f));
                    lastX=event.getX();lastY=event.getY();return true;
                }
                return true;
            });
            status.setText("Filament | "+world.renderableCount()+" renderizáveis | arraste para olhar");
        }catch(Throwable error){
            android.util.Log.e("ValeFilament","Initialization failed",error);
            status.setText("Falha Filament: "+error.toString());
        }
    }
    private void schedule(){if(resumed&&swap!=null&&world!=null&&width>0&&height>0&&!posted){posted=true;Choreographer.getInstance().postFrameCallback(this);}}
    @Override public void surfaceCreated(SurfaceHolder h){if(engine!=null&&world!=null){swap=engine.createSwapChain(h.getSurface());schedule();}}
    @Override public void surfaceChanged(SurfaceHolder h,int format,int w,int hgt){
        width=w;height=hgt;
        if(view!=null&&w>0&&hgt>0){view.setViewport(new Viewport(0,0,w,hgt));camera.setProjection(57,(double)w/hgt,.22,360,Camera.Fov.VERTICAL);}
        schedule();
    }
    @Override public void surfaceDestroyed(SurfaceHolder h){
        if(posted){Choreographer.getInstance().removeFrameCallback(this);posted=false;}
        if(swap!=null){engine.destroySwapChain(swap);swap=null;engine.flushAndWait();}
    }
    @Override public void doFrame(long nanos){
        posted=false;
        if(!resumed||swap==null||world==null)return;
        long now=SystemClock.elapsedRealtime();
        double c=Math.cos(pitch);
        camera.lookAt(eye[0],eye[1],eye[2],eye[0]+Math.sin(yaw)*c,eye[1]+Math.sin(pitch),eye[2]-Math.cos(yaw)*c,0,1,0);
        float seconds=(now-start)/1000f;
        world.updateWind(seconds,.36f+.17f*(float)Math.sin(seconds*.29f));
        if(renderer.beginFrame(swap,nanos)){renderer.render(view);renderer.endFrame();frames++;}
        if(now-windowStart>=2000){
            status.setText(String.format(java.util.Locale.US,"Filament | %.1f FPS | %d x %d",frames*1000.0/(now-windowStart),width,height));
            android.util.Log.i("ValeFilament",status.getText().toString());
            frames=0;windowStart=now;
        }
        schedule();
    }
    @Override protected void onResume(){super.onResume();resumed=true;schedule();}
    @Override protected void onPause(){resumed=false;if(posted){Choreographer.getInstance().removeFrameCallback(this);posted=false;}super.onPause();}
    @Override protected void onDestroy(){
        resumed=false;if(posted){Choreographer.getInstance().removeFrameCallback(this);posted=false;}
        if(engine!=null){
            if(swap!=null){engine.destroySwapChain(swap);swap=null;}
            engine.flushAndWait();
            if(world!=null){world.close();world=null;}
            if(scene!=null){scene.setSkybox(null);scene.setIndirectLight(null);if(sun!=0)scene.removeEntity(sun);}
            if(sun!=0){engine.destroyEntity(sun);EntityManager.get().destroy(sun);}
            if(sky!=null)engine.destroySkybox(sky);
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
