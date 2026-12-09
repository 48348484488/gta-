package dev.valepaz.game;
/** Low-cost stereo positioning and approximate cabin acoustic transmission. */
public final class FilamentAcoustics {
    private FilamentAcoustics(){}
    private static float clamp(float v){return Math.max(0,Math.min(1,v));}
    public static float pan(float x,float z,float sx,float sz,float yaw){
        float dx=sx-x,dz=sz-z;
        float d=(float)Math.hypot(dx,dz);
        if(d<.01f)return 0;
        return Math.max(-1,Math.min(1,(dx*(float)Math.cos(yaw)+dz*(float)Math.sin(yaw))/d));
    }
    public static float gain(float distanceSquared,float reference){
        return 1/(1+Math.max(0,distanceSquared)/(reference*reference));
    }
    public static float transmission(float inside,float door){
        return 1-clamp(inside)*(.76f-.37f*clamp(door));
    }
    public static float roof(float x,float z,float inside){
        float a=Math.abs(x+29),b=z-2;
        float porch=clamp((4.2f-a)/.45f)*clamp((5.35f-b)/.40f)*clamp((b-2.8f)/.25f);
        return Math.max(clamp(inside),porch);
    }
}
