package dev.valepaz.game;
import java.nio.ByteBuffer;
public final class CheckFilamentLakeDepth {
    public static void main(String[] args){
        ByteBuffer b=FilamentLakeDepth.pixels();
        if(b.remaining()!=256*256*4)throw new AssertionError("Depth texture dimensions");
        int wet=0,dry=0;float max=0;
        for(int j=0;j<256;j++)for(int i=0;i<256;i++){
            int v=b.get()&255,g=b.get()&255,blue=b.get()&255,a=b.get()&255;
            float d=FilamentLakeDepth.depth(FilamentLakeDepth.x(i),FilamentLakeDepth.z(j));
            if(v!=g||v!=blue||a!=255||Math.abs(v*8f/255-d)>8f/510+.00001f)throw new AssertionError("Depth encoding");
            if(v>0)wet++;else dry++;
            max=Math.max(max,d);
        }
        if(wet<1000||dry<1000||max<1)throw new AssertionError("Lake coverage");
        if(FilamentLakeDepth.opacity(.08f,1,0)>=FilamentLakeDepth.opacity(3,1,0))throw new AssertionError("Depth attenuation");
        if(FilamentLakeDepth.opacity(1,.35f,0)<=FilamentLakeDepth.opacity(1,1,0))throw new AssertionError("Grazing attenuation");
        if(FilamentLakeDepth.opacity(1,1,1)<=FilamentLakeDepth.opacity(1,1,0))throw new AssertionError("Rain turbidity");
        int exposed=0;for(int j=0;j<256;j++)for(int i=0;i<256;i++){float x=FilamentLakeDepth.x(i),z=FilamentLakeDepth.z(j);float normal=FilamentLakeDepth.depth(x,z),dryDepth=FilamentLakeDepth.depth(x,z,-.48f);if(dryDepth>normal+.00001f)throw new AssertionError("Drought depth");if(normal>.02f&&dryDepth==0){exposed++;if(FilamentSteps.surface(x,z,-.48f)==FilamentSteps.WATER)throw new AssertionError("Exposed shoreline footsteps");}}
        if(exposed<100||Math.abs(Fauna.levelForReserve(.22f)+.48f)>.00001f||Fauna.levelForReserve(.82f)!=0)throw new AssertionError("Dynamic shore");
        System.out.println("DYNAMIC_SHORE PASS exposed texels="+exposed);
        System.out.println("LAKE_DEPTH PASS texels=65536 wet="+wet+" dry="+dry+" max="+max);
    }
}
