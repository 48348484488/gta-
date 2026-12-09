package dev.valepaz.game;

/** Conservative quality controller. Changes only rendering settings, never simulation. */
public final class FilamentQuality {
    public static final int AUTO=0,LOW=1,MEDIUM=2,HIGH=3;
    private int mode=AUTO,tier=MEDIUM,bad,good,cooldown;
    public int mode(){return mode;}
    public int tier(){return tier;}
    public void setMode(int value){mode=Math.max(AUTO,Math.min(HIGH,value));tier=mode==AUTO?MEDIUM:mode;bad=good=cooldown=0;}
    public boolean sample(double submittedFps,int thermal){
        if(mode!=AUTO||!Double.isFinite(submittedFps)||submittedFps<0)return false;
        if(submittedFps<12||thermal>=4){bad=good=0;cooldown=4;if(tier!=LOW){tier=LOW;return true;}return false;}
        if(cooldown>0){cooldown--;return false;}
        if(submittedFps<25||thermal>=3){bad++;good=0;}
        else if(submittedFps>=48&&thermal<2){good++;bad=0;}
        else{bad=good=0;}
        if(bad>=2&&tier>LOW){tier--;bad=good=0;cooldown=3;return true;}
        // Automatic mode never enables the expensive planar reflection / high profile.
        if(good>=5&&tier<MEDIUM){tier++;bad=good=0;cooldown=4;return true;}
        return false;
    }
    public static String label(int value){switch(value){case LOW:return "Economia";case MEDIUM:return "Equilibrado";case HIGH:return "Alta";default:return "Automático";}}
    public static float minScale(int tier){return tier==HIGH?.75f:tier==MEDIUM?.60f:.50f;}
    public static float maxScale(int tier){return tier==HIGH?1f:tier==MEDIUM?.85f:.70f;}
    public static int bufferLongEdge(int tier){return tier==HIGH?1280:tier==MEDIUM?960:640;}
    public static boolean reflections(int tier){return tier>=HIGH;}
    public static int faunaHz(int tier){return tier==HIGH?15:tier==MEDIUM?12:8;}
    public static int rainHz(int tier){return tier==HIGH?30:tier==MEDIUM?20:12;}
}
