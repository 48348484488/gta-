#pragma once
#include "worldrig.hpp"
namespace labjointed {
using namespace worldrig;
// One texture, one mesh, one cross-section at the elbow or knee.
// Use a common orientation and a bounded miter, rather than independently
// rotating the two cards (which can produce opposing normals and spikes).
inline V screenNormal(V axis,const camera3d::Camera& c,V fallback){
 float dx=camera3d::dot(axis,c.right),dy=-camera3d::dot(axis,c.up);
 return unit(c.right*(-dy)+c.up*(-dx),fallback);
}
inline Surface ribbon(const original::RigPart& part,const std::array<V,16>& j,int a,int m,int b,float flip,float layer,float light,const camera3d::Camera& cam){
 V upper=j[m]-j[a],lower=j[b]-j[m];
 V nu=screenNormal(upper,cam,cam.right*(-1)),nl=screenNormal(lower,cam,nu);
 float alignment=camera3d::dot(nu,nl);
 V join=unit(nu+nl,nu);
 // A fully reversed projected joint cannot support an arbitrarily wide miter.
 // Use the same centerline but reduce the shared section in that case.
 float pinch=std::clamp(std::sqrt(std::max(0.f,(1+alignment)*.5f)),.32f,1.f);
 std::array<V,5> centers{j[a],j[a]+upper*.5f,j[m],j[m]+lower*.5f,j[b]};
 std::array<V,5> sides{nu,unit(nu+join,nu),join*pinch,unit(join+nl,nl),nl};
 Surface out{part.tex,layer,light,a,b,{}};
 for(int row=0;row<5;row++)for(int col=0;col<5;col++){
  float u=col/4.f,v=row/4.f;
  float cross=(u*part.w-part.px)*pixelScale*flip;
  out.vertices[row*5+col]={centers[row]+sides[row]*cross,u,v};
 }
 return out;
}
inline std::vector<Surface> surfaces(const Pose& p,float x,float y,float heading,bool armed,int sector,const camera3d::Camera& cam,float daylight,float sunAngle){
 auto base=worldrig::surfaces(p,x,y,heading,armed,sector,cam,daylight,sunAngle);
 std::array<V,16> j{};for(int i=0;i<16;i++)j[i]=joint(p.j[i],x,y,heading);
 char dir=rigvisual::textureDirection(sector);
 float flip=rigvisual::textureFlip(sector);
 std::vector<Surface> out;out.reserve(12);
 for(auto& s:base){
  if(s.b>=0&&(s.a==5||s.a==8||s.a==11||s.a==14))continue;
  bool arm=s.a==4||s.a==7,leg=s.a==10||s.a==13;
  if(s.b>=0&&(arm||leg)){
   int k=(s.a==7||s.a==13)?1:0;
   std::string key="J"+articulated::limbName(dir,arm?"_arm":"_leg",k);
   auto part=articulated::part(key);
   if(part){out.push_back(ribbon(*part,j,s.a,s.a+1,s.a+2,flip,s.layer,s.light,cam));continue;}
  }
  out.push_back(s);
 }
 return out;
}
}
