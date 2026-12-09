package dev.valepaz.game;
import java.io.*;
import java.nio.*;
import java.nio.file.*;
public final class CheckAstc {
    public static void main(String[] args)throws Exception{
        AssetPack pack=new AssetPack(p->Files.newInputStream(Paths.get("assets",p)));
        String[] names={"object","normal","specular"};int[] sizes={512,512,128},blocks={6,4,4};
        for(int i=0;i<3;i++){
            ByteBuffer b=pack.astc(names[i],sizes[i],blocks[i]);
            int n=(sizes[i]+blocks[i]-1)/blocks[i];
            if(b==null||b.remaining()!=n*n*16)throw new AssertionError(names[i]);
            byte[] valid=Files.readAllBytes(Paths.get("assets/materials",names[i]+".astc"));
            final int index=i;
            byte[] truncated=java.util.Arrays.copyOf(valid,valid.length-1);
            AssetPack bad=new AssetPack(p->new ByteArrayInputStream(truncated));
            if(bad.astc(names[i],sizes[i],blocks[i])!=null)throw new AssertionError("truncated");
            valid[0]=0;
            AssetPack invalid=new AssetPack(p->new ByteArrayInputStream(valid));
            if(invalid.astc(names[i],sizes[i],blocks[i])!=null)throw new AssertionError("bad magic");
            System.out.println("ASTC loader PASS "+names[i]+" "+b.remaining());
        }
    }
}
