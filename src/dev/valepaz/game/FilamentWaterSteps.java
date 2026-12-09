package dev.valepaz.game;
/** Three bounded surface impulses, in world coordinates. No per-frame allocation. */
public final class FilamentWaterSteps {
    public static final int CAPACITY=3;
    public static final float LIFETIME=1.65f;
    private final float[] x=new float[CAPACITY],z=new float[CAPACITY],time=new float[CAPACITY],power=new float[CAPACITY];
    private int next;
    public FilamentWaterSteps(){reset();}
    public void reset(){java.util.Arrays.fill(time,Float.NEGATIVE_INFINITY);next=0;}
    private static float clamp(float v){return Math.max(0,Math.min(1,v));}
    public static float depthFactor(float depth){return clamp(depth/.32f);}
    public boolean step(float px,float pz,float seconds,float depth,float speed){
        if(!Float.isFinite(px)||!Float.isFinite(pz)||!Float.isFinite(seconds)||!Float.isFinite(depth)||!Float.isFinite(speed)||depth<.015f||speed<.08f)return false;
        x[next]=px;z[next]=pz;time[next]=seconds;power[next]=(.25f+.75f*depthFactor(depth))*(.35f+.65f*clamp(speed));
        next=(next+1)%CAPACITY;return true;
    }
    public int sample(float seconds,float[] out){
        int active=0;
        for(int i=0;i<CAPACITY;i++){
            float age=seconds-time[i];int j=i*4;
            if(age>=0&&age<LIFETIME){out[j]=x[i];out[j+1]=z[i];out[j+2]=age;out[j+3]=power[i];active++;}
            else{out[j]=out[j+1]=out[j+2]=out[j+3]=0;}
        }
        return active;
    }
}
