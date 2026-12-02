// Integrated free-roam validation; no test-only behavior is linked into the APK.
#include "../app/src/main/cpp/gameplay.hpp"
#include "../app/src/main/cpp/menu.hpp"
#include <chrono>
#include <iostream>
#include <set>
#include <stdexcept>
using namespace port;
static int passed=0,failed=0;
static void check(bool ok,const char* what){if(!ok)throw std::runtime_error(what);}
template<class F>void scenario(const char*name,F f){try{f();++passed;std::cout<<"PASS "<<name<<std::endl;}catch(const std::exception&e){++failed;std::cout<<"FAIL "<<name<<" : "<<e.what()<<std::endl;}}
static void quiet(Game&g){g.peds.clear();g.cars.clear();g.props.clear();g.items.clear();}
static void tick(Game&g,int n,Input i={}){for(int k=0;k<n;k++){g.step(i,1.f/60);g.sounds.clear();}}
static original::Vehicle roadCar(){auto v=original::vehicles[0];auto n=original::nodes[5];v.x=n.x;v.y=n.y;v.angle=0;v.speed=0;v.driver=0;v.kind="sports";return v;}
static void invariants(const Game&g){
 check(std::isfinite(g.x)&&std::isfinite(g.y)&&std::isfinite(g.clock),"nonfinite player");
 check(g.x>=0&&g.x<=city::width&&g.y>=0&&g.y<=city::height,"player outside city");
 check(g.stats.health>=0&&g.stats.health<=100&&g.stats.armor>=0&&g.stats.armor<=100,"vitality range");
 check(g.stats.wanted>=0&&g.stats.wanted<=5&&g.stats.money>=0&&g.stats.reserve>=0,"stats range");
 check(g.stats.pistol>=0&&g.stats.pistol<=12&&g.stats.smg>=0&&g.stats.smg<=30,"magazine range");
 check(g.inCar>=-1&&g.inCar<int(g.cars.size()),"invalid vehicle index");
 check(g.bullets.size()<=256&&g.particles.size()<=260&&g.floatingTexts.size()<=64&&g.flashes.size()<=16&&g.explosions.size()<=12,"effect capacity");
 int playerCars=0;std::set<int> ids;
 for(auto&c:g.cars){check(std::isfinite(c.v.x)&&std::isfinite(c.v.y)&&std::isfinite(c.v.speed)&&std::isfinite(c.v.angle)&&std::isfinite(c.v.hp),"nonfinite car");if(c.v.driver==3)playerCars++;check(ids.insert(c.v.id).second,"duplicate car ID");}
 check(playerCars==(g.inCar>=0?1:0),"vehicle ownership mismatch");
 ids.clear();for(auto&p:g.peds){check(std::isfinite(p.x)&&std::isfinite(p.y)&&std::isfinite(p.hp)&&std::isfinite(p.angle),"nonfinite pedestrian");check(ids.insert(p.p.id).second,"duplicate ped ID");}
}
int main(){
 scenario("original_asset_manifest",[]{Game g;check(g.cars.size()==60&&g.peds.size()==128&&g.props.size()==77,"initial world population");check(sizeof(original::tiles)/sizeof(original::tiles[0])==35,"map tile count");int count=sizeof(original::textures)/sizeof(original::textures[0]);for(auto x:original::textures)check(x.w>0&&x.h>0&&x.tw>=x.w&&x.th>=x.h,"invalid texture dimensions");for(auto x:original::tiles)check(x.tex>=0&&x.tex<count,"invalid tile texture");for(auto x:original::vehicles)check(x.tex>=0&&x.tex<count,"missing vehicle art");for(auto x:original::animations)check(x.tex>=0&&x.tex<count,"missing animation art");invariants(g);});
 scenario("free_roam_no_scripted_rewards",[]{Game g;quiet(g);g.stats.kills=99;for(auto p:{Position{original::clubX,original::clubY,false},Position{original::bankX,original::bankY,false},Position{original::casinoX,original::casinoY,false}}){g.x=p.x;g.y=p.y;tick(g,120);check(g.stats.money==500&&g.stats.wanted==0&&g.peds.empty(),"scripted progression");}check(g.stats.elapsed>5,"simulation stopped");});
 scenario("movement_city_bounds_and_camera",[]{Game g;quiet(g);auto n=original::nodes[5];g.x=n.x;g.y=n.y;float x=g.x,y=g.y;tick(g,30,{1,0,false,false});check(dist(x,y,g.x,g.y)>20,"walk did not move");g.setCamera(g.x-200,g.y-100,400,200);check(g.nearCamera(g.x,g.y,0)&&!g.nearCamera(g.x+900,g.y,0),"camera culling");auto p=resolve(-100,-100,15);check(p.hit&&p.x>=39&&p.y>=39,"boundary collision");invariants(g);});
 scenario("weapon_fire_reload_melee",[]{Game g;quiet(g);g.setAim(0);g.fire();check(g.stats.pistol==11&&g.bullets.size()==1&&g.bullets[0].vx>0,"pistol");check(g.stats.startReload(),"reload start");tick(g,90);check(g.stats.pistol==12&&g.stats.reserve==59,"reload accounting");g.select(0);tick(g,30);g.fire();check(g.melee>0,"melee");invariants(g);});
 scenario("projectile_damage_and_bounty",[]{Game g;quiet(g);auto n=original::nodes[5];g.x=n.x-50;g.y=n.y;g.spawnPed("gangster",n.x,n.y,0,0);g.peds[0].hp=10;g.emitBullet(n.x-20,n.y,0,520,598,5,22,true,0,g.inside(n.x,n.y));g.updateBullets(.05f);check(g.peds[0].hp==0&&g.stats.kills==1&&g.stats.money==620,"projectile/bounty");g.stepPed(g.peds[0],15);check(g.peds[0].hp>0,"NPC respawn");});
 scenario("vehicle_enter_drive_exit_and_repair",[]{Game g;quiet(g);auto v=roadCar();g.x=v.x-20;g.y=v.y;g.cars.push_back({v});g.carToggle();check(g.inCar==0&&g.stats.stolen==1,"enter");float x=g.x,y=g.y;tick(g,30,{0,-1,false,false});check(dist(g.x,g.y,x,y)>5,"driving");g.carToggle();check(g.inCar==-1&&g.cars[0].v.driver==0,"exit");g.x=g.cars[0].v.x;g.y=g.cars[0].v.y;g.carToggle();check(g.inCar==0,"reenter");g.x=400;g.y=1502;g.cars[0].v.x=g.x;g.cars[0].v.y=g.y;g.cars[0].v.hp=40;g.stats.wanted=2;check(g.spray()&&g.stats.money==250&&g.stats.wanted==0&&g.cars[0].v.hp==g.cars[0].v.maxHp,"repair");invariants(g);});
 scenario("vehicle_destruction_ejection_and_respawn",[]{Game g;quiet(g);auto v=original::vehicles[0];for(auto c:original::vehicles)if(!eq(c.kind,"police")&&!eq(c.kind,"swat")){v=c;break;}g.cars.push_back({v});g.inCar=0;g.cars[0].v.driver=3;g.cars[0].v.hp=1;g.damagePlayer(10);g.updateExplosions(0);check(g.cars[0].dead&&g.inCar==-1&&g.stats.health<100&&g.explosions.size()==1,"explosion/ejection");g.updateExplosions(19);check(!g.cars[0].dead&&g.cars[0].v.hp>0,"civilian vehicle respawn");invariants(g);});
 scenario("police_search_and_clearance",[]{Game g;quiet(g);g.raiseWanted(1,g.x,g.y);check(g.stats.wanted==1,"wanted");g.stats.heat=.01f;g.police(.05f);check(g.stats.wanted==0&&!g.disguised&&!g.seen,"clearance");g.stats.wanted=3;g.escalatePolice(.1f);check(!g.peds.empty()&&eq(g.peds[0].p.kind,"cop"),"reinforcement");});
 scenario("shops_pickups_and_record",[]{Game g;quiet(g);g.x=1646;g.y=368;check(g.interact()&&g.stats.money==350&&g.stats.hasSmg&&g.stats.reserve==120,"Ammunation");g.stats.money=149;check(!g.interact()&&g.stats.money==149,"insufficient money");g.items.push_back({{"cash",g.x,g.y,500,-1}});g.collectItems();check(g.stats.money==649&&g.items[0].taken,"cash");g.collectItems();check(g.stats.money==649,"pickup collected twice");g.reset();check(g.bestMoney>=649,"record lost on restart");});
 scenario("interiors_stairs_and_hours",[]{Game g;quiet(g);int tested=0;for(int i=0;i<int(sizeof(original::facilities)/sizeof(original::facilities[0]));i++){auto f=original::facilities[i];if(!f.stairs)continue;g.x=f.sx;g.y=f.sy;g.upper=0;g.stairCooldown=0;check(g.inside(g.x,g.y)>=0,"stair outside room");check(g.stairs(true)&&g.upper==1,"ascend");g.stairCooldown=0;check(g.stairs(true)&&g.upper==0,"descend");tested++;}check(tested>0,"no stairs");check(night(0)==0&&night(840)>.9f,"day/night");});
 scenario("menu_defeat_restart",[]{Game g;Menu m;check(m.phase(100)==Phase::Title,"title");m.start();m.toggle(100);check(m.phase(100)==Phase::Paused,"pause");m.toggle(100);g.stats.armor=0;g.damagePlayer(100);check(m.phase(g.stats.health)==Phase::Defeat,"defeat");g.startFreeRoam();m.start();check(m.phase(g.stats.health)==Phase::Playing&&g.stats.health==100&&g.stats.money==500,"restart");});
 scenario("audio_and_effect_limits",[]{Game g;g.sounds.clear();g.sound(0);check(g.sounds.size()==1,"sound event");g.muted=true;g.sound(1);check(g.sounds.size()==1,"mute");g.burst(100,200,1000,3,135,4);check(g.particles.size()==260,"particle cap");g.updateFx(1);check(g.particles.empty(),"particles expired");});
 scenario("full_city_soak_3_seeds_360_simulated_seconds",[]{int resets=0,ticks=0;auto begin=std::chrono::steady_clock::now();for(unsigned seed:{101u,401u,2027u}){Game g;g.randomState=seed;for(int i=0;i<7200;i++){if(g.stats.health<=0){g.startFreeRoam();g.randomState=seed+unsigned(i);resets++;}if(i%600==0)g.clock=float((i/600)*120);g.setCamera(g.x-320,g.y-180,640,360);if(i%600==0)g.carToggle();if(i%900==0)g.interact();float ang=float(i/180)*1.5707963f;Input in{std::cos(ang),std::sin(ang),i%120<60,i%300<45};g.step(in,1.f/60);g.sounds.clear();ticks++;if(i%30==0)invariants(g);}invariants(g);}std::cout<<"SOAK ticks="<<ticks<<" simulated_seconds="<<ticks/60<<" deaths/restarts="<<resets<<" host_wall_seconds="<<std::chrono::duration<double>(std::chrono::steady_clock::now()-begin).count()<<std::endl;});
 std::cout<<"INTEGRATED_RESULTS passed="<<passed<<" failed="<<failed<<std::endl;return failed?1:0;
}
