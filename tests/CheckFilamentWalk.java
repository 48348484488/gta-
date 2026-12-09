package dev.valepaz.game;
public final class CheckFilamentWalk {
    private static void check(boolean ok,String why){if(!ok)throw new AssertionError(why);}
    public static void main(String[] args)throws Exception{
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
        java.io.ByteArrayOutputStream bytes=new java.io.ByteArrayOutputStream();
        try(java.io.DataOutputStream out=new java.io.DataOutputStream(bytes)){out.writeInt(0x564f4231);out.writeInt(1);for(float v:new float[]{-26,26,.4f,.5f})out.writeFloat(v);}
        p.loadObstacles(new java.io.ByteArrayInputStream(bytes.toByteArray()));
        check(!p.environmentAllows(-26,27,-26,26.5f),"proxy entry");
        check(p.environmentAllows(-26,26.1f,-26,26.2f),"proxy escape");
        p.reset(-26,29,4.22f);
        for(int i=0;i<300;i++)p.update(1,0,0,1f/60);
        check(p.z()>=26.75f-.001f,"proxy sweep");
        try(java.io.InputStream in=java.nio.file.Files.newInputStream(java.nio.file.Paths.get("build/host/obstacles.bin"))){p.loadObstacles(in);}
        check(p.obstacleCount()>100,"exported environmental proxies");
        System.out.println("Filament walking PASS: speed, diagonal, stop, eye, wall, water, proxy sweep, count="+p.obstacleCount());
    }
}
