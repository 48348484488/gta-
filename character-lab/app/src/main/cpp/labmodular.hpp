#pragma once
#include "worldrig.hpp"
namespace labmodular {
using namespace worldrig;
inline int direction(float relative){return (int(std::floor(std::remainder(relative,2*camera3d::pi)/(camera3d::pi/4)+.5f))+8)%8;}
inline std::vector<Surface> surfaces(const Pose& pose,float x,float y,float heading,bool armed,const camera3d::Camera& cam,float daylight,float sunAngle){
 std::array<V,16> j{};for(int i=0;i<16;i++)j[i]=joint(pose.j[i],x,y,heading);
 float rel=heading-std::atan2(cam.right.y,cam.right.x);
 articulated::View view(rel);
 int sector=direction(rel);float flip=1.f;
 std::string prefix="D"+std::to_string(sector)+"_";
 // Consistent illumination across a limb chain avoids abrupt color changes at seams.
 float light=1.f-.10f*std::clamp(daylight,0.f,1.f);
 std::vector<Surface> out;out.reserve(16);
 auto put=[&](const std::string& name,int a,int b,float layer){
  auto p=articulated::part(name);if(!p)return;
  if(b>=0){out.push_back(segment(*p,j,a,b,flip,layer,light,cam));return;}
  V right=cam.right,down=cam.up*(-1);
  float f=1.f,mirror=flip;
  if(a==6||a==9){
   V axis=j[a]-j[a-1];float px=camera3d::dot(axis,cam.right),py=-camera3d::dot(axis,cam.up);
   down=unit(cam.right*px+cam.up*(-py),down);right=unit(cross(cam.forward,down),cam.right);
  }
  if(name=="gun"){
   V forward{std::cos(heading),std::sin(heading),0};
   float h=camera3d::dot(forward,cam.right),v=camera3d::dot(forward,cam.up);
   mirror=h<0?-1.f:1.f;
   right=unit(cam.right*std::abs(h)+cam.up*(v*mirror),cam.right);
   down=unit(cross(right,cam.forward),cam.up*(-1));down=align(down,cam.up*(-1));
   f=1.15f;
  }
  (void)sunAngle;
  out.push_back(terminal(*p,j[a],right,down,mirror,f,layer,light,a));
 };
 float torsoDepth=(view.depth(pose.j[1])+view.depth(pose.j[2]))*.5f;
 for(int k=0;k<2;k++){
  int a=4+3*k,l=10+3*k;
  float ld=articulated::chainDepth(view,pose,l),otherLeg=articulated::chainDepth(view,pose,10+3*(1-k));
  float ad=articulated::chainDepth(view,pose,a),otherArm=articulated::chainDepth(view,pose,4+3*(1-k));
  float leg=(ld>otherLeg||(ld==otherLeg&&k==1))?-1.f:-2.f;
  float arm=(ad>=torsoDepth-.0001f?2.f:-4.f)+(ad>otherArm||(ad==otherArm&&k==1)?.5f:0.f);
  put(prefix+"thigh"+std::to_string(k),l,l+1,leg-.2f);
  put(prefix+"calf"+std::to_string(k),l+1,l+2,leg-.1f);
  put(prefix+"foot"+std::to_string(k),l+2,-1,leg);
  put(prefix+"upper"+std::to_string(k),a,a+1,arm);
  put(prefix+"lower"+std::to_string(k),a+1,a+2,arm+.1f);
  put(prefix+"hand"+std::to_string(k),a+2,-1,arm+.2f);
 }
 put(prefix+"pelvis",0,1,0);put(prefix+"torso",1,2,.1f);put(prefix+"head",2,-1,.2f);
 if(armed)put("gun",9,-1,5);
 std::stable_sort(out.begin(),out.end(),[](const auto&a,const auto&b){return a.layer<b.layer;});
 return out;
}

}
