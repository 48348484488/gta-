#include "../app/src/main/cpp/worldrig.hpp"
#include "../app/src/main/cpp/posture.hpp"
#include <cassert>
#include <iostream>
int main(){
 using namespace worldrig;
 long poses=0,surfacesChecked=0,vertices=0,joints=0;
 float maxAnchor=0;
 original::RigPart synthetic{"test",0,16,40,8,0,0,40,true};
 for(float speed:{0.f,91.f,175.f,245.f})for(int phase=0;phase<16;phase++)for(bool armed:{false,true})for(int mode=0;mode<3;mode++){
  auto p=articulated::pose(phase*10.f,speed,armed,0,1.2f,0);
  articulated::refinePose(p,armed?1.f:0.f,-1);
  posture::State st;if(mode==1){st.toggleCrouch();for(int i=0;i<12;i++)st.step(1.f/60);}if(mode==2){st.jump();for(int i=0;i<27;i++)st.step(1.f/60);}posture::apply(p,st,armed);
  for(int h=0;h<8;h++)for(int yaw=0;yaw<8;yaw++){
   float heading=h*camera3d::pi/4,angle=yaw*camera3d::pi/4;
   camera3d::Camera cam;cam.configure(1000,800,angle,camera3d::minDistance,1.77778f);
   rigvisual::Direction d;auto ss=surfaces(p,1000,800,heading,armed,d.choose(heading-angle),cam,1,.6f);
   assert(ss.size()==(armed?16u:15u));poses++;
   float layer=-100;
   for(auto& s:ss){assert(s.layer>=layer&&s.light>=.72f&&s.light<=1);layer=s.layer;surfacesChecked++;
    for(auto q:s.vertices){float x,y;assert(cam.project(q.p,x,y));assert(std::isfinite(x)&&std::isfinite(y));assert(q.u>=0&&q.u<=1&&q.v>=0&&q.v<=1);assert(std::abs(q.p.x-1000)<70&&std::abs(q.p.y-800)<70&&std::abs(q.p.z)<90);vertices++;}
   }
   std::array<V,16> j{};for(int i=0;i<16;i++)j[i]=joint(p.j[i],1000,800,heading);
   for(int a:{4,7,10,13}){
    auto u=segment(synthetic,j,a,a+1,1,0,1,cam);
    auto l=segment(synthetic,j,a+1,a+2,1,0,1,cam);
    float error=std::max(len(u.vertices[22].p-j[a+1]),len(l.vertices[2].p-j[a+1]));
    maxAnchor=std::max(maxAnchor,error);assert(error<.0002f);
    assert(len(u.vertices[22].p-l.vertices[2].p)<.0002f);joints++;
   }
  }
  auto shadowA=shadow(p,.4f,1.2f),shadowB=shadow(p,.4f,1.2f);assert(!shadowA.empty()&&shadowA.size()==shadowB.size());
 }
 camera3d::Follow f;f.step(0,0,0,125,0);f.limitLag(100,100);assert(std::hypot(f.x-100,f.y-100)<=8.0001f);
 std::cout<<"poses="<<poses<<" surfaces="<<surfacesChecked<<" vertices="<<vertices<<" shared_joint_anchors="<<joints<<" max_anchor_error="<<maxAnchor<<"\n";
}
