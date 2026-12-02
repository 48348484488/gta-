#include "../app/src/main/cpp/animation_clock.hpp"
#include "../app/src/main/cpp/gameplay.hpp"
#include "../app/src/main/cpp/menu.hpp"
#include "../app/src/main/cpp/skeleton.hpp"
#include "../app/src/main/cpp/articulated.hpp"
#include "../app/src/main/cpp/traffic_visual.hpp"
#include "../app/src/main/cpp/generated/fixtures.hpp"
#include <cassert>
#include <iostream>
int main(){int n=0;
 for(auto t:fixtures::damage){port::Stats s;s.armor=t.armor;s.health=t.health;s.damage(t.damage);assert(s.armor==t.outArmor&&s.health==t.outHealth);n++;}
 for(auto t:fixtures::reload){port::Stats s;s.weapon=t.weapon;s.pistol=s.smg=t.mag;s.reserve=t.reserve;bool ok=s.startReload();assert(ok==t.start);if(ok)s.finishReload();assert((s.weapon==2?s.smg:s.pistol)==t.outMag&&s.reserve==t.outReserve);n++;}
 for(auto t:fixtures::night){assert(std::abs(port::night(t.clock)-t.factor)<.0001f);n++;}
 for(auto h:fixtures::hours){assert(port::buildingOpen(h.building,h.hour)==h.open);n++;}
 for(auto s:fixtures::signal){assert(port::signal(s.node,s.clock,true)==s.ns&&port::signal(s.node,s.clock,false)==s.ew);n++;}
 port::Game g;assert(g.cars.size()>=50&&g.peds.size()>=100);assert(g.stats.money==500);g.step({},.016f);assert(std::isfinite(g.x));n+=3;
 g.x=1646;g.y=368;assert(g.interact()&&g.stats.money==350&&g.stats.hasSmg&&g.stats.weapon==2&&g.stats.reserve==120);n++;
 g.x=400;g.y=1502;g.stats.wanted=2;assert(g.interact()&&g.stats.money==100&&g.stats.wanted==0);n++;
 for(size_t i=0;i<sizeof(original::facilities)/sizeof(original::facilities[0]);i++){auto f=original::facilities[i];if(f.stairs){g.x=f.sx;g.y=f.sy;g.upper=0;g.stairCooldown=0;assert(g.stairs(true)&&g.upper==1);n++;break;}}
 g.reset();g.fire();assert(g.stats.pistol==11&&g.bullets.size()==1);g.updateBullets(.01f);assert(g.bullets.size()<=1);n+=2;
 assert(std::abs(port::segmentT(5,2,0,0,10,0)-.5f)<.001f);n++;
 port::Ped p=g.peds.front();p.p.kind="gangster";p.hp=1;int cash=g.stats.money;g.damagePed(p,22,0,0);assert(p.hp==0&&g.stats.money==cash+120);n++;
 assert(port::Game::cooldownRespawn(0)==60&&port::Game::cooldownRespawn(1)==120&&port::Game::cooldownRespawn(.5f)==90);n+=3;
 g.reset();for(auto&p:g.peds)if(port::eq(p.p.kind,"cop")){p.hp=0;p.respawn=.01f;g.respawnPolice(.02f);assert(p.hp>0&&port::dist(p.x,p.y,original::precinctX,original::precinctY)<40);n++;break;}
 g.reset();for(auto&c:g.cars)if(c.v.driver==1){g.traffic(c,.016f);assert(std::isfinite(c.v.x)&&std::isfinite(c.v.angle)&&c.v.speed>=0);n++;break;}
 g.reset();for(auto&p:g.peds)if(port::eq(p.p.kind,"vinnie")){float x=p.x,y=p.y;g.stepPed(p,.05f);assert(p.x==x&&p.y==y&&!p.moving);n++;break;}
 static_assert(sizeof(original::navGrid)==original::navCols*original::navRows);
 int passable=0;for(auto c:original::navGrid)if(c)passable++;assert(passable>0);n++;
 auto wp=g.navigator.next(original::spawnX,original::spawnY,original::clubX,original::clubY,[&](float a,float b,float c,float d){return g.clearLine(a,b,c,d);});assert(std::isfinite(wp.x)&&std::isfinite(wp.y)&&g.navigator.expanded<=320);n++;
 for(auto c:original::crosswalks){assert(c.node>=0&&c.node<int(sizeof(original::nodes)/sizeof(original::nodes[0]))&&c.destCorner>=0&&c.destCorner<4);n++;}
 int routines=0;for(auto& day:original::routines)for(auto r:day)if(r.valid){assert(std::isfinite(r.x)&&std::isfinite(r.y));routines++;n++;}assert(routines>0);
 port::FixedClock clockA,clockB;int ticksA=0,ticksB=0;for(int i=0;i<30;i++)clockA.advance(1./30,[&](float){ticksA++;});for(int i=0;i<120;i++)clockB.advance(1./120,[&](float){ticksB++;});assert(ticksA==60&&ticksB==60);n++;
 g.reset();g.setAim(0);g.fire();assert(!g.bullets.empty()&&g.bullets.back().vx>0&&std::abs(g.bullets.back().vy)<.01f);n++;
 g.reset();g.stats.pistol=2;assert(g.stats.startReload());float reload=g.stats.reload;g.select(1);assert(g.stats.reload==reload);n++;
 g.releaseAim();assert(!g.aimLocked&&g.aim==g.angle);n++;
 g.reset();g.peds.clear();g.cars.clear();g.fire();assert(g.stats.wanted==0&&g.weaponDrawn);n++;
 g.reset();g.peds.clear();g.cars.clear();g.stats.pistol=1;g.fire();assert(g.stats.pistol==0&&g.stats.reload>0);n++;
 g.reset();g.cars.resize(1);g.inCar=0;g.cars[0].v.driver=3;g.cars[0].v.hp=1;g.damagePlayer(10);assert(g.cars[0].dead&&g.stats.health==100);g.updateExplosions(0);assert(g.inCar==-1&&g.cars[0].explosionHandled&&g.explosions.size()==1&&g.stats.health<100);n+=2;
 g.reset();g.peds.clear();g.cars.clear();g.raiseWanted(7,g.x,g.y);assert(g.stats.wanted==5);n++;
 assert(g.canHear(g.x,g.y,g.x,g.y,440));assert(!g.canHear(g.x,g.y,g.x+1000,g.y,440));n+=2;
 g.reset();g.peds.clear();g.cars.clear();g.fire();assert(g.flashes.size()==1&&g.particles.size()==3&&g.bullets.back().kind==0);n++;
 g.updateFx(.7f);assert(g.flashes.empty()&&g.particles.empty());n++;
 g.burst(0,0,1000,3,100,3);assert(g.particles.size()==260);n++;
 assert(original::fx_explosion>=0&&original::fx_bullet_0>=0&&original::fx_bullet_3>=0);n++;
 port::TrafficGeometry traffic;assert(!traffic.poles.empty()&&!traffic.bars.empty());n++;
 for(auto p:traffic.poles){assert(p.node>=0&&p.node<int(sizeof(original::nodes)/sizeof(original::nodes[0])));auto q=original::nodes[p.node];assert(std::abs(std::abs(p.x-q.x)-original::roadHalf-10)<.01f&&std::abs(std::abs(p.y-q.y)-original::roadHalf-10)<.01f);n++;}
 for(auto b:traffic.bars){assert(b.w>0&&b.h>0);n++;}
 assert(port::reloadProgress(.5f,1)==.5f&&port::reloadProgress(2,1)==0&&port::reloadProgress(0,1)==1);n+=3;
 bool hasFlash=false;for(auto a:original::flashArt)if(port::eq(a.key,"player")&&a.tex>=0)hasFlash=true;assert(hasFlash);n++;
 g.reset();g.select(0);g.fire();assert(g.melee>.19f);n++;
 for(float speed:{0.f,175.f,245.f})for(int phase=0;phase<36;phase++){auto p=skeleton::make(phase*7,speed,phase%2,phase*.12f);for(auto v:p.j)assert(std::isfinite(v.x)&&std::isfinite(v.y)&&std::isfinite(v.z));for(int k=0;k<2;k++){int a=4+3*k,l=10+3*k;assert(std::abs(skeleton::len(p.j[a+1]-p.j[a])-.26f)<.0001f);assert(std::abs(skeleton::len(p.j[a+2]-p.j[a+1])-.25f)<.0001f);assert(std::abs(skeleton::len(p.j[l+1]-p.j[l])-.4f)<.0001f);assert(std::abs(skeleton::len(p.j[l+2]-p.j[l+1])-.4f)<.0001f);}n++;}
 // Rest pose must stand upright instead of bending elbows/knees outwards.
 {auto rest=skeleton::make(0,0,false);for(int k=0;k<2;k++){int a=4+3*k,l=10+3*k;assert(skeleton::len(rest.j[l+2]-rest.j[l])>.79f);assert(skeleton::len(rest.j[a+2]-rest.j[a])>.50f);n+=2;}}
 auto pose=skeleton::make(0,0,false);int triangles=0;skeleton::proxy(pose,[&](auto a,auto b,auto c){assert(skeleton::len(skeleton::cross(b-a,c-a))>0);triangles++;});assert(triangles==480);n++;
 skeleton::Ragdoll doll;doll.begin(pose,{.25f,-.5f,.1f});for(int i=0;i<240;i++)doll.step(1.f/60);for(auto v:doll.pose().j)assert(std::isfinite(v.z)&&v.z>=.044f);for(auto b:skeleton::bones)assert(std::abs(skeleton::len(doll.pose().j[b.b]-doll.pose().j[b.a])-skeleton::len(pose.j[b.b]-pose.j[b.a]))<.06f);n++;
 g.reset();g.items.clear();g.items.push_back({{"armor",g.x,g.y,15,-1}});g.stats.armor=25;g.collectItems();assert(g.stats.armor==40&&g.items[0].taken);n++;
 g.items.clear();g.items.push_back({{"medkit",g.x,g.y,20,-1}});g.stats.health=30;g.collectItems();assert(g.stats.health==50);n++;
 g.items.clear();g.items.push_back({{"weapon",g.x,g.y,45,-1}});g.collectItems();assert(g.stats.weapon==2&&g.stats.hasSmg&&g.stats.reserve==105);n++;
 g.items.clear();g.items.push_back({{"cash",g.x+36,g.y,200,-1}});g.collectItems();assert(g.stats.money==700&&g.bestMoney>=700);g.reset();assert(g.bestMoney>=700);n+=2;
 g.reset();g.peds.clear();g.stats.wanted=3;g.lastX=1000;g.lastY=1000;g.seen=false;g.escalatePolice(.1f);assert(g.peds.size()==1&&port::eq(g.peds[0].p.kind,"cop")&&g.peds[0].mag==12&&std::abs(g.copSpawnTimer-5.9f)<.001f);g.escalatePolice(.1f);assert(g.peds.size()==1);n+=2;
 port::Menu menu;assert(menu.phase(100)==port::Phase::Title);menu.start();assert(menu.phase(100)==port::Phase::Playing);menu.toggle(100);assert(menu.phase(100)==port::Phase::Paused);menu.toggle(100);assert(menu.phase(100)==port::Phase::Playing);assert(menu.phase(0)==port::Phase::Defeat);menu.returnTitle();assert(menu.phase(100)==port::Phase::Title);n+=6;
 for(auto f:fixtures::offCars){port::Car c{original::vehicles[f.index]};c.v.x=f.x;c.v.y=f.y;c.v.angle=f.angle;c.v.speed=f.speed;c.jam=f.jam;c.v.prev=f.prev;c.v.next=f.next;g.offscreenTraffic(c,f.dt,f.clock,{},.5f);if(std::abs(c.v.x-f.outX)>.003f||std::abs(c.v.y-f.outY)>.003f||std::abs(std::remainder(c.v.angle-f.outAngle,2*port::pi))>.003f||std::abs(c.v.speed-f.outSpeed)>.003f||std::abs(c.jam-f.outJam)>.003f||c.v.prev!=f.outPrev||c.v.next!=f.outNext){std::cerr<<"OffCar mismatch "<<f.index<<" at "<<f.x<<","<<f.y<<" got "<<c.v.x<<","<<c.v.y<<" expected "<<f.outX<<","<<f.outY<<"\n";return 1;}n++;}
 for(auto f:fixtures::offPeds){auto p=original::peds[f.index];port::Ped q{p,f.x,f.y,p.hp};q.corner=f.corner;g.offscreenPed(q,f.dt,f.hour);if(std::abs(q.x-f.outX)>.003f||std::abs(q.y-f.outY)>.003f||std::abs(q.phase-f.outWalk)>.003f||q.corner!=f.outCorner){std::cerr<<"OffPed mismatch "<<f.index<<" hour "<<f.hour<<" got "<<q.x<<","<<q.y<<" expected "<<f.outX<<","<<f.outY<<"\n";return 1;}n++;}
 g.setCamera(100,200,400,300);assert(g.nearCamera(500,500,0)&&!g.nearCamera(900,900,260));n++;
 for(auto f:fixtures::pairs){port::Position a{f.ax,f.ay,false},b{f.bx,f.by,false};assert(port::separatePair(a,b,f.ar,f.br,f.share)==f.hit);assert(std::abs(a.x-f.outAX)<.003f&&std::abs(a.y-f.outAY)<.003f&&std::abs(b.x-f.outBX)<.003f&&std::abs(b.y-f.outBY)<.003f);n++;}
 g.reset();g.peds.clear();g.cars.clear();g.props.clear();auto node=original::nodes[5];g.x=node.x;g.y=node.y;g.spawnPed("cop",node.x-70,node.y,0,0);g.spawnPed("gangster",node.x+30,node.y,0,0);g.peds[0].angle=0;g.preparePedContext();assert(g.guardTarget(g.peds[0])!=nullptr);n++;
 g.peds[0].windup=.01f;g.stepPed(g.peds[0],.02f);assert(!g.bullets.empty()&&g.bullets.back().allied&&g.bullets.back().damage==14);n++;
 g.bullets.clear();g.peds[1].x=node.x+10;g.peds[1].y=node.y;g.peds[1].hp=10;int money=g.stats.money;g.emitBullet(node.x-10,node.y,0,520,598,5,14,false,0,-1,true);g.updateBullets(.05f);assert(g.peds[1].hp==0&&g.stats.kills==0&&g.stats.money==money&&g.stats.health==100);n++;
 g.stepPed(g.peds[1],15.f);assert(g.peds[1].hp==g.peds[1].p.hp);n++;
 for(auto f:fixtures::roomChecks){int got=port::containingBuilding(f.x,f.y,f.inset);if(got!=f.expected){std::cerr<<"Room mismatch "<<f.x<<","<<f.y<<" inset "<<f.inset<<" expected "<<f.expected<<" got "<<got<<"\n";return 1;}n++;}
 for(auto f:fixtures::driveChecks){port::Car c{original::vehicles[f.index]};c.v.x=f.x;c.v.y=f.y;c.v.angle=f.angle;c.v.speed=f.speed;auto z=port::Game::drivePhysics(c,f.throttle,f.steer,f.brake,f.dt);assert(std::abs(c.v.x-f.ox)<.003f&&std::abs(c.v.y-f.oy)<.003f&&std::abs(c.v.angle-f.oa)<.003f&&std::abs(c.v.speed-f.os)<.003f&&c.v.hp==f.hp&&z.collided==f.collided&&std::abs(z.impact-f.impact)<.003f);n++;}
 for(auto f:fixtures::exitChecks){auto v=original::vehicles[0];v.x=f.x;v.y=f.y;v.angle=f.angle;auto p=port::Game::safeExit(v);assert(std::abs(p.x-f.ox)<.003f&&std::abs(p.y-f.oy)<.003f);n++;}
 g.props.clear();auto fountain=g.collideProps(830,1060,15);assert(fountain.pos.hit&&std::abs(fountain.pos.x-869)<.003f);n++;
 g.reset();g.floating(100,200,"TEST",0xff34d399);g.updateFloating(.5f);assert(g.floatingTexts.size()==1&&std::abs(g.floatingTexts[0].y-182)<.001f);g.updateFloating(.86f);assert(g.floatingTexts.empty());n+=2;
 g.say(g.peds[0],"TEST",1.2f);g.tickSpeech(g.peds[0],1.3f);assert(g.peds[0].speechTimer==0&&g.peds[0].speechText[0]=='\0');n++;
 // Free-roam regression: visiting all former objectives never triggers chapter rewards or an ending.
 g.startFreeRoam();g.peds.clear();g.cars.clear();g.items.clear();g.stats.kills=99;g.stats.money=500;g.stats.wanted=0;
 for(auto landmark:{port::Position{original::clubX,original::clubY,false},port::Position{original::bankX,original::bankY,false},port::Position{original::casinoX,original::casinoY,false},port::Position{original::paintsprayX,original::paintsprayY,false}}){g.x=landmark.x;g.y=landmark.y;for(int i=0;i<20;i++)g.step({},.05f);assert(g.stats.money==500&&g.stats.wanted==0&&g.peds.empty()&&g.stats.kills==99);n++;}
 float elapsedFree=g.stats.elapsed;g.step({},.05f);assert(g.stats.elapsed>elapsedFree);n++;
 g.startFreeRoam();assert(g.stats.money==500&&g.stats.health==100&&g.stats.kills==0&&g.peds.size()==sizeof(original::peds)/sizeof(original::peds[0])&&g.cars.size()==sizeof(original::vehicles)/sizeof(original::vehicles[0]));n++;
 for(auto f:fixtures::particleChecks){g.particles.clear();g.particleCursor=0;g.burst(100,200,f.count,f.kind,f.speed,f.size,.5f);g.updateFx(f.dt);auto p=g.particles[f.index];assert(std::abs(p.x-f.x)<.001f&&std::abs(p.y-f.y)<.001f&&std::abs(p.vx-f.vx)<.001f&&std::abs(p.vy-f.vy)<.001f&&std::abs(p.life-f.life)<.001f&&std::abs(p.maxLife-f.maxLife)<.001f&&std::abs(p.size-f.outSize)<.001f&&p.kind==f.kind);n++;}
 g.particles.clear();g.particleCursor=0;g.burst(0,0,260,3,100,3,.5f);g.burst(10,20,1,1,100,3,.5f);assert(g.particles.size()==260&&g.particles[0].x==10&&g.particles[0].kind==1);n++;
 // Vehicle entry/exit and witness-driven wanted state in free roam.
 g.reset();g.peds.clear();g.cars.clear();g.items.clear();auto road=original::nodes[5];auto v=original::vehicles[0];v.x=road.x;v.y=road.y;v.angle=0;v.driver=0;v.kind="sports";g.x=v.x-20;g.y=v.y;g.cars.push_back({v});g.carToggle();assert(g.inCar==0&&g.stats.stolen==1&&g.stats.wanted==0);g.carToggle();assert(g.inCar==-1&&g.cars[0].v.driver==0);n+=2;
 g.x=v.x;g.y=v.y;g.cars[0].v.kind="police";g.carToggle();assert(g.inCar==0&&g.stats.wanted==1);n++;
 g.reset();g.peds.clear();g.cars.clear();g.items.clear();g.x=v.x;g.y=v.y;g.cars.push_back({v});g.stats.wanted=2;g.suspectCar=-1;g.carToggle();assert(g.disguised&&!g.seen&&g.stats.wanted==2);n++;
 g.reset();g.peds.clear();g.cars.clear();g.items.clear();g.stats.wanted=1;g.stats.heat=.01f;g.police(.05f);assert(g.stats.wanted==0&&!g.seen&&!g.disguised&&!g.floatingTexts.empty());n++;
 assert(sizeof(original::rigParts)/sizeof(original::rigParts[0])==46);n++;
 // Image-space handedness and foreshortening regression.
 assert(articulated::limbName('F',"upper",0)=="Fupper1");
 assert(articulated::limbName('F',"upper",1)=="Fupper0");
 assert(articulated::limbName('B',"upper",0)=="Bupper0");
 assert(articulated::limbName('B',"upper",1)=="Bupper1");
 assert(articulated::limbName('S',"upper",0)=="Supper");n+=5;
 for(auto&part:original::rigParts)if(part.segment)for(float flip:{-1.f,1.f})for(float ratio:{.05f,.2f,1.f,2.f})for(int heading=0;heading<32;heading++){
  float len=std::hypot(part.ex,part.ey)*articulated::artScale*ratio,angle=heading*2*port::pi/32;
  articulated::P anchor{4,-3},target{4+len*std::cos(angle),-3+len*std::sin(angle)};
  auto card=articulated::build(part,anchor,target,flip,0,true);
  auto projectPixel=[&](float x,float y){
   return card.corners[0]+(card.corners[1]-card.corners[0])*(x/part.w)+(card.corners[3]-card.corners[0])*(y/part.h);
  };
  auto root=projectPixel(part.px,part.py),end=projectPixel(part.px+part.ex,part.py+part.ey);
  assert(std::hypot(root.x-anchor.x,root.y-anchor.y)<.001f);
  assert(std::hypot(end.x-target.x,end.y-target.y)<.001f);n+=2;
 }
 for(float heading:{0.f,port::pi/2,port::pi,3*port::pi/2}){
  auto p=articulated::pose(0,0,false,0,1,0);auto cs=articulated::cards(p,heading,false);
  auto view=articulated::View(heading);char dir=articulated::direction(view);
  auto pelvis=articulated::part(std::string(1,dir)+"pelvis");
  for(auto c:cs)for(int k=0;k<2;k++){
   auto thigh=articulated::part(articulated::limbName(dir,"thigh",k));
   if(c.tex==thigh->tex)assert(c.layer<0);
   if(c.tex==pelvis->tex)assert(c.layer==0);
  }n++;
 }
 for(int a=0;a<32;a++)for(float speed:{0.f,175.f,245.f})for(bool aim:{false,true}){
  float heading=a*2*port::pi/32;auto p=articulated::pose(a*9,speed,aim,0,1.2f,.4f);auto cards=articulated::cards(p,heading,aim);assert(cards.size()==(aim?16u:15u));for(auto c:cards){assert(c.tex>=0&&c.tex<int(sizeof(original::textures)/sizeof(original::textures[0])));for(auto q:c.corners)assert(std::isfinite(q.x)&&std::isfinite(q.y)&&std::abs(q.x)<100&&std::abs(q.y)<100);assert(std::abs(articulated::cross2(c.corners[1]-c.corners[0],c.corners[3]-c.corners[0]))>0.001f);}auto hull=articulated::shadow(p,heading);assert(hull.size()>=3&&hull.size()<100);for(auto q:hull)assert(std::isfinite(q.x)&&std::isfinite(q.y));n++;
 }
 // Reload stays synchronized with the existing timer and does not alter locomotion.
 for(float speed:{0.f,175.f,245.f})for(int phase=0;phase<32;phase++){
  auto base=skeleton::make(phase*5,speed,true),prev=base;
  for(int f=0;f<=100;f++){
   auto p=base;skeleton::reloadPose(p,f*.01f);
   for(int a:{4,7}){
    for(int k=0;k<2;k++){assert(std::abs(skeleton::len(p.j[a+k+1]-p.j[a+k])-(k?.25f:.26f))<.0001f);n++;}
    assert(skeleton::len(p.j[a+2]-prev.j[a+2])<.04f);n++;
   }
   for(int j:{0,1,2,3,4,7,10,11,12,13,14,15}){assert(skeleton::len(p.j[j]-base.j[j])==0);n++;}
   if(f==0||f==100)for(int j:{5,6,8,9}){assert(skeleton::len(p.j[j]-base.j[j])<.0001f);n++;}
   if(f==50){assert(p.j[9].z<base.j[9].z-.1f);assert(p.j[6].z<base.j[6].z-.2f);n+=2;}
   prev=p;
  }
 }
 // Jump/crouch fixed-step state and articulated geometry.
 {posture::State s;assert(s.jump()&&!s.jump()&&!s.toggleCrouch());float peak=0;
  for(int i=0;i<60;i++){s.step(1.f/60);peak=std::max(peak,s.height());assert(s.height()>=0&&s.height()<=.48001f);n++;}
  assert(!s.jumping()&&peak>.479f&&s.toggleCrouch()&&!s.jump());for(int i=0;i<15;i++)s.step(1.f/60);
  assert(s.crouch==1&&std::abs(s.speed(175)-91)<.001f&&s.toggleCrouch());
  for(int i=0;i<15;i++)s.step(1.f/60);assert(s.crouch==0&&s.jump());s.reset();assert(!s.jumping()&&!s.crouchTarget&&s.crouch==0);n+=5;
 }
 for(float speed:{0.f,91.f,175.f,245.f})for(int phase=0;phase<32;phase++)for(bool armed:{false,true})for(bool jump:{false,true}){
  auto base=skeleton::make(phase*5.f,speed,armed);posture::State st;if(jump)st.jump();else st.toggleCrouch();
  for(int f=0;f<=120;f++){
   if(!jump&&f==60)st.toggleCrouch();auto p=base;posture::apply(p,st,armed);
   for(auto v:p.j){assert(std::isfinite(v.x)&&std::isfinite(v.y)&&std::isfinite(v.z));n++;}
   for(int a:{4,7,10,13})for(int k=0;k<2;k++){float want=a>=10?.4f:(k?.25f:.26f);assert(std::abs(skeleton::len(p.j[a+k+1]-p.j[a+k])-want)<.0001f);n++;}
   assert(p.j[12].z>=.07f&&p.j[15].z>=.07f);n++;
   if(f==120)for(int j=0;j<16;j++){assert(skeleton::len(p.j[j]-base.j[j])<.0001f);n++;}
   st.step(1.f/120);
  }
 }
 // Mesh shadow coverage, local bone transforms and continuous animation state.
 {shadowmask::Mask mask;auto rect=[&](float a,float b){mask.add({a,0},{b,0},{b,4});mask.add({a,0},{b,4},{a,4});};
 rect(0,4);rect(2,6);rect(10,12);float area=0;
 for(auto q:mask.finish()){area+=(q.r-q.l)*(q.y1-q.y0);assert(q.r<=6||q.l>=10);n++;}
 assert(std::abs(area-32)<.001f);n++;
 }
 for(float speed:{0.f,91.f,175.f,245.f})for(int phase=0;phase<32;phase++)for(bool armed:{false,true})for(int mode=0;mode<4;mode++){
  auto p=skeleton::make(phase*5.f,speed,armed);posture::State st;
  if(mode==1){st.toggleCrouch();for(int k=0;k<12;k++)st.step(1.f/60);}
  if(mode==2){st.jump();for(int k=0;k<27;k++)st.step(1.f/60);}
  if(mode==3&&armed)skeleton::reloadPose(p,.5f);posture::apply(p,st,armed);
  auto frames=skinproxy::frames(p);
  for(int i=0;i<skinproxy::count;i++){auto f=frames[i];auto b=skeleton::bones[i];
   assert(skeleton::len(boneframe::world(f,{0,f.length,0})-p.j[b.b])<.0001f);
   assert(std::abs(skeleton::dot(f.x,f.y))<.0001f&&std::abs(skeleton::dot(f.x,f.z))<.0001f&&std::abs(skeleton::dot(f.y,f.z))<.0001f);
   assert(std::abs(skeleton::dot(skeleton::cross(f.x,f.y),f.z)-1)<.0001f);n+=3;}
  int triangles=0;skinproxy::mesh(p,[&](auto a,auto b,auto c){for(auto v:{a,b,c}){assert(std::isfinite(v.x)&&std::isfinite(v.y)&&std::isfinite(v.z));n++;}triangles++;});
  assert(triangles==skinproxy::triangles);n++;
  for(int heading=0;heading<8;heading++){
   auto q=articulated::meshShadow(p,heading*2*port::pi/8);assert(!q.empty());n++;float lastY=-129,lastR=-129;
   for(auto v:q){assert(v.r>v.l&&v.y1-v.y0==.5f&&v.l>=-128&&v.r<=128);
   assert(v.y0>lastY||(v.y0==lastY&&v.l>=lastR));lastY=v.y0;lastR=v.r;n+=2;}
  }
 }
 {animation::Clock c;float distance=0;
  for(int i=0;i<6000;i++){float target=(i/60)%4==0?0:(i/60)%4==1?175:(i/60)%4==2?245:91;bool armed=(i/45)%2;
   float prev=c.phase,speed=c.speed,aim=c.aim;distance+=target/60;c.step(1.f/60,target,distance,armed);
   assert(std::fmod(c.phase-prev+6.2831853f,6.2831853f)<.27f);assert(std::abs(c.speed-speed)<23.334f);assert(std::abs(c.aim-aim)<.134f);
   assert(c.speed>=0&&c.speed<=245&&c.aim>=0&&c.aim<=1);n+=4;
   auto p=skeleton::make(distance,c.speed,armed,0,c.phase,c.aim);
   for(int a:{4,7,10,13})for(int k=0;k<2;k++){assert(std::abs(skeleton::len(p.j[a+k+1]-p.j[a+k])-(a>=10?.4f:k?.25f:.26f))<.0001f);n++;}
  }
  c.reset(distance);assert(c.speed==0&&c.aim==0&&c.phase==0&&c.lastDistance==distance);n++;
 }
 // Vertical clearance: standing and vehicle behavior must remain identical to planar collision.
 g.reset();g.props.clear();g.cars.clear();g.peds.clear();g.items.clear();
 auto testRoad=original::nodes[5];g.x=testRoad.x;g.y=testRoad.y;
 g.props.push_back({{"bench",g.x,g.y,-1,11}});
 auto grounded=g.collideProps(g.x,g.y,15);
 auto above=g.collideProps(g.x,g.y,15,false,0,.48f);
 auto car=g.collideProps(g.x,g.y,15,true,0,.48f);
 assert(grounded.pos.hit&&!above.pos.hit&&car.pos.hit);n+=3;
 g.props[0].p.kind="crate";
 assert(g.collideProps(g.x,g.y,15,false,0,.25f).pos.hit);
 assert(!g.collideProps(g.x,g.y,15,false,0,.48f).pos.hit);n+=2;
 for(const char* kind:{"lamp","palm","hydrant"}){g.props[0].p.kind=kind;assert(g.collideProps(g.x,g.y,15,false,0,.48f).pos.hit);n++;}
 g.props.clear();
 assert(g.stance.jump());for(int tick=0;tick<27;tick++)g.stance.step(1.f/60);
 g.emitBullet(g.x,g.y,0,820,300,6,10,true,0,g.inside(g.x,g.y));
 assert(g.bullets.size()==1&&g.bullets.back().z>vertical::muzzleHeight);n+=2;
 g.bullets.clear();g.stance.reset();
 g.emitBullet(g.x,g.y,0,820,300,6,10,false,0,g.inside(g.x,g.y));
 assert(g.bullets.size()==1&&g.bullets.back().z==vertical::muzzleHeight);n++;
 std::cout<<"Native gameplay checks: "<<n<<" passed (reference fixtures + free-roam smoke)\n";
}
