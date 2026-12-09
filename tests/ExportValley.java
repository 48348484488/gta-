package dev.valepaz.game;
import java.nio.*;
import java.io.*;
import java.nio.file.*;
public final class ExportValley {
    public static void main(String[] args)throws Exception {
        AssetPack assets=Boolean.getBoolean("vale.originalAssets")?null:new AssetPack(path->Files.newInputStream(Paths.get("assets",path)));
        ByteBuffer tex=assets==null?SurfaceDetail.pixels():assets.atlasOrDefault();byte[] pixels=new byte[tex.remaining()];tex.get(pixels);Files.write(Paths.get(args[0],"detail.rgba"),pixels);
        ByteBuffer uv=(assets==null?new AssetPack(path->{throw new IOException("disabled");}):assets).uvAtlasOrDefault();byte[] objectPixels=new byte[uv.remaining()];uv.get(objectPixels);Files.write(Paths.get(args[0],"object.rgba"),objectPixels);
        ByteBuffer normal=(assets==null?new AssetPack(path->{throw new IOException("disabled");}):assets).normalAtlasOrDefault();byte[] np=new byte[normal.remaining()];normal.get(np);Files.write(Paths.get(args[0],"normal.rgba"),np);
        ByteBuffer conifer=(assets==null?new AssetPack(path->{throw new IOException("disabled");}):assets).coniferAtlasOrDefault();byte[] cp=new byte[conifer.remaining()];conifer.get(cp);Files.write(Paths.get(args[0],"conifers.rgba"),cp);
        float[] irr=assets==null?null:assets.irradiance();
        if(irr!=null){try(DataOutputStream out=new DataOutputStream(Files.newOutputStream(Paths.get(args[0],"irradiance.bin")))){for(float value:irr)out.writeFloat(value);}}
        else Files.deleteIfExists(Paths.get(args[0],"irradiance.bin"));
        ByteBuffer spec=assets==null?null:assets.specularAtlas();
        if(spec!=null){byte[] data=new byte[spec.remaining()];spec.get(data);Files.write(Paths.get(args[0],"specular.rgba"),data);}
        else Files.deleteIfExists(Paths.get(args[0],"specular.rgba"));
        StringBuilder weather=new StringBuilder();Climate c=new Climate();for(int i=0;i<5;i++){c.update(12,i);weather.append(c.sx+","+c.sy+","+c.sz+","+c.daylight+","+c.rain+","+c.wind+"\n");}Files.write(Paths.get(args[0],"climate.csv"),weather.toString().getBytes(java.nio.charset.StandardCharsets.UTF_8));
        // Exact cabin floor board base (Cabin.y + .01), shared with the mobile exporter.
        Files.write(Paths.get(args[0],"cabin-floor.txt"),Float.toString(Terrain.height(-29,2)+.39f).getBytes(java.nio.charset.StandardCharsets.US_ASCII));
        Mesh fine=new Mesh();
        Files.deleteIfExists(Paths.get(args[0],"mesh5.bin"));
        for(int i=0;i<5;i++){
            Mesh m=new Mesh();
            if(i==0)Terrain.build(m);else if(i==1){m=new Mesh(fine);m.obstacles=new java.util.ArrayList<>();Vegetation.build(m,assets!=null&&assets.uvAvailable(),assets!=null&&assets.conifersAvailable());
                try(DataOutputStream data=new DataOutputStream(Files.newOutputStream(Paths.get(args[0],"obstacles.bin")))){
                    data.writeInt(0x564f4231);data.writeInt(m.obstacles.size());for(float[] o:m.obstacles)for(float v:o)data.writeFloat(v);
                }
                System.out.println("Exported "+m.obstacles.size()+" environmental collision proxies");}else if(i==2)Cabin.build(m,assets);else if(i==3)m=fine;else Waterfall.build(m);
            ByteBuffer out=ByteBuffer.allocate(m.size()*28).order(ByteOrder.LITTLE_ENDIAN);
            SceneChunks chunks=new SceneChunks(m.buffer(),i==3?8f:32f);StringBuilder bounds=new StringBuilder();for(SceneChunks.Part p:chunks.parts)bounds.append(p.first+","+p.count+","+p.minX+","+p.minY+","+p.minZ+","+p.maxX+","+p.maxY+","+p.maxZ+"\n");Files.write(Paths.get(args[0],"chunks"+i+".csv"),bounds.toString().getBytes(java.nio.charset.StandardCharsets.UTF_8));if(Boolean.getBoolean("vale.verifyIndexed")){
                if(assets==null)throw new AssertionError("Assets disabled");
                AssetPack.Indexed packed=assets.indexed(i,chunks);
                if(packed==null)throw new AssertionError("Indexed asset rejected: "+i);
                System.out.println("Indexed runtime loader PASS "+i+" bytes "+(packed.vertices.remaining()+packed.indices.remaining()));
                byte[] bad=Files.readAllBytes(Paths.get("assets/geometry/mesh"+i+".vmi"));bad[bad.length-1]^=1;
                AssetPack corrupt=new AssetPack(p->new ByteArrayInputStream(bad));
                if(corrupt.indexed(i,chunks)!=null)throw new AssertionError("Corrupt geometry accepted");
                float old=chunks.data.get(0);chunks.data.put(0,old+1);
                if(assets.indexed(i,chunks)!=null)throw new AssertionError("Stale geometry accepted");
                chunks.data.put(0,old);
            }
            FloatBuffer f=chunks.data;while(f.hasRemaining()){float v=f.get();if(!Float.isFinite(v))throw new AssertionError(i);out.putFloat(v);}
            Files.write(Paths.get(args[0],"mesh"+i+".bin"),out.array());System.out.println("mesh "+i+" "+m.size()+" vertices");
        }
        // Rebuild only vegetation after verifying the immutable original geometry.
        if(Boolean.getBoolean("vale.enhancedFoliage")){
            byte[] originalObstacles=Files.readAllBytes(Paths.get(args[0],"obstacles.bin"));
            Mesh detail=new Mesh(),vegetation=new Mesh(detail);vegetation.obstacles=new java.util.ArrayList<>();vegetation.enhancedFoliage=true;
            Vegetation.build(vegetation,assets!=null&&assets.uvAvailable(),assets!=null&&assets.conifersAvailable());
            ByteArrayOutputStream raw=new ByteArrayOutputStream();
            try(DataOutputStream out=new DataOutputStream(raw)){
                out.writeInt(0x564f4231);out.writeInt(vegetation.obstacles.size());
                for(float[] o:vegetation.obstacles)for(float v:o)out.writeFloat(v);
            }
            if(!java.util.Arrays.equals(originalObstacles,raw.toByteArray()))throw new AssertionError("Vegetation collision layout changed");
            long previous=(Files.size(Paths.get(args[0],"mesh1.bin"))+Files.size(Paths.get(args[0],"mesh3.bin")))/28;
            long next=vegetation.size()+detail.size();
            if(vegetation.extraLeafCards<=0||vegetation.extraLeafCards>7500||next-previous!=vegetation.extraLeafCards*6L)
                throw new AssertionError("Foliage geometry budget changed: "+previous+" -> "+next);
            writeRaw(vegetation,Paths.get(args[0],"mesh1.bin"));writeRaw(detail,Paths.get(args[0],"mesh3.bin"));
            System.out.println("FOLIAGE_DETAIL PASS "+vegetation.extraLeafCards+" cards; "+previous+" -> "+next+" vertices; identical collision layout");
        }
        // Verify original indexed geometry first, then split the original open door for Android only.
        if(Boolean.getBoolean("vale.interactiveDoor")){
            Mesh cabin=new Mesh();Cabin.buildInteractive(cabin,assets);
            Mesh door=Cabin.doorMesh();
            long original=Files.size(Paths.get(args[0],"mesh2.bin"));
            if((cabin.size()+door.size())*28L!=original)throw new AssertionError("Door split changed vertex count");
            writeRaw(cabin,Paths.get(args[0],"mesh2.bin"));writeRaw(door,Paths.get(args[0],"mesh5.bin"));
            System.out.println("Interactive door split PASS "+door.size()+" vertices");
        }
    }
    private static void writeRaw(Mesh m,Path file)throws IOException{
        FloatBuffer src=m.buffer();ByteBuffer dst=ByteBuffer.allocate(src.remaining()*4).order(ByteOrder.LITTLE_ENDIAN);
        while(src.hasRemaining())dst.putFloat(src.get());Files.write(file,dst.array());
    }
}
