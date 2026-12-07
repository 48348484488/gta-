#include "../app/src/main/cpp/polygon2d.hpp"
#include "../app/src/main/cpp/urban3d.hpp"
#include <cassert>
#include <iostream>
int main(){
 using namespace polygon2d;
 std::array<Point,3> tri={Point{0,0},Point{100,0},Point{0,100}};
 assert(contains(tri,{20,20})&&!contains(tri,{80,80}));
 for(auto p:{Point{25,25},Point{50,50},Point{53,53},Point{-2,20},Point{-2,-2}}){
  auto r=resolve(tri,p,6);assert(r.hit);assert(!contains(tri,r.center));
  auto again=resolve(tri,r.center,5.99f);assert(!again.hit);
 }
 assert(!resolve(tri,{80,80},6).hit);
 assert(blocksSegment(tri,{-10,20},{120,20}));
 assert(!blocksSegment(tri,{80,80},{120,120}));
 std::reverse(tri.begin(),tri.end());
 assert(contains(tri,{20,20})&&resolve(tri,{53,53},6).hit);
 auto r=rectangle({50,50},6,0,0,100,100);assert(r.hit&&r.center.x==-6&&r.center.y==50);
 for(unsigned k=0;k<5;++k){unsigned n=0;urban3d::prop(urban3d::Kind(k),[&](auto b){++n;assert(b.w>0&&b.d>0&&b.h>0&&b.z>=0);});assert(n>0);}
 unsigned leaves=0;urban3d::palmLeaves([&](auto a,auto b,auto c,float shade){++leaves;assert(a.z>0&&b.z>0&&c.z>0&&shade>0);});assert(leaves==36);
 struct Rect{float x,y,w,h;};unsigned curbs=0;float area=0;
 urban3d::curb(Rect{10,20,100,80},[&](auto b){++curbs;area+=b.w*b.d;assert(b.x>=10&&b.y>=20&&b.x+b.w<=110&&b.y+b.d<=100);});
 assert(curbs==4&&std::abs(area-875)<.001f);
 std::cout<<"Convex triangle collision, legacy rectangle ties, five street props and curbs verified\n";
}
