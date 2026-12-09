package dev.valepaz.game;
/** Bounded, scene-based exposure adaptation in stops. Not framebuffer metering. */
public final class FilamentExposure {
    private float stops=Float.NaN,last=Float.NaN;
    private static float clamp(float a,float lo,float hi){return Math.max(lo,Math.min(hi,a));}
    private static float smooth(float lo,float hi,float x){float t=clamp((x-lo)/(hi-lo),0,1);return t*t*(3-2*t);}
    public static float interior(float x,float y,float z,float floor){
        float side=1-smooth(3.35f,3.9f,Math.abs(x+29));
        float back=smooth(-1.02f,-.55f,z);
        float front=1-smooth(4.45f,5.45f,z);
        float vertical=smooth(floor-.25f,floor+.10f,y)*(1-smooth(floor+2.65f,floor+3.10f,y));
        return side*back*front*vertical;
    }
    public static float target(float day,float rain,float inside,float door){
        day=clamp(day,0,1);rain=clamp(rain,0,1);inside=clamp(inside,0,1);door=clamp(door,0,1);
        float base=2.5f*(1-day)+.24f*rain*day;
        // During daylight the enclosed cabin is darker; at night its lantern
        // limits the increase needed. Opening the door admits diffuse light.
        float bonus=inside*(.30f+day*(.72f+.36f*(1-door)))*(1-.18f*rain);
        return clamp(base+bonus,0,3.1f);
    }
    public float update(float seconds,float target){
        if(!Float.isFinite(seconds)||!Float.isFinite(target))return Float.isFinite(stops)?stops:0;
        target=clamp(target,0,3.1f);
        if(!Float.isFinite(last)||seconds<last){stops=target;last=seconds;return stops;}
        float dt=clamp(seconds-last,0,.25f);last=seconds;
        float tau=target>stops?1.8f:.38f;
        stops+=(target-stops)*(1-(float)Math.exp(-dt/tau));
        return stops;
    }
    public static float iso(float stops){return 100*(float)Math.pow(2,clamp(stops,0,3.1f));}
    public static float cabinFloor(){return Terrain.height(-29,2)+.39f;}
}
