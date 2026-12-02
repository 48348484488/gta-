#pragma once
#include "articulated.hpp"
#include "camera3d.hpp"
namespace worldrig {
using V=camera3d::V;
using skeleton::Pose;
inline V cross(V a,V b){return {a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
inline float len(V a){return std::sqrt(camera3d::dot(a,a));}
inline V unit(V a,V fallback){float n=len(a);return n>1e-6f?a*(1/n):fallback;}
inline constexpr float worldScale=articulated::scale*camera3d::characterScale;
inline constexpr float pixelScale=articulated::artScale*camera3d::characterScale;
inline V joint(skeleton::V p,float x,float y,float heading){
 float c=std::cos(heading),s=std::sin(heading);
 return {x+worldScale*(c*p.y-s*p.x),y+worldScale*(s*p.y+c*p.x),worldScale*p.z+.25f};
}
struct Vertex{V p;float u,v;};
struct Surface{
 int tex;float layer,light;
 int a,b;
 std::array<Vertex,25> vertices;
};
inline constexpr int grid=4;
inline constexpr std::array<unsigned short,96> indices=[](){
 std::array<unsigned short,96> a{};int n=0;
 for(int y=0;y<grid;y++)for(int x=0;x<grid;x++){
  unsigned short i=y*(grid+1)+x,j=i+grid+1;
  a[n++]=i;a[n++]=i+1;a[n++]=j+1;a[n++]=i;a[n++]=j+1;a[n++]=j;
 }return a;
}();
inline V across(V axis,const camera3d::Camera& cam){
 return unit(cross(axis,cam.forward),cam.right);
}
inline V joinedAcross(V a,V b,const camera3d::Camera& cam){
 V aa=unit(a,cam.up),bb=unit(b,aa);
 if(camera3d::dot(aa,bb)<-.8f)return across(b,cam);
 return across(aa+bb,cam);
}
inline V align(V a,V reference){return camera3d::dot(a,reference)<0?a*(-1):a;}
inline int previous(int a){
 switch(a){case 5:case 8:case 11:case 14:return a-1;default:return -1;}
}
inline int following(int b){
 switch(b){case 5:case 8:case 11:case 14:return b+1;default:return -1;}
}
// Keep the bend cross-section shared by the two adjacent textured surfaces.
// All geometry is in world coordinates and is projected only once, by GLES.
inline Surface segment(const original::RigPart& part,const std::array<V,16>& j,int a,int b,float flip,float layer,float light,const camera3d::Camera& cam){
 Surface out{part.tex,layer,light,a,b,{}};
 V root=j[a],axis=j[b]-root;
 float sx=part.ex*flip,sy=part.ey,src=std::max(.001f,std::hypot(sx,sy)),ux=sx/src,uy=sy/src;
 V normal=across(axis,cam);
 // Match source-image handedness: positive cross coordinate is clockwise from the bone.
 float dx=camera3d::dot(axis,cam.right),dy=-camera3d::dot(axis,cam.up);
 V wanted=cam.right*(-dy)+cam.up*(-dx);
 normal=align(normal,wanted);
 V start=normal,end=normal;
 int prev=previous(a),next=following(b);
 if(prev>=0)start=align(joinedAcross(root-j[prev],axis,cam),normal);
 if(next>=0)end=align(joinedAcross(axis,j[next]-j[b],cam),normal);
 for(int row=0;row<=grid;row++)for(int col=0;col<=grid;col++){
  float u=float(col)/grid,v=float(row)/grid;
  float x=(u*part.w-part.px)*flip,y=v*part.h-part.py;
  float t=(x*ux+y*uy)/src,w=(-x*uy+y*ux)*pixelScale;
  float k=std::clamp(t,0.f,1.f);
  V side=unit(start*(1-k)+end*k,normal);
  out.vertices[row*(grid+1)+col]={root+axis*t+side*w,u,v};
 }
 return out;
}
inline Surface terminal(const original::RigPart& part,V anchor,V right,V down,float flip,float factor,float layer,float light,int a){
 Surface out{part.tex,layer,light,a,-1,{}};
 for(int row=0;row<=grid;row++)for(int col=0;col<=grid;col++){
  float u=float(col)/grid,v=float(row)/grid;
  out.vertices[row*(grid+1)+col]={anchor+right*((u*part.w-part.px)*pixelScale*flip*factor)+down*((v*part.h-part.py)*pixelScale*factor),u,v};
 }return out;
}
inline std::vector<Surface> surfaces(const Pose& pose,float x,float y,float heading,bool armed,int sector,const camera3d::Camera& cam,float daylight,float sunAngle){
 std::array<V,16> j{};for(int i=0;i<16;i++)j[i]=joint(pose.j[i],x,y,heading);
 float rel=heading-std::atan2(cam.right.y,cam.right.x);
 articulated::View view(rel);
 char dir=rigvisual::textureDirection(sector);float flip=rigvisual::textureFlip(sector);
 std::string prefix(1,dir);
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
   down=unit(cam.right*px+cam.up*(-py),down);right=unit(cross(down,cam.forward),cam.right);right=align(right,cam.right);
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
  put(articulated::limbName(dir,"thigh",k),l,l+1,leg-.2f);
  put(articulated::limbName(dir,"calf",k),l+1,l+2,leg-.1f);
  put(articulated::limbName(dir,"foot",k),l+2,-1,leg);
  put(articulated::limbName(dir,"upper",k),a,a+1,arm);
  put(articulated::limbName(dir,"lower",k),a+1,a+2,arm+.1f);
  put(articulated::limbName(dir,"hand",k),a+2,-1,arm+.2f);
 }
 put(prefix+"pelvis",0,1,0);put(prefix+"torso",1,2,.1f);put(prefix+"head",2,-1,.2f);
 if(armed)put("gun",9,-1,5);
 std::stable_sort(out.begin(),out.end(),[](const auto&a,const auto&b){return a.layer<b.layer;});
 return out;
}
// World-space shadow projection; camera orbit never changes its direction.
inline std::vector<shadowmask::Quad> shadow(const Pose& p,float heading,float sunAngle){
 shadowmask::Mask mask;float dx=.65f*std::cos(sunAngle),dy=.65f*std::sin(sunAngle);
 auto project=[&](skeleton::V a){auto v=joint(a,0,0,heading);return shadowmask::P{v.x+v.z*dx,v.y+v.z*dy};};
 skinproxy::mesh(p,[&](auto a,auto b,auto c){mask.add(project(a),project(b),project(c));});
 return mask.finish();
}
}
