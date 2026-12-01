#pragma once
#include <algorithm>
#include <cmath>
#include <string>
#include <vector>
#include <cstring>
#include "generated/city.hpp"
#include "generated/original.hpp"
namespace port {
constexpr float pi=3.141592653589793f;
inline float dist(float x,float y,float a,float b){return std::hypot(x-a,y-b);}
inline bool eq(const char*a,const char*b){return std::strcmp(a,b)==0;}
struct Position {float x,y;bool hit;};
inline Position resolve(float x,float y,float radius){
 bool hit=false;
 for(int pass=0;pass<2;pass++)for(auto r:city::solids){
   float dx=x-std::clamp(x,r.x,r.x+r.w),dy=y-std::clamp(y,r.y,r.y+r.h),ds=dx*dx+dy*dy;
   if(ds>=radius*radius)continue;hit=true;
   if(ds>.00000001f){float d=std::sqrt(ds);x+=dx/d*(radius-d);y+=dy/d*(radius-d);}
   else{float l=x-r.x,rr=r.x+r.w-x,t=y-r.y,b=r.y+r.h-y,m=std::min({l,rr,t,b});if(m==l)x=r.x-radius;else if(m==rr)x=r.x+r.w+radius;else if(m==t)y=r.y-radius;else y=r.y+r.h+radius;}
 }
 return {std::clamp(x,24+radius,city::width-24-radius),std::clamp(y,24+radius,city::height-24-radius),hit};
}
struct Spec {int mag,damage;float cooldown,reload,range;};
inline constexpr Spec weapons[]={{0,22,.34f,0,46},{12,22,.24f,1.2f,640},{30,15,.095f,1.55f,580}};
struct Stats {
 int money=500,wanted=0,health=100,armor=25,weapon=1,pistol=12,smg=30,reserve=60,kills=0,respect=10,stolen=0;
 bool hasSmg=false;float reload=0,heat=0,elapsed=0;
 int& mag(){return weapon==2?smg:pistol;}
 bool startReload(){if(weapon==0||reload>0||reserve<=0||mag()>=weapons[weapon].mag)return false;reload=weapons[weapon].reload;return true;}
 bool finishReload(){if(weapon==0){reload=0;return false;}int n=std::min(std::max(0,weapons[weapon].mag-mag()),reserve);mag()+=n;reserve-=n;reload=0;return n>0;}
 void damage(int d){d=std::max(0,d);int absorb=std::min(armor,int(std::ceil(d*.65)));armor-=absorb;health=std::max(0,health-(d-absorb));}
};
inline float night(float clock){float t=std::fmod(std::fmod(clock,1440.f)+1440,1440.f);if(t<432||t>=1296)return 0;if(t<624)return (t-432)/192*.78f;if(t<1104)return .78f+std::min({1.f,(t-624)/72,(1104-t)/72})*.22f;return (1-(t-1104)/192)*.78f;}
struct Mission {int chapter=1;float x=original::clubX,y=original::clubY;bool completed=false,bossSpawned=false,bossDefeated=false;
 bool step(Stats&s,float px,float py){
 if(completed)return false;
 if(chapter==1&&dist(px,py,x,y)<=68){s.money+=400;s.respect+=15;chapter=2;return true;}
 if(chapter==2&&s.kills>=3){s.money+=800;s.respect+=25;chapter=3;x=original::bankX;y=original::bankY;return true;}
 if(chapter==3&&dist(px,py,x,y)<=62){s.money+=2000;s.wanted=std::max(3,s.wanted);s.heat=24;s.respect+=35;chapter=4;x=original::paintsprayX;y=original::paintsprayY;return true;}
 if(chapter==4&&s.wanted==0&&(dist(px,py,x,y)<=90||s.elapsed>10)){s.money+=1000;s.respect+=30;chapter=5;x=original::casinoX;y=original::casinoY;bossSpawned=true;return true;}
 if(chapter==5&&bossDefeated){s.money+=3500;s.respect+=60;completed=true;return true;}return false;
 }};
struct Car {original::Vehicle v;bool dead=false;};
struct Ped {original::Ped p;float x,y,hp,phase=0,angle=0,attack=0;bool moving=false;};
struct Item {original::Pickup p;bool taken=false;};
struct Input {float x=0,y=0;bool run=false,fire=false;};
struct Game {
 Stats stats;Mission mission;float x=original::spawnX,y=original::spawnY,angle=pi/2,walk=0,cooldown=0,clock=0;bool moving=false,running=false;int inCar=-1,upper=0;std::vector<Car> cars;std::vector<Ped> peds;std::vector<Item> items;
 Game(){reset();}
 void reset(){stats={};mission={};x=original::spawnX;y=original::spawnY;angle=pi/2;walk=cooldown=clock=0;moving=running=false;inCar=-1;upper=0;cars.clear();peds.clear();items.clear();for(auto v:original::vehicles)cars.push_back({v});for(auto p:original::peds)peds.push_back({p,p.x,p.y,p.hp});for(auto i:original::pickups)items.push_back({i});}
 void select(int w){if(w>=0&&w<=2&&(w!=2||stats.hasSmg)){stats.weapon=w;stats.reload=0;}}
 int inside(float px,float py)const{int i=0;for(auto b:original::buildings){if(px>b.x+6&&px<b.x+b.w-6&&py>b.y+6&&py<b.y+b.h-6)return i;++i;}return -1;}
 void carToggle(){
 if(inCar>=0){auto&v=cars[inCar].v;for(int i=0;i<4;i++){float a=v.angle+pi/2+i*pi/2;auto p=resolve(v.x+std::cos(a)*44,v.y+std::sin(a)*44,16);if(!p.hit){x=p.x;y=p.y;v.driver=0;v.speed*=.2f;inCar=-1;return;}}return;}
 float best=72;int pick=-1;for(int i=0;i<int(cars.size());i++){auto&c=cars[i];float d=dist(x,y,c.v.x,c.v.y);if(!c.dead&&d<best){best=d;pick=i;}}if(pick>=0){inCar=pick;cars[pick].v.driver=3;stats.stolen++;}
 }
 void drive(Car&c,float throttle,float steer,bool brake,float dt){
 auto&v=c.v;auto is=[&](const char*k){return eq(v.kind,k);};
 float accel=is("moto")?340:is("sports")||is("convertible")?325:is("muscle")||is("lowrider")?300:is("police")||is("ambulance")?295:is("hatch")?285:is("pickup")||is("suv")||is("limo")?270:250;
 if(throttle>0)v.speed+=throttle*accel*dt;else if(throttle<0){if(v.speed>18)v.speed-=accel*1.55f*dt;else v.speed+=throttle*175*dt;}else v.speed-=std::copysign(std::min(std::abs(v.speed),(brake?4.4f:1.75f)*120*dt),v.speed);
 if(brake)v.speed-=std::copysign(std::min(std::abs(v.speed),420*dt),v.speed);
 v.speed=std::clamp(v.speed,-v.maxSpeed*.44f,v.maxSpeed);
 float turn=is("moto")?3.25f:is("sports")||is("convertible")||is("hatch")?2.68f:is("van")||is("swat")||is("cargo")||is("limo")?2.02f:2.38f;
 if(std::abs(v.speed)>8)v.angle+=steer*turn*(brake?1.28f:1.f)*std::min(1.f,std::abs(v.speed)/85)*std::copysign(1.f,v.speed)*dt;
 auto p=resolve(v.x+std::cos(v.angle)*v.speed*dt,v.y+std::sin(v.angle)*v.speed*dt,20);v.x=p.x;v.y=p.y;if(p.hit){float impact=std::abs(v.speed);v.speed*=-.22f;if(impact>135)v.hp=std::max(0.f,v.hp-std::round((impact-120)*.08f));}c.dead=v.hp<=0;
 }
 void traffic(Car&c,float dt){
 auto&v=c.v;if(!v.driver||v.driver==3||c.dead)return;
 const int count=sizeof(original::nodes)/sizeof(original::nodes[0]);if(v.next<0||v.next>=count)return;
 float tx=original::nodes[v.next].x,ty=original::nodes[v.next].y;
 for(auto l:original::lanes)if(l.from==v.prev&&l.to==v.next){tx=l.x;ty=l.y;break;}
 float d=dist(v.x,v.y,tx,ty);if(d<18){int old=v.prev;v.prev=v.next;int pick=-1;for(int n:original::nodes[v.next].neighbors)if(n>=0&&n!=old){pick=n;break;}v.next=pick<0?old:pick;return;}
 v.angle=std::atan2(ty-v.y,tx-v.x);v.speed=std::min(v.maxSpeed*.45f,v.speed+140*dt);
 auto p=resolve(v.x+std::cos(v.angle)*v.speed*dt,v.y+std::sin(v.angle)*v.speed*dt,20);v.x=p.x;v.y=p.y;if(p.hit)v.speed=0;
 }
 bool clearLine(float ax,float ay,float bx,float by)const{
 for(auto r:city::solids){float lo=0,hi=1;bool valid=true;float origin[]={ax,ay},dir[]={bx-ax,by-ay},minv[]={r.x,r.y},maxv[]={r.x+r.w,r.y+r.h};for(int k=0;k<2;k++){if(std::abs(dir[k])<.0001f){if(origin[k]<minv[k]||origin[k]>maxv[k])valid=false;continue;}float a=(minv[k]-origin[k])/dir[k],b=(maxv[k]-origin[k])/dir[k];if(a>b)std::swap(a,b);lo=std::max(lo,a);hi=std::min(hi,b);if(lo>hi)valid=false;}if(valid&&hi>.01f&&lo<.99f)return false;}return true;
 }
 void fire(){
 if(cooldown>0||stats.reload>0)return;auto s=weapons[stats.weapon];if(stats.weapon&&stats.mag()==0){stats.startReload();return;}if(stats.weapon)stats.mag()--;cooldown=s.cooldown;
 Ped*target=nullptr;float best=s.range;for(auto&p:peds){if(p.hp<=0||eq(p.p.kind,"vinnie"))continue;float dx=p.x-x,dy=p.y-y,d=std::hypot(dx,dy);if(d<best&&d>1&&(dx*std::cos(angle)+dy*std::sin(angle))/d>.82f&&clearLine(x,y,p.x,p.y)){best=d;target=&p;}}
 if(target){target->hp=std::max(0.f,target->hp-s.damage);if(target->hp==0){stats.kills++;stats.money+=50;if(eq(target->p.kind,"boss"))mission.bossDefeated=true;}}
 if(stats.weapon){stats.wanted=std::max(stats.wanted,1);stats.heat=std::max(stats.heat,12.f);}
 }
 void step(Input i,float dt){
 if(stats.health<=0||mission.completed)return;dt=std::clamp(dt,0.f,.05f);clock+=dt;stats.elapsed+=dt;cooldown=std::max(0.f,cooldown-dt);if(stats.reload>0){stats.reload-=dt;if(stats.reload<=0)stats.finishReload();}
 if(inCar>=0){drive(cars[inCar],-i.y,i.x,i.fire,dt);x=cars[inCar].v.x;y=cars[inCar].v.y;if(cars[inCar].dead){stats.damage(100);inCar=-1;}}
 else{float n=std::hypot(i.x,i.y);moving=n>.12f;running=i.run&&moving;if(moving){i.x/=n;i.y/=n;angle=std::atan2(i.y,i.x);float speed=running?245:175;auto p=resolve(x+i.x*speed*dt,y+i.y*speed*dt,15);walk+=dist(x,y,p.x,p.y);x=p.x;y=p.y;}if(i.fire)fire();}
 for(auto&c:cars)traffic(c,dt);
 for(auto&p:peds){if(p.hp<=0)continue;float d=dist(x,y,p.x,p.y);p.attack=std::max(0.f,p.attack-dt);bool hostile=(eq(p.p.kind,"gangster")&&stats.kills>0)||(eq(p.p.kind,"cop")&&stats.wanted>0)||eq(p.p.kind,"boss");float tx=p.p.x+std::cos(clock*.12f+p.p.id)*28,ty=p.p.y+std::sin(clock*.12f+p.p.id)*28;
 if(hostile&&d<420){tx=x;ty=y;if(d<120&&p.attack==0&&clearLine(p.x,p.y,x,y)){stats.damage(7);p.attack=1.4f;}}
 float dd=dist(tx,ty,p.x,p.y);p.moving=dd>8;if(p.moving){p.angle=std::atan2(ty-p.y,tx-p.x);auto pos=resolve(p.x+std::cos(p.angle)*55*dt,p.y+std::sin(p.angle)*55*dt,13);p.phase+=dist(p.x,p.y,pos.x,pos.y);p.x=pos.x;p.y=pos.y;}
 }
 for(auto& item:items)if(!item.taken&&dist(x,y,item.p.x,item.p.y)<27){item.taken=true;auto k=item.p.kind;if(eq(k,"cash"))stats.money+=item.p.amount;else if(eq(k,"weapon")){stats.hasSmg=true;stats.reserve+=30;}else if(eq(k,"armor"))stats.armor=100;else if(eq(k,"medkit"))stats.health=100;else if(eq(k,"star"))stats.wanted=std::max(0,stats.wanted-1);}
 if(inCar>=0&&dist(x,y,original::paintsprayX,original::paintsprayY)<56){stats.wanted=0;stats.heat=0;}
 if(stats.heat>0){stats.heat=std::max(0.f,stats.heat-dt);if(stats.heat==0)stats.wanted=0;}
 bool before=mission.bossSpawned;mission.step(stats,x,y);if(!before&&mission.bossSpawned){original::Ped p{9999,"boss",mission.x,mission.y,150,"boss",0,0};peds.push_back({p,p.x,p.y,p.hp});}
 }
};
}
