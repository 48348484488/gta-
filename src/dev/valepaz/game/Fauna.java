package dev.valepaz.game;

import java.nio.*;
/** Bounded rural ecosystem with resource-dependent ground animals. World units are metres. */
public final class Fauna {
    static final int COWS=2,HENS=4,COW_SLOTS=3,HEN_SLOTS=6,GROUND=COW_SLOTS+HEN_SLOTS,BIRDS=7,BUTTERFLIES=12,FISH=8,FROGS=4,COUNT=GROUND+BIRDS+BUTTERFLIES+FISH+FROGS;
    static final int GRAZE=0,DRINK=1,REST=2,ROAM=3,FLEE=4;
    private static final int PATCHES=6;
    private final float[] forage=new float[PATCHES],patchX=new float[PATCHES],patchZ=new float[PATCHES],moisture=new float[PATCHES],nutrients=new float[PATCHES],litter=new float[PATCHES];
    // One simulated day follows the game's 24-hour climate cycle (720 seconds).
    static final float DAY_SECONDS=720f;
    private float ecologyClock;
    final FoodWeb food=new FoodWeb();
    int fishBirths,fishDeaths;
    private static final int FISH_START=GROUND+BIRDS+BUTTERFLIES;
    int births,deaths;
    private float lastTime=Float.NaN;
    private final float[] frogX=new float[FROGS],frogZ=new float[FROGS];
    public static final int MAX_VERTICES=24000;
    /** Normalized resource pools, not individual simulated insect agents. */
    static final class FoodWeb {
        final float[] flowers=new float[PATCHES],insects=new float[PATCHES+FROGS],pollination=new float[PATCHES];
        float plankton,oxygen;
        void reset(){java.util.Arrays.fill(flowers,.72f);java.util.Arrays.fill(insects,.66f);java.util.Arrays.fill(pollination,.25f);plankton=.70f;oxygen=.85f;}
        float eat(int cell,float demand){float amount=Math.min(insects[cell],Math.max(0,demand));insects[cell]-=amount;return amount;}
        float fishEat(float demand){float amount=Math.min(plankton,Math.max(0,demand));plankton-=amount;return amount;}
        void step(float dt,float day,float rain,float[] moisture,float[] nutrients,float[] forage){
            for(int j=0;j<PATCHES;j++){
                pollination[j]=clamp(pollination[j]-dt*.0012f);
                float growth=dt*.004f*day*(.2f+.8f*moisture[j])*(.3f+.7f*nutrients[j])*(.4f+.6f*pollination[j]);
                flowers[j]=clamp(flowers[j]+growth*(1-flowers[j])-dt*.001f*(1-moisture[j]));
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
        void visitFlower(int patch,float dt){float nectar=Math.min(flowers[patch],dt*.0018f);flowers[patch]-=nectar;pollination[patch]=clamp(pollination[patch]+nectar*5);}
    }
    static final class Pose {
        float x,y,z,yaw,phase,activity,hunger,thirst,energy;
        int behavior;
        boolean alive,female;
        float age,health,gestation,cooldown;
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
    private void initAnimal(Pose p,int i,float x,float z,boolean adult){
        boolean cow=cattle(i);p.kind=cow?0:4;p.x=x;p.z=z;p.y=Terrain.surface(x,z)+.025f;
        p.alive=p.visible=true;p.female=cow?i!=0:i!=COW_SLOTS;
        p.age=adult?(cow?730f:200f):0;p.health=1;p.gestation=0;p.cooldown=0;
        p.hunger=.30f;p.thirst=.24f;p.energy=.9f;p.yaw=0;p.phase=0;p.activity=0;p.behavior=GRAZE;
    }
    private void resetGround(){
        java.util.Arrays.fill(forage,1);java.util.Arrays.fill(moisture,.55f);java.util.Arrays.fill(nutrients,.70f);java.util.Arrays.fill(litter,0);
        ecologyClock=0;births=deaths=fishBirths=fishDeaths=0;food.reset();
        for(int i=FISH_START;i<FISH_START+FISH;i++){Pose p=poses[i];p.alive=true;p.age=365;p.health=1;p.hunger=.20f;p.cooldown=0;p.female=(i-FISH_START)%2==0;}
        for(int i=GROUND;i<FISH_START;i++){poses[i].hunger=.25f;poses[i].health=1;}
        for(int i=FISH_START+FISH;i<COUNT;i++){poses[i].hunger=.25f;poses[i].health=1;}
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
            float stress=Math.max(0,p.hunger-.85f)+Math.max(0,p.thirst-.85f);
            p.health=clamp(p.health+days*(stress>0?-stress*.07f:.012f));
            if(p.health<=0||p.age>(cow?6570f:2555f)){
                p.alive=p.visible=false;p.activity=0;deaths++;litter[closestPatch(p.x,p.z)]=clamp(litter[closestPatch(p.x,p.z)]+.65f);continue;
            }
            if(!p.female||p.age<(cow?540f:180f))continue;
            int start=cow?0:COW_SLOTS,end=cow?COW_SLOTS:GROUND,slot=-1;boolean mate=false;
            for(int j=start;j<end;j++){Pose q=poses[j];if(!q.alive){if(slot<0)slot=j;}else if(!q.female&&q.age>=(cow?540f:180f)&&q.health>.65f&&Math.hypot(q.x-p.x,q.z-p.z)<12)mate=true;}
            if(p.gestation>0){
                p.gestation+=days;
                if(p.gestation>=(cow?283f:21f)&&slot>=0){
                    float nx=p.x+.8f,nz=p.z+.6f;
                    if(safe(nx,nz)){initAnimal(poses[slot],slot,nx,nz,false);births++;p.gestation=0;p.cooldown=cow?90:25;}
                }
            }else if(slot>=0&&mate&&p.cooldown<=0&&p.health>.8f&&p.hunger<.5f&&p.thirst<.5f&&p.energy>.5f)p.gestation=.001f;
        }
    }
    /** Fish replacement follows spawning, juvenile growth and food availability. */
    void fishLifeTick(float days){
        int live=0,free=-1;boolean female=false,male=false;
        for(int i=FISH_START;i<FISH_START+FISH;i++){
            Pose p=poses[i];if(!p.alive){if(free<0)free=i;p.cooldown=Math.max(0,p.cooldown-days);continue;}
            p.age+=days;float stress=Math.max(0,p.hunger-.80f)+Math.max(0,.35f-food.oxygen);
            p.health=clamp(p.health+days*(stress>0?-stress*.11f:.02f));
            if(p.health<=0||p.age>1825){p.alive=p.visible=false;p.cooldown=14;fishDeaths++;if(free<0)free=i;continue;}
            live++;
            if(p.age>=180&&p.health>.7f){if(p.female)female=true;else male=true;}
        }
        if(free>=0&&live<FISH&&female&&male&&food.plankton>.48f&&food.oxygen>.55f){
            Pose p=poses[free];if(p.cooldown<=0){p.alive=true;p.age=0;p.health=.85f;p.hunger=.2f;p.female=fishBirths%2==0;p.cooldown=0;fishBirths++;}
        }
    }
    void foodTick(float dt,float day,float rain){
        food.step(dt,day,rain,moisture,nutrients,forage);
        for(int i=GROUND;i<COUNT;i++){
            Pose p=poses[i];
            if(i<FISH_START){
                int j=i-GROUND;
                if(i<GROUND+BIRDS){
                    p.hunger=clamp(p.hunger+dt*.002f);
                    if(day>.20f&&rain<.86f){int cell=closestPatch(p.x,p.z);p.hunger=clamp(p.hunger-food.eat(cell,dt*.0028f*p.hunger)*4);}
                }else if(day>.45f&&rain<.35f){int patch=(j-BIRDS)%PATCHES;food.visitFlower(patch,dt);}
            }else if(i<FISH_START+FISH){
                if(!p.alive)continue;
                p.hunger=clamp(p.hunger+dt*.0016f-food.fishEat(dt*.0012f*p.hunger)*4);
            }else{
                int cell=PATCHES+i-(FISH_START+FISH);
                p.hunger=clamp(p.hunger+dt*.002f);
                if(day<.60f||rain>.2f)p.hunger=clamp(p.hunger-food.eat(cell,dt*.0035f*p.hunger)*4);
            }
        }
    }
    private void ground(float dt,float day,float rain,float playerX,float playerZ){
        for(int j=0;j<PATCHES;j++){
            moisture[j]=clamp(moisture[j]+dt*(.008f*rain-.002f*day));
            float decay=Math.min(litter[j],dt*.005f*(.25f+.75f*moisture[j]));litter[j]-=decay;
            nutrients[j]=clamp(nutrients[j]+decay*.8f);
            float growth=Math.min(1-forage[j],dt*.006f*day*(.15f+.85f*moisture[j])*(.25f+.75f*nutrients[j])*(.65f+.35f*food.pollination[j]));
            forage[j]+=growth;nutrients[j]=clamp(nutrients[j]-growth*.12f);
        }
        for(int i=0;i<GROUND;i++){
            Pose p=poses[i];if(!p.alive)continue;boolean cow=cattle(i);p.kind=cow?0:4;p.visible=true;
            p.hunger=clamp(p.hunger+dt*(cow?.003f:.004f));p.thirst=clamp(p.thirst+dt*(.004f-.001f*rain));p.energy=clamp(p.energy-dt*.002f);
            float dx=p.x-playerX,dz=p.z-playerZ;float distance=(float)Math.hypot(dx,dz),tx=p.x,tz=p.z,speed=0;
            int patch=0;float best=-Float.MAX_VALUE;
            for(int j=0;j<PATCHES;j++){float q=forage[j]-.045f*(float)Math.hypot(p.x-patchX[j],p.z-patchZ[j]);if(q>best){best=q;patch=j;}}
            if(distance<(cow?2.1f:1.6f)&&distance>.001f){p.behavior=FLEE;tx=p.x+dx/distance*2;tz=p.z+dz/distance*2;speed=cow?1.3f:1.65f;}
            else if(day<.17f||p.energy<.24f||rain>.86f){p.behavior=REST;p.energy=clamp(p.energy+dt*.018f);}
            else if(p.thirst>.58f){p.behavior=DRINK;int j=3;float d=Float.POSITIVE_INFINITY;for(int k=0;k<FROGS;k++){float q=(float)Math.hypot(p.x-frogX[k],p.z-frogZ[k]);if(q<d){d=q;j=k;}}tx=frogX[j];tz=frogZ[j];speed=cow?.65f:.72f;if(d<.65f){p.thirst=clamp(p.thirst-dt*.12f);speed=0;}}
            else if(p.hunger>.23f){p.behavior=GRAZE;tx=patchX[patch];tz=patchZ[patch];speed=cow?.50f:.75f;if(Math.hypot(tx-p.x,tz-p.z)<.8f){float eaten=Math.min(forage[patch],dt*(cow?.024f:.007f));forage[patch]-=eaten;litter[patch]=clamp(litter[patch]+eaten*.35f);p.hunger=clamp(p.hunger-eaten*2.3f);if(!cow)p.hunger=clamp(p.hunger-food.eat(patch,dt*.004f)*3);speed=0;}}
            else{p.behavior=ROAM;float a=i*1.9f+p.phase*.1f;tx=patchX[i%PATCHES]+cos(a)*1.3f;tz=patchZ[i%PATCHES]+sin(a)*1.3f;speed=cow?.45f:.65f;}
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
        int ticks=Math.max(1,(int)Math.ceil(delta/.15f));for(int k=0;k<ticks;k++)ground(delta/ticks,day,rain,playerX,playerZ);
        ecologyClock+=delta;while(ecologyClock>=1){foodTick(1,day,rain);lifeTick(1/DAY_SECONDS);fishLifeTick(1/DAY_SECONDS);ecologyClock-=1;}
        for(int i=GROUND;i<COUNT;i++){
            Pose p=poses[i];p.visible=true;
            if(i<GROUND+BIRDS){
                int j=i-GROUND;p.kind=1;float a=t*.115f-j*.125f;float r=17+j*.32f;
                p.x=2+r*cos(a);p.z=-10+12*sin(a)-j*.35f;p.y=Math.max(9.5f,Terrain.surface(p.x,p.z)+5.0f)+1.5f*sin(a*2+j*.5f);
                p.yaw=heading(-r*sin(a),12*cos(a));p.phase=t*8.5f+j*.7f;p.activity=1;p.visible=day>.20f&&rain<.86f;
            }else if(i<GROUND+BIRDS+BUTTERFLIES){
                int j=i-GROUND-BIRDS;p.kind=2;float a=t*(.7f+.025f*j)+j*2.39996f;
                int patch=j%PATCHES;float cx=patchX[patch],cz=patchZ[patch];
                p.x=cx+1.2f*cos(a);p.z=cz+.8f*sin(a);p.y=Terrain.surface(p.x,p.z)+.58f+.22f*sin(a*2+j);
                p.yaw=heading(-1.2f*sin(a),.8f*cos(a));p.phase=t*25+j;p.activity=1;p.visible=day>.45f&&rain<.35f;
            }else if(i<GROUND+BIRDS+BUTTERFLIES+FISH){
                int j=i-GROUND-BIRDS-BUTTERFLIES;p.kind=3;float a=1.80f+t*.09f+(j/2)*.060f+(j%2)*.018f;float r=.84f+(j%2)*.045f+.006f*sin(t*.8f+j);
                p.x=10+27*r*cos(a);p.z=-13+17*r*sin(a);float floor=Terrain.surface(p.x,p.z);
                p.y=Math.min(-.17f,Math.max(floor+.12f,-.28f+.055f*sin(t*2+j)));p.yaw=heading(-27*r*sin(a),17*r*cos(a));p.phase=t*8+j;p.activity=1;p.visible=p.alive&&floor<p.y-.09f;
            }else{int j=i-GROUND-BIRDS-BUTTERFLIES-FISH;p.kind=5;p.x=frogX[j];p.z=frogZ[j];p.y=Terrain.surface(p.x,p.z)+.035f;p.yaw=j*1.57f;p.phase=t*2+j;p.activity=0;p.visible=rain>.2f||day<.6f;}
        }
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
    public FloatBuffer geometry(float x,float z){
        mesh.clear();
        for(int i=0;i<COUNT;i++){
            Pose p=poses[i];float dx=p.x-x,dz=p.z-z,dist=dx*dx+dz*dz;
            float radius=p.kind==1?95:p.kind==0?65:p.kind==2||p.kind==5?18:32;
            if(!p.visible||dist>radius*radius)continue;
            ox=p.x;oy=p.y;oz=p.z;cs=cos(p.yaw);sn=sin(p.yaw);
            modelScale=i<GROUND?.55f+.45f*clamp(p.age/(cattle(i)?540f:180f)):p.kind==3?.42f+.58f*clamp(p.age/180f):1;
            switch(p.kind){case 0:cow(p,i);break;case 1:bird(p);break;case 2:butterfly(p,i);break;case 3:fish(p);break;case 4:hen(p,i);break;case 5:frog(p);break;}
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
        float r=index==0?.54f:.72f,g=index==0?.33f:.65f,b=index==0?.19f:.53f;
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
        float r=index%2==0?.75f:.51f,g=index%2==0?.59f:.30f,b=index%2==0?.38f:.16f;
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
        for(int s=-1;s<=1;s+=2){ell(s*.052f,.11f,.07f,.032f,.03f,.035f,6,3,.35f,.43f,.17f);ell(s*.052f,.125f,.089f,.015f,.014f,.012f,6,3,.08f,.09f,.05f);tri(s*.06f,.025f,-.04f,s*.16f,.025f,-.13f,s*.12f,.03f,.07f,.26f,.35f,.14f);}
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
