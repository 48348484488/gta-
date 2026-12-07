#include "../app/src/main/cpp/npc3d.hpp"
#include <cassert>
#include <iostream>
int main(){using namespace npc3d;unsigned max=0;for(unsigned i=0;i<profiles.size();++i)for(unsigned f=0;f<poseCount;++f){unsigned n=0;mesh(i,f,[&](V v,RGB c,float light){++n;assert(std::isfinite(v.x)&&std::isfinite(v.y)&&std::isfinite(v.z));assert(v.z>=-.5f&&v.z<42);assert(c.r>=0&&c.r<=1&&light>=.64f&&light<=1.001f);});assert(n%3==0&&n>0&&n<7000);max=std::max(max,n);}assert(variant(10,"cop")>=6&&variant(10,"cop")<=7&&variant(5,"boss")==10);assert(pose(3,true,false,false)==4&&pose(0,false,true,false)==9&&pose(0,false,false,true)==10);std::cout<<"132 NPC poses validated; max vertices="<<max<<"\n";}
