package dev.valepaz.game;
import java.nio.ByteBuffer;
/** Static bathymetry sampled from the same triangulated terrain used for walking. */
public final class FilamentLakeDepth {
    public static final int WIDTH=256,HEIGHT=256;
    public static final float MAX_DEPTH=8f;
    private FilamentLakeDepth(){}
    public static float depth(float x,float z){return depth(x,z,0);}
    public static float depth(float x,float z,float level){return Math.max(0,Math.min(MAX_DEPTH,level-Terrain.surface(x,z)));}
    public static float x(int column){return -19+58*(column+.5f)/WIDTH;}
    public static float z(int row){return -32+38*(row+.5f)/HEIGHT;}
    public static int encode(float d){return Math.round(255*Math.max(0,Math.min(MAX_DEPTH,d))/MAX_DEPTH);}
    public static ByteBuffer pixels(){
        ByteBuffer b=ByteBuffer.allocateDirect(WIDTH*HEIGHT*4);
        for(int j=0;j<HEIGHT;j++)for(int i=0;i<WIDTH;i++){
            byte d=(byte)encode(depth(x(i),z(j)));b.put(d).put(d).put(d).put((byte)255);
        }
        b.flip();return b;
    }
    // CPU reference for the shader's inexpensive approximate optical attenuation.
    public static float opacity(float depth,float cosine,float rain){
        float path=Math.max(0,depth)/Math.max(.32f,Math.min(1,cosine));
        float k=path*(.47f+.36f*rain);
        float transmit=1/(1+k+k*k*.48f);
        float m=1-Math.max(0,Math.min(1,cosine));
        float fresnel=.035f+.965f*m*m*m*m*m;
        return Math.max(.035f,Math.min(.99f,1-(1-fresnel)*transmit));
    }
}
