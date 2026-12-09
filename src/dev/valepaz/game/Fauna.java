package dev.valepaz.game;

import java.nio.*;
/** Bounded rural ecosystem with resource-dependent ground animals. World units are metres. */
public final class Fauna {
    static final int COWS=2,HENS=4,COW_SLOTS=3,HEN_SLOTS=6,GROUND=COW_SLOTS+HEN_SLOTS,BIRDS=7,BUTTERFLIES=12,FISH=8,FROGS=4,HERONS=1,COUNT=GROUND+BIRDS+BUTTERFLIES+FISH+FROGS+HERONS;
    static final int GRAZE=0,DRINK=1,REST=2,ROAM=3,FLEE=4,HUNT=5,CALL=6,FEED=7,FOLLOW=8,GUARD=9,NEST=10;
    private static final int FROG_START=GROUND+BIRDS+BUTTERFLIES+FISH;
    static final int HERON_START=FROG_START+FROGS;
    private static final int PATCHES=6;
    int captures,alarmResponses,frogBirths,frogDeaths;
    private int nextIdentity=1;
    private final float[] spawnAge=new float[FROGS],spawnSurvival=new float[FROGS];
    private float frogBreedingWait;
    private static final int SAVE_MAGIC=0x56454331,SAVE_VERSION=8;
    private final float[] forage=new float[PATCHES],patchX=new float[PATCHES],patchZ=new float[PATCHES],moisture=new float[PATCHES],nutrients=new float[PATCHES],litter=new float[PATCHES];
    // One simulated day follows the game's 24-hour climate cycle (720 seconds).
    static final float DAY_SECONDS=720f;
    private float ecologyClock;
    private float calendarDays,waterReserve=.82f,temperature=24,heatStress;
    final Catchment catchment=new Catchment();
    final Forest forest=new Forest();
    final Decomposers decomposers=new Decomposers();
    private float catchmentClock;
    public float turbidity(){return catchment.turbidity;}
    public float discharge(){return catchment.discharge;}
    public float calendarDays(){return calendarDays;}
    public float waterReserve(){return waterReserve;}
    public static float levelForReserve(float reserve){return -.48f*clamp((.82f-reserve)/.60f);}
    public float lakeLevel(){return levelForReserve(waterReserve);}
    public float temperature(){return temperature;}
    /** Fictional warm rural climate with a smooth wet/dry seasonal cycle. */
    public static float seasonalWetness(float days){return .5f+.5f*cos((days-60)*.017214206f);}
    public static float seasonalRain(float days,float storm){float wet=seasonalWetness(days);return clamp(storm*(.38f+.62f*wet));}
    public static float airTemperature(float days,float daylight,float rain){return 20+7*(1-seasonalWetness(days))+7*clamp(daylight)-4*clamp(rain);}
    void climateTick(float dt,float day,float rain){
        calendarDays+=dt/DAY_SECONDS;
        temperature=airTemperature(calendarDays,day,rain);heatStress=clamp((temperature-28)/9);
        float input=.00032f*rain*(1-waterReserve),loss=.000035f*(.35f+.65f*day)*(1+heatStress)*(1-rain);
        waterReserve=Math.max(.22f,Math.min(1,waterReserve+dt*(input-loss)));
        catchmentClock+=dt;
        while(catchmentClock>=1){float delivered=catchment.tick(rain,day,heatStress,lakeLevel());waterReserve=Math.min(1,waterReserve+delivered*.00003f*(1-waterReserve));catchmentClock-=1;}
    }
    /** Coarse conservative drainage graph derived once from the actual terrain.
     * Water/sediment quantities are normalized cell storage, not calibrated SI fluxes.
     * No heightfield edits: erosion is a topsoil budget, not geomorphology.
     */
    static final class Catchment {
        static final int SIDE=16,N=SIDE*SIDE;
        static final float SPACING=6;
        final float[] height=new float[N],soil=new float[N],water=new float[N],sediment=new float[N],topsoil=new float[N],dw=new float[N],ds=new float[N];
        final int[] downstream=new int[N];
        float turbidity,discharge,deposited;
        boolean ready;
        static float x(int i){return -48+SPACING*(i%SIDE);}
        static float z(int i){return -54+SPACING*(i/SIDE);}
        static int cell(float x,float z){int ix=Math.max(0,Math.min(SIDE-1,Math.round((x+48)/SPACING))),iz=Math.max(0,Math.min(SIDE-1,Math.round((z+54)/SPACING)));return iz*SIDE+ix;}
        void reset(){
            if(!ready){
                for(int i=0;i<N;i++)height[i]=Terrain.surface(x(i),z(i));
                for(int i=0;i<N;i++){
                    int ix=i%SIDE,iz=i/SIDE,best=-1;float slope=0;
                    for(int dz=-1;dz<=1;dz++)for(int dx=-1;dx<=1;dx++){
                        if((dx==0&&dz==0)||ix+dx<0||ix+dx>=SIDE||iz+dz<0||iz+dz>=SIDE)continue;
                        int j=i+dx+dz*SIDE;float grade=(height[i]-height[j])/(dx!=0&&dz!=0?8.485281f:6);
                        if(grade>slope){slope=grade;best=j;}
                    }
                    downstream[i]=best;
                }
                ready=true;
            }
            java.util.Arrays.fill(soil,.45f);java.util.Arrays.fill(water,0);java.util.Arrays.fill(sediment,0);java.util.Arrays.fill(topsoil,1);
            turbidity=discharge=deposited=0;
        }
        float tick(float rain,float daylight,float heat,float level){
            java.util.Arrays.fill(dw,0);java.util.Arrays.fill(ds,0);
            float delivered=0,sedDelivered=0;
            for(int i=0;i<N;i++){
                if(height[i]<level){delivered+=water[i];sedDelivered+=sediment[i];water[i]=sediment[i]=0;continue;}
                float incoming=.012f*rain;
                float infiltration=Math.min(incoming,Math.min(1-soil[i],.009f*(1-soil[i])));
                soil[i]=clamp(soil[i]+infiltration-.0014f*daylight*(1+heat));
                water[i]+=incoming-infiltration;
                water[i]=Math.max(0,water[i]-.0015f*daylight*(1-rain));
                int j=downstream[i];
                float grade=j>=0?Math.max(0,(height[i]-height[j])/8.5f):0;
                float flow=j>=0?Math.min(water[i],water[i]*(.12f+.35f*clamp(grade))):0;
                float erode=Math.min(topsoil[i],flow*.0025f*clamp(grade)*(1-.45f*soil[i]));
                topsoil[i]-=erode;sediment[i]+=erode;
                float carried=water[i]>0?Math.min(sediment[i],sediment[i]*flow/water[i]):0;
                dw[i]-=flow;ds[i]-=carried;
                if(j>=0){if(height[j]<level){delivered+=flow;sedDelivered+=carried;}else{dw[j]+=flow;ds[j]+=carried;}}
                float settle=Math.min(sediment[i]-carried,sediment[i]*.018f*(1-clamp(flow*8)));
                ds[i]-=settle;topsoil[i]=clamp(topsoil[i]+settle*.8f);
            }
            for(int i=0;i<N;i++){water[i]=Math.max(0,Math.min(2,water[i]+dw[i]));sediment[i]=Math.max(0,Math.min(1,sediment[i]+ds[i]));}
            discharge=clamp(discharge*.92f+delivered*.08f);
            turbidity=clamp(turbidity*.995f+sedDelivered*.7f);
            deposited=clamp(deposited+sedDelivered*.01f);
            return delivered;
        }
    }
    /** A bounded second-generation woodland layered over the static scenery. */
    static final class Forest {
        static final int CAPACITY=24;
        final float[] age=new float[CAPACITY],health=new float[CAPACITY],height=new float[CAPACITY],x=new float[CAPACITY],z=new float[CAPACITY],seed=new float[CAPACITY],fruit=new float[CAPACITY],shade=new float[CAPACITY];
        final boolean[] alive=new boolean[CAPACITY];
        int recruits,deaths;
        float timer;
        static boolean site(float x,float z){
            if(!safe(x,z)||Terrain.radius(x,z)<1.10f||Terrain.pathDistance(x,z)<2.6f||Waterfall.channel(x,z,1.8f))return false;
            if(Math.hypot(x+29,z-2)<10||Math.hypot(x+24,z-24)<6)return false;
            if(Math.abs(Terrain.surface(x+.7f,z)-Terrain.surface(x-.7f,z))+Math.abs(Terrain.surface(x,z+.7f)-Terrain.surface(x,z-.7f))>1.5f)return false;
            // Preserve the original foreground trees and open food patches.
            float[][] anchors={{-35,22},{-16,14},{-42,5},{-16,36},{-37,33},{-3,11},{11,12},{-31,-11},{-26,-20},{37,4},{41,-19},{-18,-32}};
            for(float[] a:anchors)if(Math.hypot(x-a[0],z-a[1])<3.5f)return false;
            return Math.hypot(x+7,z-18)>7;
        }
        void reset(){
            recruits=deaths=0;timer=0;
            java.util.Arrays.fill(alive,false);java.util.Arrays.fill(seed,0);java.util.Arrays.fill(fruit,0);java.util.Arrays.fill(shade,0);
            int n=0;
            for(int k=0;k<800&&n<CAPACITY;k++){
                float xx=-44+((k*137)%701)*.1f,zz=7+((k*271)%341)*.1f;
                if(!site(xx,zz))continue;
                boolean close=false;for(int j=0;j<n;j++)if(Math.hypot(xx-x[j],zz-z[j])<2.8f){close=true;break;}
                if(close)continue;
                x[n]=xx;z[n]=zz;alive[n]=n<8;age[n]=alive[n]?250+n*100:0;height[n]=alive[n]?1.1f+n*.18f:0;health[n]=alive[n]?1:0;seed[n]=alive[n]?0:.25f;n++;
            }
            if(n!=CAPACITY)throw new IllegalStateException("Forest sites "+n);
        }
        int living(){int n=0;for(boolean a:alive)if(a)n++;return n;}
        void disperse(float px,float pz,float amount){
            int closest=-1;float d=12;
            for(int i=0;i<CAPACITY;i++)if(!alive[i]){float q=(float)Math.hypot(x[i]-px,z[i]-pz);if(q<d){d=q;closest=i;}}
            if(closest>=0)seed[closest]=clamp(seed[closest]+amount);
        }
        void tick(float days,float wet,Catchment basin){
            for(int i=0;i<CAPACITY;i++){
                float cover=0;
                for(int j=0;j<CAPACITY;j++)if(j!=i&&alive[j]&&height[j]>height[i]){
                    float d=(float)Math.hypot(x[i]-x[j],z[i]-z[j]);cover+=Math.max(0,1-d/(1+height[j]*.8f))*.55f;
                }
                shade[i]=clamp(cover);
            }
            for(int i=0;i<CAPACITY;i++){
                int cell=Catchment.cell(x[i],z[i]);float moisture=basin.soil[cell],fertility=basin.topsoil[cell];
                if(!alive[i]){
                    if(seed[i]>.32f&&moisture>.30f&&fertility>.30f&&shade[i]<.75f){
                        alive[i]=true;age[i]=0;height[i]=.18f;health[i]=.85f;fruit[i]=0;seed[i]=0;recruits++;
                    }else seed[i]=Math.max(0,seed[i]-days*.0004f);
                    continue;
                }
                age[i]+=days;
                float growth=clamp((moisture-.12f)/.55f)*fertility*(1-.75f*shade[i]);
                height[i]=Math.min(2.8f,height[i]+days*.0032f*growth*(1-height[i]/3.2f));
                float stress=Math.max(0,.23f-moisture)+Math.max(0,shade[i]-.8f)+Math.max(0,.25f-fertility);
                health[i]=clamp(health[i]+days*(stress>0?-stress*.018f:.002f));
                basin.soil[cell]=clamp(basin.soil[cell]-days*.00035f*height[i]);
                if(health[i]<=0||age[i]>18000){alive[i]=false;deaths++;fruit[i]=0;seed[i]=.10f;basin.topsoil[cell]=clamp(basin.topsoil[cell]+.06f);continue;}
                if(age[i]>450&&health[i]>.55f&&wet>.4f){
                    fruit[i]=clamp(fruit[i]+days*.004f*growth);
                    // Downwind seed rain; deterministic prevailing wind shifts with the season.
                    float angle=wet*2.2f+.5f;
                    disperse(x[i]+cos(angle)*5,z[i]+sin(angle)*5,days*.006f*growth);
                }
            }
        }
    }
    /** Local detritus, microbial biomass, fungi, worms and humus in normalized pools. */
    static final class Decomposers {
        final float[] leaves=new float[Catchment.N],carrion=new float[Catchment.N],microbes=new float[Catchment.N],fungi=new float[Catchment.N],worms=new float[Catchment.N],humus=new float[Catchment.N];
        void reset(){
            java.util.Arrays.fill(leaves,0);java.util.Arrays.fill(carrion,0);
            java.util.Arrays.fill(microbes,.20f);java.util.Arrays.fill(fungi,.10f);
            java.util.Arrays.fill(worms,.15f);java.util.Arrays.fill(humus,.18f);
        }
        void deposit(float x,float z,float amount,boolean animal){
            int i=Catchment.cell(x,z);float[] pool=animal?carrion:leaves;pool[i]=clamp(pool[i]+amount);
        }
        void tick(float days,float temperature,float level,Catchment basin){
            float thermal=clamp(1-Math.abs(temperature-25)/23);
            for(int i=0;i<Catchment.N;i++){
                float wet=basin.soil[i],oxygen=basin.height[i]<level?.18f:1-.75f*clamp((wet-.75f)/.25f);
                float moist=clamp(wet/.35f)*oxygen;
                float substrate=clamp(leaves[i]+carrion[i]);
                float activity=thermal*moist;
                microbes[i]=clamp(microbes[i]+days*.18f*(substrate*activity-microbes[i]));
                fungi[i]=clamp(fungi[i]+days*.08f*(leaves[i]*activity-fungi[i]));
                worms[i]=clamp(worms[i]+days*.04f*(clamp((humus[i]+leaves[i])*.8f)*activity-worms[i]));
                float plantDecay=Math.min(leaves[i],days*.06f*activity*(.15f+.35f*microbes[i]+.35f*fungi[i]+.15f*worms[i])*leaves[i]);
                float animalDecay=Math.min(carrion[i],days*.18f*thermal*(.12f+.88f*moist)*(.2f+.8f*microbes[i])*carrion[i]);
                leaves[i]-=plantDecay;carrion[i]-=animalDecay;
                float processed=plantDecay+animalDecay;
                float mineralized=Math.min(humus[i],days*.007f*activity*humus[i]);
                humus[i]=clamp(humus[i]+processed*.45f-mineralized);
                basin.topsoil[i]=clamp(basin.topsoil[i]+processed*.25f+mineralized*.7f);
            }
        }
    }
    final FoodWeb food=new FoodWeb();
    int fishBirths,fishDeaths;
    private static final int FISH_START=GROUND+BIRDS+BUTTERFLIES;
    int births,deaths;
    private float lastTime=Float.NaN;
    private final float[] frogX=new float[FROGS],frogZ=new float[FROGS];
    public static final int MAX_VERTICES=24000;
    /** Normalized resource pools, not individual simulated insect agents. */
    static final class FoodWeb {
        final float[] flowers=new float[PATCHES],insects=new float[PATCHES+FROGS],pollination=new float[PATCHES],nectar=new float[PATCHES],seeds=new float[PATCHES];
        float plankton,oxygen;
        void reset(){java.util.Arrays.fill(flowers,.72f);java.util.Arrays.fill(insects,.66f);java.util.Arrays.fill(pollination,.25f);java.util.Arrays.fill(nectar,.65f);java.util.Arrays.fill(seeds,.50f);plankton=.70f;oxygen=.85f;}
        float eat(int cell,float demand){float amount=Math.min(insects[cell],Math.max(0,demand));insects[cell]-=amount;return amount;}
        float fishEat(float demand){float amount=Math.min(plankton,Math.max(0,demand));plankton-=amount;return amount;}
        void step(float dt,float day,float rain,float[] moisture,float[] nutrients,float[] forage){
            for(int j=0;j<PATCHES;j++){
                pollination[j]=clamp(pollination[j]-dt*.0012f);
                float growth=dt*.004f*day*(.2f+.8f*moisture[j])*(.3f+.7f*nutrients[j])*(.4f+.6f*pollination[j]);
                float germination=Math.min(seeds[j],dt*.0025f*day*moisture[j]*nutrients[j]*(1-flowers[j]));
                seeds[j]=clamp(seeds[j]-germination+dt*.0012f*flowers[j]*pollination[j]);
                flowers[j]=clamp(flowers[j]+growth*(1-flowers[j])+germination-dt*.001f*(1-moisture[j]));
                nectar[j]=clamp(nectar[j]+dt*.008f*day*(flowers[j]-nectar[j]));
                float capacity=.16f+.46f*flowers[j]+.38f*forage[j];
                insects[j]=clamp(insects[j]+dt*.014f*(capacity-insects[j])*(.35f+.65f*day));
            }
            for(int j=PATCHES;j<insects.length;j++){
                float capacity=.34f+.45f*rain;
                insects[j]=clamp(insects[j]+dt*.012f*(capacity-insects[j]));
            }
            oxygen=clamp(oxygen+dt*.006f*((.61f+.30f*rain+.08f*day)-oxygen));
            float capacity=.23f+.46f*day+.23f*rain;
            plankton=clamp(plankton+dt*.008f*(capacity-plankton)*(.3f+.7f*oxygen));
        }
        void visitFlower(int patch,float dt){float taken=Math.min(nectar[patch],dt*.0018f);nectar[patch]-=taken;pollination[patch]=clamp(pollination[patch]+taken*5);}
    }
    static final class Pose {
        float x,y,z,yaw,phase,activity,hunger,thirst,energy;
        int behavior;
        boolean alive,female;
        float age,health,gestation,cooldown;
        float boldness,sociability,pace,decision,goalX,goalZ,homeX,homeZ,fear,hop;
        int rng,foodCell,visits,decisions,target=-1;
        int identity,parentIdentity;
        float rank,nestX,nestZ;
        float sizeGene,pigment,resistance,condition,infection,immunity;
        int sireIdentity;
        float sireSize,sirePigment,sireResistance,sireBoldness,sireSociability,sirePace;
        float alarm,carry,mealWait,callWait,huntTime;
        float dangerX,dangerZ,dangerMemory,hideX,hideZ;
        boolean visible;
        int kind;
    }
    final Pose[] poses=new Pose[COUNT];
    private final Mesh mesh=new Mesh();
    private final FloatBuffer data=ByteBuffer.allocateDirect(MAX_VERTICES*28).order(ByteOrder.nativeOrder()).asFloatBuffer();
    private float ox,oy,oz,cs,sn,modelScale=1;
    public Fauna(){for(int i=0;i<COUNT;i++)poses[i]=new Pose();
        for(int i=0;i<PATCHES;i++){patchX[i]=-7+5.6f*cos(i*1.0472f);patchZ[i]=18+4.6f*sin(i*1.0472f);}
        // Select real dry shoreline points, never spawn frogs inside the lake bed.
        for(int i=0;i<FROGS;i++){float angle=.35f+i*1.57f;boolean found=false;for(float radius=.80f;radius<1.45f;radius+=.015f){float x=10+27*radius*cos(angle),z=-13+17*radius*sin(angle);if(Terrain.surface(x,z)>.04f&&Cabin.walkable(x,z)){frogX[i]=x;frogZ[i]=z;found=true;break;}}if(!found){frogX[i]=patchX[i];frogZ[i]=patchZ[i];}}
    }
    float forage(int i){return forage[i];}
    float soilMoisture(int i){return moisture[i];}
    float soilNutrients(int i){return nutrients[i];}
    int livingGround(){int n=0;for(int i=0;i<GROUND;i++)if(poses[i].alive)n++;return n;}
    private static boolean cattle(int i){return i<COW_SLOTS;}
    private int closestPatch(float x,float z){int best=0;float min=Float.POSITIVE_INFINITY;for(int j=0;j<PATCHES;j++){float dx=x-patchX[j],dz=z-patchZ[j],d=dx*dx+dz*dz;if(d<min){min=d;best=j;}}return best;}
    private static float clamp(float v){return Math.max(0,Math.min(1,v));}
    private static boolean safe(float x,float z){return Terrain.surface(x,z)>.04f&&Cabin.walkable(x,z);}
    private static float random(Pose p){int s=p.rng;s^=s<<13;s^=s>>>17;s^=s<<5;p.rng=s;return (s>>>8)/16777216f;}
    private static void personality(Pose p,int i){p.rng=0x6d2b79f5^(i+1)*0x9e3779b9;if(p.rng==0)p.rng=1;p.boldness=.2f+.65f*random(p);p.sociability=.2f+.65f*random(p);p.pace=.8f+.4f*random(p);p.decision=0;p.fear=p.hop=p.alarm=p.carry=p.mealWait=p.callWait=p.huntTime=0;p.target=-1;p.visits=p.decisions=0;p.dangerX=p.dangerZ=p.dangerMemory=0;}
    private static void founderGenes(Pose p){
        p.sizeGene=.90f+.20f*random(p);p.pigment=random(p);p.resistance=.25f+.60f*random(p);
        p.condition=1;p.infection=p.immunity=0;p.sireIdentity=0;
        p.sireSize=p.sirePace=1;p.sirePigment=p.sireResistance=p.sireBoldness=p.sireSociability=.5f;
    }
    private static float inherited(Pose child,float a,float b,float low,float high){
        float mix=.35f+.30f*random(child);
        return Math.max(low,Math.min(high,a*mix+b*(1-mix)+(random(child)-.5f)*.08f));
    }
    static void inherit(Pose child,Pose mother){
        child.sizeGene=inherited(child,mother.sizeGene,mother.sireSize,.85f,1.15f);
        child.pigment=inherited(child,mother.pigment,mother.sirePigment,0,1);
        child.resistance=inherited(child,mother.resistance,mother.sireResistance,.1f,.95f);
        child.boldness=inherited(child,mother.boldness,mother.sireBoldness,.15f,.95f);
        child.sociability=inherited(child,mother.sociability,mother.sireSociability,.15f,.95f);
        child.pace=inherited(child,mother.pace,mother.sirePace,.75f,1.25f);
    }
    private static void rememberSire(Pose mother,Pose father){
        mother.sireIdentity=father.identity;mother.sireSize=father.sizeGene;mother.sirePigment=father.pigment;
        mother.sireResistance=father.resistance;mother.sireBoldness=father.boldness;mother.sireSociability=father.sociability;mother.sirePace=father.pace;
    }
    private void initAnimal(Pose p,int i,float x,float z,boolean adult){
        personality(p,i+nextIdentity*31);p.identity=nextIdentity++;p.parentIdentity=0;p.rank=.15f+.85f*random(p);founderGenes(p);
        boolean cow=cattle(i);p.kind=cow?0:4;p.x=x;p.z=z;p.y=Terrain.surface(x,z)+.025f;
        p.alive=p.visible=true;p.female=cow?i!=0:i!=COW_SLOTS;
        p.age=adult?(cow?730f:200f):0;p.health=1;p.gestation=0;p.cooldown=0;
        p.hunger=.24f+.18f*random(p);p.thirst=.19f+.13f*random(p);p.energy=.8f+.15f*random(p);p.yaw=0;p.phase=0;p.activity=0;p.behavior=GRAZE;p.homeX=p.goalX=x;p.homeZ=p.goalZ=z;p.nestX=x;p.nestZ=z;
        if(!cow){for(int k=0;k<8;k++){float a=k*.785398f,nx=x+.75f*cos(a),nz=z+.75f*sin(a);if(safe(nx,nz)){p.nestX=nx;p.nestZ=nz;break;}}}
    }
    private void resetGround(){
        java.util.Arrays.fill(forage,1);java.util.Arrays.fill(moisture,.55f);java.util.Arrays.fill(nutrients,.70f);java.util.Arrays.fill(litter,0);
        ecologyClock=0;catchmentClock=0;catchment.reset();forest.reset();decomposers.reset();calendarDays=0;waterReserve=.82f;temperature=24;heatStress=0;nextIdentity=1;births=deaths=fishBirths=fishDeaths=captures=alarmResponses=frogBirths=frogDeaths=0;food.reset();
        java.util.Arrays.fill(spawnAge,0);java.util.Arrays.fill(spawnSurvival,0);frogBreedingWait=0;
        for(int i=FISH_START;i<FISH_START+FISH;i++){Pose p=poses[i];p.alive=true;p.age=365;p.health=1;p.hunger=.20f;p.cooldown=0;p.female=(i-FISH_START)%2==0;}
        for(int i=GROUND;i<COUNT;i++){Pose p=poses[i];personality(p,i);p.identity=nextIdentity++;p.parentIdentity=0;p.rank=.5f;p.nestX=p.nestZ=0;founderGenes(p);p.hunger=.18f+.26f*random(p);p.energy=.7f+.25f*random(p);p.health=1;p.activity=0;p.behavior=ROAM;p.phase=random(p)*6.28f;p.yaw=random(p)*6.28f;p.foodCell=0;
            if(i<GROUND+BIRDS){int j=i-GROUND;p.kind=1;p.alive=true;float a=j*.9f;p.x=2+17*cos(a);p.z=-10+12*sin(a);p.y=Terrain.surface(p.x,p.z)+7;p.foodCell=j%PATCHES;}
            else if(i<FISH_START){int j=(i-GROUND-BIRDS)%PATCHES;p.kind=2;p.x=patchX[j]+random(p);p.z=patchZ[j]+random(p);p.y=Terrain.surface(p.x,p.z)+.65f;p.foodCell=j;}
            else if(i<FROG_START){int j=i-FISH_START;p.kind=3;float a=1.80f+j*.09f;p.x=10+22.4f*cos(a);p.z=-13+14.1f*sin(a);p.y=-.28f;}
            else if(i<HERON_START){int j=i-FROG_START;p.kind=5;p.alive=true;p.female=j%2==0;p.age=365;p.cooldown=0;p.x=frogX[j];p.z=frogZ[j];p.y=Terrain.surface(p.x,p.z)+.035f;p.foodCell=PATCHES+j;}
            else{p.kind=6;p.alive=true;p.x=frogX[0];p.z=frogZ[0];p.y=Terrain.surface(p.x,p.z)+.025f;p.hunger=.36f;}
            p.homeX=p.goalX=p.x;p.homeZ=p.goalZ=p.z;if(p.kind==5)chooseHide(p);
        }
        for(int i=0;i<GROUND;i++){
            Pose p=poses[i];int patch=i%PATCHES;float x=patchX[patch],z=patchZ[patch];
            if(!cattle(i)){float hx=-23+(i-COW_SLOTS)*1.3f,hz=12+(i%2)*1.4f;if(safe(hx,hz)){x=hx;z=hz;}}
            initAnimal(p,i,x,z,true);
            if((cattle(i)&&i>=COWS)||(!cattle(i)&&i-COW_SLOTS>=HENS))p.alive=p.visible=false;
        }
    }
    /** Fixed-size breeding slots. Times are simulated days, not real seconds. */
    void lifeTick(float days){
        for(int i=0;i<GROUND;i++){
            Pose p=poses[i];if(!p.alive)continue;
            boolean cow=cattle(i);
            p.age+=days;p.cooldown=Math.max(0,p.cooldown-days);
            float stress=Math.max(0,p.hunger-.85f)+Math.max(0,p.thirst-.85f)+p.infection*.6f;
            p.health=clamp(p.health+days*(stress>0?-stress*.07f:.012f));
            if(p.health<=0||p.age>(cow?6570f:2555f)){
                p.alive=p.visible=false;p.activity=0;deaths++;decomposers.deposit(p.x,p.z,i<GROUND&&p.kind==0?.85f:.35f,true);continue;
            }
            if(!p.female||p.age<(cow?540f:180f))continue;
            int start=cow?0:COW_SLOTS,end=cow?COW_SLOTS:GROUND,slot=-1;Pose mate=null;
            for(int j=start;j<end;j++){Pose q=poses[j];if(!q.alive){if(slot<0)slot=j;}else if(!q.female&&q.age>=(cow?540f:180f)&&q.health>.65f&&q.infection<.55f&&Math.hypot(q.x-p.x,q.z-p.z)<12&&q.identity!=p.parentIdentity&&q.parentIdentity!=p.identity&&(p.parentIdentity==0||p.parentIdentity!=q.parentIdentity)){if(mate==null||q.health*q.condition>mate.health*mate.condition)mate=q;}}
            if(p.gestation>0){
                p.gestation+=days;
                if(p.gestation>=(cow?283f:21f)&&slot>=0){
                    float nx=p.x+.8f,nz=p.z+.6f;
                    if(!cow&&Math.hypot(p.x-p.nestX,p.z-p.nestZ)>1.1f)continue;
                    if(safe(nx,nz)){initAnimal(poses[slot],slot,nx,nz,false);poses[slot].parentIdentity=p.identity;inherit(poses[slot],p);births++;p.gestation=0;p.cooldown=cow?90:25;}
                }
            }else if(slot>=0&&mate!=null&&p.cooldown<=0&&p.health>.8f&&p.hunger<.5f&&p.thirst<.5f&&p.energy>.5f&&p.infection<.3f){rememberSire(p,mate);p.gestation=.001f;}
        }
    }
    /** Fish replacement follows spawning, juvenile growth and food availability. */
    void fishLifeTick(float days){
        int live=0,free=-1;boolean female=false,male=false;
        for(int i=FISH_START;i<FISH_START+FISH;i++){
            Pose p=poses[i];if(!p.alive){if(free<0)free=i;p.cooldown=Math.max(0,p.cooldown-days);continue;}
            p.age+=days;float stress=Math.max(0,p.hunger-.80f)+Math.max(0,.35f-food.oxygen);
            p.health=clamp(p.health+days*(stress>0?-stress*.11f:.02f));
            if(p.health<=0||p.age>1825){p.alive=p.visible=false;p.cooldown=14;fishDeaths++;decomposers.deposit(p.x,p.z,.12f,true);if(free<0)free=i;continue;}
            live++;
            if(p.age>=180&&p.health>.7f){if(p.female)female=true;else male=true;}
        }
        if(free>=0&&live<FISH&&female&&male&&food.plankton>.48f&&food.oxygen>.55f){
            Pose p=poses[free];if(p.cooldown<=0){p.alive=true;p.identity=nextIdentity++;p.parentIdentity=0;p.age=0;p.health=.85f;p.hunger=.2f;p.female=fishBirths%2==0;p.cooldown=0;fishBirths++;}
        }
    }
    /** Bounded amphibian cohorts: eggs, aquatic larvae, then terrestrial juveniles. */
    void frogLifeTick(float days,float rain){
        frogBreedingWait=Math.max(0,frogBreedingWait-days);
        for(int j=0;j<FROGS;j++){
            Pose p=poses[FROG_START+j];
            if(p.alive){
                p.age+=days;
                float stress=Math.max(0,p.hunger-.85f);
                p.health=clamp(p.health+days*(stress>0?-stress*.09f:.02f));
                if(p.health<=0||p.age>2555){p.alive=p.visible=false;p.cooldown=30;frogDeaths++;decomposers.deposit(p.x,p.z,.08f,true);}
            }else p.cooldown=Math.max(0,p.cooldown-days);
        }
        // Age all existing frogs before recruiting any newborn.
        for(int j=0;j<FROGS;j++){
            if(spawnSurvival[j]<=0)continue;
            spawnAge[j]+=days;
            float foodStress=spawnAge[j]>5?Math.max(0,.28f-food.plankton):0;
            float stress=Math.max(0,.45f-food.oxygen)+foodStress;
            spawnSurvival[j]=clamp(spawnSurvival[j]-days*(.003f+.04f*stress));
            if(spawnAge[j]>5)food.fishEat(days*.002f*spawnSurvival[j]);
            if(spawnAge[j]>=45){
                int slot=-1;for(int k=0;k<FROGS;k++)if(!poses[FROG_START+k].alive&&poses[FROG_START+k].cooldown<=0){slot=k;break;}
                if(slot>=0&&spawnSurvival[j]>.25f){
                    Pose young=poses[FROG_START+slot];personality(young,FROG_START+slot+frogBirths*31);
                    young.kind=5;young.identity=nextIdentity++;young.parentIdentity=0;young.rank=.5f;young.alive=true;young.visible=false;young.female=(frogBirths+slot)%2==0;
                    young.age=0;young.health=.8f;young.hunger=.22f;young.energy=.9f;young.cooldown=0;
                    young.x=young.homeX=young.goalX=frogX[j];young.z=young.homeZ=young.goalZ=frogZ[j];
                    young.y=Terrain.surface(young.x,young.z)+.035f;young.yaw=0;young.behavior=REST;young.foodCell=PATCHES+j;chooseHide(young);frogBirths++;
                }
                spawnSurvival[j]=spawnAge[j]=0;
            }
        }
        if(rain<.20f||food.oxygen<.60f||waterReserve<.4f||frogBreedingWait>0)return;
        for(int j=0;j<FROGS;j++){
            Pose p=poses[FROG_START+j];if(!p.alive||!p.female||p.age<180||p.health<.7f||p.hunger>.65f||spawnSurvival[j]>0)continue;
            for(int k=0;k<FROGS;k++){
                Pose q=poses[FROG_START+k];
                if(q.alive&&!q.female&&q.age>=180&&q.health>.7f&&Math.hypot(p.x-q.x,p.z-q.z)<2.5f&&Math.hypot(p.x-frogX[j],p.z-frogZ[j])<3){
                    spawnAge[j]=0;spawnSurvival[j]=1;frogBreedingWait=25;return;
                }
            }
        }
    }
    float frogCohort(int j){return spawnSurvival[j];}
    float frogStage(int j){return spawnAge[j];}
    void foodTick(float dt,float day,float rain){
        food.step(dt,day,rain,moisture,nutrients,forage);
        // Warmer, depleted water holds less oxygen; food availability falls in drought.
        food.oxygen=clamp(food.oxygen-dt*(.002f*heatStress*(1-waterReserve)+.0018f*catchment.turbidity));
        food.plankton=clamp(food.plankton-dt*(.0018f*Math.max(0,.55f-waterReserve)+.0012f*catchment.turbidity));
        for(int i=GROUND;i<COUNT;i++){
            Pose p=poses[i];
            if(i<FISH_START){
                int j=i-GROUND;
                if(i<GROUND+BIRDS){
                    p.hunger=clamp(p.hunger+dt*.002f);
                    if(p.visible&&p.behavior==FEED&&p.activity<.1f){p.hunger=clamp(p.hunger-food.eat(p.foodCell,dt*.012f*p.hunger)*4);
                        for(int k=0;k<Forest.CAPACITY;k++)if(forest.alive[k]&&forest.fruit[k]>.02f&&Math.hypot(p.x-forest.x[k],p.z-forest.z[k])<2.5f){float eaten=Math.min(forest.fruit[k],dt*.002f);forest.fruit[k]-=eaten;p.hunger=clamp(p.hunger-eaten*3);forest.disperse(p.x+4*cos(p.yaw),p.z+4*sin(p.yaw),eaten*.5f);break;}}
                }else if(p.visible&&p.behavior==FEED&&p.activity<.1f){food.visitFlower(p.foodCell,dt);}
            }else if(i<FISH_START+FISH){
                if(!p.alive)continue;
                p.hunger=clamp(p.hunger+dt*.0016f-food.fishEat(dt*.0012f*p.hunger)*4);
            }else if(i<HERON_START){
                if(!p.alive)continue;
                int cell=PATCHES+i-(FISH_START+FISH);
                p.hunger=clamp(p.hunger+dt*.002f);
                if(p.visible&&p.behavior==HUNT&&p.activity<.1f){float caught=food.eat(cell,dt*.010f*p.hunger);p.hunger=clamp(p.hunger-caught*5);if(caught>.0001f)p.visits++;}
            }
        }
    }
    /** Fictional, normalized animal health model; no named real pathogens. */
    void healthTick(float days,float rain){
        for(int i=0;i<GROUND;i++){
            Pose p=poses[i];if(!p.alive)continue;
            float exposure=0;
            for(int j=0;j<GROUND;j++){
                Pose q=poses[j];if(i==j||!q.alive||cattle(i)!=cattle(j)||q.infection<.12f)continue;
                float dx=q.x-p.x,dz=q.z-p.z;
                if(dx*dx+dz*dz<4)exposure+=q.infection*.065f;
            }
            float stress=clamp(.35f*p.hunger+.35f*p.thirst+.30f*(1-p.energy));
            float environmental=.004f*rain*(.2f+.8f*stress);
            float susceptibility=(1-.7f*p.resistance)*(1-.85f*p.immunity);
            float acquired=(exposure+environmental)*susceptibility*(1-p.infection);
            float recovery=(.025f+.075f*p.resistance)*p.infection*(.4f+.6f*p.energy);
            p.infection=clamp(p.infection+days*(acquired-recovery));
            p.immunity=clamp(p.immunity+days*(recovery*.65f-.0015f*p.immunity));
            float target=clamp(1-.45f*stress-.35f*p.infection);
            p.condition=clamp(p.condition+Math.min(1,days*.08f)*(target-p.condition));
        }
    }
    private Pose parent(Pose p){
        if(p.parentIdentity==0)return null;
        for(int i=0;i<GROUND;i++){Pose q=poses[i];if(q.alive&&q.identity==p.parentIdentity)return q;}
        return null;
    }
    private Pose dependent(Pose p,boolean cow){
        if(!p.female)return null;
        Pose best=null;float d=Float.POSITIVE_INFINITY;
        for(int j=0;j<GROUND;j++){
            Pose q=poses[j];if(!q.alive||q.parentIdentity!=p.identity||q.age>=(cow?180:45))continue;
            float distance=(float)Math.hypot(q.x-p.x,q.z-p.z);if(distance<d){d=distance;best=q;}
        }
        return best;
    }
    private Pose leader(int i){
        Pose p=poses[i],best=null;int start=cattle(i)?0:COW_SLOTS,end=cattle(i)?COW_SLOTS:GROUND;
        for(int j=start;j<end;j++){Pose q=poses[j];if(q==p||!q.alive||q.age<(cattle(i)?540:180)||q.rank<=p.rank||Math.hypot(q.x-p.x,q.z-p.z)>8)continue;if(best==null||q.rank>best.rank)best=q;}
        return best;
    }
    private void ground(float dt,float day,float rain,float playerX,float playerZ){
        for(int j=0;j<PATCHES;j++){
            int cell=Catchment.cell(patchX[j],patchZ[j]);
            moisture[j]=clamp(moisture[j]+dt*.045f*(catchment.soil[cell]-moisture[j]));
            float decay=Math.min(litter[j],dt*.005f*(.25f+.75f*moisture[j]));litter[j]-=decay;
            decomposers.deposit(patchX[j],patchZ[j],decay,false);
            nutrients[j]=clamp(nutrients[j]+dt*.0008f*decomposers.humus[cell]);
            float growth=Math.min(1-forage[j],dt*.006f*(.35f+.65f*catchment.topsoil[cell])*day*(.15f+.85f*moisture[j])*(.25f+.75f*nutrients[j])*(.65f+.35f*food.pollination[j]));
            float dryLoss=Math.min(forage[j],dt*.0012f*heatStress*Math.max(0,.3f-moisture[j]));
            forage[j]=clamp(forage[j]+growth-dryLoss);litter[j]=clamp(litter[j]+dryLoss);nutrients[j]=clamp(nutrients[j]-growth*.12f);
        }
        for(int i=0;i<GROUND;i++){
            Pose p=poses[i];if(!p.alive)continue;boolean cow=cattle(i);p.kind=cow?0:4;p.visible=true;
            p.hunger=clamp(p.hunger+dt*(cow?.003f:.004f));p.thirst=clamp(p.thirst+dt*(.004f-.001f*rain)*(1+.65f*heatStress));p.energy=clamp(p.energy-dt*(.002f+.0007f*heatStress));
            float dx=p.x-playerX,dz=p.z-playerZ;float distance=(float)Math.hypot(dx,dz),tx=p.x,tz=p.z,speed=0;
            int patch=0;float best=-Float.MAX_VALUE;
            for(int j=0;j<PATCHES;j++){float q=forage[j]-.045f*(float)Math.hypot(p.x-patchX[j],p.z-patchZ[j]);if(q>best){best=q;patch=j;}}
            Pose mother=parent(p),young=dependent(p,cow);
            boolean dependentAge=p.age<(cow?180:45);
            float threatToYoung=young==null?1000:(float)Math.hypot(young.x-playerX,young.z-playerZ);
            if(young!=null&&threatToYoung<(cow?2.4f:1.8f)&&distance>.3f&&p.boldness>.35f){
                p.behavior=GUARD;p.alarm=3;
                float qx=playerX-young.x,qz=playerZ-young.z,d=Math.max(.05f,threatToYoung);
                tx=young.x+qx/d*(cow?.85f:.38f);tz=young.z+qz/d*(cow?.85f:.38f);speed=cow?.85f:1.15f;
                // Guard by positioning between the perceived threat and offspring, not attacking.
                if(Math.hypot(tx-p.x,tz-p.z)<.18f){speed=0;p.yaw=heading(playerX-p.x,playerZ-p.z);}
            }else if(distance<(cow?2.1f:1.6f)*(.75f+.5f*(1-p.boldness))&&distance>.001f){p.behavior=FLEE;tx=p.x+dx/distance*2;tz=p.z+dz/distance*2;speed=cow?1.3f:1.65f;}
            else if(mother!=null&&dependentAge&&Math.hypot(p.x-mother.x,p.z-mother.z)>(cow?1.8f:.85f)){
                p.behavior=FOLLOW;tx=mother.x;tz=mother.z;speed=cow?.75f:1.05f;
            }else if(mother!=null&&dependentAge&&p.hunger>.3f&&Math.hypot(p.x-mother.x,p.z-mother.z)<(cow?1.1f:.75f)&&mother.energy>.25f){
                if(cow){p.behavior=FEED;float milk=Math.min(mother.energy,dt*.008f);p.hunger=clamp(p.hunger-milk*4);mother.energy=clamp(mother.energy-milk);}
                else{p.behavior=GRAZE;float eaten=food.eat(closestPatch(p.x,p.z),dt*.005f);p.hunger=clamp(p.hunger-eaten*4);}
            }else if(!cow&&p.female&&p.gestation>=18&&p.thirst<.85f){
                p.behavior=NEST;tx=p.nestX;tz=p.nestZ;speed=.55f;if(Math.hypot(tx-p.x,tz-p.z)<.25f){speed=0;p.energy=clamp(p.energy+dt*.01f);}
            }
            else if(day<.17f||p.energy<.24f||rain>.86f||(heatStress>.7f&&p.thirst<.5f&&p.energy<.55f)){p.behavior=REST;p.energy=clamp(p.energy+dt*.018f);}
            else if(p.thirst>.58f){p.behavior=DRINK;int j=3;float d=Float.POSITIVE_INFINITY;for(int k=0;k<FROGS;k++){float q=(float)Math.hypot(p.x-frogX[k],p.z-frogZ[k]);if(q<d){d=q;j=k;}}tx=frogX[j];tz=frogZ[j];speed=cow?.65f:.72f;if(d<.65f){p.thirst=clamp(p.thirst-dt*.12f*(.55f+.45f*waterReserve));speed=0;}}
            else if(p.hunger>.23f){p.behavior=GRAZE;tx=patchX[patch];tz=patchZ[patch];speed=cow?.50f:.75f;if(Math.hypot(tx-p.x,tz-p.z)<.8f){float eaten=Math.min(forage[patch],dt*(cow?.024f:.007f));forage[patch]-=eaten;litter[patch]=clamp(litter[patch]+eaten*.35f);p.hunger=clamp(p.hunger-eaten*2.3f);if(!cow)p.hunger=clamp(p.hunger-food.eat(patch,dt*.004f)*3);speed=0;}}
            else{if(p.behavior!=ROAM||p.decision<=0){float a=random(p)*6.283f,rad=.8f+2.2f*random(p);p.goalX=p.homeX+cos(a)*rad;p.goalZ=p.homeZ+sin(a)*rad;p.decision=3+random(p)*12;p.decisions++;}p.behavior=ROAM;p.decision-=dt;tx=p.goalX;tz=p.goalZ;speed=(cow?.45f:.65f)*p.pace;
                Pose lead=leader(i);if(lead!=null&&p.sociability>.45f&&Math.hypot(p.x-lead.x,p.z-lead.z)>2.5f){p.behavior=FOLLOW;tx=lead.x;tz=lead.z;}
            }
            speed*=.65f+.35f*p.condition;speed*=1-.35f*p.infection;
            float vx=tx-p.x,vz=tz-p.z,len=(float)Math.hypot(vx,vz);p.activity=0;
            if(speed>0&&len>.05f){float step=Math.min(len,speed*dt),nx=p.x+vx/len*step,nz=p.z+vz/len*step;if(safe(nx,nz)){p.x=nx;p.z=nz;p.yaw=heading(vx,vz);p.activity=clamp(speed/(cow?1.3f:1.65f));p.phase+=step*(cow?7:15);} }
            p.y=Terrain.surface(p.x,p.z)+.025f;
        }
    }
    static float sin(float x){return (float)Math.sin(x);} static float cos(float x){return (float)Math.cos(x);}
    private static float heading(float dx,float dz){return (float)Math.atan2(dx,dz);}
    public void update(float t,float day,float rain){update(t,day,rain,1000,1000);}
    public void update(float t,float day,float rain,float playerX,float playerZ){
        if(!Float.isFinite(lastTime)||t<lastTime){resetGround();lastTime=t;}
        float delta=Math.max(0,Math.min(2,t-lastTime));lastTime=t;
        // Small bounded movement steps prevent skipping across shoreline or cabin walls.
        climateTick(delta,day,rain);
        int ticks=Math.max(1,(int)Math.ceil(delta/.15f));for(int k=0;k<ticks;k++)ground(delta/ticks,day,rain,playerX,playerZ);
        ecologyClock+=delta;while(ecologyClock>=1){foodTick(1,day,rain);healthTick(1/DAY_SECONDS,rain);lifeTick(1/DAY_SECONDS);fishLifeTick(1/DAY_SECONDS);frogLifeTick(1/DAY_SECONDS,rain);
            forest.timer+=1;if(forest.timer>=30){float days=forest.timer/DAY_SECONDS;
                for(int i=0;i<Forest.CAPACITY;i++)if(forest.alive[i])decomposers.deposit(forest.x[i],forest.z[i],days*.018f*forest.height[i],false);
                forest.tick(days,seasonalWetness(calendarDays),catchment);
                decomposers.tick(days,temperature,lakeLevel(),catchment);forest.timer=0;}
            ecologyClock-=1;}
        for(int k=0;k<ticks;k++){wildlife(delta/ticks,day,rain,playerX,playerZ);heron(delta/ticks,day,rain,playerX,playerZ);}
    }
    private void chooseGoal(Pose p,float x,float z,float radius,float seconds){
        float angle=random(p)*6.283185f,rad=radius*(.25f+.75f*random(p));
        p.goalX=x+rad*cos(angle);p.goalZ=z+rad*sin(angle);p.decision=seconds*(.65f+.7f*random(p));p.decisions++;
    }
    private float move(Pose p,float dt,float speed,boolean dry,boolean wet){
        float dx=p.goalX-p.x,dz=p.goalZ-p.z,len=(float)Math.hypot(dx,dz);
        p.activity=0;if(len<.06f||speed<=0||dt<=0)return len;
        float d=Math.min(len,dt*speed*p.pace),nx=p.x+dx/len*d,nz=p.z+dz/len*d;
        if((dry&&!safe(nx,nz))||(wet&&Terrain.surface(nx,nz)>lakeLevel()-.38f&&Terrain.surface(nx,nz)>=Terrain.surface(p.x,p.z))){p.decision=0;return len;}
        p.x=nx;p.z=nz;float goal=heading(dx,dz),turn=goal-p.yaw;
        turn=(float)Math.atan2(sin(turn),cos(turn));p.yaw+=Math.max(-dt*5,Math.min(dt*5,turn));
        p.activity=clamp(speed/1.4f);p.phase+=d*8;return len;
    }
    private void chooseHide(Pose p){
        p.hideX=p.homeX;p.hideZ=p.homeZ;
        float best=-1;
        for(int k=0;k<12;k++){
            float a=k*.523599f,xx=p.homeX+1.15f*cos(a),zz=p.homeZ+1.15f*sin(a);
            if(!safe(xx,zz))continue;
            float h=Terrain.surface(xx,zz),score=0;
            for(int s=0;s<4;s++){float b=s*1.5708f;score+=Math.max(0,Terrain.surface(xx+.35f*cos(b),zz+.35f*sin(b))-h);}
            if(score>best){best=score;p.hideX=xx;p.hideZ=zz;}
        }
    }
    private void rememberThreat(Pose p,float x,float z){p.dangerX=x;p.dangerZ=z;p.dangerMemory=45+45*(1-p.boldness);}
    private void fleeToCover(Pose p){
        p.behavior=FLEE;p.goalX=p.hideX;p.goalZ=p.hideZ;p.decision=1.5f;
        if(Math.hypot(p.hideX-p.dangerX,p.hideZ-p.dangerZ)<Math.hypot(p.x-p.dangerX,p.z-p.dangerZ)){
            float dx=p.x-p.dangerX,dz=p.z-p.dangerZ,d=(float)Math.hypot(dx,dz);
            if(d>.01f){p.goalX=p.x+dx/d*1.2f;p.goalZ=p.z+dz/d*1.2f;}
        }
        p.decisions++;
    }
    private void wildlife(float dt,float day,float rain,float px,float pz){
        for(int i=GROUND;i<HERON_START;i++){
            Pose p=poses[i];p.dangerMemory=Math.max(0,p.dangerMemory-dt);p.alarm=Math.max(0,p.alarm-dt);p.callWait=Math.max(0,p.callWait-dt);p.decision-=dt;p.fear=Math.max(0,p.fear-dt);
            float distance=(float)Math.hypot(p.x-px,p.z-pz);
            if(i<GROUND+BIRDS){
                p.visible=day>.20f&&rain<.86f;
                if(!p.visible){p.activity=0;p.behavior=REST;continue;}
                if(p.decision<=0||p.behavior==REST){
                    int patch=closestPatch(p.x,p.z);float score=-1e6f;
                    for(int j=0;j<PATCHES;j++){float q=food.insects[j]-.022f*(float)Math.hypot(p.x-patchX[j],p.z-patchZ[j]);if(q>score){score=q;patch=j;}}
                    p.foodCell=patch;p.behavior=p.hunger>.30f?FEED:ROAM;
                    chooseGoal(p,p.behavior==FEED?patchX[patch]:p.homeX,p.behavior==FEED?patchZ[patch]:p.homeZ,p.behavior==FEED?1.5f:8,6+random(p)*8);
                }
                if(distance<3*(1.2f-p.boldness)&&p.y<Terrain.surface(p.x,p.z)+2){p.behavior=FLEE;chooseGoal(p,p.homeX,p.homeZ,6,5);}
                float len=move(p,dt,p.behavior==FEED?2.1f:3.0f,false,false);
                float target=Terrain.surface(p.x,p.z)+(p.behavior==FEED&&len<.8f?.42f:5.5f+2*p.boldness);
                p.y+=(target-p.y)*Math.min(1,dt*1.6f);if(p.behavior==FEED&&len<.8f&&Math.abs(p.y-target)<.2f)p.activity=0;
                p.phase+=dt*(p.activity>.1f?12:2);
            }else if(i<FISH_START){
                p.visible=day>.45f&&rain<.35f;if(!p.visible){p.activity=0;p.behavior=REST;continue;}
                if(p.decision<=0||p.behavior==REST){int best=p.foodCell;float score=-1e6f;for(int j=0;j<PATCHES;j++){float q=food.nectar[j]-.09f*(float)Math.hypot(p.x-patchX[j],p.z-patchZ[j]);if(q>score){score=q;best=j;}}p.foodCell=best;p.behavior=FEED;chooseGoal(p,patchX[best],patchZ[best],1.0f,4+random(p)*5);}
                float len=move(p,dt,.64f,false,false),target=Terrain.surface(p.x,p.z)+(len<.14f?.43f:.68f+.09f*sin(p.phase));
                p.y+=(target-p.y)*Math.min(1,dt*5);p.phase+=dt*(len<.14f?6:24);if(len<.14f){p.activity=0;p.visits++;}
            }else if(i<FROG_START){
                p.visible=p.alive;if(!p.alive)continue;
                if(p.decision<=0){
                    float ax=0,az=0;int n=0;
                    for(int j=FISH_START;j<FROG_START;j++){Pose q=poses[j];if(q==p||!q.alive)continue;float d=(float)Math.hypot(q.x-p.x,q.z-p.z);if(d<4&&d>.35f){ax+=q.x;az+=q.z;n++;}}
                    float cx=n>0?p.x+(ax/n-p.x)*p.sociability:p.x,cz=n>0?p.z+(az/n-p.z)*p.sociability:p.z;
                    chooseGoal(p,cx,cz,1.4f+random(p)*2,2+random(p)*5);
                    if(Terrain.surface(p.goalX,p.goalZ)>lakeLevel()-.45f){p.goalX=p.homeX;p.goalZ=p.homeZ;}
                    if(Terrain.surface(p.x,p.z)>lakeLevel()-.45f){p.goalX=10;p.goalZ=-13;}
                    p.behavior=p.hunger>.4f?FEED:ROAM;
                }
                Pose hunter=poses[HERON_START];float threat=(float)Math.hypot(p.x-hunter.x,p.z-hunter.z);
                if(hunter.visible&&hunter.behavior==HUNT&&threat<1.8f){float dx=p.x-hunter.x,dz=p.z-hunter.z,d=Math.max(.01f,threat);p.goalX=p.x+dx/d*2;p.goalZ=p.z+dz/d*2;p.behavior=FLEE;p.decision=2;}
                move(p,dt,p.behavior==FLEE?1.25f:p.behavior==FEED?.48f:.65f,false,true);
                float floor=Terrain.surface(p.x,p.z),level=lakeLevel();p.y=Math.min(level-.17f,Math.max(floor+.12f,level-.28f-.15f*p.boldness));
                p.visible=floor<p.y-.09f;p.phase+=dt*7;
            }else{
                int j=i-FROG_START;if(!p.alive){p.visible=false;continue;}p.visible=(rain>.2f||day<.6f)&&(temperature<32||rain>.25f);
                Pose hunter=poses[HERON_START];float threat=(float)Math.hypot(p.x-hunter.x,p.z-hunter.z);
                if(hunter.visible&&hunter.behavior==HUNT&&threat<1.6f){p.fear=3;p.alarm=3;rememberThreat(p,hunter.x,hunter.z);if(p.behavior!=FLEE||p.decision<=0)fleeToCover(p);}
                for(int k=FROG_START;k<HERON_START;k++){Pose q=poses[k];if(q!=p&&q.alive&&q.alarm>1&&p.fear<=0&&Math.hypot(q.x-p.x,q.z-p.z)<3){p.fear=2.2f;if(q.dangerMemory>0)rememberThreat(p,q.dangerX,q.dangerZ);else rememberThreat(p,q.x,q.z);p.decision=0;alarmResponses++;break;}}
                if(distance<1.2f*(1.35f-p.boldness)){p.fear=2.5f+random(p)*2;p.alarm=3;rememberThreat(p,px,pz);if(p.behavior!=FLEE||p.decision<=0)fleeToCover(p);}
                if(p.decision<=0&&p.visible){
                    float nearest=99;Pose rival=null;
                    for(int k=FROG_START;k<HERON_START;k++){Pose q=poses[k];if(q==p||!q.alive)continue;float d=(float)Math.hypot(q.x-p.x,q.z-p.z);if(d<nearest){nearest=d;rival=q;}}
                    if(p.fear>0){fleeToCover(p);}
                    else if(rival!=null&&nearest<.55f){p.behavior=ROAM;chooseGoal(p,p.homeX,p.homeZ,1.2f,2);}
                    else if(p.hunger>.30f&&food.insects[p.foodCell]>.08f){p.behavior=HUNT;chooseGoal(p,p.homeX,p.homeZ,.95f,3+random(p)*5);}
                    else if(p.female==false&&p.dangerMemory<15&&p.callWait<=0&&random(p)<p.boldness*.55f){p.behavior=CALL;p.goalX=p.x;p.goalZ=p.z;p.decision=2+random(p)*5;p.callWait=7+random(p)*12;p.decisions++;}
                    else{p.behavior=REST;p.goalX=p.x;p.goalZ=p.z;p.decision=2+random(p)*7;p.decisions++;}
                }
                if(!p.visible){p.activity=0;p.behavior=REST;continue;}
                if(p.dangerMemory>0&&p.behavior!=FLEE&&Math.hypot(p.goalX-p.dangerX,p.goalZ-p.dangerZ)<.65f){p.goalX=p.hideX;p.goalZ=p.hideZ;}
                if(Math.hypot(p.goalX-p.homeX,p.goalZ-p.homeZ)>3||!safe(p.goalX,p.goalZ)){p.goalX=p.homeX;p.goalZ=p.homeZ;}
                float len=move(p,dt,p.behavior==FLEE?.85f:p.behavior==HUNT||p.behavior==ROAM?.32f:0,true,false);
                if(p.activity>.1f)p.hop+=dt*(p.behavior==FLEE?15:9);else p.hop=0;
                p.y=Terrain.surface(p.x,p.z)+.035f+.12f*Math.max(0,sin(p.hop));
                if(len<.10f)p.activity=0;p.phase+=dt*(p.behavior==CALL?5:1.3f);
            }
        }
    }
    /** A single shoreline predator: selects real living prey, never teleports to it. */
    boolean capture(Pose hunter,int target){
        if(target<FISH_START||target>=HERON_START||hunter.behavior!=HUNT||hunter.mealWait>0)return false;
        Pose prey=poses[target];
        if(!prey.alive||!prey.visible||Math.hypot(hunter.x-prey.x,hunter.z-prey.z)>.85f||Math.abs(hunter.y-prey.y)>1.25f)return false;
        decomposers.deposit(prey.x,prey.z,.015f,true);
        prey.alive=prey.visible=false;prey.activity=0;prey.cooldown=target<FROG_START?14:30;
        if(target<FROG_START)fishDeaths++;else frogDeaths++;
        hunter.carry=3;hunter.mealWait=DAY_SECONDS;hunter.hunger=clamp(hunter.hunger-.65f);hunter.target=-1;hunter.behavior=REST;hunter.decision=8;captures++;
        return true;
    }
    private void heron(float dt,float day,float rain,float px,float pz){
        Pose p=poses[HERON_START];p.visible=true;p.carry=Math.max(0,p.carry-dt);p.mealWait=Math.max(0,p.mealWait-dt);p.decision-=dt;p.hunger=clamp(p.hunger+dt*.0007f);
        p.activity=0;
        if(day<.23f||rain>.85f||p.carry>0){p.behavior=REST;p.target=-1;return;}
        if(Math.hypot(p.x-px,p.z-pz)<2.5f){p.behavior=FLEE;p.target=-1;if(p.decision<=0)chooseGoal(p,p.homeX,p.homeZ,4,3);move(p,dt,1.6f,true,false);p.y=Terrain.surface(p.x,p.z)+.025f;return;}
        if(p.behavior==HUNT)p.huntTime+=dt;
        if(p.huntTime>18){p.target=-1;p.huntTime=0;p.behavior=REST;p.decision=6;}
        if(p.target>=0&&!poses[p.target].alive)p.target=-1;
        if(p.decision<=0&&p.target<0){
            int best=-1;float bestDist=7;
            if(p.hunger>.43f&&p.mealWait<=0)for(int i=FISH_START;i<HERON_START;i++){
                Pose q=poses[i];float d=(float)Math.hypot(p.x-q.x,p.z-q.z);
                if(q.alive&&q.visible&&d<bestDist&&Math.hypot(q.x-p.homeX,q.z-p.homeZ)<9){best=i;bestDist=d;}
            }
            if(best>=0){p.target=best;p.behavior=HUNT;p.huntTime=0;p.decision=2;p.decisions++;}
            else{p.behavior=ROAM;chooseGoal(p,p.homeX,p.homeZ,3,5+random(p)*8);}
        }
        if(p.target>=0){
            Pose q=poses[p.target];p.behavior=HUNT;
            if(capture(p,p.target))return;
            p.goalX=q.x;p.goalZ=q.z;
            // Wading only in shallows; a deep-water fish is not accessible.
            float dx=q.x-p.x,dz=q.z-p.z,d=(float)Math.hypot(dx,dz);
            if(d>.05f&&Terrain.surface(p.x+dx/d*.25f,p.z+dz/d*.25f)<lakeLevel()-.20f){p.target=-1;p.behavior=REST;p.decision=5;return;}
            move(p,dt,.45f,false,false);
        }else if(p.behavior==ROAM)move(p,dt,.45f,true,false);
        p.y=Terrain.surface(p.x,p.z)+.025f;
    }
    /** Small versioned snapshot. CRC rejects truncated or corrupted saves. */
    public byte[] snapshot() throws java.io.IOException {
        if(!Float.isFinite(lastTime))return null;
        java.io.ByteArrayOutputStream buffer=new java.io.ByteArrayOutputStream(8192);
        java.io.DataOutputStream out=new java.io.DataOutputStream(buffer);
        out.writeInt(SAVE_MAGIC);out.writeInt(SAVE_VERSION);out.writeInt(COUNT);
        out.writeFloat(ecologyClock);out.writeFloat(frogBreedingWait);out.writeInt(nextIdentity);out.writeFloat(calendarDays);out.writeFloat(waterReserve);out.writeFloat(temperature);out.writeFloat(heatStress);out.writeFloat(catchmentClock);out.writeFloat(catchment.turbidity);out.writeFloat(catchment.discharge);out.writeFloat(catchment.deposited);
        for(float[] a:new float[][]{catchment.soil,catchment.water,catchment.sediment,catchment.topsoil})for(float v:a)out.writeFloat(v);
        for(float[] a:new float[][]{decomposers.leaves,decomposers.carrion,decomposers.microbes,decomposers.fungi,decomposers.worms,decomposers.humus})for(float v:a)out.writeFloat(v);
        out.writeInt(forest.recruits);out.writeInt(forest.deaths);out.writeFloat(forest.timer);
        for(int i=0;i<Forest.CAPACITY;i++){out.writeBoolean(forest.alive[i]);for(float v:new float[]{forest.age[i],forest.health[i],forest.height[i],forest.seed[i],forest.fruit[i],forest.shade[i]})out.writeFloat(v);}
        for(int v:new int[]{births,deaths,fishBirths,fishDeaths,captures,alarmResponses,frogBirths,frogDeaths})out.writeInt(v);
        for(float[] array:new float[][]{forage,moisture,nutrients,litter,food.flowers,food.insects,food.pollination,food.nectar,food.seeds,spawnAge,spawnSurvival})for(float v:array)out.writeFloat(v);
        out.writeFloat(food.plankton);out.writeFloat(food.oxygen);
        for(Pose p:poses){
            out.writeBoolean(p.alive);out.writeBoolean(p.female);out.writeBoolean(p.visible);
            for(int v:new int[]{p.kind,p.behavior,p.rng,p.foodCell,p.visits,p.decisions,p.target,p.identity,p.parentIdentity,p.sireIdentity})out.writeInt(v);
            for(float v:new float[]{p.x,p.y,p.z,p.yaw,p.phase,p.activity,p.hunger,p.thirst,p.energy,p.age,p.health,p.gestation,p.cooldown,p.boldness,p.sociability,p.pace,p.decision,p.goalX,p.goalZ,p.homeX,p.homeZ,p.fear,p.hop,p.alarm,p.carry,p.mealWait,p.callWait,p.huntTime,p.dangerX,p.dangerZ,p.dangerMemory,p.hideX,p.hideZ,p.rank,p.nestX,p.nestZ,p.sizeGene,p.pigment,p.resistance,p.condition,p.infection,p.immunity,p.sireSize,p.sirePigment,p.sireResistance,p.sireBoldness,p.sireSociability,p.sirePace})out.writeFloat(v);
        }
        out.flush();byte[] payload=buffer.toByteArray();java.util.zip.CRC32 crc=new java.util.zip.CRC32();crc.update(payload);
        out.writeInt((int)crc.getValue());out.flush();return buffer.toByteArray();
    }
    private static float finite(java.io.DataInputStream in)throws java.io.IOException{
        float v=in.readFloat();if(!Float.isFinite(v)||Math.abs(v)>1e9f)throw new java.io.IOException("Invalid ecology value");return v;
    }
    private static float fraction(java.io.DataInputStream in)throws java.io.IOException{
        float v=finite(in);if(v<0||v>1)throw new java.io.IOException("Invalid resource");return v;
    }
    public boolean restore(byte[] bytes,float seconds){
        if(bytes==null||bytes.length<16||bytes.length>32768||!Float.isFinite(seconds))return false;
        java.util.zip.CRC32 crc=new java.util.zip.CRC32();crc.update(bytes,0,bytes.length-4);
        if((int)crc.getValue()!=ByteBuffer.wrap(bytes,bytes.length-4,4).getInt())return false;
        try(java.io.DataInputStream in=new java.io.DataInputStream(new java.io.ByteArrayInputStream(bytes,0,bytes.length-4))){
            if(in.readInt()!=SAVE_MAGIC)return false;int version=in.readInt();if((version<1||version>SAVE_VERSION)||in.readInt()!=COUNT)return false;
            resetGround();
            ecologyClock=fraction(in);frogBreedingWait=finite(in);if(version>=3){nextIdentity=in.readInt();if(nextIdentity<1)throw new java.io.IOException("Invalid identity counter");}if(version>=5){calendarDays=finite(in);waterReserve=fraction(in);temperature=finite(in);heatStress=fraction(in);if(calendarDays<0||waterReserve<.22f||temperature<0||temperature>50)throw new java.io.IOException("Invalid seasonal climate");}
            if(version>=6){catchmentClock=fraction(in);catchment.turbidity=fraction(in);catchment.discharge=fraction(in);catchment.deposited=fraction(in);
                for(float[] a:new float[][]{catchment.soil,catchment.water,catchment.sediment,catchment.topsoil})for(int j=0;j<a.length;j++){a[j]=finite(in);if(a[j]<0||a[j]>(a==catchment.water?2:1))throw new java.io.IOException("Invalid catchment");}}
            if(version>=8)for(float[] a:new float[][]{decomposers.leaves,decomposers.carrion,decomposers.microbes,decomposers.fungi,decomposers.worms,decomposers.humus})for(int j=0;j<a.length;j++)a[j]=fraction(in);
            if(version>=7){forest.recruits=in.readInt();forest.deaths=in.readInt();forest.timer=finite(in);if(forest.timer<0||forest.timer>=30)throw new java.io.IOException("Invalid forest timer");for(int i=0;i<Forest.CAPACITY;i++){forest.alive[i]=in.readBoolean();forest.age[i]=finite(in);forest.health[i]=fraction(in);forest.height[i]=finite(in);forest.seed[i]=fraction(in);forest.fruit[i]=fraction(in);forest.shade[i]=fraction(in);if(forest.age[i]<0||forest.height[i]<0||forest.height[i]>2.8f)throw new java.io.IOException("Invalid tree");}}
            births=in.readInt();deaths=in.readInt();fishBirths=in.readInt();fishDeaths=in.readInt();captures=in.readInt();alarmResponses=in.readInt();frogBirths=in.readInt();frogDeaths=in.readInt();
            for(float[] array:new float[][]{forage,moisture,nutrients,litter,food.flowers,food.insects,food.pollination,food.nectar,food.seeds})for(int i=0;i<array.length;i++)array[i]=fraction(in);
            for(int i=0;i<FROGS;i++)spawnAge[i]=finite(in);
            for(int i=0;i<FROGS;i++)spawnSurvival[i]=fraction(in);
            food.plankton=fraction(in);food.oxygen=fraction(in);
            for(Pose p:poses){
                p.alive=in.readBoolean();p.female=in.readBoolean();p.visible=in.readBoolean();
                p.kind=in.readInt();p.behavior=in.readInt();p.rng=in.readInt();p.foodCell=in.readInt();p.visits=in.readInt();p.decisions=in.readInt();p.target=in.readInt();if(version>=3){p.identity=in.readInt();p.parentIdentity=in.readInt();if(p.identity<1||p.parentIdentity<0)throw new java.io.IOException("Invalid family identity");}if(version>=4){p.sireIdentity=in.readInt();if(p.sireIdentity<0)throw new java.io.IOException("Invalid sire identity");}
                if(p.kind<0||p.kind>6||p.behavior<0||p.behavior>NEST||p.foodCell<0||p.foodCell>=food.insects.length||p.target< -1||p.target>=COUNT||p.rng==0)throw new java.io.IOException("Invalid animal");
                p.x=finite(in);p.y=finite(in);p.z=finite(in);p.yaw=finite(in);p.phase=finite(in);p.activity=fraction(in);
                p.hunger=fraction(in);p.thirst=fraction(in);p.energy=fraction(in);p.age=finite(in);p.health=fraction(in);p.gestation=finite(in);p.cooldown=finite(in);
                p.boldness=fraction(in);p.sociability=fraction(in);p.pace=finite(in);p.decision=finite(in);p.goalX=finite(in);p.goalZ=finite(in);p.homeX=finite(in);p.homeZ=finite(in);p.fear=finite(in);p.hop=finite(in);p.alarm=finite(in);p.carry=finite(in);p.mealWait=finite(in);p.callWait=finite(in);p.huntTime=finite(in);
                if(version>=2){p.dangerX=finite(in);p.dangerZ=finite(in);p.dangerMemory=finite(in);p.hideX=finite(in);p.hideZ=finite(in);}else if(p.kind==5)chooseHide(p);
                if(version>=3){p.rank=fraction(in);p.nestX=finite(in);p.nestZ=finite(in);}
                if(version>=4){p.sizeGene=finite(in);p.pigment=fraction(in);p.resistance=fraction(in);p.condition=fraction(in);p.infection=fraction(in);p.immunity=fraction(in);p.sireSize=finite(in);p.sirePigment=fraction(in);p.sireResistance=fraction(in);p.sireBoldness=fraction(in);p.sireSociability=fraction(in);p.sirePace=finite(in);if(p.sizeGene<.85f||p.sizeGene>1.15f)throw new java.io.IOException("Invalid size gene");}
                if(Math.abs(p.x)>140||Math.abs(p.z)>140||p.age<0||p.pace<.1f||p.pace>2)throw new java.io.IOException("Invalid pose");
            }
            if(in.read()!=-1)throw new java.io.IOException("Trailing ecology data");
            lastTime=seconds;return true;
        }catch(java.io.IOException|RuntimeException invalid){resetGround();lastTime=seconds;return false;}
    }
    /** Nearest living domestic animal per species, with position for spatial audio. */
    public boolean nearestDomestic(int kind,float x,float z,float[] out){
        float best=900;Pose chosen=null;
        for(int i=0;i<GROUND;i++){Pose p=poses[i];if(!p.alive||!p.visible||p.kind!=kind||p.behavior==REST)continue;float dx=p.x-x,dz=p.z-z,d=dx*dx+dz*dz;if(d<best){best=d;chosen=p;}}
        if(chosen==null)return false;out[0]=chosen.x;out[1]=chosen.y;out[2]=chosen.z;return true;
    }
    /** Up to four independently timed callers, each with a stable individual voice. */
    public int frogCalls(float x,float z,float[] out){
        int n=0;
        for(int j=0;j<FROGS;j++){
            Pose p=poses[FROG_START+j];int k=j*5;
            float dx=p.x-x,dz=p.z-z;
            boolean calling=p.alive&&p.visible&&p.behavior==CALL&&p.fear<=0&&dx*dx+dz*dz<625;
            out[k]=p.x;out[k+1]=p.z;out[k+2]=calling?1:0;out[k+3]=360+260*p.boldness;out[k+4]=p.phase;
            if(calling)n++;
        }
        return n;
    }
    /** Closest visible bird from the same poses used by the renderer. */
    public boolean nearestBird(float x,float z,float[] out){
        float best=Float.POSITIVE_INFINITY;Pose nearest=null;
        for(int i=GROUND;i<GROUND+BIRDS;i++){
            Pose p=poses[i];if(!p.visible||p.kind!=1)continue;
            float dx=p.x-x,dz=p.z-z,d=dx*dx+dz*dz;
            if(d<best){best=d;nearest=p;}
        }
        if(nearest==null)return false;
        out[0]=nearest.x;out[1]=nearest.y;out[2]=nearest.z;return true;
    }
    public static int animalCount(){return COUNT;}
    /** Position, yaw, juvenile scale, activity and behavior for licensed-model rendering. */
    public boolean modelPose(int i,int kind,float x,float z,float radius,float[] out){
        if(i<0||i>=COUNT)return false;Pose p=poses[i];float dx=p.x-x,dz=p.z-z;
        if(p.kind!=kind||!p.visible||!p.alive||dx*dx+dz*dz>radius*radius)return false;
        out[0]=p.x;out[1]=p.y;out[2]=p.z;out[3]=p.yaw;out[4]=p.kind==0?(.55f+.45f*clamp(p.age/540f))*p.sizeGene:p.kind==1?1:p.kind==3?.42f+.58f*clamp(p.age/180f):.45f+.55f*clamp(p.age/180f);out[5]=p.activity;out[6]=p.behavior;return true;
    }
    public FloatBuffer geometry(float x,float z){return geometry(x,z,null);}
    public FloatBuffer geometry(float x,float z,boolean[] replaced){
        mesh.clear();
        for(int i=0;i<COUNT;i++){
            Pose p=poses[i];float dx=p.x-x,dz=p.z-z,dist=dx*dx+dz*dz;
            float radius=p.kind==1?95:p.kind==0?65:p.kind==2||p.kind==5?18:32;
            if(!p.visible||dist>radius*radius||(replaced!=null&&replaced[i]))continue;
            ox=p.x;oy=p.y;oz=p.z;cs=cos(p.yaw);sn=sin(p.yaw);
            modelScale=i<GROUND?.55f+.45f*clamp(p.age/(cattle(i)?540f:180f)):p.kind==3?.42f+.58f*clamp(p.age/180f):p.kind==5?.45f+.55f*clamp(p.age/180f):1;
            if(i<GROUND)modelScale*=p.sizeGene;
            switch(p.kind){case 0:cow(p,i);break;case 1:bird(p);break;case 2:butterfly(p,i);break;case 3:fish(p);break;case 4:hen(p,i);break;case 5:frog(p);break;case 6:heronMesh(p);break;}
        }
        // Represent the actual local resource patches with inexpensive grass blades and flowers.
        // The static forest is unchanged; only these edible patches follow the food web.
        modelScale=1;cs=1;sn=0;
        for(int j=0;j<PATCHES;j++){
            float dx=patchX[j]-x,dz=patchZ[j]-z;if(dx*dx+dz*dz>24*24)continue;
            int stems=Math.round(forage[j]*14),blooms=Math.round(food.flowers[j]*7);
            for(int k=0;k<stems+blooms;k++){
                if(mesh.size()+18>MAX_VERTICES)break;
                float angle=k*2.399963f+j*.5f,rad=.25f+.11f*k;
                ox=patchX[j]+rad*cos(angle);oz=patchZ[j]+rad*sin(angle);oy=Terrain.surface(ox,oz)+.008f;
                if(!safe(ox,oz))continue;
                float h=k<stems?.08f+.12f*forage[j]:.18f+.14f*food.flowers[j];
                tri(-.018f,0,0,.018f,0,0,.03f,h,.015f,.15f,.25f+.22f*moisture[j],.10f);
                tri(0,0,-.018f,0,0,.018f,-.016f,h,.03f,.16f,.33f,.11f);
                if(k>=stems){tri(-.055f,h,0,.055f,h,0,0,h,.055f,.88f,.74f,.30f);tri(-.055f,h,0,0,h,-.055f,.055f,h,0,.89f,.78f,.34f);}
            }
        }
        // Visible eggs / tadpoles use at most four small groups of six low-cost markers.
        for(int j=0;j<FROGS;j++){
            if(spawnSurvival[j]<=0||Math.hypot(frogX[j]-x,frogZ[j]-z)>16)continue;
            for(int k=0;k<6;k++){
                float a=k*1.0472f,wx=frogX[j]+.35f*cos(a),wz=frogZ[j]+.35f*sin(a);
                // Use the nearest shallow water in the direction of the lake centre.
                float dx=10-wx,dz=-13-wz,d=(float)Math.hypot(dx,dz);
                for(int q=0;q<12&&Terrain.surface(wx,wz)>lakeLevel()-.12f;q++){wx+=dx/d*.25f;wz+=dz/d*.25f;}
                if(Terrain.surface(wx,wz)>lakeLevel()-.12f||mesh.size()+90>MAX_VERTICES)continue;
                ox=wx;oz=wz;oy=lakeLevel()-.065f;modelScale=1;
                ell(0,0,0,.025f,.014f,.027f,5,2,.17f,.19f,.12f);
                if(spawnAge[j]>5)tri(-.012f,0,-.012f,.012f,0,-.012f,.018f*sin(spawnAge[j]+k),0,-.09f,.20f,.25f,.13f);
            }
        }
        // A small number of terrain-conforming visible runoff strips, shared fauna batch.
        // Width and soil staining follow retained storage and transported sediment.
        int strips=0;modelScale=1;cs=1;sn=0;
        for(int i=0;i<Catchment.N&&strips<24;i++){
            int j=catchment.downstream[i];
            if(j<0||catchment.water[i]<.12f||catchment.height[i]<lakeLevel()||Math.hypot(Catchment.x(i)-x,Catchment.z(i)-z)>18)continue;
            float sx=Catchment.x(i),sz=Catchment.z(i),dx=Catchment.x(j)-sx,dz=Catchment.z(j)-sz,d=(float)Math.hypot(dx,dz);
            float w=.06f+.16f*clamp(catchment.water[i]);float nx=-dz/d*w,nz=dx/d*w;
            float brown=clamp(catchment.sediment[i]*8);
            for(int k=0;k<4;k++){
                if(mesh.size()+6>MAX_VERTICES)break;
                float ax=sx+dx*k/4,az=sz+dz*k/4,bx=sx+dx*(k+1)/4,bz=sz+dz*(k+1)/4;
                if(!Cabin.walkable(ax,az)||!Cabin.walkable(bx,bz)||Terrain.surface(ax,az)<lakeLevel()||Terrain.surface(bx,bz)<lakeLevel())continue;
                ox=oz=oy=0;
                float h1=Terrain.surface(ax+nx,az+nz)+.014f,h2=Terrain.surface(ax-nx,az-nz)+.014f,h3=Terrain.surface(bx+nx,bz+nz)+.014f,h4=Terrain.surface(bx-nx,bz-nz)+.014f;
                float rr=.22f+.16f*brown,gg=.28f+.03f*brown,bb=.27f-.12f*brown;
                tri(ax+nx,h1,az+nz,bx+nx,h3,bz+nz,ax-nx,h2,az-nz,rr,gg,bb);
                tri(ax-nx,h2,az-nz,bx+nx,h3,bz+nz,bx-nx,h4,bz-nz,rr,gg,bb);
            }
            strips++;
        }
        // Low-cost saplings share the existing dynamic batch; distance and vertex budgets are fixed.
        for(int i=0;i<Forest.CAPACITY;i++){
            if(!forest.alive[i]||Math.hypot(forest.x[i]-x,forest.z[i]-z)>36||mesh.size()+300>MAX_VERTICES)continue;
            ox=forest.x[i];oz=forest.z[i];oy=Terrain.surface(ox,oz);cs=1;sn=0;modelScale=1;
            float h=forest.height[i],radius=.02f+.025f*h,g=.22f+.22f*forest.health[i];
            limb(0,0,0,h*.82f,0,radius,radius*.45f,.29f,.20f,.12f);
            ell(0,h*.78f,0,h*.27f,h*.30f,h*.26f,6,3,.16f,g,.11f);
            if(h>.7f){ell(h*.16f,h*.65f,0,h*.19f,h*.17f,h*.18f,5,2,.17f,g*.90f,.10f);ell(-h*.16f,h*.70f,0,h*.18f,h*.18f,h*.19f,5,2,.15f,g,.10f);}
            if(forest.fruit[i]>.15f)for(int k=0;k<3;k++){float a=k*2.094f;ell(h*.18f*cos(a),h*.62f,h*.18f*sin(a),.035f,.035f,.035f,4,2,.73f,.37f,.09f);}
        }
        // Nearby decomposer signs use the shared batch, not separate entities.
        int visibleDetritus=0;modelScale=1;cs=1;sn=0;
        for(int i=0;i<Catchment.N&&visibleDetritus<12;i++){
            float xx=Catchment.x(i),zz=Catchment.z(i);
            if(Math.hypot(xx-x,zz-z)>14||!safe(xx,zz)||mesh.size()+240>MAX_VERTICES)continue;
            float leaf=decomposers.leaves[i],rot=decomposers.carrion[i],fungus=decomposers.fungi[i];
            if(leaf<.03f&&rot<.02f&&fungus<.18f)continue;
            ox=xx;oz=zz;oy=Terrain.surface(xx,zz)+.012f;
            int count=Math.min(8,Math.round(leaf*12));
            for(int k=0;k<count;k++){
                float a=k*2.399963f,px=.30f*cos(a),pz=.30f*sin(a),h=Terrain.surface(xx+px,zz+pz)-oy+.014f;
                tri(px-.045f,h,pz,px+.06f,h+.012f,pz+.02f,px,h,pz+.065f,.32f,.18f,.075f);
            }
            if(rot>.02f)ell(0,.045f,0,.14f+.18f*rot,.045f+.04f*rot,.09f+.14f*rot,6,2,.24f,.19f,.13f);
            if(fungus>.18f){
                for(int k=0;k<2;k++){
                    float px=k*.13f,h=.07f+.04f*fungus;
                    limb(px,0,0,h,0,.012f,.010f,.61f,.53f,.39f);
                    ell(px,h,0,.045f,.023f,.045f,6,2,.57f,.31f,.17f);
                }
            }
            visibleDetritus++;
        }
        if(mesh.size()>MAX_VERTICES)throw new IllegalStateException("fauna vertex budget");
        mesh.copyTo(data);return data;
    }
    private void v(float x,float y,float z,float r,float g,float b){mesh.vertex(ox+modelScale*(x*cs+z*sn),oy+y*modelScale,oz+modelScale*(-x*sn+z*cs),r,g,b);}
    private void tri(float ax,float ay,float az,float bx,float by,float bz,float cx,float cy,float cz,float r,float g,float b){
        float nx=(by-ay)*(cz-az)-(bz-az)*(cy-ay),ny=(bz-az)*(cx-ax)-(bx-ax)*(cz-az),nz=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);
        float len=(float)Math.sqrt(nx*nx+ny*ny+nz*nz);float k=len>1e-6f?.84f+.16f*Math.abs((nx*.4f+ny*.8f-nz*.44f)/len):1;
        v(ax,ay,az,r*k,g*k,b*k);v(bx,by,bz,r*k,g*k,b*k);v(cx,cy,cz,r*k,g*k,b*k);
    }
    private void ell(float x,float y,float z,float rx,float ry,float rz,int n,int rings,float r,float g,float b){
        for(int j=0;j<rings;j++){
            float a=(float)(Math.PI*j/rings-Math.PI/2),d=(float)(Math.PI*(j+1)/rings-Math.PI/2);
            float ca=cos(a),cd=cos(d),ya=y+ry*sin(a),yd=y+ry*sin(d);
            for(int i=0;i<n;i++){
                float u=(float)(i*2*Math.PI/n),w=(float)((i+1)*2*Math.PI/n);
                float ax=x+rx*ca*cos(u),az=z+rz*ca*sin(u),bx=x+rx*ca*cos(w),bz=z+rz*ca*sin(w),cx=x+rx*cd*cos(w),cz=z+rz*cd*sin(w),dx=x+rx*cd*cos(u),dz=z+rz*cd*sin(u);
                if(j>0)tri(ax,ya,az,bx,ya,bz,cx,yd,cz,r,g,b);
                if(j<rings-1)tri(ax,ya,az,cx,yd,cz,dx,yd,dz,r,g,b);
            }
        }
    }
    // Thin tapered limb in the local Y/Z plane, six sides.
    private void limb(float x,float y,float z,float Y,float Z,float radius,float tip,float r,float g,float b){
        float dy=Y-y,dz=Z-z,len=(float)Math.sqrt(dy*dy+dz*dz);if(len<.001f)return;
        for(int i=0;i<6;i++){
            float a=i*1.04719755f,w=(i+1)*1.04719755f;
            float ax=cos(a),ay=sin(a)*dz/len,az=-sin(a)*dy/len,bx=cos(w),by=sin(w)*dz/len,bz=-sin(w)*dy/len;
            tri(x+ax*radius,y+ay*radius,z+az*radius,x+bx*radius,y+by*radius,z+bz*radius,x+bx*tip,Y+by*tip,Z+bz*tip,r,g,b);
            tri(x+ax*radius,y+ay*radius,z+az*radius,x+bx*tip,Y+by*tip,Z+bz*tip,x+ax*tip,Y+ay*tip,Z+az*tip,r,g,b);
        }
    }
    private void cow(Pose p,int index){
        float r=.40f+.34f*p.pigment,g=.24f+.40f*p.pigment,b=.13f+.36f*p.pigment;
        float bob=.018f*sin(p.phase*2)*p.activity;
        ell(0,1.05f+bob,0,.40f,.43f,.87f,12,6,r,g,b);
        ell(0,1.12f+bob,-.54f,.36f,.38f,.40f,8,4,r*.85f,g*.85f,b*.85f);
        boolean feed=p.activity<.01f&&(p.behavior==GRAZE||p.behavior==DRINK);
        float hy=feed?.30f:1.30f,hz=feed?1.19f:.96f;
        limb(0,1.12f,.50f,hy,hz,.23f,.16f,r,g,b);
        ell(0,hy,hz,.20f,.23f,.32f,10,5,r,g,b);
        ell(0,hy-.09f,hz+.22f,.19f,.12f,.15f,8,4,.37f,.28f,.24f);
        if(p.female&&p.age>=540)ell(0,.66f,-.44f,.16f,.12f,.21f,8,4,.70f,.49f,.43f);
        for(int side=-1;side<=1;side+=2){
            ell(side*.18f,hy+.04f,hz+.08f,.025f,.024f,.025f,6,3,.06f,.04f,.03f);
            ell(side*.25f,hy+.13f,hz-.10f,.13f,.055f,.12f,6,3,r*.8f,g*.8f,b*.8f);
            for(int leg=0;leg<2;leg++){
                float zz=leg==0?.57f:-.60f,xx=side*.27f;
                float cycle=p.phase+side*1.57f+leg*3.14159f;
                float foot=zz+.17f*sin(cycle)*p.activity;
                float lift=Math.max(0,cos(cycle))*.09f*p.activity;
                float gx=ox+modelScale*(xx*cs+foot*sn),gz=oz+modelScale*(-xx*sn+foot*cs);
                float footY=(Terrain.surface(gx,gz)-oy)/modelScale+.06f+lift;
                limb(xx,.86f+bob,zz,.39f,(zz+foot)*.5f,.105f,.065f,r,g,b);
                limb(xx,.39f,(zz+foot)*.5f,footY,foot,.065f,.045f,r*.75f,g*.75f,b*.75f);
                ell(xx,footY,foot,.065f,.055f,.09f,6,3,.13f,.10f,.085f);
            }
        }
        limb(0,1.29f,-.81f,.48f,-.99f,.043f,.023f,r,g,b);
        ell(0,.47f,-1.0f,.062f,.11f,.053f,6,3,.20f,.13f,.085f);
    }
    private void hen(Pose p,int index){
        float r=.43f+.36f*p.pigment,g=.24f+.39f*p.pigment,b=.11f+.31f*p.pigment;
        ell(0,.29f,0,.15f,.18f,.25f,8,4,r,g,b);
        boolean peck=p.behavior==GRAZE&&p.activity<.01f;
        float h=peck?.12f:.49f,z=peck?.26f:.18f;
        ell(0,h,z,.085f,.10f,.095f,6,3,r,g,b);
        tri(-.04f,h,z+.07f,.04f,h,z+.07f,0,h-.025f,z+.16f,.83f,.59f,.18f);
        tri(-.025f,h+.08f,z-.04f,.025f,h+.08f,z+.04f,0,h+.15f,z,.78f,.16f,.10f);
        for(int side=-1;side<=1;side+=2){
            float foot=.065f*sin(p.phase+side*1.57f)*p.activity;
            limb(side*.07f,.20f,0,.035f,foot,.017f,.011f,.68f,.49f,.22f);
            tri(side*.065f,.03f,foot-.04f,side*.11f,.03f,foot+.07f,side*.03f,.03f,foot+.07f,.68f,.49f,.22f);
            tri(side*.1f,.32f,-.10f,side*.08f,.50f,-.34f,0,.35f,-.26f,r*.74f,g*.74f,b*.74f);
        }
    }
    private void frog(Pose p){
        ell(0,.065f,0,.09f,.065f,.13f,8,4,.27f,.37f,.15f);
        if(p.behavior==CALL)ell(0,.068f,.09f,.065f,.032f+.018f*Math.max(0,sin(p.phase)),.055f,6,3,.47f,.53f,.26f);
        for(int s=-1;s<=1;s+=2){ell(s*.052f,.11f,.07f,.032f,.03f,.035f,6,3,.35f,.43f,.17f);ell(s*.052f,.125f,.089f,.015f,.014f,.012f,6,3,.08f,.09f,.05f);tri(s*.06f,.025f,-.04f,s*.16f,.025f,-.13f,s*.12f,.03f,.07f,.26f,.35f,.14f);}
    }
    private void heronMesh(Pose p){
        float r=.59f,g=.62f,b=.61f;
        ell(0,.64f,0,.15f,.19f,.31f,10,5,r,g,b);
        float head=p.behavior==HUNT?.69f:1.10f,front=p.behavior==HUNT?.47f:.23f;
        limb(0,.70f,.15f,head,front,.062f,.036f,.72f,.75f,.72f);
        ell(0,head,front,.065f,.072f,.11f,8,4,.78f,.80f,.77f);
        tri(-.035f,head,front+.08f,.035f,head,front+.08f,0,head-.025f,front+.32f,.72f,.56f,.20f);
        for(int s=-1;s<=1;s+=2){float f=.12f*sin(p.phase+s*1.57f)*p.activity;limb(s*.07f,.52f,0,.04f,f,.022f,.013f,.36f,.32f,.20f);ell(s*.052f,head+.023f,front+.045f,.013f,.015f,.012f,6,3,.05f,.05f,.04f);}
        if(p.carry>0)ell(0,head-.055f,front+.24f,.13f,.035f,.035f,8,4,.46f,.53f,.42f);
    }
    private void bird(Pose p){
        ell(0,0,0,.095f,.085f,.25f,8,4,.28f,.31f,.30f);ell(0,.04f,.23f,.08f,.077f,.10f,6,3,.33f,.35f,.32f);
        tri(-.035f,.02f,.30f,.035f,.02f,.30f,0,.02f,.40f,.68f,.51f,.22f);
        tri(-.08f,0,-.16f,.08f,0,-.16f,0,0,-.42f,.21f,.24f,.23f);
        float flap=sin(p.phase)*.35f;
        for(int s=-1;s<=1;s+=2){
            tri(s*.06f,.02f,.11f,s*.38f,flap*.65f,.02f,s*.35f,flap*.65f,-.20f,.42f,.44f,.40f);
            tri(s*.06f,.02f,.11f,s*.35f,flap*.65f,-.20f,s*.06f,0,-.16f,.31f,.34f,.33f);
            tri(s*.38f,flap*.65f,.02f,s*.68f,flap,-.19f,s*.35f,flap*.65f,-.20f,.23f,.27f,.26f);
        }
    }
    private void butterfly(Pose p,int i){
        float flap=.35f+.65f*Math.abs(sin(p.phase));float y=.09f*flap,w=.13f*(1-.65f*flap);
        float r=i%3==0?.97f:i%3==1?.80f:.32f,g=i%3==0?.53f:i%3==1?.83f:.64f,b=i%3==0?.12f:i%3==1?.22f:.96f;
        ell(0,0,0,.012f,.012f,.045f,6,3,.13f,.10f,.08f);
        for(int s=-1;s<=1;s+=2){
            tri(0,0,.045f,s*w,y,.09f,s*w*.86f,y,-.015f,r,g,b);
            tri(0,0,.045f,s*w*.86f,y,-.015f,0,0,-.055f,r,g,b);
            tri(0,0,-.005f,s*w*.86f,y,-.015f,s*w*.52f,y*.7f,-.10f,r*.83f,g*.83f,b*.83f);
            tri(0,0,-.005f,s*w*.52f,y*.7f,-.10f,0,0,-.055f,r*.83f,g*.83f,b*.83f);
        }
    }
    private void fish(Pose p){
        ell(0,0,0,.066f,.085f,.23f,8,4,.65f,.69f,.54f);
        float swing=.095f*sin(p.phase);tri(0,0,-.16f,swing,.115f,-.33f,swing,-.105f,-.33f,.50f,.54f,.43f);
        tri(0,.04f,.08f,0,.145f,-.045f,0,.065f,-.13f,.46f,.52f,.41f);
        for(int s=-1;s<=1;s+=2){tri(s*.04f,0,.06f,s*.13f,-.03f,-.04f,s*.04f,-.03f,-.07f,.52f,.56f,.44f);ell(s*.044f,.025f,.157f,.012f,.015f,.017f,6,3,.08f,.10f,.08f);}
    }
}
