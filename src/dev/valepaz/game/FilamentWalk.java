package dev.valepaz.game;

/** Shares original terrain, cabin geometry and walking constraints with the Filament lab. */
public final class FilamentWalk {
    public static final float SPEED=1.40f, EYE_HEIGHT=1.70f;
    private float x,z,vx,vz,eye,standX,standZ,travelGrade,waterLevel;
    public void setWaterLevel(float level){if(Float.isFinite(level))waterLevel=Math.max(-.48f,Math.min(0,level));}
    public float waterLevel(){return waterLevel;}
    public float travelGrade(){return travelGrade;}
    private boolean seated;
    public boolean seated(){return seated;}
    public static final int NONE=0,DOOR=1,PORCH_SEAT=2,INSIDE_SEAT=3,STAND=4;
    private boolean facing(float tx,float tz,float reach,float yaw){
        float dx=tx-x,dz=tz-z;double d=Math.hypot(dx,dz);
        return d<=reach&&(d<.25||(dx*Math.sin(yaw)-dz*Math.cos(yaw))/d>.35);
    }
    public int interaction(float yaw){
        if(seated)return STAND;
        if(canInteractDoor(yaw))return DOOR;
        if(z>5.35f&&facing(-31.39f,6.12f,1.25f,yaw))return PORCH_SEAT;
        if(z<3.5f&&z>1.55f&&x>-28&&facing(-26.54f,2.10f,1.25f,yaw))return INSIDE_SEAT;
        return NONE;
    }
    public String interactionLabel(float yaw){
        switch(interaction(yaw)){case STAND:return "Levantar";case DOOR:return doorLabel();case PORCH_SEAT:case INSIDE_SEAT:return "Sentar";default:return "";}
    }
    public int interact(float yaw){
        int action=interaction(yaw);
        if(action==DOOR){toggleDoor(yaw);return action;}
        if(action==STAND){
            if(!allowedAt(standX,standZ,standX,standZ,doorOpen)||!environmentAllows(standX,standZ,standX,standZ))return NONE;
            x=standX;z=standZ;seated=false;stop();
        }else if(action==PORCH_SEAT||action==INSIDE_SEAT){
            // Preserve the original collision-safe position for standing again.
            if(!allowedAt(x,z,x,z,doorOpen)||!environmentAllows(x,z,x,z))return NONE;
            standX=x;standZ=z;seated=true;stop();
            x=action==PORCH_SEAT?-31.39f:-26.54f;z=action==PORCH_SEAT?6.12f:2.10f;
        }
        return action;
    }
    private float doorOpen=1,doorTarget=1;
    public float doorOpen(){return doorOpen;}
    public boolean canInteractDoor(float yaw){float dx=-29.05f-x,dz=4.75f-z;double d=Math.hypot(dx,dz);return d<=1.8&&Math.abs(x+29)<1.6&&(d<.25||(dx*Math.sin(yaw)-dz*Math.cos(yaw))/d>.35);}
    public boolean toggleDoor(float yaw){if(!canInteractDoor(yaw))return false;doorTarget=doorTarget>.5f?0:1;return true;}
    public String doorLabel(){return doorTarget>.5f?"Fechar porta":"Abrir porta";}
    public void animateDoor(float dt){if(!Float.isFinite(dt)||dt<=0)return;float delta=doorTarget-doorOpen;
        float next=doorOpen+Math.copySign(Math.min(Math.abs(delta),Math.min(.1f,dt)*1.5f),delta);
        if(next!=doorOpen&&Cabin.doorBlocks(x,z,next)){doorTarget=next<doorOpen?1:0;}else doorOpen=next;
    }
    private float[][] obstacles=new float[0][];
    public int obstacleCount(){return obstacles.length;}
    public void loadObstacles(java.io.InputStream stream)throws java.io.IOException{
        java.io.DataInputStream in=new java.io.DataInputStream(stream);
        if(in.readInt()!=0x564f4231)throw new java.io.IOException("Obstacle magic");
        int n=in.readInt();if(n<1||n>20000)throw new java.io.IOException("Obstacle count");
        float[][] next=new float[n][4];
        for(float[] o:next){for(int i=0;i<4;i++){o[i]=in.readFloat();if(!Float.isFinite(o[i]))throw new java.io.IOException("Obstacle non-finite");}
            if(Math.abs(o[0])>140||Math.abs(o[1])>140||o[2]<=0||o[3]<=0||o[2]>10||o[3]>10)throw new java.io.IOException("Obstacle bounds");}
        if(in.read()!=-1)throw new java.io.IOException("Obstacle trailing data");obstacles=next;
    }
    private static float distance(float x,float z,float[] o){float a=(x-o[0])/(o[2]+.25f),b=(z-o[1])/(o[3]+.25f);return a*a+b*b;}
    public boolean environmentAllows(float x,float z,float nx,float nz){
        for(float[] o:obstacles){if(Math.abs(nx-o[0])>o[2]+.25f||Math.abs(nz-o[1])>o[3]+.25f)continue;
            float d=distance(nx,nz,o);if(d<1&&d<=distance(x,z,o))return false;}
        return true;
    }
    public void reset(float x,float z,float eye) {
        this.x=x;this.z=z;this.eye=eye;vx=vz=travelGrade=0;seated=false;
    }
    public float x(){return x;}
    public float z(){return z;}
    public float eye(){return eye;}
    public static boolean allowed(float x,float z,float nx,float nz) {
        return allowedAt(x,z,nx,nz,1f);
    }
    public static boolean allowedAt(float x,float z,float nx,float nz,float door){
        return allowedAt(x,z,nx,nz,door,0);
    }
    public static boolean allowedAt(float x,float z,float nx,float nz,float door,float waterLevel){
        if(!Cabin.walkable(nx,nz,door))return false;
        if(Math.hypot(nx+31.39f,nz-6.12f)<.42f)return false;
        float next=Terrain.surface(nx,nz);
        return next>=waterLevel-.32f||next>Terrain.surface(x,z);
    }
    public void stop(){vx=vz=travelGrade=0;}
    public float speed(){return (float)Math.hypot(vx,vz);}
    private static float clamp01(float v){return Math.max(0,Math.min(1,v));}
    private static float smooth01(float v){float t=clamp01(v);return t*t*(3-2*t);}
    /** Continuous speed response, with dry flat-ground speed as a hard ceiling. */
    static float surfaceSpeed(float grade,float depth){
        float uphill=1-.57f*smooth01(Math.max(0,grade)/1.05f);
        float downhill=1-.40f*smooth01((Math.max(0,-grade)-.15f)/1.05f);
        float water=1-.53f*smooth01(Math.max(0,depth)/.32f);
        return SPEED*uphill*downhill*water;
    }
    private static boolean onTimber(float x,float z){
        float a=Math.abs(x+29),b=z-2;
        return (a<3.85f&&b>-2.82f&&b<5.2f)||(a<1.22f&&b>=5.2f&&b<6);
    }
    private static float walkingHeight(float x,float z){return onTimber(x,z)?Cabin.floorHeight(x,z):Terrain.surface(x,z);}
    public void update(float forward,float strafe,float yaw,float dt) {
        if(!Float.isFinite(dt)||!Float.isFinite(yaw)||!Float.isFinite(forward)||!Float.isFinite(strafe))return;
        dt=Math.max(0,Math.min(.10f,dt));
        if(dt==0)return;
        if(seated){stop();float ideal=Math.max(1.32f,Cabin.floorHeight(x,z)+1.20f);eye+=(ideal-eye)*(1f-(float)Math.exp(-dt*5f));return;}
        float input=(float)Math.hypot(forward,strafe),norm=Math.max(1f,input);
        float sy=(float)Math.sin(yaw),cy=(float)Math.cos(yaw);
        float dx=(forward*sy+strafe*cy)/norm,dz=(-forward*cy+strafe*sy)/norm;
        float speed=SPEED;
        if(input>.01f){
            float length=(float)Math.hypot(dx,dz);
            float ux=dx/length,uz=dz/length;
            // Sample the actual rendered/collision terrain in the travel direction.
            // Ignore slopes across cabin walls while standing on timber flooring.
            float h=walkingHeight(x,z);
            float grade=onTimber(x,z)?0:(walkingHeight(x+ux*.45f,z+uz*.45f)-h)/.45f;
            float depth=onTimber(x,z)?0:Math.max(0,waterLevel-h);
            speed=surfaceSpeed(grade,depth);
        }
        float tx=dx*speed,tz=dz*speed;
        // Smooth acceleration, faster braking/reversal, exact stop on collision.
        boolean braking=input<.01f||vx*tx+vz*tz<0||Math.hypot(tx,tz)<Math.hypot(vx,vz);
        float blend=1f-(float)Math.exp(-dt*(braking?11f:7f));
        vx+=(tx-vx)*blend;vz+=(tz-vz)*blend;
        if(Math.hypot(vx,vz)<.015f&&input<.01f)stop();
        float oldX=x,oldZ=z;
        int steps=Math.max(1,(int)Math.ceil(Math.hypot(vx,vz)*dt/.08f));
        for(int i=0;i<steps;i++){
            float nx=Math.max(-126,Math.min(126,x+vx*dt/steps));
            float nz=Math.max(-126,Math.min(126,z+vz*dt/steps));
            if(allowedAt(x,z,nx,z,doorOpen,waterLevel)&&environmentAllows(x,z,nx,z))x=nx;else vx=0;
            if(allowedAt(x,z,x,nz,doorOpen,waterLevel)&&environmentAllows(x,z,x,nz))z=nz;else vz=0;
        }
        float moved=(float)Math.hypot(x-oldX,z-oldZ);
        travelGrade=moved>.0001f?(walkingHeight(x,z)-walkingHeight(oldX,oldZ))/moved:0;
        float ideal=Math.max(1.32f,Cabin.floorHeight(x,z)+EYE_HEIGHT);
        eye=Math.max(ideal-.12f,eye+(ideal-eye)*(1f-(float)Math.exp(-dt*5f)));
    }
}
