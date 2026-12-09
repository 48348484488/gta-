package dev.valepaz.game;
/** Approximate game-time lunar cycle; not an astronomical ephemeris. */
public final class FilamentMoon {
    private FilamentMoon(){}
    public static void sample(float hour,float gameDays,float[] out){
        double phase=2*Math.PI*(gameDays/29.53);
        double orbit=(hour-6)*Math.PI/12+Math.PI-phase;
        float x=(float)(.45*Math.cos(orbit)-.10*Math.sin(orbit));
        float y=(float)(.85*Math.sin(orbit));
        float z=(float)(.88*Math.cos(orbit)-.12*Math.sin(orbit));
        float l=(float)Math.sqrt(x*x+y*y+z*z);
        out[0]=x/l;out[1]=y/l;out[2]=z/l;
        out[3]=(float)Math.cos(phase);out[4]=(float)Math.sin(phase);
    }
    public static float light(float[] moon,float day,float rain){
        float elevation=Math.max(0,Math.min(1,moon[1]*4));
        float phase=.5f+.5f*moon[3];
        return elevation*phase*(1-day)*(1-.88f*rain);
    }
}
