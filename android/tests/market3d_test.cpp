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
 std::cout<<"Market shell and 34 fixture footprints validated\n";
}
