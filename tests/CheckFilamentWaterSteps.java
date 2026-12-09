package dev.valepaz.game;
public final class CheckFilamentWaterSteps {
    public static void main(String[] args){
        FilamentWaterSteps w=new FilamentWaterSteps();float[] out=new float[12];
        if(w.step(1,2,0,0,1)||w.step(1,2,0,.2f,0)||w.sample(0,out)!=0)throw new AssertionError("Dry or stationary");
        if(!w.step(1,2,1,.05f,.6f)||w.sample(1.2f,out)!=1||Math.abs(out[2]-.2f)>.0001f)throw new AssertionError("Step impulse");
        float shallow=out[3];
        w.step(2,3,1.3f,.3f,.6f);w.sample(1.3f,out);
        if(out[7]<=shallow)throw new AssertionError("Depth response");
        w.step(3,4,1.4f,.2f,.6f);w.step(4,5,1.5f,.2f,.6f);
        if(w.sample(1.5f,out)!=3||out[0]!=4)throw new AssertionError("Fixed budget");
        if(w.sample(4,out)!=0)throw new AssertionError("Expiry");
        w.reset();if(w.sample(0,out)!=0)throw new AssertionError("Reset");
        System.out.println("WATER_STEPS PASS depth, speed, lifetime and fixed three-impulse budget");
    }
}
