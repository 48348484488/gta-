package dev.valepaz.experimental;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;
import com.google.android.filament.*;
import dev.valepaz.game.FilamentRain;
import java.nio.*;

/** One transparent depth-tested batch, capped at 30 updates/s; no per-drop objects. */
final class ValeRain implements AutoCloseable {
    private final Engine engine;private final Scene scene;
    private final FilamentRain rain=new FilamentRain();
    private final Material material;private final MaterialInstance instance;
    private final VertexBuffer vertices;private final IndexBuffer indices;
    private final int entity,renderable;
    private final ByteBuffer[] staging=new ByteBuffer[3];private final boolean[] busy=new boolean[3];
    private final Handler handler=new Handler(Looper.getMainLooper());
    private float interval=1f/30;
    void setRate(int hz){interval=1f/Math.max(1,hz);}
    private float last=-1;private boolean visible;private int updates;
    ValeRain(Engine engine,Scene scene,ByteBuffer payload){
        this.engine=engine;this.scene=scene;
        material=new Material.Builder().payload(payload,payload.remaining()).build(engine);instance=material.createInstance();
        vertices=new VertexBuffer.Builder().vertexCount(FilamentRain.VERTICES).bufferCount(1)
            .attribute(VertexBuffer.VertexAttribute.POSITION,0,VertexBuffer.AttributeType.FLOAT3,0,20)
            .attribute(VertexBuffer.VertexAttribute.UV0,0,VertexBuffer.AttributeType.FLOAT2,12,20).build(engine);
        for(int i=0;i<3;i++)staging[i]=ByteBuffer.allocateDirect(FilamentRain.VERTICES*20).order(ByteOrder.nativeOrder());
        indices=new IndexBuffer.Builder().indexCount(FilamentRain.DROPS*6).bufferType(IndexBuffer.Builder.IndexType.USHORT).build(engine);
        ByteBuffer ib=ByteBuffer.allocateDirect(FilamentRain.DROPS*12).order(ByteOrder.nativeOrder());
        ShortBuffer s=ib.asShortBuffer();
        for(int i=0;i<FilamentRain.DROPS;i++){int v=i*4;s.put((short)v).put((short)(v+1)).put((short)(v+2)).put((short)(v+2)).put((short)(v+1)).put((short)(v+3));}
        indices.setBuffer(engine,ib);
        entity=EntityManager.get().create();
        new RenderableManager.Builder(1).boundingBox(new Box(0,0,0,400,400,400))
            .material(0,instance).geometry(0,RenderableManager.PrimitiveType.TRIANGLES,vertices,indices,0,6)
            .culling(false).castShadows(false).receiveShadows(false).build(engine,entity);
        renderable=engine.getRenderableManager().getInstance(entity);
        engine.getRenderableManager().setLayerMask(renderable,255,0);scene.addEntity(entity);
    }
    void update(float x,float y,float z,float yaw,float seconds,float wind,float intensity){
        RenderableManager rm=engine.getRenderableManager();
        if(intensity<=.005f){if(visible){rm.setLayerMask(renderable,255,0);visible=false;}last=-1;return;}
        if(last>=0&&seconds-last<interval)return;
        instance.setParameter("intensity",intensity);
        int slot=-1;for(int i=0;i<3;i++)if(!busy[i]){slot=i;break;}if(slot<0)return;
        last=seconds;
        ByteBuffer dst=staging[slot];dst.clear();
        int count=rain.fill(dst.asFloatBuffer(),x,y,z,yaw,seconds,wind,intensity);
        if(count==0){if(visible){rm.setLayerMask(renderable,255,0);visible=false;}return;}
        dst.limit(count*80);final int completed=slot;busy[slot]=true;
        vertices.setBufferAt(engine,0,dst,0,dst.remaining(),handler,()->busy[completed]=false);
        rm.setGeometryAt(renderable,0,RenderableManager.PrimitiveType.TRIANGLES,vertices,indices,0,count*6);
        if(!visible){rm.setLayerMask(renderable,255,4);visible=true;}
        if(++updates==1||updates%60==0)Log.i("ValeFilament","RAIN_UPLOAD drops="+count+" updates="+updates);
    }
    @Override public void close(){
        scene.removeEntity(entity);engine.destroyEntity(entity);EntityManager.get().destroy(entity);
        engine.destroyVertexBuffer(vertices);engine.destroyIndexBuffer(indices);
        engine.destroyMaterialInstance(instance);engine.destroyMaterial(material);
    }
}
