package dev.valepaz.experimental;

import android.os.Handler;
import android.os.Looper;
import android.util.Log;
import com.google.android.filament.*;
import dev.valepaz.game.Fauna;
import java.nio.*;

/** Reuses the original autonomous animal simulation. Bounded uploads, no per-frame mesh allocation. */
final class ValeFauna implements AutoCloseable {
    private final Engine engine;
    private final Scene scene;
    private final Fauna fauna=new Fauna();
    private final ValeAnimalModels models;
    private final boolean[] replaced=new boolean[Fauna.animalCount()];
    private final Material material;
    private final MaterialInstance instance;
    private final VertexBuffer vertices;
    private final IndexBuffer indices;
    private final int entity,renderable;
    private final ByteBuffer[] staging=new ByteBuffer[3];
    private final boolean[] busy=new boolean[3];
    private final Handler handler=new Handler(Looper.getMainLooper());
    private float last=-1,interval=1f/15;
    boolean nearestBird(float x,float z,float[] out){return fauna.nearestBird(x,z,out);}
    boolean nearestDomestic(int kind,float x,float z,float[] out){return fauna.nearestDomestic(kind,x,z,out);}
    int frogCalls(float x,float z,float[] out){return fauna.frogCalls(x,z,out);}
    float calendarDays(){return fauna.calendarDays();}
    float waterReserve(){return fauna.waterReserve();}
    float lakeLevel(){return fauna.lakeLevel();}
    float turbidity(){return fauna.turbidity();}
    float discharge(){return fauna.discharge();}
    float temperature(){return fauna.temperature();}
    byte[] snapshot()throws java.io.IOException{return fauna.snapshot();}
    boolean restore(byte[] bytes){return fauna.restore(bytes,0);}
    void setRate(int hz){interval=1f/Math.max(1,hz);}
    private int updates,peak;
    private boolean visible,closed;
    ValeFauna(Engine engine,Scene scene,ByteBuffer payload,android.content.res.AssetManager assets){
        this.engine=engine;this.scene=scene;
        material=new Material.Builder().payload(payload,payload.remaining()).build(engine);
        instance=material.createInstance();
        int max=Fauna.MAX_VERTICES;
        vertices=new VertexBuffer.Builder().vertexCount(max).bufferCount(1)
            .attribute(VertexBuffer.VertexAttribute.POSITION,0,VertexBuffer.AttributeType.FLOAT3,0,28)
            .attribute(VertexBuffer.VertexAttribute.COLOR,0,VertexBuffer.AttributeType.FLOAT4,12,28).build(engine);
        for(int i=0;i<staging.length;i++)staging[i]=ByteBuffer.allocateDirect(max*28).order(ByteOrder.nativeOrder());
        // Sequential indices; original simulation already emits complete triangles.
        indices=new IndexBuffer.Builder().indexCount(max).bufferType(IndexBuffer.Builder.IndexType.USHORT).build(engine);
        ByteBuffer ib=ByteBuffer.allocateDirect(max*2).order(ByteOrder.nativeOrder());
        ShortBuffer shorts=ib.asShortBuffer();for(int i=0;i<max;i++)shorts.put((short)i);
        indices.setBuffer(engine,ib);
        entity=EntityManager.get().create();
        new RenderableManager.Builder(1).boundingBox(new Box(0,20,0,140,100,140))
            .material(0,instance).geometry(0,RenderableManager.PrimitiveType.TRIANGLES,vertices,indices,0,3)
            .culling(false).castShadows(false).receiveShadows(false).build(engine,entity);
        renderable=engine.getRenderableManager().getInstance(entity);
        engine.getRenderableManager().setLayerMask(renderable,255,0);
        scene.addEntity(entity);
        models=new ValeAnimalModels(engine,scene,assets);
    }
    void update(float seconds,float day,float rain,float x,float z){
        if(closed)return;
        instance.setParameter("daylight",day);instance.setParameter("rain",rain);
        if(last>=0&&seconds-last<interval)return;
        int slot=-1;for(int i=0;i<busy.length;i++)if(!busy[i]){slot=i;break;}
        if(slot<0)return; // Never overwrite a buffer while the GPU upload is pending.
        last=seconds;
        fauna.update(seconds,day,rain,x,z);
        models.update(fauna,seconds,x,z,replaced);
        FloatBuffer source=fauna.geometry(x,z,replaced);
        int count=source.remaining()/7;
        RenderableManager rm=engine.getRenderableManager();
        if(count==0){
            if(visible){rm.setLayerMask(renderable,255,0);visible=false;}
            return;
        }
        if(count>Fauna.MAX_VERTICES||count%3!=0)throw new IllegalStateException("Fauna geometry budget");
        ByteBuffer dst=staging[slot];dst.clear();
        FloatBuffer out=dst.asFloatBuffer();
        while(source.hasRemaining()){
            for(int j=0;j<6;j++)out.put(source.get());
            source.get();out.put(1f);
        }
        dst.limit(count*28);
        final int completed=slot;busy[slot]=true;
        vertices.setBufferAt(engine,0,dst,0,dst.remaining(),handler,()->busy[completed]=false);
        rm.setGeometryAt(renderable,0,RenderableManager.PrimitiveType.TRIANGLES,vertices,indices,0,count);
        if(!visible){rm.setLayerMask(renderable,255,1);visible=true;}
        peak=Math.max(peak,count);
        if(++updates==1||updates%30==0)Log.i("ValeFilament","FAUNA_UPLOAD count="+count+" updates="+updates+" peak="+peak);
    }
    @Override public void close(){
        closed=true;models.close();scene.removeEntity(entity);
        engine.destroyEntity(entity);EntityManager.get().destroy(entity);
        engine.destroyVertexBuffer(vertices);engine.destroyIndexBuffer(indices);
        engine.destroyMaterialInstance(instance);engine.destroyMaterial(material);
    }
}
