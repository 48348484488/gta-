package dev.valepaz.experimental;
import com.google.android.filament.Engine;
import com.google.android.filament.Scene;
import com.google.android.filament.EntityManager;
import com.google.android.filament.gltfio.AssetLoader;
import com.google.android.filament.gltfio.FilamentAsset;
import com.google.android.filament.gltfio.ResourceLoader;
import com.google.android.filament.gltfio.UbershaderProvider;
import java.nio.ByteBuffer;
/** Isolated static-world prototype. Caller owns Engine, Scene and GL lifecycle. */
public final class ValeFilamentWorld implements AutoCloseable {
    private final Scene scene;
    private final Engine engine;
    private final UbershaderProvider materials;
    private final AssetLoader loader;
    private final ResourceLoader resources;
    private FilamentAsset asset;
    private int[] windInstances=new int[0];
    private int renderables;
    private final float[] weights=new float[5];
    public ValeFilamentWorld(Engine engine,Scene scene){
        this.scene=scene;this.engine=engine;
        materials=new UbershaderProvider(engine);
        loader=new AssetLoader(engine,materials,EntityManager.get());
        resources=new ResourceLoader(engine);
    }
    public void load(ByteBuffer glb){
        if(asset!=null)throw new IllegalStateException("World already loaded");
        asset=loader.createAsset(glb);
        if(asset==null)throw new IllegalArgumentException("Invalid world GLB");
        try{
            if(asset.getResourceUris().length!=0)throw new IllegalArgumentException("External resources not allowed");
            resources.loadResources(asset);
            com.google.android.filament.RenderableManager rm=engine.getRenderableManager();
            int[] entities=asset.getRenderableEntities();
            renderables=entities.length;
            int[] instances=new int[renderables];int count=0;
            for(int entity:entities){
                int instance=rm.getInstance(entity);
                if(instance==0)continue;
                int targets=rm.getMorphTargetCount(instance);
                if(targets==0)continue;
                if(targets!=5)throw new IllegalStateException("Unexpected wind target count");
                instances[count++]=instance;
            }
            if(count==0)throw new IllegalStateException("World has no animated vegetation");
            windInstances=java.util.Arrays.copyOf(instances,count);
            asset.releaseSourceData();
            scene.addEntities(asset.getEntities());
        }catch(RuntimeException e){loader.destroyAsset(asset);asset=null;throw e;}
    }
    public int updateWind(float seconds,float wind){
        if(asset==null)return 0;
        weights[0]=wind;
        weights[1]=wind*(float)Math.cos(seconds*1.8f);
        weights[2]=wind*(float)Math.sin(seconds*1.8f);
        weights[3]=wind*(float)Math.cos(seconds*2.2f);
        weights[4]=wind*(float)Math.sin(seconds*2.2f);
        com.google.android.filament.RenderableManager rm=engine.getRenderableManager();
        for(int instance:windInstances)rm.setMorphWeights(instance,weights,0);
        return windInstances.length;
    }
    public int renderableCount(){return asset==null?0:renderables;}
    @Override public void close(){
        if(asset!=null){scene.removeEntities(asset.getEntities());loader.destroyAsset(asset);asset=null;}
        resources.destroy();loader.destroy();materials.destroyMaterials();materials.destroy();
    }
}
