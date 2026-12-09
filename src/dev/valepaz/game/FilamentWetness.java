package dev.valepaz.game;

/** Surface moisture has memory: rain accumulation is faster than evaporation. */
public final class FilamentWetness {
    private float value;
    private float previous=Float.NaN;
    public float update(float seconds,float rain,boolean alreadyWet){
        if(!Float.isFinite(seconds)||!Float.isFinite(rain))return value;
        rain=Math.max(0,Math.min(1,rain));
        if(!Float.isFinite(previous)||seconds<previous){
            previous=seconds;value=alreadyWet?rain:0;return value;
        }
        float dt=Math.min(10,seconds-previous);previous=seconds;
        float target=rain;
        float tau=target>value?12f:65f;
        value=(float)(target+(value-target)*Math.exp(-dt/tau));
        return value;
    }
    public static float brightness(float wet,float darkening){return 1-Math.max(0,Math.min(1,wet))*darkening;}
    public static float roughness(float wet,float dry,float soaked){return dry+(soaked-dry)*Math.max(0,Math.min(1,wet));}
}
