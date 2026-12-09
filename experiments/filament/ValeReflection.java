package dev.valepaz.experimental;
import android.util.Log;
import com.google.android.filament.*;
import dev.valepaz.game.FilamentReflectionMath;

/** Low-resolution planar pass; water and rain excluded by layer masks. */
final class ValeReflection implements AutoCloseable {
    private final Engine engine;private final View view;private final Camera camera;
    private final Texture color,depth;private final RenderTarget target;private final int entity;
    private final ValeLake lake;
    private final double[] model=new double[16],reflected=new double[16],projection=new double[16],clipped=new double[16];
    private float last=-1,lastX,lastZ,lastYaw,lastPitch,lastY,lastLevel;
    private boolean enabled;private int updates;private int maxHz=8;
    private final float[] projectRows=new float[12],visibilityRows=new float[12];
    private int offscreenSkips,budgetSkips;
    private boolean inView=true;
    private float lastBlend=-1;
    private long lastSubmitted=-100;
    private static final int WIDTH=320,HEIGHT=180;
    private final boolean supported;
    private static Texture.InternalFormat depthFormat(Engine engine){
        for(Texture.InternalFormat format:new Texture.InternalFormat[]{Texture.InternalFormat.DEPTH24,Texture.InternalFormat.DEPTH32F,Texture.InternalFormat.DEPTH16})
            if(Texture.isTextureFormatSupported(engine,format))return format;
        return null;
    }
    void setRate(int hz){maxHz=Math.max(1,hz);}
    ValeReflection(Engine engine,Scene scene,ValeLake lake){
        this.engine=engine;this.lake=lake;
        Texture.InternalFormat format=depthFormat(engine);
        supported=format!=null&&Texture.isTextureFormatSupported(engine,Texture.InternalFormat.RGBA8);
        if(!supported){
            // Keep the analytic water shader and avoid any unsupported native allocation.
            entity=0;camera=null;view=null;target=null;depth=null;color=null;
            lake.enableReflection(false);
            Log.w("ValeFilament","REFLECTION_UNSUPPORTED no compatible attachment formats");return;
        }
        Log.i("ValeFilament","REFLECTION_FORMAT color=RGBA8 depth="+format);
        entity=EntityManager.get().create();camera=engine.createCamera(entity);
        view=engine.createView();view.setScene(scene);view.setCamera(camera);view.setViewport(new Viewport(0,0,WIDTH,HEIGHT));
        view.setPostProcessingEnabled(false);view.setShadowingEnabled(false);view.setFrontFaceWindingInverted(true);
        view.setVisibleLayers(255,1);
        color=new Texture.Builder().width(WIDTH).height(HEIGHT).levels(1)
            .usage(Texture.Usage.COLOR_ATTACHMENT|Texture.Usage.SAMPLEABLE).format(Texture.InternalFormat.RGBA8).build(engine);
        depth=new Texture.Builder().width(WIDTH).height(HEIGHT).levels(1)
            .usage(Texture.Usage.DEPTH_ATTACHMENT).format(format).build(engine);
        target=new RenderTarget.Builder().texture(RenderTarget.AttachmentPoint.COLOR,color)
            .texture(RenderTarget.AttachmentPoint.DEPTH,depth).build(engine);
        view.setRenderTarget(target);lake.bindReflection(color);
    }
    void invalidate(){last=-1;lastSubmitted=-100;setEnabled(false);lastBlend=0;}
    private void setEnabled(boolean value){if(enabled!=value){enabled=value;lake.enableReflection(value);}}
    void updateBlend(float x,float y,float z,boolean allowed){
        float blend=allowed&&enabled?FilamentReflectionMath.translationBlend(x-lastX,y-lastY,z-lastZ):0;
        if(Math.abs(blend-lastBlend)>.01f){lastBlend=blend;lake.setReflectionBlend(blend);}
    }
    void render(Renderer renderer,Camera source,View.FogOptions fog,float t,float x,float y,float z,float yaw,float pitch,boolean allowed,long submitted,float rain,double fps){
        float level=lake.level();
        if(!supported||!allowed||!FilamentReflectionMath.visible(x,y,z,yaw,level)){invalidate();return;}
        if(last>=0&&Math.abs(level-lastLevel)>.02f)invalidate();
        float turn=(float)Math.abs(Math.IEEEremainder(yaw-lastYaw,2*Math.PI));
        boolean moving=Math.hypot(x-lastX,z-lastZ)>.025||Math.abs(y-lastY)>.025||turn>.006||Math.abs(pitch-lastPitch)>.006;
        if(last>=0&&!FilamentReflectionMath.captureDue(t-last,submitted-lastSubmitted,moving,rain,maxHz,fps)){budgetSkips++;return;}
        source.getModelMatrix(model);source.getCullingProjectionMatrix(projection);
        if(!FilamentReflectionMath.lakeInFrustum(model,projection,visibilityRows,level)){
            offscreenSkips++;
            if(inView)Log.i("ValeFilament","REFLECTION_OFFSCREEN skips="+offscreenSkips);
            inView=false;
            // Keep the existing world-space texture cached for a later return.
            return;
        }
        inView=true;
        FilamentReflectionMath.mirror(model,reflected,level);
        if(!FilamentReflectionMath.clip(reflected,projection,clipped,level)){invalidate();return;}
        camera.setModelMatrix(reflected);
        camera.setCustomProjection(clipped,projection,source.getNear(),source.getCullingFar());
        camera.setExposure(source.getAperture(),source.getShutterSpeed(),source.getSensitivity());
        view.setFogOptions(fog);
        // Standalone render must run outside beginFrame/endFrame. GPU command order handles sampling.
        renderer.renderStandaloneView(view);
        FilamentReflectionMath.projectRows(reflected,projection,projectRows);
        lake.setReflectionProjection(projectRows);
        last=t;lastLevel=level;lastSubmitted=submitted;lastX=x;lastY=y;lastZ=z;lastYaw=yaw;lastPitch=pitch;setEnabled(true);lastBlend=1;lake.setReflectionBlend(1);
        if(++updates==1||updates%20==0)Log.i("ValeFilament","REFLECTION_PASS size="+WIDTH+"x"+HEIGHT+" updates="+updates+" budgetSkips="+budgetSkips+" offscreenSkips="+offscreenSkips);
    }
    @Override public void close(){
        if(!supported)return;
        engine.destroyView(view);engine.destroyRenderTarget(target);
        engine.destroyTexture(color);engine.destroyTexture(depth);
        engine.destroyCameraComponent(entity);EntityManager.get().destroy(entity);
    }
}
