#include "../app/src/main/cpp/building3d.hpp"
#include <cassert>
#include <iostream>
int main(){
 using namespace building3d;
 auto area=[](const std::vector<Rect>& r){float a=0;for(auto q:r)a+=q.w*q.h;return a;};
 auto l=partition({{0,0,100,60},{0,60,40,40}});
 assert(area(l)==7600);
 auto u=partition({{0,0,30,100},{30,0,40,60},{70,0,30,100}});
 assert(area(u)==8400);
 for(auto r:u)assert(!contains(r,50,85));
 auto overlap=partition({{0,0,100,100},{50,50,100,100}});
 assert(area(overlap)==17500);
 assert(partition({{0,0,0,10},{0,0,-4,20}}).empty());
 unsigned count=0;float last=0;stairs({10,20,24,28},0,false,[&](auto b){assert(b.h>last&&b.h<=floorHeight);last=b.h;++count;});
 assert(count==12&&last==floorHeight);
 for(auto kind:{"bed","sofa","desk","coffeeTable","diningTable","poolTable","retailShelf","gunRack","displayCase","vault","jailCell","slotMachines","counter","kitchen","showroomCar","lift","crate","rug"}){
  unsigned n=0;furniture(kind,{100,200,50,30},floorHeight,[&](auto b){++n;assert(b.x>=100&&b.y>=200&&b.x+b.w<=150.001f&&b.y+b.d<=230.001f);assert(b.z>=floorHeight&&b.z+b.h<=2*floorHeight&&b.h>0);});
  assert(n>0);
 }
 std::cout<<"Exact L/U room unions, overlaps, stair height and 18 furniture profiles validated\n";
}
