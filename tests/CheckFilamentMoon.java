package dev.valepaz.game;
public final class CheckFilamentMoon {
    public static void main(String[] args){
        float[] m=new float[5];
        for(int d=0;d<60;d++)for(int h=0;h<24;h++){
            FilamentMoon.sample(h,d,m);
            float norm=m[0]*m[0]+m[1]*m[1]+m[2]*m[2];
            if(Math.abs(norm-1)>1e-5||!Float.isFinite(m[3]))throw new AssertionError("Moon direction");
            float light=FilamentMoon.light(m,0,0);
            if(light<0||light>1||FilamentMoon.light(m,1,0)!=0)throw new AssertionError("Light range");
        }
        FilamentMoon.sample(22,0,m);
        float clear=FilamentMoon.light(m,0,0);
        if(clear<.5f||FilamentMoon.light(m,0,1)>=clear*.13f)throw new AssertionError("Clear moon and storm");
        FilamentMoon.sample(12,0,m);
        if(FilamentMoon.light(m,0,0)!=0)throw new AssertionError("Below horizon");
        FilamentMoon.sample(12,14.765f,m);
        if(m[3]>-.99f||FilamentMoon.light(m,0,0)>.001f)throw new AssertionError("New moon");
        System.out.println("MOON PASS 1440 poses, phases, horizon and weather");
    }
}
