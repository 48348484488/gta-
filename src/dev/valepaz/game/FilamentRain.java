package dev.valepaz.game;
import java.nio.FloatBuffer;
/** Sparse world-space rain; no screen-space overlay and no particles glued to view rotation. */
public final class FilamentRain {
    public static final int DROPS=384, VERTICES=DROPS*4;
    private static final int CELL=4;
    private static float rand(int x){x^=x>>>16;x*=0x7feb352d;x^=x>>>15;x*=0x846ca68b;x^=x>>>16;return (x&0xffffff)/16777216f;}
    private static void vertex(FloatBuffer out,float x,float y,float z,float u,float v){out.put(x).put(y).put(z).put(u).put(v);}
    public static boolean covered(float x,float y,float z){
        float a=Math.abs(x+29),b=z-2;
        if(a>4.15f||b< -3.25f||b>5.35f)return false;
        float roof=Terrain.height(-29,2)+.38f+(b>3.1f?2.55f:5.06f-a*.49f);
        return y<roof;
    }
    public int fill(FloatBuffer out,float ex,float ey,float ez,float yaw,float seconds,float wind){return fill(out,ex,ey,ez,yaw,seconds,wind,1);}
    public int fill(FloatBuffer out,float ex,float ey,float ez,float yaw,float seconds,float wind,float intensity){
        out.clear();float sx=(float)Math.sin(yaw),cx=(float)Math.cos(yaw);int count=0;
        int gx=(int)Math.floor(ex/CELL),gz=(int)Math.floor(ez/CELL);
        for(int iz=gz-6;iz<=gz+6;iz++)for(int ix=gx-6;ix<=gx+6;ix++){
            for(int k=0;k<4&&count<DROPS;k++){
                int seed=ix*73856093^iz*19349663^k*83492791;
                if(rand(seed+19)>intensity*.85f+.1f)continue;
                float fall=(rand(seed+4)*14+seconds*(6+rand(seed+5)*3))%14;
                float x=ix*CELL+CELL*rand(seed+1)+.12f*wind*fall,z=iz*CELL+CELL*rand(seed+2);
                float dx=x-ex,dz=z-ez,d2=dx*dx+dz*dz,forward=dx*sx-dz*cx;
                // Leave the first 3 metres clear; no large near-eye streaks.
                if(d2<9||d2>26*26||forward<2.7f||Math.abs(dx*cx+dz*sx)>forward*1.3f)continue;
                float floor=Terrain.surface(x,z),y=floor+14-fall;
                if(y<ey-5||y>ey+9||covered(x,y,z))continue;
                float len=.09f+.13f*rand(seed+6),w=.0015f+.0015f*rand(seed+7);
                float tx=x-.12f*wind*len,rx=cx*w,rz=sx*w;
                vertex(out,x-rx,y,z-rz,0,0);vertex(out,x+rx,y,z+rz,1,0);
                vertex(out,tx-rx,y+len,z-rz,0,1);vertex(out,tx+rx,y+len,z+rz,1,1);count++;
            }
        }
        out.flip();return count;
    }
}
