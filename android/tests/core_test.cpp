#include "../app/src/main/cpp/core.hpp"
#include <cassert>
#include <iostream>
int main(){
 gta::Game w,r;
 assert(!w.blocked(w.x,w.y));assert(w.blocked(-1,-1));
 for(int i=0;i<30;i++){w.step({1,0,false,false,false},.016f);r.step({1,0,true,false,false},.016f);}
 assert(r.x> w.x+10);
 gta::Game j;j.step({0,0,false,true,false},.016f);assert(j.z>0);
 for(int i=0;i<100;i++)j.step({},.016f);assert(j.z==0);
 j.step({0,0,false,false,true},.016f);assert(j.ammo==11);
 j.step({0,0,false,false,true},.016f);assert(j.ammo==11);
 j.step({1,0,true,false,false},.016f);assert(j.vx>0);
 gta::Vec3 joints[16];j.pose(joints);for(auto v:joints)assert(std::isfinite(v.x)&&std::isfinite(v.y)&&std::isfinite(v.z));
 std::cout<<"Native core smoke tests passed\n";
}
