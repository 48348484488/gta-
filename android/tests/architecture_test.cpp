#include "../app/src/main/cpp/architecture.hpp"
#include <cassert>
#include <iostream>
int main(){
 using namespace architecture;
 for(auto r:{building3d::Rect{0,0,100,60},building3d::Rect{10,20,60,100}})for(auto type:{Roof::Gable,Roof::Hip}){
  int n=0;float area=0,maxZ=0;
  roof(r,44,type,[&](Face f){++n;
   for(auto p:{f.a,f.b,f.c}){assert(building3d::contains(r,p.x,p.y));assert(p.z>=44&&p.z<=69);maxZ=std::max(maxZ,p.z);}
   area+=std::abs(cross({f.a.x,f.a.y},{f.b.x,f.b.y},{f.c.x,f.c.y}))*.5f;
  });assert(n==6&&std::abs(area-r.w*r.h)<.01f&&maxZ>44);
 }
 assert(style("house","u_courtyard")==Roof::Hip&&style("bank","")==Roof::Flat);
 std::array<Point,3> t={Point{0,0},Point{100,0},Point{0,100}};
 assert(insideTriangle({20,20},t)&&!insideTriangle({80,80},t));
 int faces=0;triangleShell(t,0,42,[&](Face f){++faces;for(auto p:{f.a,f.b,f.c})assert(insideTriangle({p.x,p.y},t)&&p.z>=0&&p.z<=42);});assert(faces==8);
 std::cout<<"Gable and hip roofs preserve footprint area; triangle containment and shell validated\n";
}
