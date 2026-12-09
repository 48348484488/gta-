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
    private int[] simpleWindInstances=new int[0];
    private final java.util.HashMap<Integer,Sector> windSectors=new java.util.HashMap<>();
    private final float[] simpleWeights=new float[1];
    private final java.util.ArrayList<Sector> sectors=new java.util.ArrayList<>();
    private static final class Sector{int instance,kind;float x,z;boolean visible=true,casts=true;boolean low;Sector(int i,int k,float x,float z,boolean low){instance=i;kind=k;this.x=x;this.z=z;this.low=low;}}
    private float lastCull=-1,lastWind=-1;
    private int lastTier=-1,previousLow=-1,previousHigh=-1;
    public int updateVisibility(float seconds,float x,float z,int tier){
        if(tier==lastTier&&seconds-lastCull<.2f)return -1;
        lastCull=seconds;lastTier=tier;int visible=0,lowVisible=0,highVisible=0;
        com.google.android.filament.RenderableManager rm=engine.getRenderableManager();
        for(Sector s:sectors){float dist=(float)Math.hypot(x-s.x,z-s.z);float limit=s.kind==3?(tier==1?22:tier==2?36:68):(tier==1?85:tier==2?120:210);
            float padding=s.kind==3?12:23;
            boolean show=dist<limit+padding+(s.visible?4:0);
            if(s.kind==1){float lodDistance=tier==1?34:tier==2?50:76;boolean far=dist>lodDistance;show=show&&(s.low==far);}
            if(show!=s.visible){rm.setLayerMask(s.instance,255,show?1:0);s.visible=show;}
            boolean casts=show&&!s.low&&tier==3&&dist<75&&s.kind!=3;
            if(casts!=s.casts){rm.setCastShadows(s.instance,casts);s.casts=casts;}
            if(show){visible++;if(s.kind==1){if(s.low)lowVisible++;else highVisible++;}}
        }
        if(lastCull==seconds&&(lowVisible!=previousLow||highVisible!=previousHigh)){previousLow=lowVisible;previousHigh=highVisible;
            android.util.Log.i("ValeFilament","LOD_VISIBLE high="+highVisible+" low="+lowVisible);}
        return visible;
    }
    private int renderables,doorInstance;
    private final java.util.LinkedHashMap<String,com.google.android.filament.MaterialInstance> farMaterials=new java.util.LinkedHashMap<>();
    private float farLight=-1;
    private final java.util.LinkedHashMap<String,com.google.android.filament.MaterialInstance> wetMaterials=new java.util.LinkedHashMap<>();
    private float lastWet=-1;
    private final java.util.LinkedHashMap<String,com.google.android.filament.MaterialInstance> interiorMaterials=new java.util.LinkedHashMap<>();
    private float interiorTone=-1;
    public void updateInterior(float day,float rain,float door){
        // Approximate diffuse light admitted by the doorway and windows.
        float tone=.76f+.24f*day*(1-.52f*rain)*(.36f+.64f*door);
        if(Math.abs(tone-interiorTone)<.008f)return;
        interiorTone=tone;
        for(com.google.android.filament.MaterialInstance mi:interiorMaterials.values())mi.setParameter("baseColorFactor",tone,tone,tone,1f);
    }
    public void updateWetness(float wet){
        if(Math.abs(wet-lastWet)<.015f)return;
        lastWet=wet;
        for(java.util.Map.Entry<String,com.google.android.filament.MaterialInstance> e:wetMaterials.entrySet()){
            String label=e.getKey();boolean ground=label.equals("terrain microdetail");
            float dry=ground?.86f:label.equals("leafy shrub microdetail")?.87f:label.equals("photo conifers")?.86f:.72f;
            float tone=dev.valepaz.game.FilamentWetness.brightness(wet,ground?.28f:.13f);
            float rough=dev.valepaz.game.FilamentWetness.roughness(wet,dry,ground?.49f:.52f);
            e.getValue().setParameter("baseColorFactor",tone,tone,tone,1f);
            e.getValue().setParameter("roughnessFactor",rough);
        }
        if(wetMaterials.size()>0)android.util.Log.i("ValeFilament",String.format(java.util.Locale.US,"SURFACE_WETNESS value=%.3f materials=%d",wet,wetMaterials.size()));
    }
    public void updateFarLighting(float day,float rain){
        // Cheap far material follows day/night and rain without per-fragment PBR lighting.
        float light=(.10f+.76f*day)*(1-.26f*rain);
        if(Math.abs(light-farLight)<.008f)return;
        farLight=light;
        for(com.google.android.filament.MaterialInstance mi:farMaterials.values())mi.setParameter("baseColorFactor",light*(.82f+.18f*day),light,light*(1.12f-.12f*day),1f);
    }
    private com.google.android.filament.Material cascadeMaterial;
    private com.google.android.filament.MaterialInstance cascadeInstance;
    public void attachCascade(ByteBuffer payload){
        int entity=asset.getFirstEntityByName("cascade");
        com.google.android.filament.RenderableManager rm=engine.getRenderableManager();int r=rm.getInstance(entity);
        if(entity==0||r==0)throw new IllegalStateException("Missing cascade renderable");
        cascadeMaterial=new com.google.android.filament.Material.Builder().payload(payload,payload.remaining()).build(engine);
        cascadeInstance=cascadeMaterial.createInstance();
        rm.setMaterialInstanceAt(r,0,cascadeInstance);updateCascade(0,1,0);
        android.util.Log.i("ValeFilament","CASCADE_MATERIAL attached");
    }
    public void updateCascade(float seconds,float day,float rain){if(cascadeInstance!=null){cascadeInstance.setParameter("phase",seconds%628.31854f);cascadeInstance.setParameter("daylight",day);cascadeInstance.setParameter("rain",rain);}}
    private float lastDoor=-1;
    public void updateDoor(float open){
        if(doorInstance==0||open==lastDoor)return;
        double angle=(open-1)*Math.PI*.5;float c=(float)Math.cos(angle),s=(float)Math.sin(angle),x=-28.33f,z=4.98f;
        // Column-major transform matching original world-space hinge rotation.
        engine.getTransformManager().setTransform(doorInstance,new float[]{c,0,s,0,0,1,0,0,-s,0,c,0,x-x*c+z*s,0,z-x*s-z*c,1});
        lastDoor=open;
    }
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
            int[] instances=new int[renderables],simple=new int[renderables];int count=0,simpleCount=0,lowCount=0;
            for(int entity:entities){
                int instance=rm.getInstance(entity);
                if(instance==0)continue;
                for(int p=0;p<rm.getPrimitiveCount(instance);p++){
                    com.google.android.filament.MaterialInstance mi=rm.getMaterialInstanceAt(instance,p);String label=mi.getName();
                    if("terrain microdetail".equals(label)||"leafy shrub microdetail".equals(label)||"photo conifers".equals(label)||"procedural foliage alpha-mask".equals(label))wetMaterials.putIfAbsent(label,mi);
                }
                String name=asset.getName(entity);
                if("world2-static-interior".equals(name)){
                    // Exterior directional light cannot pass through the cabin in low quality.
                    rm.setLightChannel(instance,0,false);rm.setLightChannel(instance,1,true);
                    for(int p=0;p<rm.getPrimitiveCount(instance);p++){
                        com.google.android.filament.MaterialInstance mi=rm.getMaterialInstanceAt(instance,p);String label=mi.getName();
                        if(label!=null&&label.startsWith("vale-interior-"))interiorMaterials.putIfAbsent(label,mi);
                    }
                }
                boolean low=name!=null&&name.endsWith("-lod");
                if(low)name=name.substring(0,name.length()-4);
                if(name!=null&&name.matches("world[13]-(wind|static)--?\\d+_-?\\d+")){
                    int split=name.indexOf("-",7);String[] xy=name.substring(split+1).split("_");
                    int kind=name.charAt(5)-48;int size=kind==3?16:32;
                    Sector sector=new Sector(instance,kind,(Integer.parseInt(xy[0])+.5f)*size,(Integer.parseInt(xy[1])+.5f)*size,low);
                    if(low){lowCount++;rm.setLayerMask(instance,255,0);sector.visible=false;
                        for(int p=0;p<rm.getPrimitiveCount(instance);p++){
                            com.google.android.filament.MaterialInstance mi=rm.getMaterialInstanceAt(instance,p);
                            String label=mi.getName();
                            if(label!=null&&label.startsWith("vale-far-")&&mi.getMaterial().getShading()==com.google.android.filament.Material.Shading.UNLIT)farMaterials.putIfAbsent(label,mi);
                        }
                    }
                    sectors.add(sector);windSectors.put(instance,sector);
                }
                int targets=rm.getMorphTargetCount(instance);
                if(targets==0)continue;
                if(targets==1)simple[simpleCount++]=instance;
                else if(targets==5)instances[count++]=instance;
                else throw new IllegalStateException("Unexpected wind target count "+targets);
            }
            if(count+simpleCount==0)throw new IllegalStateException("World has no animated vegetation");
            simpleWindInstances=java.util.Arrays.copyOf(simple,simpleCount);
            android.util.Log.i("ValeFilament","WIND_TARGETS simple="+simpleCount+" exact="+count);
            android.util.Log.i("ValeFilament","WORLD_SECTORS vegetation="+sectors.size()+" renderables="+renderables);
            android.util.Log.i("ValeFilament","LOD_NODES "+lowCount);
            android.util.Log.i("ValeFilament","LOD_FAST_MATERIALS "+farMaterials.size());
            updateFarLighting(1,0);
            if(interiorMaterials.isEmpty())throw new IllegalStateException("Missing interior materials");
            updateInterior(1,0,1);
            android.util.Log.i("ValeFilament","INTERIOR_CHANNEL materials="+interiorMaterials.size());
            windInstances=java.util.Arrays.copyOf(instances,count);
            int door=asset.getFirstEntityByName("cabin-door");
            if(door==0)throw new IllegalStateException("Missing interactive cabin door");
            doorInstance=engine.getTransformManager().getInstance(door);
            if(doorInstance==0)throw new IllegalStateException("Missing door transform");
            updateDoor(1);
            asset.releaseSourceData();
            scene.addEntities(asset.getEntities());
        }catch(RuntimeException e){loader.destroyAsset(asset);asset=null;throw e;}
    }
    public int updateWind(float seconds,float wind){
        if(asset==null)return 0;
        if(lastWind>=0&&seconds-lastWind<1f/(lastTier==1?8:15))return 0;
        lastWind=seconds;
        weights[0]=wind;
        weights[1]=wind*(float)Math.cos(seconds*1.8f);
        weights[2]=wind*(float)Math.sin(seconds*1.8f);
        weights[3]=wind*(float)Math.cos(seconds*2.2f);
        weights[4]=wind*(float)Math.sin(seconds*2.2f);
        com.google.android.filament.RenderableManager rm=engine.getRenderableManager();
        simpleWeights[0]=wind*(.68f+.32f*(float)Math.sin(seconds*1.8f));
        int updated=0;
        for(int instance:windInstances){Sector s=windSectors.get(instance);if(s==null||s.visible){rm.setMorphWeights(instance,weights,0);updated++;}}
        for(int instance:simpleWindInstances){Sector s=windSectors.get(instance);if(s==null||s.visible){rm.setMorphWeights(instance,simpleWeights,0);updated++;}}
        return updated;
    }
    public int prepareShaders(int tier,android.os.Handler handler,Runnable done){
        if(asset==null)return 0;
        java.util.LinkedHashMap<String,com.google.android.filament.Material> used=new java.util.LinkedHashMap<>();
        com.google.android.filament.RenderableManager rm=engine.getRenderableManager();
        for(int entity:asset.getRenderableEntities()){
            int instance=rm.getInstance(entity);if(instance==0)continue;
            for(int p=0;p<rm.getPrimitiveCount(instance);p++){
                com.google.android.filament.Material m=rm.getMaterialInstanceAt(instance,p).getMaterial();
                used.putIfAbsent(m.getName(),m);
            }
        }
        int flags=com.google.android.filament.Material.UserVariantFilterBit.DIRECTIONAL_LIGHTING|com.google.android.filament.Material.UserVariantFilterBit.DYNAMIC_LIGHTING|com.google.android.filament.Material.UserVariantFilterBit.SKINNING|com.google.android.filament.Material.UserVariantFilterBit.FOG;
        if(tier>=3)flags|=com.google.android.filament.Material.UserVariantFilterBit.SHADOW_RECEIVER;
        for(com.google.android.filament.Material m:used.values())m.compile(com.google.android.filament.Material.CompilerPriorityQueue.HIGH,flags,handler,done);
        return used.size();
    }
    public int renderableCount(){return asset==null?0:renderables;}
    @Override public void close(){
        if(asset!=null){scene.removeEntities(asset.getEntities());loader.destroyAsset(asset);asset=null;}
        if(cascadeInstance!=null){engine.destroyMaterialInstance(cascadeInstance);engine.destroyMaterial(cascadeMaterial);}
        resources.destroy();loader.destroy();materials.destroyMaterials();materials.destroy();
    }
}
