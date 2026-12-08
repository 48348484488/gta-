#include "../app/src/main/cpp/road3d.hpp"
#include <cassert>
#include <iostream>
int main(){
 using namespace road3d;
 const Edge east{{0,0},{600,0}},south{{600,0},{600,600}};
 auto area=[](const std::vector<Rect>& r){float a=0;for(auto q:r)a+=q.w*q.h;return a;};
 assert(area(roadUnion({east,south},100))==280000);
 assert(area(roadUnion({east,east},100))==160000);
 auto disconnected=roadUnion({east,{{0,600},{600,600}}},100);
 assert(area(disconnected)==320000);
 for(auto r:disconnected)assert(!building3d::contains(r,300,300));
 for(auto e:{east,south,Edge{east.b,east.a}}){
  auto road=surface(e,100);int zebra=0,center=0,stop=0;
  markings(e,100,[&](Stripe m){
   auto r=m.rect;assert(building3d::valid(r));assert(building3d::contains(road,r.x,r.y)&&building3d::contains(road,r.x+r.w,r.y+r.h));
   float t=horizontal(e)?r.x:r.y,l=horizontal(e)?r.w:r.h;assert(t>=100&&t+l<=500);
   zebra+=m.type==Mark::Zebra;center+=m.type==Mark::Center;stop+=m.type==Mark::Stop;
  });assert(zebra==24&&center>0&&stop==2);
 }
 std::vector<Rect> walk;sidewalk({260,260,420,320},36,[&](auto r){walk.push_back(r);assert(!building3d::contains(r,470,420));});
 assert(walk.size()==4&&area(walk)==(492*392-420*320));
 assert(!building3d::valid(surface({{0,0},{10,10}},100)));
 std::cout<<"Road union, removed-edge gaps, lane markings, crossings and sidewalk bounds validated\n";
}
