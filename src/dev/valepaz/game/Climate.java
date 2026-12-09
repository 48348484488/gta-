package dev.valepaz.game;

/** Smooth deterministic weather and 12-minute day. Presets are fixed for visual testing. */
final class Climate {
    float day, rain, wind, sx, sy, sz, daylight;
    private static float smooth(float a,float b,float x){float t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);}
    void update(float seconds,int preset){
        float hour=(17.0f+seconds/30f)%24f;
        float phase=(seconds%210f)/210f;
        rain=smooth(.32f,.46f,phase)*(1-smooth(.72f,.90f,phase));
        if(preset==1){hour=12;rain=0;}else if(preset==2){hour=17;rain=0;}else if(preset==3){hour=22;rain=0;}else if(preset==4){hour=15;rain=1;}
        day=hour;
        double a=(hour-6)*Math.PI/12;
        sx=(float)(.45*Math.cos(a)-.10*Math.sin(a));
        sy=(float)(.85*Math.sin(a));
        sz=(float)(.88*Math.cos(a)-.12*Math.sin(a));
        float length=(float)Math.sqrt(sx*sx+sy*sy+sz*sz);sx/=length;sy/=length;sz/=length;
        daylight=smooth(-.15f,.22f,sy);
        wind=.36f+.17f*(float)Math.sin(seconds*.29f)+.43f*rain;
    }
}
