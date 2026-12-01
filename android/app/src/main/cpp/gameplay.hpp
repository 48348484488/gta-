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
inline Position resolve(float x,float y,float radius,int floorBuilding=-1,float clock=0,int inside=-1,int chapter=1,bool doorsEnabled=false){
 bool hit=false;
 auto test=[&](auto r){
   float dx=x-std::clamp(x,r.x,r.x+r.w),dy=y-std::clamp(y,r.y,r.y+r.h),ds=dx*dx+dy*dy;
   if(ds>=radius*radius)return;hit=true;
   if(ds>.00000001f){float d=std::sqrt(ds);x+=dx/d*(radius-d);y+=dy/d*(radius-d);}
   else{float l=x-r.x,rr=r.x+r.w-x,t=y-r.y,b=r.y+r.h-y,m=std::min({l,rr,t,b});if(m==l)x=r.x-radius;else if(m==rr)x=r.x+r.w+radius;else if(m==t)y=r.y-radius;else y=r.y+r.h+radius;}
 };
 for(int pass=0;pass<2;pass++){
   if(floorBuilding>=0){for(auto r:original::upperSolids)if(r.building==floorBuilding)test(r);}
   else {
    for(auto r:city::solids)test(r);
    if(doorsEnabled)for(auto r:original::doors){if(r.building<0||r.building==inside)continue;auto f=original::facilities[r.building];float hour=std::fmod(std::fmod(clock,1440.f)+1980.f,1440.f)/60.f;bool open=f.open<0||(f.open<f.close?(hour>=f.open&&hour<f.close):(hour>=f.open||hour<f.close));if(chapter==1&&eq(original::buildings[r.building].id,"club"))open=true;if(!open)test(r);}
   }
 }
 return {std::clamp(x,24+radius,city::width-24-radius),std::clamp(y,24+radius,city::height-24-radius),hit};
}
inline bool buildingOpen(int i,float hour){auto f=original::facilities[i];if(f.open<0)return true;hour=std::fmod(std::fmod(hour,24.f)+24.f,24.f);return f.open<f.close?(hour>=f.open&&hour<f.close):(hour>=f.open||hour<f.close);}
inline float dayHour(float clock){return std::fmod(std::fmod(clock,1440.f)+1980.f,1440.f)/60.f;}
inline int signal(int node,float clock,bool ns){float q=std::fmod(std::fmod(clock+original::signalStagger[node],12.f)+12.f,12.f);return ns?(q<4.8f?2:q<6?1:0):(q<6?0:q<10.8f?2:1);}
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
struct StreetProp {original::Prop p;bool broken=false;float hp=40;};
struct Bullet {float x,y,vx,vy,life,r;int damage;bool player;int floor,room;};
inline float segmentT(float x,float y,float ax,float ay,float bx,float by){float dx=bx-ax,dy=by-ay,dd=dx*dx+dy*dy;return dd>0?std::clamp(((x-ax)*dx+(y-ay)*dy)/dd,0.f,1.f):0;}
struct Ped {original::Ped p;float x,y,hp,phase=0,angle=0,attack=0;bool moving=false;};
struct Item {original::Pickup p;bool taken=false;};
struct Input {float x=0,y=0;bool run=false,fire=false;};
struct Game {
 Stats stats;Mission mission;float x=original::spawnX,y=original::spawnY,angle=pi/2,walk=0,cooldown=0,clock=0;bool moving=false,running=false,seen=false,disguised=false,wasStairs=false;int inCar=-1,upper=0,lastInterior=-1,suspectCar=-1;float stairCooldown=0,lastX=0,lastY=0,unseen=0,searchRadius=160;std::vector<StreetProp> props;std::vector<Bullet> bullets;std::vector<int> sounds;int cut=-1,speech=-1;float speechTime=0;bool muted=false;std::vector<Car> cars;std::vector<Ped> peds;std::vector<Item> items;
 Game(){reset();}
 void reset(){stats={};mission={};x=original::spawnX;y=original::spawnY;angle=pi/2;walk=cooldown=clock=0;moving=running=false;inCar=-1;upper=0;lastInterior=-1;suspectCar=-1;stairCooldown=0;wasStairs=seen=disguised=false;lastX=x;lastY=y;unseen=0;searchRadius=160;bullets.clear();sounds.clear();cut=-1;speech=-1;speechTime=0;props.clear();for(auto p:original::props)props.push_back({p});cars.clear();peds.clear();items.clear();for(auto v:original::vehicles)cars.push_back({v});for(auto p:original::peds)peds.push_back({p,p.x,p.y,p.hp});for(auto i:original::pickups)items.push_back({i});}
 void sound(int i){if(!muted&&sounds.size()<32)sounds.push_back(i);}
 void startStory(){reset();cut=0;sound(10);}
 void advanceStory(){if(cut<0)return;if(++cut>=int(sizeof(original::opening)/sizeof(original::opening[0])))cut=-1;sound(10);}
 void skipStory(){cut=-1;}
 void select(int w){if(w>=0&&w<=2&&(w!=2||stats.hasSmg)){stats.weapon=w;stats.reload=0;}}
 int inside(float px,float py)const{int i=0;for(auto b:original::buildings){if(px>b.x+6&&px<b.x+b.w-6&&py>b.y+6&&py<b.y+b.h-6)return i;++i;}return -1;}
 bool open(int id)const{return id<0||id==inside(x,y)||(mission.chapter==1&&eq(original::buildings[id].id,"club"))||buildingOpen(id,dayHour(clock));}
 Position collision(float px,float py,float r,bool vehicle=false,float speed=0){
   int room=inside(x,y);auto pos=resolve(px,py,r,upper&&room>=0&&!vehicle?room:-1,clock,room,mission.chapter,true);
   if(!upper)for(auto& prop:props){if(prop.broken)continue;auto p=prop.p;float pr=eq(p.kind,"palm")?9:eq(p.kind,"lamp")?6:eq(p.kind,"bench")||eq(p.kind,"crate")?11:7;
    float d=dist(pos.x,pos.y,p.x,p.y);if(d>=r+pr)continue;
    if(vehicle&&std::abs(speed)>45&&(eq(p.kind,"crate")||eq(p.kind,"hydrant"))){prop.broken=true;continue;}
    float a=d>.001f?std::atan2(pos.y-p.y,pos.x-p.x):0;pos.x=p.x+std::cos(a)*(r+pr);pos.y=p.y+std::sin(a)*(r+pr);pos.hit=true;
   }return pos;
 }
 bool stairs(bool manual){int room=inside(x,y);if(room<0||inCar>=0)return false;auto s=original::facilities[room];if(!s.stairs)return false;float d=dist(x,y,s.sx,s.sy);if(d>18)wasStairs=false;
  if((manual&&d<=30&&stairCooldown<=.25f)||(!manual&&moving&&!wasStairs&&d<=13&&stairCooldown<=0)){upper=1-upper;stairCooldown=.6f;wasStairs=true;return true;}return false;
 }
 bool spray(){if(dist(x,y,400,1502)>56||stats.money<250||(stats.wanted==0&&(inCar<0||cars[inCar].v.hp>=100)))return false;
  sound(9);stats.money-=250;stats.wanted=0;stats.heat=0;seen=disguised=false;stats.health=std::min(100,stats.health+35);if(inCar>=0){auto&c=cars[inCar];c.v.hp=c.v.maxHp;}return true;}
 bool interact(){if(stairs(true))return true;if(!upper&&dist(x,y,1646,368)<=46&&stats.money>=150){sound(6);stats.money-=150;stats.hasSmg=true;stats.weapon=2;stats.smg=30;stats.pistol=12;stats.reserve+=60;stats.armor=std::min(100,stats.armor+35);stats.reload=0;return true;}return !upper&&spray();}
 void carToggle(){
 if(inCar>=0){auto&v=cars[inCar].v;for(int i=0;i<4;i++){float a=v.angle+pi/2+i*pi/2;auto p=resolve(v.x+std::cos(a)*44,v.y+std::sin(a)*44,16);if(!p.hit){x=p.x;y=p.y;v.driver=0;v.speed*=.2f;inCar=-1;sound(7);return;}}return;}
 if(upper)return;float best=72;int pick=-1;for(int i=0;i<int(cars.size());i++){auto&c=cars[i];float d=dist(x,y,c.v.x,c.v.y);if(!c.dead&&d<best){best=d;pick=i;}}if(pick>=0){if(stats.wanted>0&&!seen&&cars[pick].v.id!=suspectCar)disguised=true;inCar=pick;cars[pick].v.driver=3;stats.stolen++;sound(7);}
 }
 void drive(Car&c,float throttle,float steer,bool brake,float dt){
 auto&v=c.v;auto is=[&](const char*k){return eq(v.kind,k);};
 float accel=is("moto")?340:is("sports")||is("convertible")?325:is("muscle")||is("lowrider")?300:is("police")||is("ambulance")?295:is("hatch")?285:is("pickup")||is("suv")||is("limo")?270:250;
 if(throttle>0)v.speed+=throttle*accel*dt;else if(throttle<0){if(v.speed>18)v.speed-=accel*1.55f*dt;else v.speed+=throttle*175*dt;}else v.speed-=std::copysign(std::min(std::abs(v.speed),(brake?4.4f:1.75f)*120*dt),v.speed);
 if(brake)v.speed-=std::copysign(std::min(std::abs(v.speed),420*dt),v.speed);
 v.speed=std::clamp(v.speed,-v.maxSpeed*.44f,v.maxSpeed);
 float turn=is("moto")?3.25f:is("sports")||is("convertible")||is("hatch")?2.68f:is("van")||is("swat")||is("cargo")||is("limo")?2.02f:2.38f;
 if(std::abs(v.speed)>8)v.angle+=steer*turn*(brake?1.28f:1.f)*std::min(1.f,std::abs(v.speed)/85)*std::copysign(1.f,v.speed)*dt;
 auto p=collision(v.x+std::cos(v.angle)*v.speed*dt,v.y+std::sin(v.angle)*v.speed*dt,20,true,v.speed);v.x=p.x;v.y=p.y;if(p.hit){float impact=std::abs(v.speed);v.speed*=-.22f;if(impact>135)v.hp=std::max(0.f,v.hp-std::round((impact-120)*.08f));}c.dead=v.hp<=0;
 }
 void traffic(Car&c,float dt){
 auto&v=c.v;if(!v.driver||v.driver==3||c.dead)return;
 const int count=sizeof(original::nodes)/sizeof(original::nodes[0]);if(v.next<0||v.next>=count)return;
 float tx=original::nodes[v.next].x,ty=original::nodes[v.next].y;
 for(auto l:original::lanes)if(l.from==v.prev&&l.to==v.next){tx=l.x;ty=l.y;break;}
 float d=dist(v.x,v.y,tx,ty);bool ns=std::abs(std::sin(v.angle))>std::abs(std::cos(v.angle));int degree=0;for(int n:original::nodes[v.next].neighbors)if(n>=0)degree++;if(degree>=3&&d<105&&d>20&&signal(v.next,clock,ns)==0){v.speed=std::max(0.f,v.speed-300*dt);if(v.speed<2)return;}if(d<18){int old=v.prev;v.prev=v.next;int pick=-1;for(int n:original::nodes[v.next].neighbors)if(n>=0&&n!=old){pick=n;break;}v.next=pick<0?old:pick;return;}
 v.angle=std::atan2(ty-v.y,tx-v.x);v.speed=std::min(v.maxSpeed*.45f,v.speed+140*dt);
 auto p=resolve(v.x+std::cos(v.angle)*v.speed*dt,v.y+std::sin(v.angle)*v.speed*dt,20);v.x=p.x;v.y=p.y;if(p.hit)v.speed=0;
 }
 bool clearLine(float ax,float ay,float bx,float by)const{
 for(auto r:original::sight){float lo=0,hi=1;bool valid=true;float origin[]={ax,ay},dir[]={bx-ax,by-ay},minv[]={r.x,r.y},maxv[]={r.x+r.w,r.y+r.h};for(int k=0;k<2;k++){if(std::abs(dir[k])<.0001f){if(origin[k]<minv[k]||origin[k]>maxv[k])valid=false;continue;}float a=(minv[k]-origin[k])/dir[k],b=(maxv[k]-origin[k])/dir[k];if(a>b)std::swap(a,b);lo=std::max(lo,a);hi=std::min(hi,b);if(lo>hi)valid=false;}if(valid&&hi>.01f&&lo<.99f)return false;}return true;
 }
 bool sees(float ax,float ay,float facing,float range,float fov)const{float d=dist(ax,ay,x,y);return d<=range&&(d<18||std::abs(std::remainder(std::atan2(y-ay,x-ax)-facing,2*pi))<=fov)&&clearLine(ax,ay,x,y);}
 void police(float dt){if(!stats.wanted){seen=disguised=false;unseen=0;searchRadius=160;return;}bool now=false;if(!upper){
  for(auto&p:peds)if(p.hp>0&&eq(p.p.kind,"cop")&&sees(p.x,p.y,p.angle,disguised?44:390,disguised?.65f:1.08f)){now=true;break;}
  if(!now)for(auto&c:cars)if(!c.dead&&c.v.driver==2&&sees(c.v.x,c.v.y,c.v.angle,disguised?52:410,disguised?.55f:.95f)){now=true;break;}
 }seen=now;if(now){lastX=x;lastY=y;unseen=0;disguised=false;searchRadius=150;suspectCar=inCar<0?-1:cars[inCar].v.id;stats.heat=std::max(stats.heat,float(10+stats.wanted*2));}
 else{unseen+=dt;searchRadius=150+std::min(280.f,unseen*18);stats.heat-=dt*(disguised?2.3f:1.45f);if(stats.heat<=0){stats.wanted=std::max(0,stats.wanted-1);stats.heat=stats.wanted?14:0;}}
 }
 void collideCars(){for(size_t i=0;i<cars.size();i++)for(size_t k=i+1;k<cars.size();k++){auto&a=cars[i];auto&b=cars[k];if(a.dead||b.dead||std::abs(a.v.x-b.v.x)>74||std::abs(a.v.y-b.v.y)>74)continue;auto&A=a.v;auto&B=b.v;float deep=0;for(int sa:{-1,1})for(int sb:{-1,1})deep=std::max(deep,32-dist(A.x+std::cos(A.angle)*14*sa,A.y+std::sin(A.angle)*14*sa,B.x+std::cos(B.angle)*14*sb,B.y+std::sin(B.angle)*14*sb));if(deep<=0)continue;float d=dist(A.x,A.y,B.x,B.y),nx=d>.001f?(A.x-B.x)/d:std::cos(A.angle+pi),ny=d>.001f?(A.y-B.y)/d:std::sin(A.angle+pi);float share=B.driver==0?.35f:A.driver==0?.65f:.5f;auto p=resolve(A.x+nx*(deep+.5f)*share,A.y+ny*(deep+.5f)*share,20),q=resolve(B.x-nx*(deep+.5f)*(1-share),B.y-ny*(deep+.5f)*(1-share),20);A.x=p.x;A.y=p.y;B.x=q.x;B.y=q.y;
  float impact=(std::cos(B.angle)*B.speed-std::cos(A.angle)*A.speed)*nx+(std::sin(B.angle)*B.speed-std::sin(A.angle)*A.speed)*ny;A.speed*=impact>18?.48f:.85f;B.speed*=impact>18?.48f:.85f;if(impact>110){float dmg=std::round((impact-95)*.08f);A.hp=std::max(0.f,A.hp-dmg);B.hp=std::max(0.f,B.hp-dmg);a.dead=A.hp<=0;b.dead=B.hp<=0;}
 }}
 void damagePed(Ped&p,int damage,float kx,float ky){
 if(p.hp<=0||eq(p.p.kind,"vinnie"))return;p.hp-=damage;p.x+=kx*.08f;p.y+=ky*.08f;sound(3);
 if(eq(p.p.kind,"cop")){stats.wanted=std::min(5,stats.wanted+1);stats.heat=std::max(18.f,stats.heat);lastX=x;lastY=y;}
 if(p.hp<=0){p.hp=0;stats.kills++;if(eq(p.p.kind,"boss")||eq(p.p.kind,"gangster")){stats.money+=eq(p.p.kind,"boss")?1200:120;sound(6);}stats.respect+=eq(p.p.kind,"boss")?40:eq(p.p.kind,"cop")?12:6;if(eq(p.p.kind,"boss"))mission.bossDefeated=true;}
 }
 void damageProp(StreetProp&p,int dmg){if(p.broken)return;p.hp-=dmg;if(p.hp<=0)p.broken=true;}
 void emitBullet(float ax,float ay,float dir,float speed,float range,float radius,int dmg,bool player,int floor,int room){
 if(bullets.size()>=256)return;bullets.push_back({ax,ay,std::cos(dir)*speed,std::sin(dir)*speed,range/speed,radius,dmg,player,floor,room});
 }
 void fire(){
 if(cooldown>0||stats.reload>0)return;auto s=weapons[stats.weapon];int room=inside(x,y);
 if(stats.weapon==0){cooldown=s.cooldown;sound(2);if(!upper){for(auto&p:peds){float d=dist(x,y,p.x,p.y);if(p.hp>0&&inside(p.x,p.y)==room&&d<=61)damagePed(p,s.damage,(p.x-x)/std::max(1.f,d)*180,(p.y-y)/std::max(1.f,d)*180);}
 for(auto&p:props)if(eq(p.p.kind,"crate")&&dist(x,y,p.p.x,p.p.y)<=57)damageProp(p,s.damage);}return;}
 if(stats.mag()==0){cooldown=.25f;sound(stats.startReload()?11:12);return;}
 stats.mag()--;cooldown=s.cooldown;sound(stats.weapon==2?1:0);
 float speed=stats.weapon==2?880:820;float mx=x+std::cos(angle)*24,my=y+std::sin(angle)*24;
 emitBullet(mx,my,angle,speed,s.range,stats.weapon==2?5:6,s.damage,true,upper,room);
 stats.wanted=std::max(stats.wanted,1);stats.heat=std::max(stats.heat,18.f);lastX=x;lastY=y;unseen=0;disguised=false;
 }
 void updateBullets(float dt){
 for(auto&b:bullets){float ax=b.x,ay=b.y;b.life-=dt;b.x+=b.vx*dt;b.y+=b.vy*dt;if(b.life<=0||b.x<18||b.x>city::width-18||b.y<18||b.y>city::height-18){b.life=0;continue;}
 if(!clearLine(ax,ay,b.x,b.y)){b.life=0;continue;}
 float best=2;int type=0,index=-1;auto hit=[&](float x,float y,float r,int k,int i){float t=segmentT(x,y,ax,ay,b.x,b.y);if(t<best&&dist(x,y,ax+(b.x-ax)*t,ay+(b.y-ay)*t)<r){best=t;type=k;index=i;}};
 if(b.player&&!b.floor){for(int i=0;i<int(peds.size());i++){auto&p=peds[i];if(p.hp>0&&!eq(p.p.kind,"vinnie")&&inside(p.x,p.y)==b.room)hit(p.x,p.y,b.r+15,1,i);}
 for(int i=0;i<int(props.size());i++){auto&p=props[i];if(!p.broken&&(eq(p.p.kind,"crate")||eq(p.p.kind,"hydrant")))hit(p.p.x,p.p.y,b.r+11,2,i);}
 for(int i=0;i<int(cars.size());i++)if(!cars[i].dead&&i!=inCar)hit(cars[i].v.x,cars[i].v.y,26,3,i);
 }else if(!b.player&&upper==b.floor&&inside(x,y)==b.room)hit(x,y,b.r+15,4,0);
 if(type==1)damagePed(peds[index],b.damage,b.vx*.25f,b.vy*.25f);
 if(type==2)damageProp(props[index],b.damage);
 if(type==3){auto&c=cars[index];c.v.hp=std::max(0.f,c.v.hp-b.damage);if(c.v.hp<=0){c.dead=true;sound(5);}}
 if(type==4){stats.damage(b.damage);sound(4);}
 if(type)b.life=0;
 }bullets.erase(std::remove_if(bullets.begin(),bullets.end(),[](auto b){return b.life<=0;}),bullets.end());
 }
 void step(Input i,float dt){
 if(stats.health<=0||mission.completed||cut>=0)return;dt=std::clamp(dt,0.f,.05f);clock+=dt;stats.elapsed+=dt;speechTime=std::max(0.f,speechTime-dt);stairCooldown=std::max(0.f,stairCooldown-dt);int room=inside(x,y);if(room!=lastInterior){upper=0;wasStairs=false;lastInterior=room;}cooldown=std::max(0.f,cooldown-dt);if(stats.reload>0){stats.reload-=dt;if(stats.reload<=0)stats.finishReload();}
 if(inCar>=0){drive(cars[inCar],-i.y,i.x,i.fire,dt);x=cars[inCar].v.x;y=cars[inCar].v.y;if(cars[inCar].dead){stats.damage(100);inCar=-1;}}
 else{float n=std::hypot(i.x,i.y);moving=n>.12f;running=i.run&&moving;if(moving){i.x/=n;i.y/=n;angle=std::atan2(i.y,i.x);float speed=running?245:175;stairs(false);auto p=collision(x+i.x*speed*dt,y+i.y*speed*dt,15);walk+=dist(x,y,p.x,p.y);x=p.x;y=p.y;}if(i.fire)fire();}
 for(auto&c:cars)traffic(c,dt);collideCars();if(inCar>=0){x=cars[inCar].v.x;y=cars[inCar].v.y;}police(dt);
 for(auto&p:peds){if(p.hp<=0)continue;float d=dist(x,y,p.x,p.y);p.attack=std::max(0.f,p.attack-dt);bool hostile=(eq(p.p.kind,"gangster")&&stats.kills>0)||(eq(p.p.kind,"cop")&&stats.wanted>0)||eq(p.p.kind,"boss");float tx=p.p.x+std::cos(clock*.12f+p.p.id)*28,ty=p.p.y+std::sin(clock*.12f+p.p.id)*28;
 if(hostile&&d<420&&!upper){bool cop=eq(p.p.kind,"cop");tx=cop&&!seen?lastX:x;ty=cop&&!seen?lastY:y;if(d<120&&p.attack==0&&(!cop||seen)&&clearLine(p.x,p.y,x,y)){emitBullet(p.x,p.y,std::atan2(y-p.y,x-p.x),550,420,5,7,false,0,inside(p.x,p.y));p.attack=1.4f;}}
 float dd=dist(tx,ty,p.x,p.y);p.moving=dd>8;if(p.moving){p.angle=std::atan2(ty-p.y,tx-p.x);auto pos=resolve(p.x+std::cos(p.angle)*55*dt,p.y+std::sin(p.angle)*55*dt,13);p.phase+=dist(p.x,p.y,pos.x,pos.y);p.x=pos.x;p.y=pos.y;}
 }
 updateBullets(dt);
 for(auto& item:items)if(!upper&&!item.taken&&dist(x,y,item.p.x,item.p.y)<27){item.taken=true;auto k=item.p.kind;if(eq(k,"cash"))stats.money+=item.p.amount;else if(eq(k,"weapon")){stats.hasSmg=true;stats.reserve+=30;}else if(eq(k,"armor"))stats.armor=100;else if(eq(k,"medkit"))stats.health=100;else if(eq(k,"star"))stats.wanted=std::max(0,stats.wanted-1);}
 if(!upper&&stats.wanted>0)spray();
 bool before=mission.bossSpawned;if(!upper){int prior=mission.chapter;if(mission.step(stats,x,y)){speech=prior-1;speechTime=8;sound(9);}}if(!before&&mission.bossSpawned){original::Ped p{9999,"boss",mission.x,mission.y,150,"boss",0,0};peds.push_back({p,p.x,p.y,p.hp});}
 }
};
}
