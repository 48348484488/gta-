package dev.valepaz.game;
import java.io.*;
import java.nio.*;
import java.nio.file.*;
public final class CheckKtx2 {
    public static void main(String[] args)throws Exception{
        AssetPack pack=new AssetPack(p->Files.newInputStream(Paths.get("assets",p)));
        String[] names={"object","normal","specular"};int[] sizes={512,512,128},blocks={6,4,4};
        for(int i=0;i<names.length;i++){
            String name=names[i];int n=sizes[i],b=blocks[i];
            ByteBuffer k=pack.ktx2(name,n,b),a=pack.astc(name,n,b);
            if(k==null||a==null||!k.equals(a))throw new AssertionError("KTX2 mismatch "+name);
            byte[] data=Files.readAllBytes(Paths.get("assets/materials",name+".ktx2"));
            data[80]=(byte)0xff;
            AssetPack broken=new AssetPack(p->p.endsWith(".ktx2")?new ByteArrayInputStream(data):Files.newInputStream(Paths.get("assets",p)));
            if(broken.ktx2(name,n,b)!=null)throw new AssertionError("Invalid offset accepted");
            if(!broken.compressedMaterial(name,n,b).equals(a))throw new AssertionError("Fallback changed");
            System.out.println("KTX2 runtime loader PASS "+name+" "+a.remaining());
        }
    }
}
