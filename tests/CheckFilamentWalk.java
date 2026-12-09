package dev.valepaz.game;
public final class CheckFilamentWalk {
    private static void check(boolean ok,String why){if(!ok)throw new AssertionError(why);}
    public static void main(String[] args){
        FilamentWalk p=new FilamentWalk();
        p.reset(-26,29,4.22f);
        for(int i=0;i<120;i++)p.update(1,0,0,1f/60);
        float d=29-p.z();
        check(d>2.3f&&d<2.81f,"walking speed "+d);
        check(Math.abs(p.x()+26)<.001f,"forward direction");
        check(p.eye()>=Cabin.floorHeight(p.x(),p.z())+1.58f-.001f,"eye height");
        p.stop();float z=p.z();p.update(0,0,0,.1f);check(p.z()==z,"stop");
        p.reset(-29,29,4.22f);
        for(int i=0;i<120;i++)p.update(1,1,0,1f/60);
        check(Math.hypot(p.x()+29,p.z()-29)<=2.81,"diagonal speed");
        check(!FilamentWalk.allowed(-29,-.5f,-29,-.8f),"rear wall");
        check(!FilamentWalk.allowed(-29,5.0f,-27,5.0f),"front wall");
        check(!FilamentWalk.allowed(-15,-13,10,-13),"lake");
        p.reset(-29,2,4.22f);
        for(int i=0;i<600;i++)p.update(1,0,0,1f/60);
        check(p.z()>-.67f,"wall sweep");
        System.out.println("Filament walking PASS: speed, diagonal, stop, eye, wall, water");
    }
}
