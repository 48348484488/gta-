package dev.valepaz.experimental;

import com.google.android.filament.*;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;

/** Android counterpart of the validated planar lake; analytic sky reflection fallback. */
final class ValeLake implements AutoCloseable {
    private final Engine engine;
    private final Scene scene;
    private final Material material;
    private final MaterialInstance instance;
    private final VertexBuffer vertices;
    private final IndexBuffer indices;
    private final int entity;
    private final Texture fallbackReflection,depthMap;
    private float level;
    private final float[] levelTransform={1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1};
    float level(){return level;}
    void setLevel(float next){if(Math.abs(next-level)<.001f)return;level=next;levelTransform[13]=next;engine.getTransformManager().setTransform(engine.getTransformManager().getInstance(entity),levelTransform);instance.setParameter("waterLevel",next);}
    ValeLake(Engine engine,Scene scene,ByteBuffer payload){
        this.engine=engine;this.scene=scene;
        material=new Material.Builder().payload(payload,payload.remaining()).build(engine);
        instance=material.createInstance();
        // Bind a valid texture even if planar rendering is unsupported or disabled.
        fallbackReflection=new Texture.Builder().width(1).height(1).levels(1).format(Texture.InternalFormat.RGBA8).build(engine);
        ByteBuffer black=ByteBuffer.allocateDirect(4);black.put(new byte[]{0,0,0,(byte)255}).flip();
        fallbackReflection.setImage(engine,0,new Texture.PixelBufferDescriptor(black,Texture.Format.RGBA,Texture.Type.UBYTE));
        bindReflection(fallbackReflection);
        depthMap=new Texture.Builder().width(dev.valepaz.game.FilamentLakeDepth.WIDTH).height(dev.valepaz.game.FilamentLakeDepth.HEIGHT).levels(1).format(Texture.InternalFormat.RGBA8).build(engine);
        depthMap.setImage(engine,0,new Texture.PixelBufferDescriptor(dev.valepaz.game.FilamentLakeDepth.pixels(),Texture.Format.RGBA,Texture.Type.UBYTE));
        instance.setParameter("depthMap",depthMap,new TextureSampler(TextureSampler.MinFilter.LINEAR,TextureSampler.MagFilter.LINEAR,TextureSampler.WrapMode.CLAMP_TO_EDGE));
        android.util.Log.i("ValeFilament","LAKE_BATHYMETRY 256x256 terrain-derived");
        vertices=new VertexBuffer.Builder().vertexCount(4).bufferCount(1)
            .attribute(VertexBuffer.VertexAttribute.POSITION,0,VertexBuffer.AttributeType.FLOAT3,0,20)
            .attribute(VertexBuffer.VertexAttribute.UV0,0,VertexBuffer.AttributeType.FLOAT2,12,20).build(engine);
        ByteBuffer vb=ByteBuffer.allocateDirect(80).order(ByteOrder.nativeOrder());
        vb.asFloatBuffer().put(new float[]{-19,0,6,0,1,39,0,6,1,1,-19,0,-32,0,0,39,0,-32,1,0});
        vertices.setBufferAt(engine,0,vb);
        indices=new IndexBuffer.Builder().indexCount(6).bufferType(IndexBuffer.Builder.IndexType.USHORT).build(engine);
        ByteBuffer ib=ByteBuffer.allocateDirect(12).order(ByteOrder.nativeOrder());
        ib.asShortBuffer().put(new short[]{0,1,2,2,1,3});
        indices.setBuffer(engine,ib);
        entity=EntityManager.get().create();
        new RenderableManager.Builder(1).boundingBox(new Box(10,0,-13,29,.01f,19))
            .material(0,instance).geometry(0,RenderableManager.PrimitiveType.TRIANGLES,vertices,indices,0,6)
            .castShadows(false).receiveShadows(false).build(engine,entity);
        engine.getRenderableManager().setLayerMask(engine.getRenderableManager().getInstance(entity),255,2);
        instance.setParameter("waterLevel",0f);
        setCatchment(0,0);
        setSunVisibility(new float[]{1,1,1,1});
        setWaterSteps(0,new float[12]);
        update(12,.35f,1,0,.45f,.8f,.35f,-26,4.22f,29);
        scene.addEntity(entity);
        engine.flushAndWait();
    }
    void bindReflection(Texture color){instance.setParameter("reflectionMap",color,new TextureSampler(TextureSampler.MinFilter.LINEAR,TextureSampler.MagFilter.LINEAR,TextureSampler.WrapMode.CLAMP_TO_EDGE));enableReflection(false);}
    void enableReflection(boolean enabled){setReflectionBlend(enabled?1f:0f);}
    void setReflectionBlend(float blend){instance.setParameter("reflectionEnabled",blend);}
    void setReflectionProjection(float[] rows){
        instance.setParameter("reflectionRowX",rows[0],rows[1],rows[2],rows[3]);
        instance.setParameter("reflectionRowY",rows[4],rows[5],rows[6],rows[7]);
        instance.setParameter("reflectionRowW",rows[8],rows[9],rows[10],rows[11]);
    }
    private int lastWaterSteps=-1;
    void setWaterSteps(int active,float[] v){
        if(active==0&&lastWaterSteps==0)return;
        lastWaterSteps=active;
        instance.setParameter("waterStep0",v[0],v[1],v[2],v[3]);
        instance.setParameter("waterStep1",v[4],v[5],v[6],v[7]);
        instance.setParameter("waterStep2",v[8],v[9],v[10],v[11]);
        instance.setParameter("waterStepsActive",active>0?1f:0f);
    }
    void setCatchment(float sediment,float flow){instance.setParameter("sediment",sediment);instance.setParameter("discharge",flow);}
    void setSunVisibility(float[] v){instance.setParameter("sunVisibility",v[0],v[1],v[2],v[3]);}
    void update(float phase,float wind,float daylight,float rain,float sx,float sy,float sz,float x,float y,float z){
        instance.setParameter("phase",phase%628.31854f);
        instance.setParameter("wind",wind);
        instance.setParameter("daylight",daylight);
        instance.setParameter("rain",rain);
        instance.setParameter("sunDir",sx,sy,sz);
        instance.setParameter("eye",x,y,z);
    }
    @Override public void close(){
        scene.removeEntity(entity);
        engine.destroyEntity(entity);EntityManager.get().destroy(entity);
        engine.destroyMaterialInstance(instance);engine.destroyMaterial(material);
        engine.destroyTexture(fallbackReflection);engine.destroyTexture(depthMap);
        engine.destroyVertexBuffer(vertices);engine.destroyIndexBuffer(indices);
    }
}
