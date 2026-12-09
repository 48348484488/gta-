package dev.valepaz.experimental;

import android.content.res.AssetManager;
import android.opengl.Matrix;
import com.google.android.filament.Engine;
import com.google.android.filament.EntityManager;
import com.google.android.filament.Scene;
import com.google.android.filament.TransformManager;
import com.google.android.filament.gltfio.Animator;
import com.google.android.filament.gltfio.AssetLoader;
import com.google.android.filament.gltfio.FilamentAsset;
import com.google.android.filament.gltfio.ResourceLoader;
import com.google.android.filament.gltfio.UbershaderProvider;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.nio.ByteBuffer;

/** One animated wildlife specimen for the opt-in Filament lab; not gameplay AI. */
public final class ValeFauna implements AutoCloseable {
    private final Engine engine;
    private final Scene scene;
    private final UbershaderProvider materials;
    private final AssetLoader loader;
    private final ResourceLoader resources;
    private FilamentAsset asset;
    private Animator animator;
    private int clip;
    private float duration;
    public ValeFauna(Engine engine, Scene scene) {
        this.engine=engine; this.scene=scene;
        materials=new UbershaderProvider(engine);
        loader=new AssetLoader(engine,materials,EntityManager.get());
        resources=new ResourceLoader(engine);
    }
    public void load(AssetManager assets,String species,String clipName,float x,float y,float z) throws Exception {
        if(asset!=null) throw new IllegalStateException("Fauna already loaded");
        if(!"deer".equals(species)&&!"wolf".equals(species)&&!"fox".equals(species))
            throw new IllegalArgumentException("Unknown fauna species: "+species);
        byte[] bytes;
        try(InputStream in=assets.open("fauna/"+species+".glb");
            ByteArrayOutputStream out=new ByteArrayOutputStream()) {
            byte[] buffer=new byte[65536]; int n;
            while((n=in.read(buffer))!=-1) {
                if(out.size()+n>16*1024*1024) throw new IllegalArgumentException("Fauna GLB exceeds budget");
                out.write(buffer,0,n);
            }
            bytes=out.toByteArray();
        }
        ByteBuffer glb=ByteBuffer.allocateDirect(bytes.length);glb.put(bytes).flip();
        asset=loader.createAsset(glb);
        if(asset==null) throw new IllegalArgumentException("Invalid fauna GLB");
        if(asset.getResourceUris().length!=0) throw new IllegalArgumentException("External fauna resources");
        resources.loadResources(asset);
        animator=asset.getInstance().getAnimator();
        clip=-1;
        String requested=clipName==null?"Idle":clipName;
        for(int i=0;i<animator.getAnimationCount();i++) {
            if(requested.equalsIgnoreCase(animator.getAnimationName(i))) {clip=i;break;}
        }
        if(clip<0) throw new IllegalArgumentException("Missing fauna clip: "+requested);
        duration=animator.getAnimationDuration(clip);
        if(!(duration>0)||Float.isInfinite(duration)) throw new IllegalArgumentException("Invalid fauna duration");
        TransformManager tm=engine.getTransformManager();
        float[] transform=new float[16];Matrix.setIdentityM(transform,0);
        Matrix.translateM(transform,0,x,y,z);
        Matrix.rotateM(transform,0,90,0,1,0);
        tm.setTransform(tm.getInstance(asset.getRoot()),transform);
        animator.applyAnimation(clip,0);animator.updateBoneMatrices();
        asset.releaseSourceData();
        scene.addEntities(asset.getEntities());
        android.util.Log.i("ValeFilament","FAUNA_LOADED "+species+" clip="+requested+
            " duration="+duration+" renderables="+asset.getRenderableEntities().length);
    }
    public void update(float seconds) {
        if(animator==null||clip<0||!(duration>0)) return;
        animator.applyAnimation(clip,seconds%duration);
        animator.updateBoneMatrices();
    }
    @Override public void close() {
        animator=null;
        if(asset!=null){scene.removeEntities(asset.getEntities());loader.destroyAsset(asset);asset=null;}
        resources.destroy();loader.destroy();materials.destroyMaterials();materials.destroy();
    }
}
