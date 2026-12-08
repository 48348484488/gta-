#pragma once
#include "posture.hpp"
#include "vehicle3d.hpp"
#include "vehicle_access.hpp"
#include "building_access.hpp"
#include "metric.hpp"
#include "polygon2d.hpp"
#include "vehicle_motion.hpp"
#include "vertical.hpp"
#include <algorithm>
#include <cmath>
#include <string>
#include <vector>
#include <cstring>
#include <cstdint>
#include "generated/city.hpp"
#include "generated/original.hpp"
namespace port {
constexpr float pi=3.141592653589793f;
inline float dist(float x,float y,float a,float b){return std::hypot(x-a,y-b);}
inline bool eq(const char*a,const char*b){return std::strcmp(a,b)==0;}
struct Position {float x,y;bool hit;};
inline Position resolve(float x,float y,float radius,int floorBuilding=-1,float clock=0,int inside=-1,bool doorsEnabled=false){
 bool hit=false;
 auto test=[&](auto r){
  auto q=polygon2d::rectangle({x,y},radius,r.x,r.y,r.w,r.h);
  x=q.center.x;y=q.center.y;hit=hit||q.hit;
 };
 for(int pass=0;pass<2;pass++){
   if(floorBuilding>=0){for(auto r:original::upperSolids)if(r.building==floorBuilding)test(r);}
   else {
    for(auto r:city::solids)test(r);
    if(doorsEnabled)for(auto r:original::doors){if(r.building<0||r.building==inside)continue;auto f=original::facilities[r.building];float hour=std::fmod(std::fmod(clock,1440.f)+1980.f,1440.f)/60.f;bool open=f.open<0||(f.open<f.close?(hour>=f.open&&hour<f.close):(hour>=f.open||hour<f.close));if(!open)test(r);}
   }
 }
 float cx=std::clamp(x,24+radius,city::width-24-radius),cy=std::clamp(y,24+radius,city::height-24-radius);return {cx,cy,hit||cx!=x||cy!=y};
}
// Five overlapping circles approximate the actual vehicle footprint instead of
// testing only its center. Longitudinal extent tracks each model's wheelbase/body.
inline Position resolveVehicle(float x,float y,float heading,vehicle3d::Spec spec){
 auto capsule=metric::vehicleCapsule(spec.length,spec.width);
 float c=std::cos(heading),s=std::sin(heading);bool hit=false;
 for(int pass=0;pass<2;++pass)for(float t:{-capsule.offset,-capsule.offset*.5f,0.f,capsule.offset*.5f,capsule.offset}){
  float px=x+c*t,py=y+s*t;auto p=resolve(px,py,capsule.radius);
  x+=p.x-px;y+=p.y-py;hit=hit||p.hit;
 }
 return {x,y,hit};
}
inline bool roomUnion(int building,float x,float y,float inset){auto any=[&](float px,float py){for(auto r:original::rooms)if(r.building==building&&px>=r.x&&px<=r.x+r.w&&py>=r.y&&py<=r.y+r.h)return true;return false;};return any(x,y)&&(inset<=0||(any(x-inset,y)&&any(x+inset,y)&&any(x,y-inset)&&any(x,y+inset)));}
inline int containingBuilding(float x,float y,float inset=10){for(int i=0;i<int(sizeof(original::buildings)/sizeof(original::buildings[0]));i++)if(roomUnion(i,x,y,original::openInterior[i]?inset:std::min(inset,6.f)))return i;return -1;}
inline bool buildingOpen(int i,float hour){auto f=original::facilities[i];if(f.open<0)return true;hour=std::fmod(std::fmod(hour,24.f)+24.f,24.f);return f.open<f.close?(hour>=f.open&&hour<f.close):(hour>=f.open||hour<f.close);}
inline float dayHour(float clock){return std::fmod(std::fmod(clock,1440.f)+1980.f,1440.f)/60.f;}
inline int signal(int node,float clock,bool ns){float q=std::fmod(std::fmod(clock+original::signalStagger[node],12.f)+12.f,12.f);return ns?(q<4.8f?2:q<6?1:0):(q<6?0:q<10.8f?2:1);}
inline bool separatePair(Position&a,Position&b,float ar,float br,float share){float dx=a.x-b.x,dy=a.y-b.y,min=ar+br;if(std::abs(dx)>=min||std::abs(dy)>=min)return false;float d=std::hypot(dx,dy);if(d>=min)return false;float nx=d>.001f?dx/d:1,ny=d>.001f?dy/d:0,push=min-d+.15f;if(share>0)a=resolve(a.x+nx*push*share,a.y+ny*push*share,ar);if(share<1)b=resolve(b.x-nx*push*(1-share),b.y-ny*push*(1-share),br);return true;}
struct Spec {int mag,damage;float cooldown,reload,range;};
inline constexpr Spec weapons[]={{0,22,.34f,0,46},{12,22,.24f,1.2f,640},{30,15,.095f,1.55f,580}};
struct Stats {
 int money=500,wanted=0,health=100,armor=25,weapon=1,pistol=12,smg=30,reserve=60,kills=0,gangKills=0,respect=10,stolen=0;
 bool hasSmg=false;float reload=0,heat=0,elapsed=0;
 int& mag(){return weapon==2?smg:pistol;}
 bool startReload(){if(weapon==0||reload>0||reserve<=0||mag()>=weapons[weapon].mag)return false;reload=weapons[weapon].reload;return true;}
 bool finishReload(){if(weapon==0){reload=0;return false;}int n=std::min(std::max(0,weapons[weapon].mag-mag()),reserve);mag()+=n;reserve-=n;reload=0;return n>0;}
 void damage(int d){d=std::max(0,d);int absorb=std::min(armor,int(std::ceil(d*.65)));armor-=absorb;health=std::max(0,health-(d-absorb));}
};
inline float night(float clock){float t=std::fmod(std::fmod(clock,1440.f)+1440,1440.f);if(t<432||t>=1296)return 0;if(t<624)return (t-432)/192*.78f;if(t<1104)return .78f+std::min({1.f,(t-624)/72,(1104-t)/72})*.22f;return (1-(t-1104)/192)*.78f;}
struct Car {original::Vehicle v;bool dead=false;float jam=0,respawn=0;bool explosionHandled=false;bool accessHold=false;vehiclemotion::State motion;float doorLeft=0,doorRight=0,hood=0,trunk=0;bool hoodOpen=false,trunkOpen=false,manualLeft=false,manualRight=false;};
struct FloatingText {float x,y,life;std::string text;uint32_t color;};
struct Explosion {float x,y,life;};
struct Flash {float x,y,angle,life;};
struct Particle {float x,y,vx,vy,life,maxLife,size;int kind;};
struct StreetProp {original::Prop p;bool broken=false;float hp=40;};
struct Bullet {float x,y,vx,vy,life,r;int damage;bool player;int floor,room;int kind=0;bool allied=false;float prevX=0,prevY=0,z=vertical::muzzleHeight;};
inline float segmentT(float x,float y,float ax,float ay,float bx,float by){float dx=bx-ax,dy=by-ay,dd=dx*dx+dy*dy;return dd>0?std::clamp(((x-ax)*dx+(y-ay)*dy)/dd,0.f,1.f):0;}
struct Ped {original::Ped p;float x,y,hp,phase=0,angle=0,attack=0;bool moving=false;int state=0,corner=0,mag=0;float reload=0,windup=0,ko=0,respawn=0,navTimer=0,navX=0,navY=0;int cross=-1,crossPhase=0;float investigate=0,investigateX=0,investigateY=0,stuck=0,progressTime=0,progressX=0,progressY=0;bool progressValid=false;float hitFlash=0,speechTimer=0;const char* speechText="";};
struct HostileTarget {int id;float x,y;bool active;};
struct ObstacleCircle {float x,y,r;};
struct Item {original::Pickup p;bool taken=false;};
struct Input {float x=0,y=0;bool run=false,fire=false;};
struct FixedClock {double remainder=0;static constexpr double tick=1.0/60.0;void reset(){remainder=0;}template<class F>int advance(double dt,F step){remainder+=std::clamp(dt,0.0,.25);int n=0;while(remainder+1e-9>=tick&&n<15){step(float(tick));remainder-=tick;n++;}return n;}};
}
#include "navigation.hpp"
namespace port {
struct Game {
 vehicleaccess::Sequence access;
 buildingaccess::Stair stairTravel;
 std::array<buildingaccess::Door,sizeof(original::doors)/sizeof(original::doors[0])> buildingDoors{};
 bool continuousStairs=false;
 posture::State stance;Stats stats;float x=original::spawnX,y=original::spawnY,angle=pi/2,aim=pi/2,walk=0,cooldown=0,clock=0;bool weaponDrawn=false,aimLocked=false,moving=false,running=false,seen=false,disguised=false,wasStairs=false;int inCar=-1,upper=0,lastInterior=-1,suspectCar=-1;float stairCooldown=0,lastX=0,lastY=0,unseen=0,searchRadius=160;Navigator navigator;std::vector<HostileTarget> hostileTargets;std::vector<ObstacleCircle> pedObstacles;int activeShooters=0;float cameraX=0,cameraY=0,cameraW=0,cameraH=0;bool cameraValid=false;uint32_t randomState=101;float danger=0,exposure=0,hitFlash=0,melee=0,copSpawnTimer=0;int nextPedId=10000,bestMoney=500;std::string notice;float noticeTime=0;std::vector<FloatingText> floatingTexts;std::vector<Explosion> explosions;std::vector<Flash> flashes;std::vector<Particle> particles;size_t particleCursor=0;uint32_t visualRng=567;std::vector<StreetProp> props;std::vector<Bullet> bullets;std::vector<int> sounds;bool muted=false;std::vector<Car> cars;std::vector<Ped> peds;std::vector<Item> items;
 Game(){reset();}
 void reset(){access={};stairTravel={};buildingDoors={};stance.reset();stats={};x=original::spawnX;y=original::spawnY;angle=aim=pi/2;aimLocked=weaponDrawn=false;exposure=0;floatingTexts.clear();explosions.clear();flashes.clear();particles.clear();particleCursor=0;visualRng=567;walk=cooldown=clock=0;moving=running=false;inCar=-1;upper=0;lastInterior=-1;suspectCar=-1;stairCooldown=0;wasStairs=seen=disguised=false;lastX=x;lastY=y;unseen=0;searchRadius=160;randomState=101;danger=hitFlash=melee=copSpawnTimer=0;nextPedId=10000;notice.clear();noticeTime=0;bullets.clear();sounds.clear();props.clear();for(auto p:original::props)props.push_back({p});cars.clear();peds.clear();items.clear();for(auto v:original::vehicles)cars.push_back({v});for(auto p:original::peds){peds.push_back({p,p.x,p.y,p.hp});peds.back().corner=p.corner;peds.back().mag=p.mag;}for(auto i:original::pickups)items.push_back({i});}
 void floating(float px,float py,std::string message,uint32_t color){if(floatingTexts.size()>=64)floatingTexts.erase(floatingTexts.begin());floatingTexts.push_back({px,py,1.35f,std::move(message),color});}
 void updateFloating(float dt){for(auto&f:floatingTexts){f.y-=36*dt;f.life-=dt;}floatingTexts.erase(std::remove_if(floatingTexts.begin(),floatingTexts.end(),[](auto&f){return f.life<=0;}),floatingTexts.end());}
 void say(Ped&p,const char* text,float time){p.speechText=text;p.speechTimer=time;}
 void tickSpeech(Ped&p,float dt){p.speechTimer=std::max(0.f,p.speechTimer-dt);if(p.speechTimer<=0)p.speechText="";}
 void notify(std::string message){notice=std::move(message);noticeTime=1.35f;}
 void saveBest(){bestMoney=std::max(bestMoney,stats.money);}
 void sound(int i){if(!muted&&sounds.size()<32)sounds.push_back(i);}
 void startFreeRoam(){reset();}
 void ambient(float dt){clock+=dt;updateTraffic(dt);for(auto&p:peds){if(p.p.homeR>0||eq(p.p.kind,"vinnie"))stepPed(p,dt);else offscreenPed(p,dt,dayHour(clock));}}
 void select(int w){if(w>=0&&w<=2&&(w!=2||stats.hasSmg)){if(stats.weapon!=w)stats.reload=0;stats.weapon=w;weaponDrawn=inCar<0&&w!=0;if(!weaponDrawn)exposure=0;}}
 void setAim(float a){aim=a;aimLocked=true;}
 void releaseAim(){aimLocked=false;aim=angle;}
 int inside(float px,float py,float inset=6)const{return containingBuilding(px,py,inset);}
 // Upper dormers may project beyond the ground-floor footprint. Retain the
 // selected building while upstairs; upperSolids supply its actual wall collisions.
 int playerBuilding()const{
  if(stairTravel.active())return stairTravel.building;
  if(upper&&lastInterior>=0&&lastInterior<int(sizeof(original::buildings)/sizeof(original::buildings[0]))&&original::facilities[lastInterior].stairs)return lastInterior;
  return inside(x,y);
 }
 bool open(int id)const{return id<0||id==playerBuilding()||buildingOpen(id,dayHour(clock));}
 struct PropResult {Position pos;int broken;};
 PropResult collideProps(float px,float py,float r,bool vehicle=false,float speed=0,float feet=0){
  bool hit=false;int broken=0;
  for(auto&prop:props){if(prop.broken)continue;auto p=prop.p;if(!vehicle&&vertical::clearsProp(p.kind,feet))continue;float pr=eq(p.kind,"palm")?9:eq(p.kind,"lamp")?6:eq(p.kind,"bench")||eq(p.kind,"crate")?11:7;
   float dx=px-p.x,dy=py-p.y,d=std::hypot(dx,dy),m=r+pr;if(d>=m)continue;
   if(vehicle&&std::abs(speed)>45&&(eq(p.kind,"crate")||eq(p.kind,"hydrant"))){prop.broken=true;prop.hp=0;broken++;burst(p.x,p.y,eq(p.kind,"hydrant")?12:8,eq(p.kind,"hydrant")?0:1,135,4);continue;}
   hit=true;if(d>.001f){px+=dx/d*(m-d);py+=dy/d*(m-d);}else py+=m;
  }
  float dx=px-820,dy=py-1060,d=std::hypot(dx,dy),m=r+34;if(d<m){hit=true;float den=d>0?d:1;px+=dx/den*(m-den);py+=dy/den*(m-den);}
  return {{px,py,hit},broken};
 }
 Position collision(float px,float py,float r,bool vehicle=false,float speed=0,float feet=0){
  int room=playerBuilding();const bool scheduleLocks=!continuousStairs||vehicle;
  auto pos=resolve(px,py,r,upper&&room>=0&&!vehicle?room:-1,clock,room,scheduleLocks);
  if(continuousStairs&&!upper&&!vehicle)for(unsigned i=0;i<buildingDoors.size();++i){
   auto d=original::doors[i];if(d.building<0||eq(original::buildings[d.building].id,"shop-0c")||buildingDoors[i].passable())continue;
   float dx=pos.x-std::clamp(pos.x,d.x,d.x+d.w),dy=pos.y-std::clamp(pos.y,d.y,d.y+d.h);
   if(dx*dx+dy*dy<r*r){float oldx=x-std::clamp(x,d.x,d.x+d.w),oldy=y-std::clamp(y,d.y,d.y+d.h);
    if(oldx*oldx+oldy*oldy>=r*r)return {x,y,true};
   }
  }
  if(!upper){auto pr=collideProps(pos.x,pos.y,r,vehicle,speed,feet);pos.x=pr.pos.x;pos.y=pr.pos.y;pos.hit=pos.hit||pr.pos.hit;
   if(!vehicle&&!access.active()&&inCar<0)for(const auto& c:cars){
    if(std::abs(pos.x-c.v.x)>90||std::abs(pos.y-c.v.y)>90)continue;
    auto spec=vehicle3d::spec(vehicle3d::classify(c.v.kind));auto shape=metric::vehicleCapsule(spec.length,spec.width);
    float fx=std::cos(c.v.angle),fy=std::sin(c.v.angle),along=std::clamp((pos.x-c.v.x)*fx+(pos.y-c.v.y)*fy,-shape.offset,shape.offset);
    float dx=pos.x-c.v.x-fx*along,dy=pos.y-c.v.y-fy*along,d=std::hypot(dx,dy),minimum=r+shape.radius;
    if(d<minimum){float nx=d>.001f?dx/d:-fy,ny=d>.001f?dy/d:fx;auto safe=resolve(pos.x+nx*(minimum-d),pos.y+ny*(minimum-d),r,-1,clock,room,scheduleLocks);pos={safe.x,safe.y,true};}
   }
  }return pos;
 }
 static Position safeExit(const original::Vehicle&v){
  float p=v.angle-pi/2,fx=std::cos(v.angle),fy=std::sin(v.angle),px=std::cos(p),py=std::sin(p);
  for(auto q:{Position{v.x+px*42,v.y+py*42,false},Position{v.x-px*42,v.y-py*42,false},Position{v.x-fx*44,v.y-fy*44,false},Position{v.x+fx*44,v.y+fy*44,false}}){auto z=resolve(q.x,q.y,16);if(!z.hit)return z;}return resolve(v.x,v.y,16);
 }
 float floorElevation()const{return stairTravel.active()?stairTravel.elevation():upper*buildingaccess::levelHeight;}
 bool stairs(bool manual){
  if(stairTravel.active()||access.active())return false;
  int room=playerBuilding();if(room<0||inCar>=0)return false;auto s=original::facilities[room];if(!s.stairs)return false;float d=dist(x,y,s.sx,s.sy);if(d>18)wasStairs=false;
  if(!((manual&&d<=30&&stairCooldown<=.25f)||(!manual&&moving&&!wasStairs&&d<=13&&stairCooldown<=0)))return false;
  lastInterior=room;wasStairs=true;
  if(!continuousStairs){upper=1-upper;stairCooldown=.6f;return true;}
  for(auto p:original::blueprintStairs)if(p.building==room&&p.floor==0){
   buildingaccess::Point low{p.x+p.w*.5f,p.y+1},high{p.x+p.w*.5f,p.y+p.h-1};
   stairTravel.begin(room,upper,{x,y},low,high);stance.reset();aimLocked=false;return true;
  }
  return false;
 }
 void stepStairs(float dt){
  if(!stairTravel.active())return;
  bool done=stairTravel.step(dt);auto p=stairTravel.position();
  walk+=dist(x,y,p.x,p.y)+dt*25;x=p.x;y=p.y;angle=stairTravel.from?-pi/2:pi/2;aim=angle;moving=!done;running=false;
  if(done){upper=1-stairTravel.from;lastInterior=stairTravel.building;stairTravel={};stairCooldown=.75f;wasStairs=true;}
 }
 void updateBuildingDoors(float dt){
  for(unsigned i=0;i<buildingDoors.size();++i){auto r=original::doors[i];if(r.building<0)continue;
   // The 3D free-roam mode allows exploration regardless of business hours.
   bool allowed=continuousStairs||buildingOpen(r.building,dayHour(clock))||playerBuilding()==r.building;
   bool near=!upper&&!stairTravel.active()&&inCar<0&&dist(x,y,r.x+r.w*.5f,r.y+r.h*.5f)<45;
   buildingDoors[i].update(dt,allowed,near);
  }
 }
 bool requestBuildingDoor(){
  if(upper||inCar>=0||stairTravel.active())return false;
  float best=46;int pick=-1;
  for(unsigned i=0;i<buildingDoors.size();++i){auto r=original::doors[i];if(r.building<0)continue;float d=dist(x,y,r.x+r.w*.5f,r.y+r.h*.5f);if(d<best){best=d;pick=int(i);}}
  if(pick<0)return false;auto r=original::doors[pick];if(!continuousStairs&&!buildingOpen(r.building,dayHour(clock))&&playerBuilding()!=r.building){notify("Estabelecimento fechado");return true;}
  buildingDoors[pick].requested=true;return true;
 }

 bool spray(){if(dist(x,y,400,1502)>56||stats.money<250||(stats.wanted==0&&(inCar<0||cars[inCar].v.hp>=100)))return false;
  sound(9);stats.money-=250;stats.wanted=0;stats.heat=0;seen=disguised=false;stats.health=std::min(100,stats.health+35);if(inCar>=0){auto&c=cars[inCar];c.v.hp=c.v.maxHp;}notify("PAY'N'SPRAY! ★ LIMPA");return true;}
 bool interact(){if(stairs(true))return true;if(!upper&&dist(x,y,1646,368)<=46&&stats.money<150){notify("Precisa de $150");return false;}if(!upper&&dist(x,y,1646,368)<=46&&stats.money>=150){sound(6);stats.money-=150;stats.hasSmg=true;stats.weapon=2;stats.smg=30;stats.pistol=12;stats.reserve+=60;stats.armor=std::min(100,stats.armor+35);stats.reload=0;notify("SMG + MUNIÇÃO + COLETE!");return true;}if(!upper&&spray())return true;return continuousStairs&&requestBuildingDoor();}
 int nearestCar(float range=72)const{
  int pick=-1;for(int i=0;i<int(cars.size());++i){auto&c=cars[i];float d=dist(x,y,c.v.x,c.v.y);if(!c.dead&&d<range){range=d;pick=i;}}return pick;
 }
 void leaveCarNow(){
 if(inCar>=0){auto&v=cars[inCar].v;auto p=safeExit(v);x=p.x;y=p.y;v.driver=0;v.speed=std::abs(v.speed)<90?0:std::max(0.f,v.speed*.2f);inCar=-1;disguised=false;suspectCar=-1;if(stats.wanted&&witnessed()){lastX=x;lastY=y;seen=true;unseen=0;}sound(7);return;}
 }
 void enterCarNow(int pick){
 if(pick>=0&&pick<int(cars.size())&&!cars[pick].dead){auto&v=cars[pick].v;bool wasDriven=v.driver!=0;inCar=pick;x=v.x;y=v.y;weaponDrawn=false;exposure=0;v.driver=3;stats.stolen++;sound(7);bool observed=witnessed();bool official=eq(v.kind,"police")||eq(v.kind,"swat");if(stats.wanted>0){if(!observed&&v.id!=suspectCar&&!official){disguised=true;seen=false;floating(x,y-30,"CARRO TROCADO · DISFARCE!",0xff38bdf8);}else{disguised=false;suspectCar=v.id;if(observed){lastX=x;lastY=y;seen=true;unseen=0;}}}if(eq(v.kind,"police")||(wasDriven&&observed))raiseWanted(1,x,y);else floating(x,y-26,"NO VOLANTE!",0xff38bdf8);}
 }
 // Immediate helper retained for the legacy 2D port and existing fixtures.
 void carToggle(){if(inCar>=0){leaveCarNow();return;}if(!upper)enterCarNow(nearestCar());}
 vehicleaccess::Point carLocal(const original::Vehicle&v,float px,float py)const{
  float dx=px-v.x,dy=py-v.y,c=std::cos(v.angle),s=std::sin(v.angle);return {c*dx+s*dy,-s*dx+c*dy};
 }
 Position carWorld(const original::Vehicle&v,vehicleaccess::Point p)const{
  float c=std::cos(v.angle),s=std::sin(v.angle);return {v.x+c*p.x-s*p.y,v.y+s*p.x+c*p.y,false};
 }
 bool requestCarAccess(){
  if(access.active()||stairTravel.active()||upper||stance.jumping())return false;
  bool exit=inCar>=0;int pick=exit?inCar:nearestCar();
  if(pick<0||pick>=int(cars.size()))return false;
  auto&c=cars[pick];auto&v=c.v;
  if(c.dead||std::abs(v.speed)>35){notify("Pare o veículo primeiro");return false;}
  auto kind=vehicle3d::classify(v.kind);auto spec=vehicle3d::spec(kind);
  auto start=carLocal(v,x,y);int side=1;
  vehicleaccess::Point seat{2,spec.width*.22f},outside{2,side*(spec.width/2+metric::shoulderRadius+2)};
  auto world=carWorld(v,outside);auto safe=resolve(world.x,world.y,metric::shoulderRadius);
  if(safe.hit){notify("Porta bloqueada");return false;}
  if(!exit){
   // Approach must be clear of map solids; no teleport through walls.
   for(int i=1;i<=8;++i){auto p=carWorld(v,vehicleaccess::mix(start,outside,float(i)/8));if(resolve(p.x,p.y,metric::shoulderRadius).hit){notify("Aproxime-se da porta");return false;}}
   if(start.y<spec.width/2+metric::shoulderRadius-1){notify("Aproxime-se da porta do motorista");return false;}
  }
  v.speed=0;c.accessHold=true;c.manualLeft=c.manualRight=false;stance.reset();weaponDrawn=false;aimLocked=false;
  access.begin(pick,side,start,outside,seat,exit);return true;
 }
 void updateCarParts(float dt){
  auto move=[&](float&v,float target){v+=std::clamp(target-v,-dt*3.5f,dt*3.5f);};
  for(auto& c:cars){move(c.hood,c.hoodOpen?1.f:0.f);move(c.trunk,c.trunkOpen?1.f:0.f);
   if(!c.accessHold){move(c.doorLeft,c.manualLeft?1.f:0.f);move(c.doorRight,c.manualRight?1.f:0.f);}}
 }
 bool toggleCarPart(int part){
  if(inCar>=0||access.active()||upper)return false;int i=nearestCar(65);if(i<0)return false;
  auto&c=cars[i];if(std::abs(c.v.speed)>3)return false;auto k=vehicle3d::classify(c.v.kind);if(k==vehicle3d::Kind::Moto)return false;
  if(part==0)c.hoodOpen=!c.hoodOpen;else if(part==1){if(vehicle3d::spec(k).truck)return false;c.trunkOpen=!c.trunkOpen;}else{auto p=carLocal(c.v,x,y);if(p.y>=0)c.manualLeft=!c.manualLeft;else c.manualRight=!c.manualRight;}return true;
 }
 void stepCarAccess(float dt){
  if(!access.active())return;
  int pick=access.car;if(pick<0||pick>=int(cars.size())){access={};return;}
  auto&c=cars[pick];if(c.dead){c.accessHold=false;c.doorLeft=c.doorRight=0;access={};return;}
  bool exit=access.exiting();bool done=access.step(dt);
  float door=done?0:access.door();if(access.side>0)c.doorLeft=door;else c.doorRight=door;
  auto p=carWorld(c.v,done?(exit?access.outside:access.seat):access.position());
  walk+=dist(x,y,p.x,p.y);x=p.x;y=p.y;angle=c.v.angle;aim=angle;
  moving=!done&&access.phase==vehicleaccess::Phase::Approach;running=false;
  if(done){c.accessHold=false;if(exit){leaveCarNow();x=p.x;y=p.y;}else enterCarNow(pick);access={};}
 }
 struct DriveResult{bool collided;float impact;};
 static DriveResult drivePhysics(Car&c,float throttle,float steer,bool brake,float dt){
 auto&v=c.v;if(c.dead){v.speed=0;return {false,0};}auto is=[&](const char*k){return eq(v.kind,k);};
 float accel=metric::m(is("moto")?4.8f:is("sports")||is("convertible")?4.4f:is("muscle")||is("lowrider")?3.8f:is("police")||is("ambulance")?3.1f:is("hatch")?2.9f:is("pickup")||is("suv")||is("limo")?2.5f:2.1f);
 if(throttle>0)v.speed+=throttle*accel*dt;else if(throttle<0){if(v.speed>18)v.speed-=accel*1.55f*dt;else v.speed+=throttle*metric::m(1.8f)*dt;}else v.speed-=std::copysign(std::min(std::abs(v.speed),metric::m(brake?5.f:.65f)*dt),v.speed);
 if(brake)v.speed-=std::copysign(std::min(std::abs(v.speed),metric::m(7.f)*dt),v.speed);
 v.speed=std::clamp(v.speed,-v.maxSpeed*.44f,v.maxSpeed);
 float turn=is("moto")?3.25f:is("sports")||is("convertible")||is("hatch")?2.68f:is("van")||is("swat")||is("cargo")||is("limo")?2.02f:2.38f;
 if(std::abs(v.speed)>8)v.angle+=steer*turn*(brake?1.28f:1.f)*std::min(1.f,std::abs(v.speed)/85)*std::copysign(1.f,v.speed)*dt;
 auto p=resolveVehicle(v.x+std::cos(v.angle)*v.speed*dt,v.y+std::sin(v.angle)*v.speed*dt,v.angle,vehicle3d::spec(vehicle3d::classify(v.kind)));v.x=p.x;v.y=p.y;float impact=p.hit?std::abs(v.speed):0;if(p.hit){v.speed*=-.22f;if(impact>135)v.hp=std::max(0.f,v.hp-std::round((impact-120)*.08f));}return {p.hit,impact};
 }
 void drive(Car&c,float throttle,float steer,bool brake,float dt){
 auto res=drivePhysics(c,throttle,steer,brake,dt);auto&v=c.v;auto p=collideProps(v.x,v.y,18,true,v.speed);if(p.broken){v.speed*=.82f;sound(3);}if(p.pos.hit){v.x=p.pos.x;v.y=p.pos.y;if(std::abs(v.speed)>95){sound(3);burst(v.x,v.y,6,3,100,3);}v.speed*=.35f;}c.dead=v.hp<=0;
 }
 float random(){randomState=randomState*1664525u+1013904223u;return float(randomState>>8)/16777216.f;}
 static float cooldownRespawn(float u){return 60+std::clamp(u,0.f,1.f)*60;}
 static int nearestNode(float x,float y){int best=0;float d=1e20f;for(int i=0;i<int(sizeof(original::nodes)/sizeof(original::nodes[0]));i++){auto n=original::nodes[i];float k=dist(x,y,n.x,n.y);if(k<d){d=k;best=i;}}return best;}
 static Position lane(int from,int to){for(auto l:original::lanes)if(l.from==from&&l.to==to)return {l.x,l.y,false};auto n=original::nodes[to];return {n.x,n.y,false};}
 static bool road(float x,float y){for(auto r:city::roads)if(x>=r.x+12&&x<=r.x+r.w-12&&y>=r.y+12&&y<=r.y+r.h-12)return true;return false;}
 void setCamera(float cx,float cy,float w,float h){cameraX=cx;cameraY=cy;cameraW=w;cameraH=h;cameraValid=w>1&&h>1;}
 bool nearCamera(float px,float py,float margin)const{return !cameraValid||(px>=cameraX-margin&&px<=cameraX+cameraW+margin&&py>=cameraY-margin&&py<=cameraY+cameraH+margin);}
 void offscreenTraffic(Car&c,float dt,float signalClock,const std::vector<Car>& all,float fixedRandom=-1){
 auto&v=c.v;if(c.dead||v.driver==3||v.driver==0)return;
 v.speed=std::max(0.f,v.speed);
 constexpr int count=sizeof(original::nodes)/sizeof(original::nodes[0]);
 if(v.next<0||v.next>=count||v.prev<0||v.prev>=count)return;
 auto target=original::nodes[v.next],prev=original::nodes[v.prev];auto pt=lane(v.prev,v.next);
 auto rng=[&](){return fixedRandom>=0?fixedRandom:random();};
 if(dist(pt.x,pt.y,v.x,v.y)<std::max(38.f,original::laneOffset*.85f)){
  std::vector<int> pool;for(int k:target.neighbors)if(k>=0&&k!=v.prev)pool.push_back(k);
  if(pool.empty())for(int k:target.neighbors)if(k>=0)pool.push_back(k);
  if(pool.empty())return;
  auto sign=[](float f){return (f>0)-(f<0);};int straight=-1;
  for(int k:pool){auto q=original::nodes[k];if(sign(q.x-target.x)==sign(target.x-prev.x)&&sign(q.y-target.y)==sign(target.y-prev.y)){straight=k;break;}}
  int chosen=straight>=0&&rng()<.62f?straight:pool[std::min(int(pool.size())-1,int(rng()*pool.size()))];
  v.prev=v.next;v.next=chosen;target=original::nodes[v.next];prev=original::nodes[v.prev];pt=lane(v.prev,v.next);
 }
 v.angle=std::atan2(pt.y-v.y,pt.x-v.x);float fx=std::cos(v.angle),fy=std::sin(v.angle);
 float speed=118;bool hard=false,light=false,blocked=false;int degree=0;for(int k:target.neighbors)if(k>=0)degree++;
 float d=dist(pt.x,pt.y,v.x,v.y);if(degree>=3&&d>=original::roadHalf+14&&d<=original::roadHalf+60){
  bool ns=std::abs(target.x-prev.x)<std::abs(target.y-prev.y);
  if(signal(v.next,signalClock,ns)!=2){speed=0;light=true;}
 }
 for(auto&o:all){auto q=o.v;if(q.id==v.id||o.dead)continue;float ox=q.x-v.x,oy=q.y-v.y;if(std::abs(ox)>124||std::abs(oy)>124)continue;
  float proj=ox*fx+oy*fy,lat=std::abs(-ox*fy+oy*fx);bool same=std::cos(q.angle-v.angle)>.55f,stationary=std::abs(q.speed)<14;
  if(proj>4&&proj<114&&lat<26&&(same||(proj<78&&(!stationary||v.id>q.id)))){
   if(stationary){blocked=true;if(c.jam>(q.driver==0?1.4f:2.4f))continue;}
   speed=proj<90?0:std::min(speed,42.f);if(proj<70){hard=true;break;}
  }
 }
 if(blocked&&!light)c.jam+=dt;else if(!hard)c.jam=0;
 if(hard){v.speed=0;return;}
 v.speed=std::max(0.f,v.speed+(speed-v.speed)*std::min(1.f,dt*(speed<v.speed?16.5f:4.5f)));
 v.x=std::clamp(v.x+fx*v.speed*dt,32.f,city::width-32);v.y=std::clamp(v.y+fy*v.speed*dt,32.f,city::height-32);
 }
 void updateTraffic(float dt){
  float px=seen?x:lastX,py=seen?y:lastY;
  for(auto&c:cars){if(c.accessHold)continue;auto v=c.v;bool pursuit=v.driver==2&&stats.wanted>0&&std::abs(v.x-px)<920&&std::abs(v.y-py)<760;
   if(nearCamera(v.x,v.y,320)||pursuit)traffic(c,dt);else offscreenTraffic(c,dt,clock,cars);
  }
 }
 void offscreenPed(Ped&p,float dt,float hour){tickSpeech(p,dt);
  p.hitFlash=std::max(0.f,p.hitFlash-dt);p.investigate=std::max(0.f,p.investigate-dt);
  if(p.hp<=0){p.ko-=dt;p.moving=false;return;}if(eq(p.p.kind,"vinnie")||p.p.homeR>0)return;
  p.cross=-1;int count=sizeof(city::blocks)/sizeof(city::blocks[0]),bi=(p.p.block%count+count)%count,ci=(p.corner%4+4)%4;
  auto b=city::blocks[bi];float tx=b.x+(ci==1||ci==2?b.w+16:-16),ty=b.y+(ci>=2?b.h+16:-16);bool idle=false;
  if(eq(p.p.kind,"pedestrian")&&p.p.id>=1&&p.p.id<=int(sizeof(original::routines)/sizeof(original::routines[0]))){auto r=original::routines[p.p.id-1][std::clamp(int(hour*2),0,47)];if(r.valid){tx=r.x;ty=r.y;idle=r.idle;}}
  float dx=tx-p.x,dy=ty-p.y,d=std::hypot(dx,dy);
  if(d<22){if(idle)p.moving=false;else p.corner=(p.corner+p.p.patrol+4)%4;return;}
  float speed=std::clamp(p.p.speed*.35f,metric::m(.8f),metric::walk),step=std::min(d,speed*dt);
  p.x+=dx/d*step;p.y+=dy/d*step;p.phase+=step;p.angle=std::atan2(dy,dx);p.moving=step>0;
 }
 void preparePedContext(){
 hostileTargets.clear();pedObstacles.clear();activeShooters=0;
 for(auto&p:peds){if(p.hp<=0)continue;if(p.windup>0)activeShooters++;if(eq(p.p.kind,"gangster")||eq(p.p.kind,"boss"))hostileTargets.push_back({p.p.id,p.x,p.y,p.state==1||p.windup>0});}
 for(auto&p:props)if(!p.broken&&nearCamera(p.p.x,p.p.y,320))pedObstacles.push_back({p.p.x,p.p.y,p.p.radius});
 for(auto&c:cars)if(!c.dead&&c.v.driver!=3&&nearCamera(c.v.x,c.v.y,320))pedObstacles.push_back({c.v.x,c.v.y,24});
 }
 const HostileTarget* guardTarget(const Ped&p)const{
 const HostileTarget* target=nullptr;float best=1e30f,maxSearch=stats.wanted?420:740,d=dist(x,y,p.x,p.y);
 for(auto&h:hostileTargets){if(!h.active)continue;float hd=dist(p.x,p.y,h.x,h.y),sq=hd*hd;
 if(hd>maxSearch||(stats.wanted&&hd>d*.92f&&hd>220))continue;
 auto see=[&](float range,float fov){return hd<=range&&(hd<18||std::abs(std::remainder(std::atan2(h.y-p.y,h.x-p.x)-p.angle,2*pi))<=fov)&&clearLine(p.x,p.y,h.x,h.y);};
 if(!(h.active?(canHear(p.x,p.y,h.x,h.y,440)||see(400,1.12f)):see(320,1.05f)))continue;
 float score=sq*(h.active?.2f:1.f);if(score<best){best=score;target=&h;}
 }return target;
 }
 void updatePeds(float dt){
 preparePedContext();
  float px=seen?x:lastX,py=seen?y:lastY;
  for(auto&p:peds){bool pursuit=eq(p.p.kind,"cop")&&stats.wanted>0&&std::abs(p.x-px)<760&&std::abs(p.y-py)<760;
   if(!nearCamera(p.x,p.y,280)&&!pursuit&&p.state==0&&p.p.homeR<=0&&p.investigate<=0&&!eq(p.p.kind,"vinnie")&&!eq(p.p.kind,"boss"))offscreenPed(p,dt,dayHour(clock));else stepPed(p,dt);
  }
 }
 void traffic(Car&c,float dt){
 auto&v=c.v;if(!v.driver||v.driver==3||c.dead)return;
 const int count=sizeof(original::nodes)/sizeof(original::nodes[0]);if(v.next<0||v.next>=count||v.prev<0||v.prev>=count)return;
 v.speed=std::max(0.f,v.speed);bool emergency=v.driver==2&&stats.wanted>0;float px=seen?x:lastX,py=seen?y:lastY;
 auto target=original::nodes[v.next],prev=original::nodes[v.prev];auto pt=lane(v.prev,v.next);
 float dx=pt.x-v.x,dy=pt.y-v.y,sx=pt.x-prev.x,sy=pt.y-prev.y;
 if(std::hypot(dx,dy)<42.5f||(sx*sx+sy*sy>100&&dx*sx+dy*sy<=0)){
  std::vector<int> pool;for(int i:target.neighbors)if(i>=0&&i!=v.prev)pool.push_back(i);if(pool.empty())for(int i:target.neighbors)if(i>=0)pool.push_back(i);if(pool.empty())return;
  int chosen=pool[std::min(int(pool.size())-1,int(random()*pool.size()))];
  if(emergency){int node=nearestNode(px,py);auto dest=original::nodes[node];if(seen||v.next!=node){float best=1e20f;for(int i:pool){auto cand=original::nodes[i];float score=std::abs(cand.x-dest.x)+std::abs(cand.y-dest.y);if(score<best){best=score;chosen=i;}}}}
  else if(random()<.62f){for(int i:pool){auto a=original::nodes[i];if((a.x>target.x)-(a.x<target.x)==(target.x>prev.x)-(target.x<prev.x)&&(a.y>target.y)-(a.y<target.y)==(target.y>prev.y)-(target.y<prev.y)){chosen=i;break;}}}
  v.prev=v.next;v.next=chosen;target=original::nodes[v.next];prev=original::nodes[v.prev];pt=lane(v.prev,v.next);
 }
 float desired=std::atan2(pt.y-v.y,pt.x-v.x),fx=std::cos(v.angle),fy=std::sin(v.angle);
 bool blocked=false,hard=false,parked=false,stationary=false,player=false,headon=false,sideStatic=false;float minProj=1e9f,minLat=1e9f,blockProj=1e9f,side=1,passSide=-1;
 for(auto&o:cars){auto a=o.v;if(a.id==v.id||o.dead)continue;float ox=a.x-v.x,oy=a.y-v.y;if(std::abs(ox)>136||std::abs(oy)>136)continue;
  float proj=ox*fx+oy*fy,lat=-ox*fy+oy*fx,l=std::abs(lat),hd=std::cos(a.angle-v.angle);bool stat=std::abs(a.speed)<14,park=a.driver==0||(a.driver==3&&stat),can=c.jam>(park?.85f:2.45f);
  if(can&&stat&&proj>-34&&proj<104&&l<58){sideStatic=true;passSide=lat>=0?-1:1;if(proj>18&&l<minLat){minLat=l;blockProj=proj;}}
  if(proj<=4||proj>=126)continue;
  if(hd>.65f||a.driver==0){if(l<28){minProj=std::min(minProj,proj);if(proj<96){blocked=true;parked=park;stationary=stat;player=a.driver==3;side=lat>=0?-1:1;if(proj<76)hard=true;}}}
  else if(hd<-.55f&&proj<86&&l<28){blocked=headon=parked=stationary=true;side=1;if(proj<68&&c.jam<=3.6f)hard=true;break;}
  else if(proj<86&&l<28&&c.jam<=3.6f&&(std::abs(a.speed)>16||v.id>a.id)){blocked=true;parked=park;stationary=stat;player=a.driver==3;side=lat>=0?-1:1;if(proj<68)hard=true;break;}
 }
 bool stop=false;int degree=0;for(int i:target.neighbors)if(i>=0)degree++;
 if(!emergency&&degree>=3){float d=dist(v.x,v.y,pt.x,pt.y);bool ns=std::abs(target.x-prev.x)<std::abs(target.y-prev.y);bool red=signal(v.next,clock,ns)!=2;
 if(red&&((d>=114&&d<=160)||(blocked&&stationary&&!parked&&d>114&&d<=280)))stop=true;
 else if(!red&&d>=110&&d<=144)for(auto&o:cars){if(o.dead||o.v.id==v.id||std::abs(o.v.speed)>22)continue;float proj=(o.v.x-v.x)*fx+(o.v.y-v.y)*fy;if(dist(o.v.x,o.v.y,target.x,target.y)<72&&proj>18&&proj<135){stop=true;break;}}}
 float old=c.jam;if(blocked&&stationary&&!stop)c.jam+=dt;else if(sideStatic&&!stop)c.jam=std::max(c.jam,parked?1.15f:2.65f);else c.jam=std::max(0.f,c.jam-dt*(blocked?.4f:1.4f));
 bool ready=old>(parked?.85f:2.45f),breaking=old>3.6f, bypass=!stop&&((ready&&(stationary||sideStatic)&&(!player||breaking))||headon||breaking);
 if((ready||sideStatic||headon)&&!stop){float bias=(blocked?side:passSide)*(headon?.38f:blocked||minLat<38?1.12f:.28f);float a=desired+bias;if(road(v.x+std::cos(a)*34,v.y+std::sin(a)*34))desired=a;else {a=desired-bias;if(road(v.x+std::cos(a)*34,v.y+std::sin(a)*34))desired=a;}}
 float turn=std::remainder(desired-v.angle,2*pi);v.angle+=std::clamp(turn,-7.4f*dt,7.4f*dt);
 float speed=emergency?195+stats.wanted*12:114;if(!blocked&&minProj<126)speed*=std::clamp((minProj-94)/32,.18f,1.f);
 if(std::abs(turn)>1.35f)speed=0;else if(std::abs(turn)>.55f&&!(bypass&&(blocked||minLat<38)))speed*=.42f;
 if(emergency&&seen&&dist(v.x,v.y,px,py)<195)speed=0;
 if((blocked&&!bypass)||stop)speed=0;else if(bypass&&(blocked||minLat<40))speed=std::min(speed,blockProj<76&&minLat<38?46.f:112.f);
 float rate=speed<v.speed?(blocked||stop?18.f:11.5f):4.8f;v.speed=std::max(0.f,v.speed+(speed-v.speed)*std::min(1.f,dt*rate));if(hard&&!bypass)v.speed=std::min(v.speed,minProj<68?0.f:10.f);
 auto p=resolveVehicle(v.x+std::cos(v.angle)*v.speed*dt,v.y+std::sin(v.angle)*v.speed*dt,v.angle,vehicle3d::spec(vehicle3d::classify(v.kind)));v.x=p.x;v.y=p.y;if(p.hit){v.angle=std::atan2(target.y-v.y,target.x-v.x);v.speed=std::min(v.speed,45.f);}
 }
 void respawnPolice(float dt){
 for(auto&p:peds){if(p.hp>0||!eq(p.p.kind,"cop"))continue;if(p.respawn<=0){p.respawn=cooldownRespawn(random());continue;}p.respawn-=dt;if(p.respawn<=0){auto pos=resolve(original::precinctX,original::precinctY,15);p.x=pos.x;p.y=pos.y;p.hp=p.p.hp;p.state=0;p.mag=p.p.mag;p.reload=p.windup=p.ko=p.attack=0;p.navTimer=0;p.cross=-1;}}
 for(auto&c:cars){if(!c.dead||(!eq(c.v.kind,"police")&&!eq(c.v.kind,"swat")))continue;if(c.respawn<=0){c.respawn=cooldownRespawn(random());continue;}c.respawn-=dt;if(c.respawn<=0){int count=sizeof(original::precinctLanes)/sizeof(original::precinctLanes[0]);auto l=original::precinctLanes[std::min(count-1,int(random()*count))];auto a=original::nodes[l.from],b=original::nodes[l.to];c.v.prev=l.from;c.v.next=l.to;c.v.x=(a.x+b.x)*.5f+(l.x-b.x);c.v.y=(a.y+b.y)*.5f+(l.y-b.y);c.v.angle=std::atan2(b.y-a.y,b.x-a.x);c.v.hp=c.v.maxHp;c.v.speed=0;c.v.driver=2;c.dead=false;c.explosionHandled=false;c.jam=0;}}
 }
 bool clearLine(float ax,float ay,float bx,float by)const{
 float minX=std::min(ax,bx),maxX=std::max(ax,bx),minY=std::min(ay,by),maxY=std::max(ay,by);for(auto r:original::sight){if(maxX<r.x||minX>r.x+r.w||maxY<r.y||minY>r.y+r.h)continue;float lo=0,hi=1;bool valid=true;float origin[]={ax,ay},dir[]={bx-ax,by-ay},minv[]={r.x,r.y},maxv[]={r.x+r.w,r.y+r.h};for(int k=0;k<2;k++){if(std::abs(dir[k])<.0001f){if(origin[k]<minv[k]||origin[k]>maxv[k])valid=false;continue;}float a=(minv[k]-origin[k])/dir[k],b=(maxv[k]-origin[k])/dir[k];if(a>b)std::swap(a,b);lo=std::max(lo,a);hi=std::min(hi,b);if(lo>hi)valid=false;}if(valid&&hi>.01f&&lo<.99f)return false;}return true;
 }
 bool sees(float ax,float ay,float facing,float range,float fov)const{float d=dist(ax,ay,x,y);return d<=range&&(d<18||std::abs(std::remainder(std::atan2(y-ay,x-ax)-facing,2*pi))<=fov)&&clearLine(ax,ay,x,y);}
 bool canHear(float ax,float ay,float bx,float by,float radius)const{float d=dist(ax,ay,bx,by);return d<=radius&&(d<=radius*.52f||clearLine(ax,ay,bx,by));}
 void raiseWanted(int amount,float px,float py){int prior=stats.wanted;stats.wanted=std::clamp(stats.wanted+amount,0,5);stats.heat=std::max(stats.heat,18.f);lastX=px;lastY=py;seen=true;unseen=0;disguised=false;if(stats.wanted>prior){sound(8);std::string stars;for(int i=0;i<stats.wanted;i++)stars+="★";floating(px,py-28,stars+" PROCURADO!",0xfff87171);}}
 bool witnessed()const{if(observingCop())return true;if(upper)return false;for(auto&c:cars)if(!c.dead&&c.v.driver==2&&sees(c.v.x,c.v.y,c.v.angle,410,.95f))return true;return false;}
 bool observingCop()const{if(upper)return false;for(auto&p:peds)if(p.hp>0&&eq(p.p.kind,"cop")&&sees(p.x,p.y,p.angle,390,1.08f))return true;return false;}
 int alert(float px,float py,float radius,bool byPlayer){int count=0;for(auto&p:peds)if(p.hp>0&&eq(p.p.kind,"cop")&&canHear(p.x,p.y,px,py,radius)){p.investigate=5.5f;p.investigateX=px;p.investigateY=py;p.angle=std::atan2(py-p.y,px-p.x);if(p.speechTimer<=0&&visualRandom()<.45f)say(p,"QUE BARULHO FOI ESSE?",1.4f);count++;}if(byPlayer&&count&&stats.wanted){lastX=px;lastY=py;unseen=0;disguised=false;}return count;}
 void police(float dt){if(!stats.wanted){seen=disguised=false;unseen=0;searchRadius=160;if(weaponDrawn&&stats.weapon&&inCar<0){exposure=observingCop()?exposure+dt:std::max(0.f,exposure-dt*2.2f);if(exposure>=.75f){exposure=0;raiseWanted(1,x,y);}}else exposure=0;return;}bool now=false;if(!upper){
  for(auto&p:peds)if(p.hp>0&&eq(p.p.kind,"cop")&&sees(p.x,p.y,p.angle,disguised?44:390,disguised?.65f:1.08f)){now=true;break;}
  if(!now)for(auto&c:cars)if(!c.dead&&c.v.driver==2&&sees(c.v.x,c.v.y,c.v.angle,disguised?52:410,disguised?.55f:.95f)){now=true;break;}
 }seen=now;if(now){lastX=x;lastY=y;unseen=0;disguised=false;searchRadius=150;suspectCar=inCar<0?-1:cars[inCar].v.id;stats.heat=std::max(stats.heat,float(10+stats.wanted*2));}
 else{unseen+=dt;searchRadius=150+std::min(280.f,unseen*18);stats.heat-=dt*(disguised?2.3f:1.45f);if(stats.heat<=0){stats.wanted=std::max(0,stats.wanted-1);stats.heat=stats.wanted?14:0;if(!stats.wanted){disguised=false;seen=false;suspectCar=-1;floating(x,y-28,"POLÍCIA DESPISTADA!",0xff34d399);}}}
 }
 void collideCars(){for(size_t i=0;i<cars.size();i++)for(size_t k=i+1;k<cars.size();k++){auto&a=cars[i];auto&b=cars[k];if(a.dead||b.dead||std::abs(a.v.x-b.v.x)>140||std::abs(a.v.y-b.v.y)>140)continue;auto&A=a.v;auto&B=b.v;
 auto sa=vehicle3d::spec(vehicle3d::classify(A.kind)),sb=vehicle3d::spec(vehicle3d::classify(B.kind));auto ca=metric::vehicleCapsule(sa.length,sa.width),cb=metric::vehicleCapsule(sb.length,sb.width);
 float deep=0;for(float ax:{-ca.offset,-ca.offset*.5f,0.f,ca.offset*.5f,ca.offset})for(float bx:{-cb.offset,-cb.offset*.5f,0.f,cb.offset*.5f,cb.offset})deep=std::max(deep,ca.radius+cb.radius-dist(A.x+std::cos(A.angle)*ax,A.y+std::sin(A.angle)*ax,B.x+std::cos(B.angle)*bx,B.y+std::sin(B.angle)*bx));if(deep<=0)continue;float d=dist(A.x,A.y,B.x,B.y),nx=d>.001f?(A.x-B.x)/d:std::cos(A.angle+pi),ny=d>.001f?(A.y-B.y)/d:std::sin(A.angle+pi);float share=a.accessHold?0.f:b.accessHold?1.f:B.driver==0?.35f:A.driver==0?.65f:.5f;auto p=resolveVehicle(A.x+nx*(deep+.5f)*share,A.y+ny*(deep+.5f)*share,A.angle,sa),q=resolveVehicle(B.x-nx*(deep+.5f)*(1-share),B.y-ny*(deep+.5f)*(1-share),B.angle,sb);A.x=p.x;A.y=p.y;B.x=q.x;B.y=q.y;
  float impact=(std::cos(B.angle)*B.speed-std::cos(A.angle)*A.speed)*nx+(std::sin(B.angle)*B.speed-std::sin(A.angle)*A.speed)*ny;A.speed*=impact>18?.48f:.85f;B.speed*=impact>18?.48f:.85f;if(impact>110){float dmg=std::round((impact-95)*.08f);A.hp=std::max(0.f,A.hp-dmg);B.hp=std::max(0.f,B.hp-dmg);a.dead=A.hp<=0;b.dead=B.hp<=0;}
 }}
 float visualRandom(){visualRng=visualRng*1664525u+1013904223u;return float(visualRng>>8)/16777216.f;}
 void burst(float px,float py,int count,int kind,float speed,float size,float fixedRandom=-1){
  auto rng=[&](){return fixedRandom>=0?fixedRandom:visualRandom();};
  for(int i=0;i<count;i++){float a=2*pi*i/std::max(1,count)+(rng()-.5f)*.7f,v=speed*(.45f+rng()*.75f),life=.22f+rng()*.32f;
   Particle p{px,py,std::cos(a)*v,std::sin(a)*v,life,life,std::max(2.f,size+(rng()-.5f)*2),kind};
   if(particles.size()<260)particles.push_back(p);else particles[particleCursor]=p;
   particleCursor=(particleCursor+1)%260;
  }
 }
 void updateFx(float dt){
  for(auto&f:flashes)f.life-=dt;
  flashes.erase(std::remove_if(flashes.begin(),flashes.end(),[](auto f){return f.life<=0;}),flashes.end());
  float drag=std::pow(.06f,dt);bool alive=false;
  for(auto&p:particles){if(p.life<=0)continue;p.life=std::max(0.f,p.life-dt);if(p.life<=0)continue;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=drag;p.vy*=drag;alive=true;}
  if(!alive){particles.clear();particleCursor=0;}
 }
 void damagePed(Ped&p,int damage,float kx,float ky,bool byPlayer=true){
 if(p.hp<=0||eq(p.p.kind,"vinnie"))return;p.hp-=damage;p.hitFlash=.09f;if(byPlayer||eq(p.p.kind,"pedestrian"))p.state=eq(p.p.kind,"pedestrian")?2:1;p.x+=kx*.08f;p.y+=ky*.08f;sound(3);burst(p.x,p.y,6,2,165,3.5f);
 if(byPlayer&&(eq(p.p.kind,"cop")||(eq(p.p.kind,"pedestrian")&&random()<.45f)))raiseWanted(1,p.x,p.y);
 if(p.hp<=0){p.hp=0;p.hitFlash=0;p.ko=14;p.moving=false;if(!byPlayer)return;stats.kills++;if(eq(p.p.kind,"boss")||eq(p.p.kind,"gangster")){stats.gangKills++;int bounty=eq(p.p.kind,"boss")?1200:120;stats.money+=bounty;floating(p.x,p.y-16,"+$"+std::to_string(bounty),0xff34d399);sound(6);}stats.respect+=eq(p.p.kind,"boss")?40:eq(p.p.kind,"cop")?12:6;}
 }
 void damageProp(StreetProp&p,int dmg){if(p.broken)return;p.hp-=dmg;burst(p.p.x,p.p.y,6,3,120,3);if(p.hp<=0)p.broken=true;}
 void emitBullet(float ax,float ay,float dir,float speed,float range,float radius,int dmg,bool player,int floor,int room,bool allied=false){
 if(bullets.size()>=256)return;bullets.push_back({ax,ay,std::cos(dir)*speed,std::sin(dir)*speed,range/speed,radius,dmg,player,floor,room,allied?0:player?(stats.weapon==2?1:0):2,allied,ax,ay,player&&inCar<0?vertical::muzzle(stance.height(),stance.bend()):vertical::muzzleHeight});if(flashes.size()<16)flashes.push_back({ax,ay,dir,.065f});burst(ax,ay,3,3,130,3);
 }
 void fire(){
 if(cooldown>0||stats.reload>0)return;auto s=weapons[stats.weapon];int room=playerBuilding();
 if(stats.weapon==0){cooldown=s.cooldown;danger=1.6f;melee=.2f;sound(2);if(!upper){for(auto&p:peds){float d=dist(x,y,p.x,p.y);if(p.hp>0&&inside(p.x,p.y)==room&&d<=61)damagePed(p,s.damage,(p.x-x)/std::max(1.f,d)*180,(p.y-y)/std::max(1.f,d)*180);}
 for(auto&p:props)if(eq(p.p.kind,"crate")&&dist(x,y,p.p.x,p.p.y)<=57)damageProp(p,s.damage);}return;}
 if(stats.mag()==0){cooldown=.25f;bool ok=stats.startReload();sound(ok?11:12);floating(x,y-26,ok?"RECARREGANDO...":"SEM MUNIÇÃO! [1] Punhos",ok?0xfffbbf24:0xfff87171);return;}
 weaponDrawn=true;stats.mag()--;cooldown=s.cooldown;danger=1.6f;sound(stats.weapon==2?1:0);
 float speed=stats.weapon==2?880:820;float mx=x+std::cos(aim)*metric::m(.45f),my=y+std::sin(aim)*metric::m(.45f);
 emitBullet(mx,my,aim,speed,s.range,stats.weapon==2?5:6,s.damage,true,upper,room);
 if(alert(mx,my,440,true)>0&&!stats.wanted&&observingCop())raiseWanted(1,x,y);if(stats.mag()==0&&stats.startReload()){sound(11);floating(x,y-26,"RECARREGANDO...",0xfffbbf24);}
 }
 void updateBullets(float dt){
 for(auto&b:bullets){float ax=b.x,ay=b.y;b.prevX=ax;b.prevY=ay;b.life-=dt;b.x+=b.vx*dt;b.y+=b.vy*dt;if(b.life<=0||b.x<18||b.x>city::width-18||b.y<18||b.y>city::height-18){b.life=0;continue;}
 if(!clearLine(ax,ay,b.x,b.y)){burst(b.x,b.y,3,3,90,2.5f);b.life=0;continue;}
 float best=2;int type=0,index=-1;auto hit=[&](float x,float y,float r,int k,int i){float t=segmentT(x,y,ax,ay,b.x,b.y);if(t<best&&dist(x,y,ax+(b.x-ax)*t,ay+(b.y-ay)*t)<r){best=t;type=k;index=i;}};
 if(b.player&&!b.floor){for(int i=0;i<int(peds.size());i++){auto&p=peds[i];if(p.hp>0&&!eq(p.p.kind,"vinnie")&&inside(p.x,p.y)==b.room&&vertical::intersects(vertical::body(0,0),b.z))hit(p.x,p.y,b.r+p.p.radius,1,i);}
 for(int i=0;i<int(props.size());i++){auto&p=props[i];if(!p.broken&&(eq(p.p.kind,"crate")||eq(p.p.kind,"hydrant")))hit(p.p.x,p.p.y,b.r+11,2,i);}
 for(int i=0;i<int(cars.size());i++)if(!cars[i].dead&&i!=inCar)hit(cars[i].v.x,cars[i].v.y,26,3,i);
 }else if(b.allied){for(int i=0;i<int(peds.size());i++){auto&p=peds[i];if(p.hp>0&&(eq(p.p.kind,"gangster")||eq(p.p.kind,"boss"))&&vertical::intersects(vertical::body(0,0),b.z))hit(p.x,p.y,b.r+p.p.radius,5,i);}}
 else if(!b.player&&upper==b.floor&&playerBuilding()==b.room&&(inCar>=0||vertical::intersects(vertical::body(stance.height(),stance.bend()),b.z)))hit(x,y,b.r+15,4,0);
 if(type==1)damagePed(peds[index],b.damage,b.vx*.25f,b.vy*.25f);
 if(type==2)damageProp(props[index],b.damage);
 if(type==3){auto&c=cars[index];c.v.hp=std::max(0.f,c.v.hp-b.damage);if(c.v.hp<=0)c.dead=true;}
 if(type==4)damagePlayer(b.damage);
 if(type==5)damagePed(peds[index],b.damage,b.vx*.2f,b.vy*.2f,false);
 if(type){burst(b.x,b.y,3,3,90,2.5f);b.life=0;}
 }bullets.erase(std::remove_if(bullets.begin(),bullets.end(),[](auto b){return b.life<=0;}),bullets.end());
 }
 void damagePlayer(int d){if(inCar>=0){auto& c=cars[inCar];c.v.hp=std::max(0.f,c.v.hp-std::round(d*.8f));c.dead=c.v.hp<=0;sound(3);}else{stats.damage(d);hitFlash=.12f;sound(4);burst(x,y,6,2,140,3.5f);}}
 void updateExplosions(float dt){
 for(auto& e:explosions)e.life-=dt;
 explosions.erase(std::remove_if(explosions.begin(),explosions.end(),[](auto e){return e.life<=0;}),explosions.end());
 for(int i=0;i<int(cars.size());i++){auto& c=cars[i];if(!c.dead)continue;auto& v=c.v;
 if(!c.explosionHandled){bool player=i==inCar;c.explosionHandled=true;c.respawn=eq(v.kind,"police")||eq(v.kind,"swat")?cooldownRespawn(random()):18.f;v.speed=0;v.driver=0;if(explosions.size()<12)explosions.push_back({v.x,v.y,.55f});burst(v.x,v.y,20,3,240,6);burst(v.x,v.y,10,4,150,7);sound(5);alert(v.x,v.y,680,player);if(player){inCar=-1;auto q=safeExit(v);x=q.x;y=q.y;damagePlayer(45);}continue;}
 if(eq(v.kind,"police")||eq(v.kind,"swat"))continue;
 c.respawn-=dt;if(c.respawn<=0){for(auto source:original::vehicles)if(source.id==v.id){v=source;c.dead=false;c.explosionHandled=false;c.jam=0;break;}}
 }
 }
 void vehicleImpacts(){for(auto&c:cars){auto&v=c.v;if(c.dead||std::abs(v.speed)<85)continue;bool player=v.driver==3;float speed=std::abs(v.speed);for(auto&p:peds){if(p.hp<=0||eq(p.p.kind,"vinnie")||std::abs(p.x-v.x)>32||std::abs(p.y-v.y)>32)continue;if(dist(p.x,p.y,v.x,v.y)<32&&(player||speed>=115)){damagePed(p,int(std::round(speed*(player?.35f:.18f))),std::cos(v.angle)*240,std::sin(v.angle)*240,player);if(player)danger=2;}}}}
 void stepPed(Ped&p,float dt){tickSpeech(p,dt);
 if(p.hp<=0){p.ko-=dt;p.moving=false;if(p.ko<=0&&!eq(p.p.kind,"boss")&&!eq(p.p.kind,"cop")){int count=sizeof(city::blocks)/sizeof(city::blocks[0]);auto b=city::blocks[(p.p.block%count+count)%count];int c=(p.corner%4+4)%4;p.x=b.x+(c==1||c==2?b.w+16:-16);p.y=b.y+(c>=2?b.h+16:-16);p.hp=p.p.hp;p.mag=p.p.mag;p.reload=p.windup=p.attack=0;p.state=0;p.navTimer=0;p.cross=-1;p.progressValid=false;}return;}
 p.hitFlash=std::max(0.f,p.hitFlash-dt);p.investigate=std::max(0.f,p.investigate-dt);p.attack=std::max(0.f,p.attack-dt);if(p.reload>0){p.reload-=dt;if(p.reload<=0)p.mag=p.p.mag;}
 float dx=x-p.x,dy=y-p.y,d=std::max(1.f,std::hypot(dx,dy)),tx=p.p.x,ty=p.p.y,speed=p.p.speed;
 bool cop=eq(p.p.kind,"cop"),civil=eq(p.p.kind,"pedestrian"),boss=eq(p.p.kind,"boss");
 if(eq(p.p.kind,"vinnie")){p.angle=std::atan2(dy,dx);p.moving=false;return;}
 bool los=d<440&&!upper&&clearLine(p.x,p.y,x,y);
 if(civil){if(danger>0&&d<340){if(p.state!=2)say(p,visualRandom()>.5f?"SOCORRO!":"TIROTEIO!",1.5f);p.state=2;p.cross=-1;}if(p.state==2&&d>480)p.state=0;if(p.state==2){tx=p.x-dx/d*240;ty=p.y-dy/d*240;speed*=1.85f;}}
 else if((cop&&stats.wanted>0&&(seen||d<420||p.state==1))||(!cop&&(p.state==1||(boss&&d<420&&los))))p.state=1;else if(cop&&!stats.wanted)p.state=0;
 const auto* guard=cop?guardTarget(p):nullptr;
 if(guard){
 float gx=guard->x-p.x,gy=guard->y-p.y,gd=std::max(1.f,std::hypot(gx,gy));bool line=gd<440&&clearLine(p.x,p.y,guard->x,guard->y);float a=std::atan2(gy,gx);
 tx=guard->x;ty=guard->y;speed*=1.12f;
 if(line&&gd<=165){tx=p.x-gy/gd*p.p.strafe*100;ty=p.y+gx/gd*p.p.strafe*100;speed=p.p.speed*.55f;}
 if(!line||p.reload>0)p.windup=0;
 else if(p.windup>0){p.windup-=dt;speed*=.25f;if(p.windup<=0&&p.mag>0){emitBullet(p.x+std::cos(a)*20,p.y+std::sin(a)*20,a,520,520*1.15f,5,14,false,0,inside(p.x,p.y),true);p.mag--;p.attack=.88f;activeShooters++;sound(0);if(!p.mag){p.reload=p.p.reload;say(p,"RECARREGANDO!",1.2f);}}}
 else if(gd<400&&p.mag>0&&p.attack<=0){p.windup=.26f;if(p.speechTimer<=0&&visualRandom()>.55f)say(p,"SOLTE A ARMA!",1.2f);}
 if(p.windup>0)p.angle=a;
 }else if(p.state==1&&!civil){tx=cop&&!seen?lastX:x;ty=cop&&!seen?lastY:y;speed*=cop&&stats.wanted>=2?1.35f:1.f;
 if(los&&d<=235&&(!cop||seen)){float side=p.p.id%2?1.f:-1.f;tx=p.x+(-dy/d*side-(d<140?dx/d*.65f:0))*100;ty=p.y+(dx/d*side-(d<140?dy/d*.65f:0))*100;speed*=.85f;}
 bool canShoot=los&&(!cop||seen)&&p.reload<=0&&p.mag>0;
 if(!canShoot)p.windup=0;else if(p.windup>0){p.windup-=dt;speed*=.25f;if(p.windup<=0){float a=std::atan2(dy,dx),v=boss?560:cop?520:460;emitBullet(p.x+std::cos(a)*20,p.y+std::sin(a)*20,a,v,v*1.15f,boss?6:5,boss?16:cop?14:9,false,0,inside(p.x,p.y));p.mag--;activeShooters++;sound(0);p.attack=cop?std::max(.72f,1.3f-stats.wanted*.1f):boss?.68f+random()*.28f:1.35f+random()*.55f;if(p.mag<=0){p.reload=p.p.reload;say(p,"RECARREGANDO!",1.2f);}}}else if(d<380&&p.attack<=0&&activeShooters<std::min(4,2+stats.wanted/2)){p.windup=cop?.32f:boss?.28f:.36f;if(visualRandom()>(cop?.72f:.68f))say(p,cop?"POLÍCIA! PARADO!":boss?"VICE PIXEL É MEU!":"LOBOS NA ÁREA!",cop?1.1f:1.15f);}
 }else if(p.state==0){
 bool routine=false;if(cop&&p.investigate>0){routine=true;tx=p.investigateX;ty=p.investigateY;}
 if(civil&&p.p.id>=1&&p.p.id<=int(sizeof(original::routines)/sizeof(original::routines[0]))&&p.cross<0){
  const auto r=original::routines[p.p.id-1][std::clamp(int(dayHour(clock)*2),0,47)];
  if(r.valid){routine=true;tx=r.x;ty=r.y;if(dist(p.x,p.y,tx,ty)<26){if(!r.idle){p.moving=false;return;}float a=clock*.08f+p.p.id;tx+=std::cos(a)*18;ty+=std::sin(a)*18;speed*=.42f;}}
 }
 if(!routine&&p.p.homeR>0){float a=clock*.12f+p.p.id;tx=p.p.homeX+std::cos(a)*p.p.homeR*.55f;ty=p.p.homeY+std::sin(a)*p.p.homeR*.55f;speed*=.45f;}
 else if(!routine){
  auto corner=[&](){auto b=city::blocks[std::clamp(p.p.block,0,int(sizeof(city::blocks)/sizeof(city::blocks[0]))-1)];int c=(p.corner%4+4)%4;tx=b.x+(c==1||c==2?b.w+16:-16);ty=b.y+(c>=2?b.h+16:-16);};corner();
  if(p.cross<0&&dist(p.x,p.y,tx,ty)<22){
   if(civil&&random()<.44f){int axis=random()<.5f?0:1;for(int k=0;k<int(sizeof(original::crosswalks)/sizeof(original::crosswalks[0]));k++){auto c=original::crosswalks[k];if(c.block==p.p.block&&c.corner==p.corner&&(p.cross<0||c.axis==axis))p.cross=k;}p.crossPhase=0;}
   if(p.cross<0){p.corner=(p.corner+p.p.patrol+4)%4;corner();}
  }
  if(p.cross>=0){auto c=original::crosswalks[p.cross];tx=c.cx;ty=c.cy;
   if(p.crossPhase==0&&dist(p.x,p.y,tx,ty)<14)p.crossPhase=1;
   if(p.crossPhase==1){if(signal(c.node,clock,c.axis==0)!=0){p.moving=false;return;}p.crossPhase=2;}
   if(p.crossPhase==2){tx=c.fx;ty=c.fy;speed*=1.12f;if(dist(p.x,p.y,tx,ty)<14){p.p.block=c.destBlock;p.corner=c.destCorner;p.cross=-1;corner();}}
  }
 }
 }
 // A* uses the exact original weighted navigation grid, with limited work per replan.
 p.navTimer-=dt;
 if(p.cross<0&&dist(p.x,p.y,tx,ty)>18&&(!clearLine(p.x,p.y,tx,ty)||dist(p.x,p.y,tx,ty)>220)){
  if(p.navTimer<=0||dist(p.x,p.y,p.navX,p.navY)<12){auto q=navigator.next(p.x,p.y,tx,ty,[&](float a,float b,float c,float d){return clearLine(a,b,c,d);});p.navX=q.x;p.navY=q.y;p.navTimer=.52f+random()*.24f;}
  tx=p.navX;ty=p.navY;
 }else p.navTimer=0;
 float dd=dist(tx,ty,p.x,p.y);p.moving=dd>8;if(!p.moving){p.stuck=p.progressTime=0;return;}float a=std::atan2(ty-p.y,tx-p.x),rad=std::clamp(p.p.radius,metric::m(.20f),metric::m(.35f));
 bool near=nearCamera(p.x,p.y,280);
 auto blocked=[&](float ang,float d){float px=p.x+std::cos(ang)*d,py=p.y+std::sin(ang)*d;if(resolve(px,py,std::max(8.f,rad-3)).hit)return true;for(auto o:pedObstacles){if(std::abs(px-o.x)>34||std::abs(py-o.y)>34)continue;if(dist(px,py,o.x,o.y)<rad+o.r+1)return true;}return false;};
 if(near&&!pedObstacles.empty()&&p.crossPhase!=2&&(blocked(a,14+rad)||blocked(a,12))){for(float off:{.42f,-.42f,.85f,-.85f,1.35f,-1.35f,1.95f,-1.95f})if(!blocked(a+off,14+rad)&&!blocked(a+off,12)){a+=off;break;}}
 speed=std::min(speed,p.state==2||p.state==1?metric::run:metric::walk);
 float nx=p.x+std::cos(a)*speed*dt,ny=p.y+std::sin(a)*speed*dt;
 if(near)for(auto o:pedObstacles){if(std::abs(nx-o.x)>40||std::abs(ny-o.y)>40)continue;float d=dist(nx,ny,o.x,o.y),m=rad+o.r;if(d<m&&d>.01f){nx+=(nx-o.x)/d*(m-d);ny+=(ny-o.y)/d*(m-d);}}
 auto q=resolve(nx,ny,rad);float moved=dist(q.x,q.y,p.x,p.y);p.phase+=moved;p.x=q.x;p.y=q.y;p.moving=moved>.01f;
 if(p.windup<=0)p.angle=a;
 if(!p.progressValid){p.progressValid=true;p.progressX=p.x;p.progressY=p.y;p.progressTime=0;}p.progressTime+=dt;bool window=false;if(p.progressTime>=.45f){window=dist(p.x,p.y,p.progressX,p.progressY)<metric::m(.12f);p.progressX=p.x;p.progressY=p.y;p.progressTime=0;}
 if(q.hit||window||(moved<std::min(.3f,speed*dt*.35f)&&dt>.005f)){p.stuck+=window?.32f:dt;p.p.strafe=-p.p.strafe;if(p.stuck>.25f){auto z=resolve(p.x-std::sin(a)*p.p.strafe*16,p.y+std::cos(a)*p.p.strafe*16,rad);p.x=z.x;p.y=z.y;p.progressValid=false;p.stuck=0;if(p.p.homeR<=0&&p.state==0)p.corner=(p.corner+p.p.patrol+4)%4;p.navTimer=0;}else if(p.p.homeR>0){p.navX=p.x;p.navY=p.y;p.navTimer=1.4f+random()*1.4f;}else p.navTimer=0;}else p.stuck=0;
 }
 void spawnPed(const char* kind,float px,float py,int block,int corner){
 bool boss=eq(kind,"boss"),cop=eq(kind,"cop");float hp=boss?165:cop?54:42;int mag=boss?18:cop?12:8;
 original::Ped p{nextPedId++,kind,px,py,hp,kind,block,corner,boss?102.f:cop?86.f:90.f,mag,boss?1.5f:cop?1.85f:2.1f};
 // Reuse the original exported variant art for dynamically created guards.
 if(!boss){for(auto a:original::peds)if(eq(a.kind,kind)&&((a.id+nextPedId)%3==0)){p.anim=a.anim;break;}}
 peds.push_back({p,px,py,hp});auto&v=peds.back();v.corner=corner;v.mag=mag;v.state=1;v.attack=.8f+random()*.6f;
 }
 void escalatePolice(float dt){
 if(stats.wanted<=0)return;copSpawnTimer-=dt;if(copSpawnTimer>0)return;
 copSpawnTimer=std::max(3.8f,9.5f-stats.wanted*1.2f);int active=0;for(auto&p:peds)if(eq(p.p.kind,"cop")&&p.hp>0)active++;
 if(active>=4+stats.wanted*2)return;
 float ax=seen?x:lastX,ay=seen?y:lastY,a=random()*2*pi;
 auto pos=resolve(std::clamp(ax+std::cos(a)*440,100.f,city::width-100),std::clamp(ay+std::sin(a)*440,100.f,city::height-100),18);
 spawnPed("cop",pos.x,pos.y,3,0);
 }
 void collectItems(){
 if(upper)return;for(auto it=items.rbegin();it!=items.rend();++it){auto& item=*it;if(item.taken||dist(x,y,item.p.x,item.p.y)>=37)continue;
 item.taken=true;sound(6);auto k=item.p.kind;int a=item.p.amount;
 if(eq(k,"cash")){stats.money+=a;floating(item.p.x,item.p.y-16,"+$"+std::to_string(a),0xff34d399);}
 else if(eq(k,"weapon")){stats.hasSmg=true;stats.weapon=2;stats.reserve+=a;floating(item.p.x,item.p.y-16,"SMG +"+std::to_string(a)+" Munição",0xff22d3ee);}
 else if(eq(k,"armor")){stats.armor=std::min(100,stats.armor+a);floating(item.p.x,item.p.y-16,"+"+std::to_string(a)+" Colete",0xff38bdf8);}
 else if(eq(k,"medkit")){stats.health=std::min(100,stats.health+a);floating(item.p.x,item.p.y-16,"+"+std::to_string(a)+" Saúde",0xfff87171);}
 else if(eq(k,"star")){stats.wanted=std::max(0,stats.wanted-1);if(!stats.wanted){seen=disguised=false;unseen=0;searchRadius=160;}floating(item.p.x,item.p.y-16,"-1★ Procurado",0xfffbbf24);}
 saveBest();
 }}
 void step(Input i,float dt){
 if(stats.health<=0)return;dt=std::clamp(dt,0.f,.05f);clock+=dt;stats.elapsed+=dt;noticeTime=std::max(0.f,noticeTime-dt);danger=std::max(0.f,danger-dt);hitFlash=std::max(0.f,hitFlash-dt);melee=std::max(0.f,melee-dt);stairCooldown=std::max(0.f,stairCooldown-dt);int room=playerBuilding();if(room!=lastInterior){upper=0;wasStairs=false;lastInterior=room;}cooldown=std::max(0.f,cooldown-dt);if(stats.reload>0){stats.reload-=dt;if(stats.reload<=0&&stats.finishReload()){sound(11);floating(x,y-26,"CARREGADA!",0xff38bdf8);}}
 updateCarParts(dt);updateBuildingDoors(dt);
 if(stairTravel.active())stepStairs(dt);
 else if(access.active())stepCarAccess(dt);
 else if(inCar>=0){stance.reset();moving=running=false;aimLocked=false;drive(cars[inCar],-i.y,i.x,i.fire,dt);angle=aim=cars[inCar].v.angle;x=cars[inCar].v.x;y=cars[inCar].v.y;if(cars[inCar].dead)updateExplosions(0);}
 else{bool wasJumping=stance.jumping();stance.step(dt);float n=std::hypot(i.x,i.y);moving=n>.12f;running=i.run&&moving&&!stance.crouchTarget&&stance.crouch<.001f;if(moving){i.x/=n;i.y/=n;angle=std::atan2(i.y,i.x);if(!aimLocked)aim=angle;float speed=metric::movementSpeed(n,running,stance.bend());if(!stance.jumping())stairs(false);if(!stairTravel.active()){auto p=collision(x+i.x*speed*dt,y+i.y*speed*dt,metric::shoulderRadius,false,0,stance.height());walk+=dist(x,y,p.x,p.y);x=p.x;y=p.y;}}else if(wasJumping){auto p=collision(x,y,metric::shoulderRadius,false,0,stance.height());x=p.x;y=p.y;}if(i.fire&&!stairTravel.active())fire();}
 updateTraffic(dt);collideCars();vehicleImpacts();updateExplosions(dt);
 for(int k=0;k<int(cars.size());++k){auto&c=cars[k];auto spec=vehicle3d::spec(vehicle3d::classify(c.v.kind));bool controlled=k==inCar&&!access.active();c.motion.step(c.dead?0.f:c.v.speed,c.v.angle,spec.radius,dt,controlled?i.x:2.f,controlled?std::max(0.f,-i.y):0.f,controlled?std::max(i.fire?1.f:0.f,i.y):0.f);}
 if(inCar>=0&&!access.active()){x=cars[inCar].v.x;y=cars[inCar].v.y;}police(dt);
 updatePeds(dt);respawnPolice(dt);
 updateBullets(dt);updateExplosions(0);updateFx(dt);updateFloating(dt);
 collectItems();
 if(!upper&&stats.wanted>0)spray();
 escalatePolice(dt);saveBest();
 }
};
}
