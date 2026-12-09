package dev.valepaz.game;
public final class CheckFilamentSteps {
    private static void check(boolean ok,String message){if(!ok)throw new AssertionError(message);}
    public static void main(String[] args){
        FilamentSteps s=new FilamentSteps();
        for(int i=0;i<600;i++)check(!s.advance(0,1f/60),"stationary step");
        int count=0;float previous=0;
        for(int i=0;i<600;i++)if(s.advance(1.4f/60,1f/60)){
            check(previous!=s.pan(),"alternate feet");previous=s.pan();count++;
        }
        check(count==20,"cadence: "+count);
        for(int i=0;i<600;i++)check(!s.advance(0,1f/60),"blocked step");
        check(Math.abs(s.bob())<.001,"idle bob");
        check(FilamentSteps.surface(-29,2)==FilamentSteps.WOOD,"cabin wood");
        check(FilamentSteps.surface(10,-13)==FilamentSteps.WATER,"lake water");
        check(!s.advance(1,0),"zero dt");
        s.reset();check(!s.advance(.2f,.1f),"reset cadence");
        System.out.println("Filament footsteps PASS: "+count+" steps / 10 seconds; idle, blocked, alternating feet, surface, reset");
    }
}
