package dev.valepaz.game;

/** Shares original terrain, cabin geometry and walking constraints with the Filament lab. */
public final class FilamentWalk {
    public static final float SPEED=1.40f, EYE_HEIGHT=1.70f;
    private float x,z,vx,vz,eye;
    public void reset(float x,float z,float eye) {
        this.x=x;this.z=z;this.eye=eye;vx=vz=0;
    }
    public float x(){return x;}
    public float z(){return z;}
    public float eye(){return eye;}
    public static boolean allowed(float x,float z,float nx,float nz) {
        if(!Cabin.walkable(nx,nz,1f))return false; // static exported door is fully open
        if(Math.hypot(nx+31.39f,nz-6.12f)<.42f)return false;
        float next=Terrain.surface(nx,nz);
        return next>=-.32f||next>Terrain.surface(x,z);
    }
    public void stop(){vx=vz=0;}
    public void update(float forward,float strafe,float yaw,float dt) {
        if(!Float.isFinite(dt)||!Float.isFinite(yaw)||!Float.isFinite(forward)||!Float.isFinite(strafe))return;
        dt=Math.max(0,Math.min(.10f,dt));
        if(dt==0)return;
        float norm=Math.max(1f,(float)Math.hypot(forward,strafe));
        float speed=Terrain.surface(x,z)<.08f?SPEED*.62f:SPEED;
        float sy=(float)Math.sin(yaw),cy=(float)Math.cos(yaw);
        float blend=1f-(float)Math.exp(-dt*(Math.hypot(forward,strafe)<.01?12f:7f));
        vx+=((forward*sy+strafe*cy)*speed/norm-vx)*blend;
        vz+=((-forward*cy+strafe*sy)*speed/norm-vz)*blend;
        if(Math.hypot(vx,vz)<.015f&&Math.hypot(forward,strafe)<.01f)stop();
        int steps=Math.max(1,(int)Math.ceil(Math.hypot(vx,vz)*dt/.08f));
        for(int i=0;i<steps;i++){
            float nx=Math.max(-126,Math.min(126,x+vx*dt/steps));
            float nz=Math.max(-126,Math.min(126,z+vz*dt/steps));
            if(allowed(x,z,nx,z))x=nx;else vx=0;
            if(allowed(x,z,x,nz))z=nz;else vz=0;
        }
        float ideal=Math.max(1.32f,Cabin.floorHeight(x,z)+EYE_HEIGHT);
        eye=Math.max(ideal-.12f,eye+(ideal-eye)*(1f-(float)Math.exp(-dt*5f)));
    }
}
