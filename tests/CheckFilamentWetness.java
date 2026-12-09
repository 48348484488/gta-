package dev.valepaz.game;
public final class CheckFilamentWetness {
    public static void main(String[] args){
        FilamentWetness a=new FilamentWetness(),b=new FilamentWetness();
        if(a.update(0,0,false)!=0||b.update(0,1,true)!=1)throw new AssertionError("Initial state");
        float v=0;
        for(int i=1;i<=60;i++){float next=a.update(i,1,false);if(next<v||next>1)throw new AssertionError("Accumulation");v=next;}
        if(v<.98f)throw new AssertionError("Not wet");
        float drying=a.update(61,0,false);if(drying<.9f||drying>=v)throw new AssertionError("Instant drying");
        for(int i=62;i<=300;i++)drying=a.update(i,0,false);
        if(drying>.04f)throw new AssertionError("Evaporation");
        if(FilamentWetness.roughness(1,.86f,.49f)>.491f||FilamentWetness.brightness(1,.28f)>.721f)throw new AssertionError("Material response");
        System.out.println("WETNESS PASS accumulation, persistence, evaporation and material response");
    }
}
