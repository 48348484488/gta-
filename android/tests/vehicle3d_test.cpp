#include "../app/src/main/cpp/vehicle3d.hpp"
#include <cassert>
#include <cmath>
#include <iostream>
int main(){
 using namespace vehicle3d;
 for(unsigned i=0;i<names.size();++i){
  auto kind=Kind(i);auto s=spec(kind);assert(classify(names[i])==kind);
  assert(s.length>s.width&&s.roof>s.hood&&s.wheelbase<s.length);
  int boxes=0,seat=0,nw=0,nd=0;
  body(kind,[&](Box b){++boxes;assert(b.w>0&&b.d>0&&b.h>0);assert(b.x>=-s.length/2-.01f&&b.x+b.w<=s.length/2+.01f);assert(b.z>=0&&b.z+b.h<=s.roof+4);if(b.mat==Mat::Seat)++seat;});
  wheels(kind,[&](Wheel w){++nw;assert(w.radius>0&&w.width>0&&w.z==w.radius);assert(std::abs(w.x)+w.radius<=s.length/2+.01f);});
  doors(kind,[&](Door d){++nd;assert(d.length>0&&d.height>0&&d.thickness>0&&std::abs(d.side)==1);assert(d.x-d.length>=-s.length/2);});
  assert(boxes>5&&seat>=1);
  assert(nw==(kind==Kind::Moto?2:4));assert(nd==(kind==Kind::Moto?0:2));
 }
 assert(spec(Kind::Cargo).length>spec(Kind::Hatch).length);
 assert(spec(Kind::Convertible).open&&!spec(Kind::Police).open);
 std::cout<<"Validated 15 vehicle classes and separate wheel, seat and door geometry\n";
}
