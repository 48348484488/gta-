package dev.valepaz.game;

/** Host-testable distance-based footstep cadence and original surface classification. */
public final class FilamentSteps {
    public static final int EARTH=1,WOOD=2,STONE=3,WATER=4,GRASS=5;
    public static final float STRIDE=(float)(2*Math.PI/9);
    private float phase,bob;
    private boolean right;
    public void reset(){phase=bob=0;right=false;}
    public float bob(){return bob;}
    public float pan(){return right?1f:-1f;}
    public static int surface(float x,float z){
        float a=Math.abs(x+29),b=z-2;
        if((a<3.85f&&b>-2.82f&&b<5.2f)||(a<1.22f&&b>=5.2f&&b<6))return WOOD;
        float h=Terrain.surface(x,z);
        if(h<0)return WATER;
        float dx=Terrain.surface(x+.3f,z)-Terrain.surface(x-.3f,z);
        float dz=Terrain.surface(x,z+.3f)-Terrain.surface(x,z-.3f);
        if(h>30||(h>8&&Math.hypot(dx,dz)/.6f>.85f)||Waterfall.ridge(x,z)>1.4f)return STONE;
        if(Terrain.pathDistance(x,z)<.85f||Terrain.radius(x,z)<1.12f)return EARTH;
        return GRASS;
    }
    public static float moving(float distance,float dt){
        return dt>0?Math.max(0,Math.min(1,distance/(dt*FilamentWalk.SPEED))):0;
    }
    public boolean advance(float distance,float dt){
        if(!Float.isFinite(distance)||!Float.isFinite(dt)||dt<=0||distance<0)return false;
        dt=Math.min(.1f,dt);
        float m=moving(distance,dt);
        phase+=distance;
        boolean step=phase>=STRIDE&&m>.08f;
        if(step)right=!right;
        phase%=STRIDE;
        float target=m*.024f*(float)Math.sin(phase*9);
        bob+=(target-bob)*(1f-(float)Math.exp(-dt*14));
        return step;
    }
}
