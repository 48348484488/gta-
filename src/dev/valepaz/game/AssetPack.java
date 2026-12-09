package dev.valepaz.game;

import java.io.*;
import java.nio.*;
import java.nio.charset.StandardCharsets;
import java.util.*;

/** Bounded loader for bundled art packs. No Android dependency: host and game use the same decoder. */
final class AssetPack {
    interface Source { InputStream open(String path) throws IOException; }
    private static final int MAX_VERTICES=100000, MAX_TRIANGLES=100000, MAX_LINES=300000;
    private final Source source;
    AssetPack(Source source){this.source=source;}
    private static float number(String s)throws IOException {
        try {float v=Float.parseFloat(s); if(!Float.isFinite(v)||Math.abs(v)>10000)throw new IOException("Invalid number");return v;}
        catch(NumberFormatException e){throw new IOException("Invalid number",e);}
    }
    private static String[] tokens(String line){return line.split("#",2)[0].trim().split("\\s+");}
    private static void require(boolean ok,String reason)throws IOException{if(!ok)throw new IOException(reason);}
    private BufferedReader reader(String path)throws IOException{return new BufferedReader(new InputStreamReader(source.open(path),StandardCharsets.UTF_8));}
    // Four explicitly registered atlas tiles; assets are never opened from untrusted MTL paths.
    static final int UV_SIZE=512;
    private static final String[] MAPS={"iron.png","wood0.png","wood1.png","bark.png"};
    private static final class Material {float[] kd={.45f,.45f,.45f};int slot=-1;}
    private Map<String,Material> materials(String path)throws IOException{
        Map<String,Material> result=new HashMap<>();Material current=null;String line;int lines=0;
        try(BufferedReader r=reader(path)){while((line=r.readLine())!=null){require(++lines<=MAX_LINES&&line.length()<=8192,"MTL limit");String[] t=tokens(line);
            if(t[0].equals("newmtl")){require(t.length==2,"MTL name");current=new Material();result.put(t[1],current);}
            else if(t[0].equals("Kd")){require(current!=null&&t.length==4,"MTL Kd");float[] c={number(t[1]),number(t[2]),number(t[3])};for(float v:c)require(v>=0&&v<=1,"MTL color");current.kd=c;}
            else if(t[0].equals("map_Kd")){require(current!=null&&t.length==2,"MTL map_Kd");int slot=Arrays.asList(MAPS).indexOf(t[1]);require(slot>=0,"Unregistered map_Kd");current.slot=slot;}
        }}return result;
    }
    private static int index(String token,int n)throws IOException{
        try{int i=Integer.parseInt(token);int a=i>0?i-1:n+i;require(i!=0&&a>=0&&a<n,"OBJ index");return a;}catch(NumberFormatException e){throw new IOException("OBJ index",e);}
    }
    /** OBJ positions and optional vt coordinates, with bounded 0..1 UVs for mapped materials.
     * Normals are still reconstructed by the renderer. Maps replace Kd (bake tint into the RGB tile). */
    Mesh model(String obj,String mtl,float x,float y,float z,float scale,float angle)throws IOException{
        require(scale>0&&Float.isFinite(scale)&&Float.isFinite(angle)&&Float.isFinite(x)&&Float.isFinite(y)&&Float.isFinite(z),"Transform");
        Map<String,Material> palette=materials(mtl);Material mat=new Material();ArrayList<float[]> points=new ArrayList<>(),uvs=new ArrayList<>();Mesh mesh=new Mesh();String line;int lines=0,tris=0;float c=(float)Math.cos(angle),s=(float)Math.sin(angle);
        boolean atlasOK=uvAvailable();
        try(BufferedReader r=reader(obj)){while((line=r.readLine())!=null){require(++lines<=MAX_LINES&&line.length()<=8192,"OBJ limit");String[] t=tokens(line);switch(t[0]){
            case "v":require(t.length==4&&points.size()<MAX_VERTICES,"OBJ vertex");float a=number(t[1])*scale,b=number(t[2])*scale,d=number(t[3])*scale;float[] point={x+c*a-s*d,y+b,z+s*a+c*d};for(float v:point)require(Float.isFinite(v)&&Math.abs(v)<100000,"OBJ transformed bounds");points.add(point);break;
            case "vt":require((t.length==3||t.length==4)&&uvs.size()<MAX_VERTICES,"OBJ UV");float u=number(t[1]),v=number(t[2]);if(t.length==4)number(t[3]);uvs.add(new float[]{u,v});break;
            case "usemtl":require(t.length==2&&palette.containsKey(t[1]),"Unknown material");mat=palette.get(t[1]);break;
            case "f":require(t.length>=4&&t.length<=65,"OBJ face size");int[] ids=new int[t.length-1],uvIds=new int[t.length-1];for(int i=1;i<t.length;i++){String[] f=t[i].split("/",-1);require(f.length<=3,"OBJ face token");ids[i-1]=index(f[0],points.size());if(mat.slot>=0){require(f.length>=2&&!f[1].isEmpty(),"Mapped face requires UV");uvIds[i-1]=index(f[1],uvs.size());float[] uv=uvs.get(uvIds[i-1]);require(uv[0]>=0&&uv[0]<=1&&uv[1]>=0&&uv[1]<=1,"Mapped UV outside 0..1");}}
                for(int i=1;i+1<ids.length;i++){require(++tris<=MAX_TRIANGLES,"OBJ triangle limit");float[] A=points.get(ids[0]),B=points.get(ids[i]),C=points.get(ids[i+1]);float ux=B[0]-A[0],uy=B[1]-A[1],uz=B[2]-A[2],vx=C[0]-A[0],vy=C[1]-A[1],vz=C[2]-A[2];float nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;require(nx*nx+ny*ny+nz*nz>1e-15f,"Degenerate face");
                    if(mat.slot>=0&&atlasOK){mapped(mesh,A,uvs.get(uvIds[0]),mat.slot);mapped(mesh,B,uvs.get(uvIds[i]),mat.slot);mapped(mesh,C,uvs.get(uvIds[i+1]),mat.slot);}
                    else mesh.tri(A[0],A[1],A[2],B[0],B[1],B[2],C[0],C[1],C[2],mat.kd[0],mat.kd[1],mat.kd[2]);}break;
            default:break;
        }}}require(mesh.size()>0,"Empty mesh");return mesh;
    }
    // Separate range from leaf cards (-1..-2); each triangle has one material slot.
    private static void mapped(Mesh m,float[] p,float[] uv,int slot){m.vertex(p[0],p[1],p[2],-4-uv[0],uv[1],slot);}
    private byte[] uvBytes;private boolean uvChecked;
    boolean uvAvailable(){if(!uvChecked){uvChecked=true;try{uvBytes=new byte[UV_SIZE*UV_SIZE*4];try(DataInputStream in=new DataInputStream(source.open("materials/object.rgba"))){in.readFully(uvBytes);require(in.read()==-1,"UV atlas size");}}catch(IOException e){uvBytes=null;}}return uvBytes!=null;}
    ByteBuffer uvAtlasOrDefault(){ByteBuffer b=ByteBuffer.allocateDirect(UV_SIZE*UV_SIZE*4);if(uvAvailable())b.put(uvBytes);else for(int i=0;i<UV_SIZE*UV_SIZE;i++)b.put((byte)128).put((byte)128).put((byte)128).put((byte)128);b.flip();return b;}
    private byte[] coniferBytes;private boolean coniferChecked;
    boolean conifersAvailable(){
        if(!coniferChecked){coniferChecked=true;
            try(DataInputStream in=new DataInputStream(source.open("materials/conifers.rgba"))){
                byte[] b=new byte[UV_SIZE*UV_SIZE*4];in.readFully(b);require(in.read()==-1,"Conifer atlas size");coniferBytes=b;
            }catch(IOException e){coniferBytes=null;}
        }return coniferBytes!=null;
    }
    ByteBuffer coniferAtlasOrDefault(){
        ByteBuffer b=ByteBuffer.allocateDirect(UV_SIZE*UV_SIZE*4);
        if(conifersAvailable())b.put(coniferBytes);else b.position(b.capacity());
        b.flip();return b;
    }
    ByteBuffer normalAtlasOrDefault(){
        int length=UV_SIZE*UV_SIZE*4;ByteBuffer out=ByteBuffer.allocateDirect(length);
        try(DataInputStream in=new DataInputStream(source.open("materials/normal.rgba"))){byte[] data=new byte[length];in.readFully(data);require(in.read()==-1,"Normal atlas size");out.put(data);}
        catch(IOException e){for(int i=0;i<UV_SIZE*UV_SIZE;i++)out.put((byte)128).put((byte)128).put((byte)255).put((byte)255);}
        out.flip();return out;
    }
    boolean bench(Mesh target){try{Mesh imported=model("models/bench.obj","models/bench.mtl",-14.3f,Terrain.height(-14.3f,6.5f),6.5f,1,0);target.append(imported);return true;}catch(IOException e){return false;}}
    ByteBuffer atlas()throws IOException{
        int length=SurfaceDetail.SIZE*SurfaceDetail.SIZE*4;byte[] data=new byte[length];
        try(DataInputStream in=new DataInputStream(source.open("materials/detail.rgba"))){in.readFully(data);require(in.read()==-1,"Atlas size");}
        ByteBuffer buf=ByteBuffer.allocateDirect(length);buf.put(data).flip();return buf;
    }
    // Two six-direction irradiance profiles, clear and overcast. No HDR textures at runtime.
    float[] irradiance(){
        float[] v=new float[36];
        try(DataInputStream in=new DataInputStream(source.open("materials/irradiance.bin"))){
            for(int i=0;i<v.length;i++){v[i]=in.readFloat();require(Float.isFinite(v[i])&&v[i]>=.18f&&v[i]<=1.65f,"Irradiance range");}
            require(in.read()==-1,"Irradiance length");return v;
        }catch(IOException e){return null;}
    }
    // GGX-prefiltered environment atlas: two weather columns, four roughness rows.
    ByteBuffer specularAtlas(){
        byte[] pixels=new byte[128*128*4];
        try(DataInputStream in=new DataInputStream(source.open("materials/specular.rgba"))){
            in.readFully(pixels);require(in.read()==-1,"Specular atlas length");
            ByteBuffer out=ByteBuffer.allocateDirect(pixels.length);out.put(pixels).flip();return out;
        }catch(IOException e){return null;}
    }
    // Restricted KTX2 profile: one linear ASTC LDR 2D level, no supercompression.
    ByteBuffer ktx2(String name,int n,int block){
        int size=((n+block-1)/block)*((n+block-1)/block)*16;
        byte[] magic={(byte)0xab,0x4b,0x54,0x58,0x20,0x32,0x30,(byte)0xbb,0x0d,0x0a,0x1a,0x0a};
        try(DataInputStream in=new DataInputStream(new BufferedInputStream(source.open("materials/"+name+".ktx2")))){
            byte[] header=new byte[104];in.readFully(header);
            require(Arrays.equals(magic,Arrays.copyOf(header,12)),"KTX2 magic");
            ByteBuffer h=ByteBuffer.wrap(header).order(ByteOrder.LITTLE_ENDIAN);
            require(h.getInt(12)==(block==6?165:157)&&h.getInt(16)==1,"KTX2 format");
            require(h.getInt(20)==n&&h.getInt(24)==n&&h.getInt(28)==0&&h.getInt(32)==0&&h.getInt(36)==1&&h.getInt(40)==1&&h.getInt(44)==0,"KTX2 layout");
            long offset=h.getLong(80),length=h.getLong(88),raw=h.getLong(96);
            require(offset>=104&&offset<=65536&&offset%16==0&&length==size&&raw==size,"KTX2 level bounds");
            long dfd=h.getInt(48)&0xffffffffL,dfdLength=h.getInt(52)&0xffffffffL;
            long kvd=h.getInt(56)&0xffffffffL,kvdLength=h.getInt(60)&0xffffffffL;
            require(dfd>=104&&dfdLength>=24&&dfd+dfdLength<=offset,"KTX2 DFD");
            require(kvdLength==0||(kvd>=dfd+dfdLength&&kvd+kvdLength<=offset),"KTX2 metadata");
            require(h.getLong(64)==0&&h.getLong(72)==0,"KTX2 supercompression");
            byte[] metadata=new byte[(int)offset-104];in.readFully(metadata);
            byte[] payload=new byte[size];in.readFully(payload);
            require(in.read()==-1,"KTX2 trailing data");
            ByteBuffer out=ByteBuffer.allocateDirect(size);out.put(payload).flip();return out;
        }catch(IOException e){return null;}
    }
    ByteBuffer compressedMaterial(String name,int n,int block){
        ByteBuffer data=ktx2(name,n,block);
        return data!=null?data:astc(name,n,block);
    }
    // Read a standard 16-byte .astc header and return only the GPU block payload.
    ByteBuffer astc(String name,int n,int block){
        int bytes=((n+block-1)/block)*((n+block-1)/block)*16;
        try(DataInputStream in=new DataInputStream(source.open("materials/"+name+".astc"))){
            byte[] h=new byte[16];in.readFully(h);
            require((h[0]&255)==0x13&&(h[1]&255)==0xab&&(h[2]&255)==0xa1&&(h[3]&255)==0x5c,"ASTC magic");
            require((h[4]&255)==block&&(h[5]&255)==block&&(h[6]&255)==1,"ASTC block");
            require(u24(h,7)==n&&u24(h,10)==n&&u24(h,13)==1,"ASTC dimensions");
            byte[] payload=new byte[bytes];in.readFully(payload);require(in.read()==-1,"ASTC length");
            ByteBuffer out=ByteBuffer.allocateDirect(bytes);out.put(payload).flip();return out;
        }catch(IOException e){return null;}
    }
    private static int u24(byte[] h,int offset){return (h[offset]&255)|((h[offset+1]&255)<<8)|((h[offset+2]&255)<<16);}
    static final class Indexed {
        final ByteBuffer vertices,indices;
        final int[] base;
        Indexed(ByteBuffer v,ByteBuffer i,int[] b){vertices=v;indices=i;base=b;}
    }
    // Fingerprint the actual runtime triangle stream, not just the generator version.
    private static byte[] geometryHash(FloatBuffer data){
        try{
            java.security.MessageDigest digest=java.security.MessageDigest.getInstance("SHA-256");
            ByteBuffer block=ByteBuffer.allocate(8192).order(ByteOrder.LITTLE_ENDIAN);
            for(int i=0;i<data.limit();i++){
                block.putFloat(data.get(i));
                if(!block.hasRemaining()){digest.update(block.array());block.clear();}
            }
            digest.update(block.array(),0,block.position());return digest.digest();
        }catch(java.security.NoSuchAlgorithmException e){throw new AssertionError(e);}
    }
    Indexed indexed(int which,SceneChunks sourceMesh){
        if(which<0||which>=5||ByteOrder.nativeOrder()!=ByteOrder.LITTLE_ENDIAN)return null;
        try(DataInputStream in=new DataInputStream(new BufferedInputStream(source.open("geometry/mesh"+which+".vmi")))){
            require(in.readInt()==0x564d4931,"VMI1 magic");
            int n=in.readInt(),v=in.readInt(),parts=in.readInt();
            require(n==sourceMesh.data.limit()/7&&n>0&&v>0&&v<=n&&parts==sourceMesh.parts.length&&v*28L+n*2L<n*28L,"VMI sizes");
            byte[] hash=new byte[32];in.readFully(hash);require(Arrays.equals(hash,geometryHash(sourceMesh.data)),"VMI source changed");
            byte[] expectedPayload=new byte[32];in.readFully(expectedPayload);
            java.security.MessageDigest payload;
            try{payload=java.security.MessageDigest.getInstance("SHA-256");}catch(java.security.NoSuchAlgorithmException e){throw new AssertionError(e);}
            int[] base=new int[parts],counts=new int[parts];int sum=0;
            for(int i=0;i<parts;i++){
                int first=in.readInt(),count=in.readInt(),start=in.readInt(),unique=in.readInt();
                require(first==sourceMesh.parts[i].first&&count==sourceMesh.parts[i].count&&start==sum&&unique>0&&unique<=65536&&unique<=v-sum,"VMI part");
                base[i]=start;counts[i]=unique;sum+=unique;
                ByteBuffer meta=ByteBuffer.allocate(16);meta.putInt(first).putInt(count).putInt(start).putInt(unique);payload.update(meta.array());
            }
            require(sum==v,"VMI vertex count");
            ByteBuffer vb=ByteBuffer.allocateDirect(v*28).order(ByteOrder.nativeOrder()),ib=ByteBuffer.allocateDirect(n*2).order(ByteOrder.nativeOrder());
            byte[] block=new byte[8192];
            for(ByteBuffer dst:new ByteBuffer[]{vb,ib}){
                while(dst.hasRemaining()){int k=Math.min(block.length,dst.remaining());in.readFully(block,0,k);payload.update(block,0,k);dst.put(block,0,k);}
                dst.flip();
            }
            require(in.read()==-1&&Arrays.equals(expectedPayload,payload.digest()),"VMI payload integrity");
            for(int i=0;i<parts;i++){
                SceneChunks.Part p=sourceMesh.parts[i];
                for(int j=p.first;j<p.first+p.count;j++)require((ib.getShort(j*2)&65535)<counts[i],"VMI index");
            }
            return new Indexed(vb,ib,base);
        }catch(IOException e){return null;}
    }
    ByteBuffer atlasOrDefault(){try{return atlas();}catch(IOException e){return SurfaceDetail.pixels();}}
}
