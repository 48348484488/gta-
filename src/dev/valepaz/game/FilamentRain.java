package dev.valepaz.game;
import java.nio.FloatBuffer;

/** Deterministic rain ribbons ported from the desktop Filament experiment. */
public final class FilamentRain {
    public static final int DROPS=1200, VERTICES=DROPS*4;
    private final float[] depth=new float[DROPS], lateral=new float[DROPS], height=new float[DROPS],
        speed=new float[DROPS], phase=new float[DROPS], length=new float[DROPS], width=new float[DROPS];
    private static float rand(int x){x^=x>>>16;x*=0x7feb352d;x^=x>>>15;x*=0x846ca68b;x^=x>>>16;return (x&0xffffff)/16777216f;}
    public FilamentRain(){
        for(int i=0;i<DROPS;i++){
            depth[i]=.8f+21*rand(i*7+1);lateral[i]=(rand(i*7+2)-.5f)*depth[i]*1.95f;
            height[i]=depth[i]*1.55f+2;speed[i]=5.5f+3.2f*rand(i*7+3);
            phase[i]=rand(i*7+4)*height[i];length[i]=.14f+.30f*rand(i*7+5);width[i]=.0035f+.0055f*rand(i*7+6);
        }
    }
    private static void vertex(FloatBuffer out,float x,float y,float z,float u,float v){out.put(x).put(y).put(z).put(u).put(v);}
    public static boolean covered(float x,float y,float z){
        // Approximate original cabin roof and covered porch. No rain below the roof.
        float a=Math.abs(x+29),b=z-2;
        if(a>4.15f||b< -3.25f||b>5.35f)return false;
        float roof=Terrain.height(-29,2)+.38f+(b>3.1f?2.55f:5.06f-a*.49f);
        return y<roof;
    }
    public int fill(FloatBuffer out,float ex,float ey,float ez,float yaw,float seconds,float wind){
        out.clear();float sx=(float)Math.sin(yaw),cx=(float)Math.cos(yaw);int count=0;
        for(int i=0;i<DROPS;i++){
            float fall=(phase[i]+seconds*speed[i])%height[i],side=lateral[i]+.09f*wind*fall;
            float x=ex+sx*depth[i]+cx*side,z=ez-cx*depth[i]+sx*side,y=ey+height[i]*.5f-fall;
            if(covered(x,y,z))continue;
            float tx=x-.18f*wind*length[i],ty=y+length[i],rx=cx*width[i],rz=sx*width[i];
            vertex(out,x-rx,y,z-rz,0,0);vertex(out,x+rx,y,z+rz,1,0);
            vertex(out,tx-rx,ty,z-rz,0,1);vertex(out,tx+rx,ty,z+rz,1,1);count++;
        }
        out.flip();return count;
    }
}
