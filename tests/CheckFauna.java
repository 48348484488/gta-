package dev.valepaz.game;
import java.nio.*;
import java.nio.file.*;
public final class CheckFauna {
 static void check(boolean v,String msg){if(!v)throw new AssertionError(msg);}
 public static void main(String[] args)throws Exception{
  Fauna f=new Fauna(),other=new Fauna();int peak=0,fish=0;
  for(int i=0;i<1500;i++){
   float t=i*.4f;f.update(t,1,0);other.update(t,1,0);
   for(int j=0;j<Fauna.COUNT;j++){
    Fauna.Pose p=f.poses[j],q=other.poses[j];
    check(Float.isFinite(p.x)&&Float.isFinite(p.y)&&Float.isFinite(p.z)&&Float.isFinite(p.yaw),"finite");
    check(p.x==q.x&&p.y==q.y&&p.z==q.z&&p.visible==q.visible,"deterministic");
    float surface=Terrain.surface(p.x,p.z);
    if((p.kind==0||p.kind==4)&&p.alive){check(Math.abs(p.y-surface-.025f)<.0001f,"grounded");check(surface>0&&Cabin.walkable(p.x,p.z),"dry route");}
    if(p.kind==1||p.kind==2)check(p.y>surface+.3f,"flight clearance");
    if(p.kind==3&&p.visible){check(p.y<-.16f&&p.y>surface+.089f,"underwater");fish++;}
   }
   if(i%25==0){FloatBuffer b=f.geometry(-12,15);int n=b.remaining()/7;peak=Math.max(peak,n);check(n>0&&n<=Fauna.MAX_VERTICES&&n%3==0,"budget");while(b.hasRemaining())check(Float.isFinite(b.get()),"finite vertex");}
  }
  check(fish>9000,"fish availability");
  f.update(12,1,0);FloatBuffer a=f.geometry(-12,15);float[] copy=new float[a.remaining()];a.get(copy);f.update(12.3f,1,0);FloatBuffer b=f.geometry(-12,15);boolean change=b.remaining()!=copy.length;for(int i=0;!change&&i<copy.length;i++)change=copy[i]!=b.get(i);check(change,"animation");
  f.update(12,1,1);for(Fauna.Pose p:f.poses)if(p.kind==1||p.kind==2)check(!p.visible,"rain");
  f.update(12,0,0);for(Fauna.Pose p:f.poses)if(p.kind==1||p.kind==2)check(!p.visible,"night");
  f.update(12,1,0);check(f.geometry(130,130).remaining()==0,"distance cutoff");
  System.out.println("PASS fauna: bounded poses, habitat, weather, deterministic, animation, distance; peak sampled "+peak+" vertices; fish visible samples="+fish);
  check(Fauna.COWS==2&&Fauna.HENS==4&&Fauna.FROGS==4,"rural population");
  Fauna ecology=new Fauna();ecology.update(0,1,0);Fauna.Pose cow=ecology.poses[0];float cx=cow.x,cz=cow.z;
  ecology.update(.1f,1,0,cx+.2f,cz);check(cow.behavior==Fauna.FLEE,"player avoidance");
  ecology.update(.2f,0,0);check(cow.behavior==Fauna.REST,"night rest");
  for(int k=1;k<150;k++)ecology.update(.2f+k*.1f,1,0);
  for(int k=0;k<6;k++){check(ecology.forage(k)>=0&&ecology.forage(k)<=1,"resource bounds");check(ecology.soilMoisture(k)>=0&&ecology.soilMoisture(k)<=1&&ecology.soilNutrients(k)>=0&&ecology.soilNutrients(k)<=1,"soil bounds");}
  Fauna cycle=new Fauna();cycle.update(0,1,0);check(cycle.livingGround()==6,"initial population");
  Fauna.Pose female=cycle.poses[1],male=cycle.poses[0];male.x=female.x;male.z=female.z;female.hunger=female.thirst=.1f;female.energy=1;
  cycle.lifeTick(1);check(female.gestation>0,"mating");
  female.gestation=283;cycle.lifeTick(1);check(cycle.births==1&&cycle.livingGround()==7&&cycle.poses[2].age<=1,"birth and juvenile");
  male.age=6571;cycle.lifeTick(1);check(!male.alive&&cycle.deaths==1,"natural death");
  System.out.println("LIFE_CYCLE PASS birth, juvenile, aging, death and soil bounds");
  Fauna family=new Fauna();family.update(0,1,0);
  Fauna.Pose dam=family.poses[1],sire=family.poses[0];sire.x=dam.x;sire.z=dam.z;dam.hunger=.1f;dam.thirst=.1f;dam.energy=1;
  family.lifeTick(1);dam.gestation=283;family.lifeTick(1);
  Fauna.Pose calf=family.poses[2];check(calf.alive&&calf.parentIdentity==dam.identity,"stable maternal identity");
  float oldX=calf.x,oldZ=calf.z;dam.x=calf.x+3;dam.z=calf.z;calf.hunger=.2f;
  family.update(.1f,1,0);check(calf.behavior==Fauna.FOLLOW,"offspring follows mother");
  dam.boldness=.9f;family.update(.2f,1,0,calf.x+.4f,calf.z);check(dam.behavior==Fauna.GUARD,"mother guards offspring");
  byte[] familySave=family.snapshot();Fauna resumedFamily=new Fauna();check(resumedFamily.restore(familySave,0)&&resumedFamily.poses[2].parentIdentity==resumedFamily.poses[1].identity,"family survives save");
  System.out.println("FAMILY PASS maternal identity, following, guarding and persistence");
  Fauna genetics=new Fauna();genetics.update(0,1,0);
  Fauna.Pose gm=genetics.poses[1],gf=genetics.poses[0];
  gf.x=gm.x;gf.z=gm.z;gm.hunger=gm.thirst=.1f;gm.energy=1;
  gm.pigment=.15f;gf.pigment=.25f;gm.resistance=.8f;gf.resistance=.7f;
  genetics.lifeTick(1);check(gm.sireIdentity==gf.identity,"father recorded");
  gm.gestation=283;genetics.lifeTick(1);
  Fauna.Pose gc=genetics.poses[2];
  check(gc.alive&&gc.pigment>=.11f&&gc.pigment<=.29f&&gc.resistance>.65f,"bounded inherited traits");
  gm.infection=.8f;gf.infection=0;gf.resistance=.1f;
  genetics.healthTick(1,0);check(gf.infection>0,"nearby transmission");
  gf.x=gm.x+20;gf.z=gm.z;gf.infection=.5f;gf.resistance=.9f;gf.energy=1;
  genetics.healthTick(3,0);check(gf.infection<.5f&&gf.immunity>0,"recovery and immunity");
  byte[] geneSave=genetics.snapshot();Fauna geneRestore=new Fauna();check(geneRestore.restore(geneSave,0)&&java.util.Arrays.equals(geneSave,geneRestore.snapshot()),"genetic persistence");
  System.out.println("GENETICS_HEALTH PASS inherited phenotype, parental record, transmission, recovery, immunity and save");
  check(Fauna.seasonalWetness(60)>.99f&&Fauna.seasonalWetness(242.5f)<.01f,"wet dry seasons");
  check(Fauna.seasonalRain(60,1)>Fauna.seasonalRain(242.5f,1),"seasonal storm intensity");
  check(Fauna.airTemperature(242.5f,1,0)>Fauna.airTemperature(60,1,1),"seasonal heat");
  Fauna drought=new Fauna(),wet=new Fauna();drought.update(0,1,0);wet.update(0,1,0);
  for(int k=0;k<7200;k++){drought.climateTick(1,1,0);wet.climateTick(1,1,1);}
  check(drought.waterReserve()<.82f&&wet.waterReserve()>.82f&&wet.waterReserve()>drought.waterReserve(),"hydrological balance");
  check(Math.abs(drought.calendarDays()-10)<.01f,"calendar progression");
  byte[] seasonalSave=drought.snapshot();Fauna seasonalRestore=new Fauna();check(seasonalRestore.restore(seasonalSave,0)&&java.util.Arrays.equals(seasonalSave,seasonalRestore.snapshot()),"seasonal persistence");
  System.out.println("SEASONAL_CLIMATE PASS wet dry cycle, temperature, water balance, calendar and persistence");
  Fauna hydro=new Fauna();hydro.update(0,1,0);
  Fauna.Catchment basin=hydro.catchment;float waterDelivered=0,erosion=0;
  for(int i=0;i<Fauna.Catchment.N;i++)if(basin.downstream[i]>=0)check(basin.height[basin.downstream[i]]<basin.height[i],"downhill drainage");
  for(int k=0;k<1800;k++)waterDelivered+=basin.tick(1,1,0,0);
  for(int i=0;i<Fauna.Catchment.N;i++){check(basin.water[i]>=0&&basin.water[i]<=2&&basin.soil[i]>=0&&basin.soil[i]<=1,"hydrology bounded");erosion+=1-basin.topsoil[i];}
  check(waterDelivered>0&&erosion>0&&basin.deposited>0,"runoff and sediment transport");
  float previous=basin.turbidity;for(int i=0;i<1800;i++)basin.tick(0,1,0,0);
  check(basin.turbidity<previous,"sediment settling after rain");
  byte[] hydSave=hydro.snapshot();Fauna hydroRestore=new Fauna();check(hydroRestore.restore(hydSave,0)&&java.util.Arrays.equals(hydSave,hydroRestore.snapshot()),"catchment persistence");
  System.out.println("CATCHMENT PASS 256 cells, downhill drainage, infiltration, erosion, deposition and persistent state");
  Fauna woodland=new Fauna();woodland.update(0,1,0);Fauna.Forest woods=woodland.forest;
  check(woods.living()==8,"initial trees");int vacant=8;
  woods.seed[vacant]=.9f;int site=Fauna.Catchment.cell(woods.x[vacant],woods.z[vacant]);woodland.catchment.soil[site]=.8f;
  woods.tick(1,.8f,woodland.catchment);check(woods.alive[vacant]&&woods.recruits>0,"tree recruitment");
  float initialHeight=woods.height[vacant];woods.tick(30,.8f,woodland.catchment);check(woods.height[vacant]>initialHeight,"tree growth");
  woods.age[0]=18001;woods.tick(1,.8f,woodland.catchment);check(!woods.alive[0]&&woods.deaths>0,"tree mortality");
  byte[] forestSave=woodland.snapshot();Fauna forestRestore=new Fauna();check(forestRestore.restore(forestSave,0)&&java.util.Arrays.equals(forestSave,forestRestore.snapshot()),"forest persistence");
  System.out.println("FOREST PASS seed recruitment, individual growth, mortality and persistent forest");
  Fauna decayWorld=new Fauna();decayWorld.update(0,1,0);
  Fauna.Decomposers decay=decayWorld.decomposers;
  int soilCell=Fauna.Catchment.cell(-7,18);
  decayWorld.catchment.soil[soilCell]=.6f;decayWorld.catchment.topsoil[soilCell]=.4f;
  decay.deposit(-7,18,.7f,false);decay.deposit(-7,18,.5f,true);
  float before=decay.leaves[soilCell]+decay.carrion[soilCell],fertility=decayWorld.catchment.topsoil[soilCell];
  for(int i=0;i<60;i++)decay.tick(1,25,0,decayWorld.catchment);
  check(decay.leaves[soilCell]+decay.carrion[soilCell]<before&&decayWorld.catchment.topsoil[soilCell]>fertility,"decomposition and nutrient recycling");
  for(int i=0;i<Fauna.Catchment.N;i++)for(float v:new float[]{decay.leaves[i],decay.carrion[i],decay.microbes[i],decay.fungi[i],decay.worms[i],decay.humus[i]})check(v>=0&&v<=1,"decomposer resource bounds");
  byte[] detritusSave=decayWorld.snapshot();Fauna detritusRestore=new Fauna();check(detritusRestore.restore(detritusSave,0)&&java.util.Arrays.equals(detritusSave,detritusRestore.snapshot()),"decomposer persistence");
  System.out.println("DECOMPOSERS PASS detritus consumption, nutrient recycling, bounds and persistent soil");
  Fauna web=new Fauna();web.update(0,1,0);
  float insects=web.food.insects[0],nectar=web.food.nectar[0],pollination=web.food.pollination[0];
  check(web.food.eat(0,.2f)>.19f&&web.food.insects[0]<insects,"insect consumption");
  web.food.visitFlower(0,1);check(web.food.nectar[0]<nectar&&web.food.pollination[0]>pollination,"pollination");
  float foodBefore=web.food.plankton;web.food.fishEat(.1f);check(web.food.plankton<foodBefore,"aquatic feeding");
  int fishStart=Fauna.GROUND+Fauna.BIRDS+Fauna.BUTTERFLIES;
  web.poses[fishStart].age=1826;web.fishLifeTick(1);check(web.fishDeaths==1&&!web.poses[fishStart].alive,"fish mortality");
  web.food.plankton=.8f;web.food.oxygen=.9f;web.fishLifeTick(15);check(web.fishBirths==1&&web.poses[fishStart].alive&&web.poses[fishStart].age==0,"fish recruitment");
  for(int i=0;i<600;i++){web.foodTick(1,i%120<60?1:0,i%90<30?1:0);}
  for(float v:web.food.insects)check(v>=0&&v<=1,"insect bounds");
  for(float v:web.food.flowers)check(v>=0&&v<=1,"flower bounds");
  for(float v:web.food.pollination)check(v>=0&&v<=1,"pollination bounds");
  check(web.food.plankton>=0&&web.food.plankton<=1&&web.food.oxygen>=0&&web.food.oxygen<=1,"aquatic bounds");
  System.out.println("FOOD_WEB PASS insect consumption, pollination, aquatic feeding, fish recruitment and bounded resources");
  Fauna individuals=new Fauna();individuals.update(0,.35f,0);
  int frogStart=Fauna.HERON_START-Fauna.FROGS;Fauna.Pose f0=individuals.poses[frogStart],f1=individuals.poses[frogStart+1];
  check(f0.boldness!=f1.boldness&&f0.pace!=f1.pace,"individual traits");
  float startX=f0.x,startZ=f0.z;
  individuals.update(.1f,.35f,0,startX+.1f,startZ);check(f0.behavior==Fauna.FLEE&&f0.fear>0,"frog player avoidance");
  for(int i=2;i<400;i++)individuals.update(i*.1f,.35f,0);
  check(f0.decisions>1&&f1.decisions>1,"independent decisions");
  check(Math.hypot(f0.x-startX,f0.z-startZ)>.01f||f0.visits>0,"frog movement or hunting");
  check(f0.behavior!=f1.behavior||f0.decision!=f1.decision,"asynchronous behavior");
  for(int i=0;i<6;i++){check(web.food.seeds[i]>=0&&web.food.seeds[i]<=1,"seed bounds");check(web.food.nectar[i]>=0&&web.food.nectar[i]<=1,"nectar bounds");}
  System.out.println("INDIVIDUALS PASS independent traits, frog fear, decisions, seed and nectar bounds");
  Fauna predator=new Fauna();predator.update(0,.5f,0);
  Fauna.Pose heron=predator.poses[Fauna.HERON_START],prey=predator.poses[fishStart];
  heron.behavior=Fauna.HUNT;heron.mealWait=0;prey.alive=prey.visible=true;
  heron.x=prey.x+3;heron.z=prey.z;heron.y=prey.y+.5f;
  check(!predator.capture(heron,fishStart)&&prey.alive,"no remote capture");
  heron.x=prey.x+.2f;check(predator.capture(heron,fishStart)&&!prey.alive&&heron.carry>0,"local capture");
  check(!predator.capture(heron,fishStart+1)&&predator.captures==1,"no immediate repeated capture");
  Fauna social=new Fauna();social.update(0,.35f,0);
  Fauna.Pose caller=social.poses[frogStart],listener=social.poses[frogStart+1];listener.x=caller.x+.3f;listener.z=caller.z;caller.alarm=3;listener.fear=0;
  social.update(.1f,.35f,0);check(listener.fear>0&&social.alarmResponses>0,"neighbor alarm");
  System.out.println("PREDATOR_SOCIAL PASS local capture, visible carried prey, meal cooldown and neighbor alarm");
  Fauna frogs=new Fauna();frogs.update(0,.35f,.7f);
  Fauna.Pose mother=frogs.poses[frogStart],father=frogs.poses[frogStart+1],vacancy=frogs.poses[frogStart+2];
  father.x=mother.x+.2f;father.z=mother.z;mother.hunger=.2f;vacancy.alive=vacancy.visible=false;vacancy.cooldown=0;
  frogs.frogLifeTick(1,.7f);check(frogs.frogCohort(0)>0,"frog eggs");
  frogs.frogLifeTick(10,.7f);check(frogs.frogStage(0)>=10&&frogs.frogBirths==0,"tadpole stage");
  frogs.frogLifeTick(36,.7f);check(frogs.frogBirths==1&&vacancy.alive&&vacancy.age<1,"metamorphosis");
  Fauna.Pose adult=frogs.poses[frogStart];adult.behavior=Fauna.CALL;adult.visible=true;adult.fear=0;
  float[] calls=new float[20];check(frogs.frogCalls(adult.x,adult.z,calls)>0&&calls[2]==1,"calling source");
  adult.fear=2;frogs.frogCalls(adult.x,adult.z,calls);check(calls[2]==0,"silent when afraid");
  adult.fear=0;frogs.update(.1f,.35f,.7f,adult.x+.1f,adult.z);check(adult.dangerMemory>0,"remember danger");
  System.out.println("FROG_VOICE_MEMORY PASS spatial caller, fear silence and threat memory");
  byte[] saved=frogs.snapshot();Fauna restored=new Fauna();
  check(restored.restore(saved,0),"restore snapshot");
  check(java.util.Arrays.equals(saved,restored.snapshot()),"exact snapshot roundtrip");
  saved[22]^=1;check(!restored.restore(saved,0),"reject corrupt save");
  check(restored.frogBirths==1,"corruption preserves state");
  System.out.println("FROG_LIFECYCLE_SAVE PASS eggs, tadpoles, metamorphosis, exact snapshot and CRC rejection");
  System.out.println("ECOSYSTEM PASS cattle, hens, frogs, avoidance, rest and bounded forage");
  StringBuilder csv=new StringBuilder();int[] ids={0,Fauna.GROUND,Fauna.GROUND+Fauna.BIRDS,Fauna.GROUND+Fauna.BIRDS+Fauna.BUTTERFLIES};String[] names={"Vaca","Passaros","Borboletas","Peixes"};other.update(12,1,0);
  for(int j=0;j<ids.length;j++)for(int k=0;k<2;k++){
   float t=k==0?12:12.3f;f.update(t,1,0);Fauna.Pose target=other.poses[ids[j]];
   float dx=j==0?2.6f:j==1?2f:j==2?.95f:1.2f,dz=j==0?3.9f:j==1?3.4f:j==2?1.4f:1.25f;
   float x=target.x+dx,z=target.z+dz,y=target.y+(j==0?1.75f:j==1?.4f:j==2?.35f:1.75f);
   if(j==3){x=target.x-1.1f;z=target.z+2.2f;y=Math.max(1.35f,Terrain.surface(x,z)+1.35f);}
   float fy=target.y+(j==0?.76f:0);float yaw=(float)Math.atan2(target.x-x,z-target.z),pitch=(float)Math.atan2(fy-y,Math.hypot(target.x-x,target.z-z));
   FloatBuffer verts=f.geometry(x,z);ByteBuffer bytes=ByteBuffer.allocate(verts.remaining()*4).order(ByteOrder.LITTLE_ENDIAN);while(verts.hasRemaining())bytes.putFloat(verts.get());
   Files.write(Paths.get(args[0],names[j]+k+".bin"),bytes.array());csv.append(names[j]).append(',').append(k).append(',').append(t).append(',').append(x).append(',').append(y).append(',').append(z).append(',').append(yaw).append(',').append(pitch).append('\n');
  }
  Files.write(Paths.get(args[0],"fauna.csv"),csv.toString().getBytes(java.nio.charset.StandardCharsets.UTF_8));
 }
}
