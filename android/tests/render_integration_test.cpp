#include "../app/src/main/cpp/articulated.hpp"
#include "../app/src/main/cpp/posture.hpp"
#include <cassert>
#include <iostream>
int main(){
 long frames=0,cards=0,checks=0,shadows=0;
 for(float speed:{0.f,91.f,175.f,245.f})for(int phase=0;phase<32;phase++)for(bool armed:{false,true})for(int mode=0;mode<4;mode++){
  auto p=articulated::pose(phase*5.f,speed,armed,0,1.2f,mode==0?.4f:0,mode==3&&armed?.5f:-1.f);
  posture::State st;
  if(mode==1){st.toggleCrouch();for(int k=0;k<12;k++)st.step(1.f/60);}
  if(mode==2){st.jump();for(int k=0;k<27;k++)st.step(1.f/60);}
  posture::apply(p,st,armed);
  rigvisual::Direction dir;
  for(int h=0;h<72;h++){
   float a=h*2*rigvisual::pi/72;
   auto cs=articulated::cards(p,a,armed,dir.choose(a),1.f,a);
   assert(cs.size()==(armed?16u:15u));checks++;frames++;
   float layer=-100;
   for(auto c:cs){
    assert(c.tex>=0&&std::any_of(std::begin(original::rigParts),std::end(original::rigParts),[&](const auto& part){return part.tex==c.tex;}));
    assert(c.layer>=layer);layer=c.layer;assert(c.light>=.72f&&c.light<=1);
    assert(std::abs(articulated::cross2(c.corners[1]-c.corners[0],c.corners[3]-c.corners[0]))>.001f);checks+=4;
    for(auto q:c.corners){assert(std::isfinite(q.x)&&std::isfinite(q.y)&&std::abs(q.x)<100&&std::abs(q.y)<100);checks++;}cards++;
   }
   if(h%9==0){auto mask=articulated::meshShadow(p,a);assert(!mask.empty());checks++;shadows++;}
  }
 }
 std::cout<<"frames="<<frames<<" cards="<<cards<<" shadows="<<shadows<<" checks="<<checks<<'\n';
}
