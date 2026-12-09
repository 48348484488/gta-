package dev.valepaz.experimental;
import com.google.android.filament.*;
import dev.valepaz.game.FilamentPuddles;
import java.nio.*;
/** One static batch of shallow horizontal surfaces, hidden in dry weather. */
final class ValePuddles implements AutoCloseable {
    private final Engine engine;private final Scene scene;
    private final Material material;private final MaterialInstance instance;
    private final VertexBuffer vertices;private final IndexBuffer indices;
    private final int entity,renderable;
    private float wet,lastWet=-1;private boolean visible;
    ValePuddles(Engine engine,Scene scene,ByteBuffer payload){
        this.engine=engine;this.scene=scene;
        float[][] sites=FilamentPuddles.sites();
        int n=sites.length;
        if(n==0)throw new IllegalStateException("No puddle depressions");
        material=new Material.Builder().payload(payload,payload.remaining()).build(engine);
        instance=material.createInstance();
        vertices=new VertexBuffer.Builder().vertexCount(n*4).bufferCount(1)
            .attribute(VertexBuffer.VertexAttribute.POSITION,0,VertexBuffer.AttributeType.FLOAT3,0,20)
            .attribute(VertexBuffer.VertexAttribute.UV0,0,VertexBuffer.AttributeType.FLOAT2,12,20).build(engine);
        indices=new IndexBuffer.Builder().indexCount(n*6).bufferType(IndexBuffer.Builder.IndexType.USHORT).build(engine);
        ByteBuffer vb=ByteBuffer.allocateDirect(n*80).order(ByteOrder.nativeOrder()),ib=ByteBuffer.allocateDirect(n*12).order(ByteOrder.nativeOrder());
        FloatBuffer v=vb.asFloatBuffer();ShortBuffer ix=ib.asShortBuffer();
        for(int i=0;i<n;i++){
            float[] s=sites[i];float x=s[0],z=s[1],X=s[2],Z=s[3],y=s[4];
            v.put(new float[]{x,y,Z,x,Z,X,y,Z,X,Z,x,y,z,x,z,X,y,z,X,z});
            int k=i*4;ix.put((short)k).put((short)(k+1)).put((short)(k+2)).put((short)(k+2)).put((short)(k+1)).put((short)(k+3));
        }
        vertices.setBufferAt(engine,0,vb);indices.setBuffer(engine,ib);
        entity=EntityManager.get().create();
        new RenderableManager.Builder(1).boundingBox(new Box(0,10,0,50,30,50))
            .material(0,instance).geometry(0,RenderableManager.PrimitiveType.TRIANGLES,vertices,indices,0,n*6)
            .castShadows(false).receiveShadows(false).build(engine,entity);
        renderable=engine.getRenderableManager().getInstance(entity);
        engine.getRenderableManager().setLayerMask(renderable,255,0);
        scene.addEntity(entity);
        android.util.Log.i("ValeFilament","PUDDLE_SITES "+n+" triangles="+n*2);
    }
    void setWetness(float value){wet=FilamentPuddles.visibility(value);}
    void update(float seconds,float day,float rain,float x,float y,float z){
        boolean show=wet>.005f;
        if(show!=visible){visible=show;engine.getRenderableManager().setLayerMask(renderable,255,show?8:0);android.util.Log.i("ValeFilament","PUDDLES_VISIBLE "+show);}
        if(!show)return;
        if(Math.abs(wet-lastWet)>.005f){lastWet=wet;instance.setParameter("wetness",wet);}
        instance.setParameter("daylight",day);instance.setParameter("rain",rain);
        instance.setParameter("phase",seconds%628.31854f);instance.setParameter("eye",x,y,z);
    }
    @Override public void close(){
        scene.removeEntity(entity);engine.destroyEntity(entity);EntityManager.get().destroy(entity);
        engine.destroyMaterialInstance(instance);engine.destroyMaterial(material);engine.destroyVertexBuffer(vertices);engine.destroyIndexBuffer(indices);
    }
}
