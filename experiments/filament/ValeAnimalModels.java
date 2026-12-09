package dev.valepaz.experimental;
import android.content.res.AssetManager;
import android.util.Log;
import com.google.android.filament.*;
import com.google.android.filament.gltfio.*;
import dev.valepaz.game.Fauna;
import java.nio.*;
/** Shared licensed glTF meshes with bounded near-camera animated instances.
 * Far fauna stays in the original batch. Existing simulation is authoritative.
 */
final class ValeAnimalModels implements AutoCloseable {
    private final Engine engine;private final Scene scene;
    private UbershaderProvider materials;private AssetLoader loader;private ResourceLoader resources;
    private final Group[] groups=new Group[4];
    private final float[] pose=new float[7],matrix=new float[16];
    private static final class Group {
        FilamentAsset asset;FilamentInstance[] instances;int[][] entities;int[] root,slot,animation,idle,move,eat,sleep;float[] started;
        float cx,cy,cz,scale;int kind;float radius;
    }
    ValeAnimalModels(Engine engine,Scene scene,AssetManager assets){
        this.engine=engine;this.scene=scene;
        try{
            materials=new UbershaderProvider(engine);
            loader=new AssetLoader(engine,materials,EntityManager.get());resources=new ResourceLoader(engine);
            groups[0]=load(assets,"piranha",3,3,13,.28f);
            groups[1]=load(assets,"amazon_milk_frog",5,2,10,.095f);
            groups[2]=load(assets,"chaffinch",1,2,16,.20f);
            groups[3]=load(assets,"dairy_cow",0,1,14,2.25f);
        }catch(RuntimeException failure){Log.w("ValeFilament","LICENSED_ANIMALS disabled",failure);}
    }
    private Group load(AssetManager assets,String name,int kind,int count,float radius,float length){
        Group g=new Group();g.kind=kind;g.radius=radius;
        try(java.io.InputStream in=assets.open("animals/"+name+".glb")){
            java.io.ByteArrayOutputStream out=new java.io.ByteArrayOutputStream();byte[] b=new byte[8192];int n;
            while((n=in.read(b))!=-1){out.write(b,0,n);if(out.size()>2*1024*1024)throw new java.io.IOException("Animal asset too large");}
            ByteBuffer data=ByteBuffer.allocateDirect(out.size());data.put(out.toByteArray()).flip();
            g.instances=new FilamentInstance[count];g.asset=loader.createInstancedAsset(data,g.instances);
            if(g.asset==null)throw new IllegalArgumentException("Invalid animal GLB "+name);
            resources.loadResources(g.asset);
            Box bounds=g.asset.getBoundingBox();float[] center=bounds.getCenter(),half=bounds.getHalfExtent();
            float extent=2*Math.max(half[0],Math.max(half[1],half[2]));
            if(!(extent>.0001f&&Float.isFinite(extent)))throw new IllegalArgumentException("Invalid animal extent");
            g.cx=center[0];g.cy=(kind==5||kind==0||kind==4)?center[1]-half[1]:center[1];g.cz=center[2];g.scale=length/extent;
            g.entities=new int[count][];g.root=new int[count];g.slot=new int[count];g.animation=new int[count];g.started=new float[count];
            g.idle=new int[count];g.move=new int[count];g.eat=new int[count];g.sleep=new int[count];
            java.util.Arrays.fill(g.slot,-1);java.util.Arrays.fill(g.animation,-1);
            RenderableManager rm=engine.getRenderableManager();
            for(int i=0;i<count;i++){
                FilamentInstance instance=g.instances[i];g.entities[i]=instance.getEntities();g.root[i]=engine.getTransformManager().getInstance(instance.getRoot());
                Animator a=instance.getAnimator();if(a.getAnimationCount()==0)throw new IllegalArgumentException("Missing animal animation");
                g.idle[i]=find(a,"idle",0);g.move[i]=find(a,kind==3?"swim":kind==1?"fly":"walk",g.idle[i]);g.eat[i]=find(a,kind==0?"graze":"eat",g.idle[i]);g.sleep[i]=find(a,"sleep",g.idle[i]);
                for(int e:g.entities[i]){int ri=rm.getInstance(e);if(ri!=0){rm.setCastShadows(ri,false);rm.setReceiveShadows(ri,false);}}
            }
            g.asset.releaseSourceData();
            Log.i("ValeFilament","LICENSED_ANIMAL "+name+" instances="+count+" clips="+g.instances[0].getAnimator().getAnimationCount());
            return g;
        }catch(java.io.IOException|RuntimeException invalid){
            if(g.asset!=null)loader.destroyAsset(g.asset);
            Log.w("ValeFilament","LICENSED_ANIMAL unavailable "+name,invalid);return null;
        }
    }
    private static int find(Animator a,String name,int fallback){for(int i=0;i<a.getAnimationCount();i++){String s=a.getAnimationName(i);if(s!=null&&s.toLowerCase(java.util.Locale.ROOT).contains(name))return i;}return fallback;}
    void update(Fauna fauna,float seconds,float x,float z,boolean[] replaced){
        java.util.Arrays.fill(replaced,false);
        for(Group g:groups){if(g==null)continue;
            for(int i=0;i<g.instances.length;i++){
                int id=g.slot[i];
                if(id>=0&&!fauna.modelPose(id,g.kind,x,z,g.radius+2,pose)){scene.removeEntities(g.entities[i]);g.slot[i]=-1;g.animation[i]=-1;}
                if(g.slot[i]>=0)replaced[g.slot[i]]=true;
            }
            for(int i=0;i<g.instances.length;i++){
                if(g.slot[i]<0){
                    float best=g.radius*g.radius;int chosen=-1;
                    for(int id=0;id<replaced.length;id++)if(!replaced[id]&&fauna.modelPose(id,g.kind,x,z,g.radius,pose)){float dx=pose[0]-x,dz=pose[2]-z,d=dx*dx+dz*dz;if(d<best){best=d;chosen=id;}}
                    if(chosen<0)continue;g.slot[i]=chosen;replaced[chosen]=true;scene.addEntities(g.entities[i]);
                }
                if(!fauna.modelPose(g.slot[i],g.kind,x,z,g.radius+2,pose))continue;
                float s=g.scale*pose[4],cs=(float)Math.cos(pose[3])*s,sn=(float)Math.sin(pose[3])*s;
                java.util.Arrays.fill(matrix,0);matrix[0]=cs;matrix[2]=-sn;matrix[5]=s;matrix[8]=sn;matrix[10]=cs;matrix[15]=1;
                matrix[12]=pose[0]-cs*g.cx-sn*g.cz;matrix[13]=pose[1]-s*g.cy;matrix[14]=pose[2]+sn*g.cx-cs*g.cz;
                engine.getTransformManager().setTransform(g.root[i],matrix);
                Animator a=g.instances[i].getAnimator();int behavior=(int)pose[6];
                int clip=pose[5]>.08f?g.move[i]:behavior==2?g.sleep[i]:behavior==0||behavior==5||behavior==7?g.eat[i]:g.idle[i];
                if(clip!=g.animation[i]){g.animation[i]=clip;g.started[i]=seconds;}
                float duration=a.getAnimationDuration(clip);
                if(duration>0)a.applyAnimation(clip,Math.max(0,seconds-g.started[i])%duration);
                a.updateBoneMatrices();
            }
        }
    }
    @Override public void close(){
        if(loader!=null)for(Group g:groups)if(g!=null){for(int i=0;i<g.slot.length;i++)if(g.slot[i]>=0)scene.removeEntities(g.entities[i]);loader.destroyAsset(g.asset);}
        if(resources!=null)resources.destroy();if(loader!=null)loader.destroy();if(materials!=null){materials.destroyMaterials();materials.destroy();}
    }
}
