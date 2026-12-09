package dev.valepaz.game;

/** Terrain-only solar visibility, evaluated on cached terrain, not on the GPU. */
public final class FilamentSunVisibility {
    private FilamentSunVisibility(){}
    public static float at(float x,float y,float z,float sx,float sy,float sz){
        if(sy<=0)return 0;
        float h=(float)Math.hypot(sx,sz);
        if(h<.0001f)return 1;
        float dx=sx/h,dz=sz/h,slope=sy/h,highest=-10;
        for(float d=1;d<=400;d+=d<45?1f:2f){
            float px=x+dx*d,pz=z+dz*d;
            if(px< -140||px>140||pz< -140||pz>140)break;
            highest=Math.max(highest,(Terrain.surface(px,pz)-y)/d);
        }
        // Small angular penumbra prevents hard flashes as the solar disc rises.
        float t=Math.max(0,Math.min(1,(slope-highest+.009f)/.018f));
        return t*t*(3-2*t);
    }
    public static void lake(float sx,float sy,float sz,float[] out){
        out[0]=at(-4,.12f,-13,sx,sy,sz);
        out[1]=at(24,.12f,-13,sx,sy,sz);
        out[2]=at(10,.12f,-22,sx,sy,sz);
        out[3]=at(10,.12f,-4,sx,sy,sz);
    }
}
