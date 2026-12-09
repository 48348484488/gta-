package dev.valepaz.game;
public final class CheckFilamentExposure {
    static void check(boolean ok,String message){if(!ok)throw new AssertionError(message);}
    public static void main(String[] args){
        float floor=FilamentExposure.cabinFloor();
        check(FilamentExposure.interior(-29,floor+1.6f,2,floor)>.99f,"Cabin center");
        check(FilamentExposure.interior(-29,floor+1.6f,6,floor)==0,"Porch");
        check(FilamentExposure.interior(-24,floor+1.6f,2,floor)==0,"Outside");
        check(FilamentExposure.interior(-29,floor+5,2,floor)==0,"Above roof");
        check(FilamentExposure.interior(-29,floor+1.6f,4.95f,floor)>.1f&&FilamentExposure.interior(-29,floor+1.6f,4.95f,floor)<.9f,"Continuous doorway");
        float indoor=FilamentExposure.target(1,0,1,0);
        check(indoor>FilamentExposure.target(1,0,1,1),"Closed door darker");
        FilamentExposure a=new FilamentExposure(),b=new FilamentExposure();
        a.update(0,0);b.update(0,indoor);
        float entry=a.update(.1f,indoor),exit=b.update(.1f,0);
        check(entry>0&&entry<indoor*.1f,"Slow dark adaptation");
        check(exit<indoor*.85f&&exit>0,"Faster bright adaptation");
        float v=entry;
        for(int i=2;i<=100;i++){float next=a.update(i*.1f,indoor);check(next>=v&&next<=indoor,"Monotonic");v=next;}
        check(v>indoor*.99f,"Convergence");
        check(FilamentExposure.iso(3.1f)<860&&FilamentExposure.iso(0)==100,"ISO clamp");
        FilamentExposure slow=new FilamentExposure(),fast=new FilamentExposure();
        slow.update(0,0);fast.update(0,0);
        for(int i=1;i<=30;i++)slow.update(i/30f,indoor);
        for(int i=1;i<=120;i++)fast.update(i/120f,indoor);
        check(Math.abs(slow.update(1,indoor)-fast.update(1,indoor))<.0001f,"Frame-rate independence");
        System.out.println("EXPOSURE PASS doorway, asymmetry, bounds, convergence and frame-rate independence");
    }
}
