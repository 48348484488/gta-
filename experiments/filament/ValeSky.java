package dev.valepaz.experimental;

import com.google.android.filament.*;
import java.nio.*;

/** One depth-tested far-plane triangle, like Filament's internal skybox. */
final class ValeSky implements AutoCloseable {
    private final Engine engine;private final Scene scene;
    private final Material material;private final MaterialInstance instance;
    private final VertexBuffer vertices;private final IndexBuffer indices;
    private final Texture noise,stars;private final int entity;
    private float last=-1;
    ValeSky(Engine engine,Scene scene,ByteBuffer payload){
        this.engine=engine;this.scene=scene;
        material=new Material.Builder().payload(payload,payload.remaining()).build(engine);
        instance=material.createInstance();
        noise=new Texture.Builder().width(128).height(128).levels(1).format(Texture.InternalFormat.RGBA8).build(engine);
        ByteBuffer pixels=ByteBuffer.allocateDirect(128*128*4);
        for(int y=0;y<128;y++)for(int x=0;x<128;x++){
            float u=x/128f,v=y/128f;
            float n=.56f*field(u,v,4,17)+.29f*field(u,v,9,39)+.15f*field(u,v,23,71);
            byte b=(byte)Math.round(n*255);pixels.put(b).put(b).put(b).put((byte)255);
        }
        pixels.flip();noise.setImage(engine,0,new Texture.PixelBufferDescriptor(pixels,Texture.Format.RGBA,Texture.Type.UBYTE));
        instance.setParameter("cloudNoise",noise,new TextureSampler(TextureSampler.MinFilter.LINEAR,TextureSampler.MagFilter.LINEAR,TextureSampler.WrapMode.REPEAT));
        stars=new Texture.Builder().width(512).height(256).levels(1).format(Texture.InternalFormat.RGBA8).build(engine);
        ByteBuffer starPixels=ByteBuffer.allocateDirect(512*256*4);
        for(int yy=0;yy<256;yy++)for(int xx=0;xx<512;xx++){
            float random=hash(xx,yy,291);int brightness=random>.989f?Math.round(70+185*hash(xx,yy,487)):0;
            starPixels.put((byte)brightness).put((byte)brightness).put((byte)brightness).put((byte)255);
        }
        starPixels.flip();stars.setImage(engine,0,new Texture.PixelBufferDescriptor(starPixels,Texture.Format.RGBA,Texture.Type.UBYTE));
        instance.setParameter("stars",stars,new TextureSampler(TextureSampler.MinFilter.LINEAR,TextureSampler.MagFilter.LINEAR,TextureSampler.WrapMode.REPEAT));
        setMoon(new float[]{0,1,0,1,0});
        vertices=new VertexBuffer.Builder().vertexCount(3).bufferCount(1)
            .attribute(VertexBuffer.VertexAttribute.POSITION,0,VertexBuffer.AttributeType.FLOAT4,0,16).build(engine);
        ByteBuffer vb=ByteBuffer.allocateDirect(48).order(ByteOrder.nativeOrder());
        vb.asFloatBuffer().put(new float[]{-1,-1,1,1,3,-1,1,1,-1,3,1,1});
        vertices.setBufferAt(engine,0,vb);
        indices=new IndexBuffer.Builder().indexCount(3).bufferType(IndexBuffer.Builder.IndexType.USHORT).build(engine);
        ByteBuffer ib=ByteBuffer.allocateDirect(6).order(ByteOrder.nativeOrder());ib.asShortBuffer().put(new short[]{0,1,2});indices.setBuffer(engine,ib);
        entity=EntityManager.get().create();
        new RenderableManager.Builder(1).boundingBox(new Box(0,0,0,1,1,1))
            .material(0,instance).geometry(0,RenderableManager.PrimitiveType.TRIANGLES,vertices,indices,0,3)
            .priority(7).culling(false).castShadows(false).receiveShadows(false).build(engine,entity);
        scene.addEntity(entity);
        update(0,.18f,.27f,.42f,.45f,.8f,.35f,1,0,0);
        android.util.Log.i("ValeFilament","SKY_ATMOSPHERE single triangle; periodic cloud texture 128x128");
    }
    private static float hash(int x,int y,int seed){
        int h=x*1640531527+y*1597334677+seed*374761393;h^=h>>>13;h*=1274126177;h^=h>>>15;return (h>>>24)/255f;
    }
    private static float mix(float a,float b,float t){return a+(b-a)*t;}
    private static float field(float x,float y,int n,int seed){
        float u=x*n,v=y*n;int i=(int)u,j=(int)v;u-=i;v-=j;u=u*u*(3-2*u);v=v*v*(3-2*v);
        int a=i%n,b=j%n,c=(a+1)%n,d=(b+1)%n;
        return mix(mix(hash(a,b,seed),hash(c,b,seed),u),mix(hash(a,d,seed),hash(c,d,seed),u),v);
    }
    void setMoon(float[] m){instance.setParameter("moonDir",m[0],m[1],m[2]);instance.setParameter("moonPhase",m[3],m[4]);}
    void update(float seconds,float r,float g,float b,float sx,float sy,float sz,float day,float rain,float warm){
        if(last>=0&&seconds-last<.1f)return;last=seconds;
        instance.setParameter("horizonColor",r,g,b);
        instance.setParameter("sunDir",sx,sy,sz);
        instance.setParameter("daylight",day);instance.setParameter("rain",rain);instance.setParameter("warm",warm);
        instance.setParameter("drift",(seconds*.0018f)%1,(seconds*.0009f)%1);
    }
    @Override public void close(){
        scene.removeEntity(entity);engine.destroyEntity(entity);EntityManager.get().destroy(entity);
        engine.destroyMaterialInstance(instance);engine.destroyMaterial(material);engine.destroyTexture(noise);engine.destroyTexture(stars);engine.destroyVertexBuffer(vertices);engine.destroyIndexBuffer(indices);
    }
}
