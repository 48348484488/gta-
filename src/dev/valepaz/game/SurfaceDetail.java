package dev.valepaz.game;
import java.nio.ByteBuffer;
/** Four seamless grayscale material masks packed into RGBA, shared by Android and host replay. */
final class SurfaceDetail {
    static final int SIZE=512;
    private static float hash(int x,int y,int seed){int h=x*1640531527+y*1597334677+seed*374761393;h^=h>>>13;h*=1274126177;h^=h>>>15;return (h>>>24)/255f;}
    private static float mix(float a,float b,float t){return a+(b-a)*t;}
    private static float noise(float x,float y,int n,int seed){
        float u=x*n,v=y*n;int i=(int)Math.floor(u),j=(int)Math.floor(v);u-=i;v-=j;u=u*u*(3-2*u);v=v*v*(3-2*v);
        int a=Math.floorMod(i,n),b=Math.floorMod(j,n),c=(a+1)%n,d=(b+1)%n;
        return mix(mix(hash(a,b,seed),hash(c,b,seed),u),mix(hash(a,d,seed),hash(c,d,seed),u),v);
    }
    private static byte pack(float v){return (byte)Math.round(255*Math.max(0,Math.min(1,v)));}
    static ByteBuffer pixels(){ByteBuffer out=ByteBuffer.allocateDirect(SIZE*SIZE*4);
        for(int j=0;j<SIZE;j++)for(int i=0;i<SIZE;i++){
            float x=i/(float)SIZE,y=j/(float)SIZE;
            float n=noise(x,y,8,1),fine=noise(x,y,96,2),grain=hash(i,j,3),patch=noise(x,y,16,4);
            float tuft=noise(x,y,36,23);float blade=noise(x,y,144,24);float grass=.10f+.26f*n+.19f*fine+.08f*grain+.12f*blade+.12f*tuft+.13f*noise(x,y,48,21);
            float vein=Math.abs(noise(x,y,12,5)-.48f);float fracture=Math.abs(noise(x,y,42,20)-.50f);float stone=.21f+.31f*patch+.23f*fine+.13f*grain-.16f*(1-Math.min(1,vein*17))-.075f*(1-Math.min(1,fracture*25))+.07f*(noise(x,y,25,27)-.5f);
            float warp=noise(x,y,4,6)*1.5f+noise(x,y,8,7)*.6f;float knot=0;for(int k=0;k<3;k++){float dx=x-(.17f+k*.32f),dy=y-(.23f+k*.29f)%1;dx-=Math.round(dx);dy-=Math.round(dy);float dist=dx*dx*20+dy*dy*130;float influence=(float)Math.exp(-dist);warp+=influence*1.6f;knot+=influence*(float)Math.cos(16*Math.sqrt(dist));}
            float wood=.48f+.19f*(float)Math.sin(6.2831853*(y*19+warp))+.10f*(float)Math.sin(6.2831853*(y*61+warp*1.9))+.07f*(float)Math.sin(6.2831853*(y*121+warp*2.4))+.11f*(fine-.5f)+.06f*knot;
            float leaf=.18f+.27f*patch+.22f*noise(x,y,64,8)+.12f*grain+.18f*noise(x,y,28,22);
            out.put(pack(grass)).put(pack(stone)).put(pack(wood)).put(pack(leaf));
        }out.flip();return out;
    }
}
