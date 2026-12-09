package dev.valepaz.game;
import java.io.*;
import java.nio.*;
import java.nio.file.*;
import java.nio.charset.StandardCharsets;
public final class CheckAssets {
    static void check(boolean x,String reason){if(!x)throw new AssertionError(reason);}
    static AssetPack memory(String obj,String mtl,byte[] atlas){return new AssetPack(p->{if(p.endsWith(".obj"))return new ByteArrayInputStream(obj.getBytes(StandardCharsets.UTF_8));if(p.endsWith(".mtl"))return new ByteArrayInputStream(mtl.getBytes(StandardCharsets.UTF_8));return new ByteArrayInputStream(atlas);});}
    public static void main(String[] args)throws Exception{
        AssetPack pack=new AssetPack(p->Files.newInputStream(Paths.get("assets",p)));
        Mesh old=new Mesh(), upgraded=new Mesh();Cabin.build(old);Cabin.build(upgraded,pack);
        Mesh bench=new Mesh();check(pack.bench(bench),"real asset imports");check(bench.size()>360&&upgraded.size()!=old.size(),"real replacement");
        FloatBuffer beforeCab=old.buffer(),afterCab=upgraded.buffer();int cabinMapped=0;
        for(int i=0;i<upgraded.size()-bench.size();i++){int k=i*7;for(int j=0;j<3;j++)check(beforeCab.get(k+j)==afterCab.get(k+j),"cabin positions unchanged");if(afterCab.get(k+3)<-3){check(afterCab.get(k+3)>=-5&&afterCab.get(k+3)<=-4&&afterCab.get(k+4)>=0&&afterCab.get(k+4)<=1&&afterCab.get(k+5)>=1&&afterCab.get(k+5)<=2,"cabin UV");cabinMapped++;}}
        check(cabinMapped>1000,"cabin log maps");System.out.println("PASS cabin UV: "+cabinMapped+" vertices");
        ByteBuffer actual=pack.normalAtlasOrDefault();check(actual.remaining()==512*512*4,"normal atlas size");ByteBuffer flat=memory("","",new byte[3]).normalAtlasOrDefault();for(int i=0;i<512*512;i++)check((flat.get()&255)==128&&(flat.get()&255)==128&&(flat.get()&255)==255&&(flat.get()&255)==255,"flat fallback");check((actual.get(2)&255)>=128,"positive normal Z");System.out.println("PASS normal atlas and flat fallback");
        Mesh terrain=new Mesh(), vegetation=new Mesh(), falls=new Mesh();Terrain.build(terrain);Vegetation.build(vegetation);Waterfall.build(falls);check(terrain.size()+vegetation.size()+falls.size()+upgraded.size()<720000,"imported geometry budget");
        FloatBuffer f=bench.buffer();while(f.hasRemaining()){float x=f.get(),y=f.get(),z=f.get();check(x>=-15.25&&x<=-13.35&&z>=6.1&&z<=7&&y>=Terrain.height(-14.3f,6.5f)-.08&&y<=Terrain.height(-14.3f,6.5f)+1.05,"bench bounds");for(int i=0;i<4;i++)check(Float.isFinite(f.get()),"finite attribute");}
        check(pack.atlas().remaining()==512*512*4&&!pack.atlas().equals(SurfaceDetail.pixels()),"external atlas");
        String mtl="newmtl sample\nKd .2 .4 .6\n", obj="v 0 0 0\nv 1 0 0\nv 1 0 1\nv 0 0 1\nusemtl sample\nf -4/1/2 -3/2/2 -2/3/2 -1/4/2\n";
        AssetPack fixture=memory(obj,mtl,new byte[0]);Mesh q=fixture.model("a.obj","a.mtl",3,4,5,2,(float)Math.PI/2);check(q.size()==6,"negative indices and triangulation");FloatBuffer b=q.buffer();check(b.get()==3&&b.get()==4&&b.get()==5,"transform");check(fixture.atlasOrDefault().equals(SurfaceDetail.pixels()),"short atlas fallback");
        int invalid=0;for(String bad:new String[]{"f 0 2 3","f 1 2 99","f 1 1 2","v NaN 0 0","usemtl missing"}){AssetPack p=memory(obj+bad+"\n",mtl,new byte[1]);Mesh sentinel=new Mesh();sentinel.box(0,0,0,1,1,1,.2f,.2f,.2f);FloatBuffer before=sentinel.buffer();check(!p.bench(sentinel)&&sentinel.buffer().equals(before),"transactional failure "+bad);Mesh fallback=new Mesh();Cabin.build(fallback,p);check(fallback.buffer().equals(old.buffer()),"procedural fallback");invalid++;}
        check(memory(obj,mtl,new byte[512*512*4+1]).atlasOrDefault().equals(SurfaceDetail.pixels()),"long atlas fallback");
        check(pack.uvAtlasOrDefault().remaining()==512*512*4,"UV atlas size");
        FloatBuffer mapped=bench.buffer();int mappedCount=0;boolean[] slots=new boolean[4];while(mapped.hasRemaining()){mapped.get();mapped.get();mapped.get();float u=-mapped.get()-4,v=mapped.get();int slot=(int)mapped.get();mapped.get();check(u>=0&&u<=1&&v>=0&&v<=1&&slot>=0&&slot<4,"encoded UV");slots[slot]=true;mappedCount++;}check(mappedCount==1344&&slots[0]&&slots[1]&&slots[2],"real bench UV coverage");
        String uvObj="v 0 0 0\nv 1 0 0\nv 0 0 1\nvt 0 0\nvt 1 0\nvt 0 1\nusemtl sample\nf 1/-3 2/-2 3/-1\n";
        String uvMtl=mtl+"map_Kd wood0.png\n";byte[] atlas=new byte[512*512*4];Mesh uvMesh=memory(uvObj,uvMtl,atlas).model("a.obj","a.mtl",0,0,0,1,0);FloatBuffer uf=uvMesh.buffer();check(uf.get(3)==-4&&uf.get(10)==-5&&uf.get(18)==1&&uf.get(5)==1,"signed UV indices and slot");
        Mesh uvFallback=memory(uvObj,uvMtl,new byte[3]).model("a.obj","a.mtl",0,0,0,1,0);check(uvFallback.buffer().get(3)>=0,"missing UV atlas Kd fallback");
        int invalidUV=0;for(String bad:new String[]{uvObj.replace("1/-3","1"),uvObj.replace("1/-3","1/99"),uvObj.replace("vt 0 0","vt -1 0"),uvObj.replace("vt 0 0","vt NaN 0")}){try{memory(bad,uvMtl,atlas).model("a.obj","a.mtl",0,0,0,1,0);throw new AssertionError("invalid UV accepted");}catch(IOException expected){invalidUV++;}}
        try{memory(uvObj,mtl+"map_Kd ../secret.png\n",atlas).model("a.obj","a.mtl",0,0,0,1,0);throw new AssertionError("unsafe map accepted");}catch(IOException expected){invalidUV++;}
        Mesh originalTrees=new Mesh(),uvTrees=new Mesh();Vegetation.build(originalTrees,false);Vegetation.build(uvTrees,true);check(originalTrees.size()==uvTrees.size(),"tree geometry unchanged");FloatBuffer oldTrees=originalTrees.buffer(),newTrees=uvTrees.buffer();int bark=0;while(oldTrees.hasRemaining()){for(int j=0;j<3;j++)check(oldTrees.get()==newTrees.get(),"UV positions unchanged");float r0=oldTrees.get(),g0=oldTrees.get(),b0=oldTrees.get(),r1=newTrees.get(),g1=newTrees.get(),b1=newTrees.get();if(r1<-3){check(r1>=-5&&r1<=-4&&g1>=0&&g1<=1&&b1==3,"bark UV");bark++;}else check(r0==r1&&g0==g1&&b0==b1,"other vegetation unchanged");check(oldTrees.get()==newTrees.get(),"wind unchanged");}check(bark>0,"textured trunks present");System.out.println("PASS bark UV: "+bark+" vertices; identical positions, wind and vertex count");
        System.out.println("PASS UV: "+mappedCount+" mapped vertices, 3 materials, signed indices, Kd fallback, "+invalidUV+" invalid UV/map cases rejected");
        System.out.println("PASS external bench "+bench.size()+" vertices; cabin old="+old.size()+" imported="+upgraded.size()+"; external atlas 1048576 bytes; "+invalid+" invalid model cases rejected; fallback geometry and atlas verified");
    }
}
