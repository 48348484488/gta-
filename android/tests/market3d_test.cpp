#include "../app/src/main/cpp/market3d.hpp"
#include <cassert>
#include <cmath>
#include <iostream>
int main(){
 using namespace market3d;
 int racks=0,checkout=0,freezers=0,fridges=0,produce=0;
 for(auto f:layout){
  switch(f.kind){case Kind::Rack:++racks;break;case Kind::Checkout:++checkout;break;case Kind::Freezer:++freezers;break;case Kind::Fridge:++fridges;break;case Kind::Produce:++produce;break;}
  // The central aisle must remain open from entrance to back wall.
  assert(f.x+f.w<=-92||f.x>=92||f.y+f.d<=-430);
 }
 assert(racks==23&&checkout==2&&freezers==2&&fridges==5&&produce==2);
 Transform t{472,360,208,220};
 auto near=[](float a,float b){return std::abs(a-b)<.001f;};
 assert(near(t.px(-width/2),472)&&near(t.px(width/2),680));
 assert(near(t.py(-depth/2),360)&&near(t.py(depth/2),580));
 assert(t.pz(height)>0);
 int boxes=0,doors=0;
 exterior([&](Box b){assert(b.w>0&&b.d>0&&b.h>0);++boxes;if(b.material==Material::Door)++doors;});
 assert(boxes==13&&doors==2);
 int shell=0;exterior([&](Box){++shell;},false,false);assert(shell==10);
 int stock=0,interiorBoxes=0;
 interior([&](Box b){assert(b.w>0&&b.d>0&&b.h>0);assert(b.z+b.h<=height);
  ++interiorBoxes;
  if(b.material==Material::Red||b.material==Material::Green||b.material==Material::Blue||b.material==Material::Yellow||b.material==Material::Stock)++stock;
 });
 assert(stock>=23*3*16&&interiorBoxes<1800);
 int labels=0;bool seen[16]={};
 productLabels([&](Label q){
  assert(q.product>=0&&q.product<16);
  assert(q.facing==1||q.facing==-1);
  assert(q.w>0&&q.h>0&&q.z>=0&&q.z+q.h<height);
  auto f=layout[labels/24];
  assert(q.facing==rackFacing(labels/24));
  assert(q.x>=f.x&&q.x<=f.x+f.w&&q.y>=f.y&&q.y+q.w<=f.y+f.d);
  seen[q.product]=true;++labels;
 });
 assert(labels==23*3*8);
 for(int i=0;i<14;++i)assert(seen[i]);
 float leftEdge=0,rightEdge=0;int n=0;
 slidingDoors(1,[&](Box b){if(n++==0)leftEdge=b.x+b.w;else rightEdge=b.x;});
 assert(n==2&&rightEdge-leftEdge>=180);
 std::cout<<"Market shell, fixtures, stock and sliding doors validated\n";
}
