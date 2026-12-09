package dev.valepaz.game;
public final class CheckFilamentWalk {
    private static void check(boolean ok,String why){if(!ok)throw new AssertionError(why);}
    public static void main(String[] args)throws Exception{
        check(Math.abs(FilamentWalk.surfaceSpeed(0,0)-1.4f)<.0001f,"flat speed");
        check(FilamentWalk.surfaceSpeed(.7f,0)<FilamentWalk.surfaceSpeed(.2f,0),"uphill resistance");
        check(FilamentWalk.surfaceSpeed(-1,0)<FilamentWalk.surfaceSpeed(-.1f,0),"steep descent braking");
        check(FilamentWalk.surfaceSpeed(0,.3f)<FilamentWalk.surfaceSpeed(0,.1f),"water depth resistance");
        check(FilamentWalk.surfaceSpeed(0,.001f)>1.39f,"continuous shoreline");
        check(FilamentWalk.surfaceSpeed(1,.32f)>0,"bounded resistance");
        FilamentWalk p=new FilamentWalk();
        p.reset(-26,29,4.22f);p.update(1,0,0,1f/60);
        check(p.speed()>0&&p.speed()<.3f,"gradual acceleration");
        for(int i=0;i<60;i++)p.update(1,0,0,1f/60);
        float before=p.speed();
        p.update(0,0,0,1f/60);
        check(p.speed()>0&&p.speed()<before,"gradual braking");
        for(int i=0;i<60;i++)p.update(0,0,0,1f/60);
        check(p.speed()==0,"braking settles");
        System.out.println("LOCOMOTION PASS continuous slope and depth response, acceleration and braking");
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
        check(!FilamentWalk.allowedAt(-29,5.4f,-29,4.98f,0),"closed door blocks");
        check(FilamentWalk.allowedAt(-29,5.4f,-29,4.98f,1),"open doorway");
        p.reset(-29.05f,6.2f,4);
        check(p.toggleDoor(0),"near door interaction");
        for(int i=0;i<60;i++)p.animateDoor(1f/60);
        check(p.doorOpen()<.001f,"closed door animation");
        check(p.toggleDoor(0),"reopen interaction");
        for(int i=0;i<60;i++)p.animateDoor(1f/60);
        check(p.doorOpen()>.999f,"open door animation");
        p.reset(-26,29,4);check(!p.toggleDoor(0),"remote door interaction");
        // Isolate seat behavior from the real exported obstacles.
        FilamentWalk seat=new FilamentWalk();
        seat.reset(-30.6f,6.12f,4);
        check(seat.interact((float)-Math.PI/2)==FilamentWalk.PORCH_SEAT,"porch seat");
        check(seat.seated()&&Math.abs(seat.x()+31.39f)<.001f,"porch position");
        for(int i=0;i<180;i++)seat.update(1,1,0,1f/60);
        check(Math.abs(seat.x()+31.39f)<.001f&&Math.abs(seat.z()-6.12f)<.001f,"seated no walking");
        check(Math.abs(seat.eye()-Math.max(1.32f,Cabin.floorHeight(seat.x(),seat.z())+1.2f))<.01f,"seated eye height");
        check(seat.interact(0)==FilamentWalk.STAND&&!seat.seated(),"stand");
        check(Math.abs(seat.x()+30.6f)<.001f&&Math.abs(seat.z()-6.12f)<.001f,"restore standing position");
        seat.reset(-27.5f,2.1f,4);
        check(seat.interact((float)Math.PI/2)==FilamentWalk.INSIDE_SEAT,"interior seat");
        check(seat.interact(0)==FilamentWalk.STAND,"interior stand");
        seat.reset(-26,29,4);check(seat.interact(0)==FilamentWalk.NONE,"remote seat rejected");
        System.out.println("Filament seating PASS: porch, interior, movement lock, eye height and standing restore");
        System.out.println("Filament walking PASS: speed, diagonal, stop, eye, wall, water, proxy sweep, count="+p.obstacleCount());
    }
}
