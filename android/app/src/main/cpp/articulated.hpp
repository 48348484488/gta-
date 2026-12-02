#pragma once
#include "skeleton.hpp"
#include "boneframe.hpp"
#include "billboard.hpp"
#include "shadowmask.hpp"
#include "skinproxy.hpp"
#include "rigvisual.hpp"
#include "generated/original.hpp"
#include <vector>
#include <string>
#include <array>
#include <cmath>
namespace articulated {
using skeleton::V;using skeleton::Pose;
struct P {float x,y;};
inline P operator+(P a,P b){return {a.x+b.x,a.y+b.y};}
inline P operator-(P a,P b){return {a.x-b.x,a.y-b.y};}
inline P operator*(P a,float k){return {a.x*k,a.y*k};}
inline float cross2(P a,P b){return a.x*b.y-a.y*b.x;}
constexpr float scale=32.f,artScale=.145f;
struct View {
 float heading,c,s;
 explicit View(float a):heading(a),c(std::cos(a)),s(std::sin(a)){}
 P project(V v)const{return {scale*(-s*v.x+c*v.y),scale*(.45f*(c*v.x+s*v.y)-v.z)};}
 float depth(V v)const{return c*v.x+s*v.y;}
 P shadow(V v)const{return {scale*(-s*v.x+c*v.y+.42f*v.z),scale*.45f*(c*v.x+s*v.y+.25f*v.z)};}
};
struct Card {int tex;std::array<P,4> corners;float layer;float light=1.f;};
inline const original::RigPart* part(const std::string& name){for(auto& p:original::rigParts)if(name==p.name)return &p;return nullptr;}
inline Card build(const original::RigPart&p,P anchor,P target,float flip,float order,bool stretch){
 P src{p.ex*flip*artScale,p.ey*artScale},dst=target-anchor;
 float orig=std::hypot(src.x,src.y),len=std::hypot(dst.x,dst.y),angle=std::atan2(dst.y,dst.x)-std::atan2(src.y,src.x);
 float ca=std::cos(angle),sa=std::sin(angle),ux=orig>.001f?src.x/orig:1,uy=orig>.001f?src.y/orig:0;
 // Match the projected endpoint; retain a tiny width only for an edge-on segment.
 float ratio=std::max(.015f,len/std::max(.001f,orig));
 Card out{p.tex,{},order};float xs[]={0,p.w,p.w,0},ys[]={0,0,p.h,p.h};
 for(int i=0;i<4;i++){P q{(xs[i]-p.px)*artScale*flip,(ys[i]-p.py)*artScale};if(stretch&&p.segment&&orig>.001f){float along=q.x*ux+q.y*uy;q.x+=ux*along*(ratio-1);q.y+=uy*along*(ratio-1);q={q.x*ca-q.y*sa,q.x*sa+q.y*ca};}out.corners[i]=anchor+q;}return out;
}
// Bone-constrained 3D card: map image longitudinal/transverse coordinates into
// world space before projection. Keep the legacy affine fallback near edge-on.
inline Card buildPlane(const original::RigPart&p,const View&v,V root,V end,float flip,float order){
 P a=v.project(root),b=v.project(end);
 auto plane=billboard::make(root,end,v.heading);
 float sx=p.ex*flip,sy=p.ey,src=std::hypot(sx,sy);
 if(!p.segment||src<.001f||!plane.valid||std::hypot(b.x-a.x,b.y-a.y)<src*artScale*.015f)
  return build(p,a,b,flip,order,p.segment);
 float ux=sx/src,uy=sy/src;
 Card out{p.tex,{},order};float xs[]={0,p.w,p.w,0},ys[]={0,0,p.h,p.h};
 for(int i=0;i<4;i++){
  float x=(xs[i]-p.px)*flip,y=ys[i]-p.py;
  float longitudinal=(x*ux+y*uy)/src,transverse=(-x*uy+y*ux)*artScale/scale*.92f;
  out.corners[i]=v.project(billboard::point(plane,longitudinal,transverse));
 }
 return out;
}
// Project the local bone axis and align an attached terminal card around its pivot.
inline void orientTerminal(Card& card,P anchor,P axis,P rest,float limit){
 float length=std::hypot(axis.x,axis.y);
 if(length<.001f)return;
 float angle=std::atan2(cross2(rest,axis),rest.x*axis.x+rest.y*axis.y);
 angle=std::clamp(angle,-limit,limit)*std::clamp(length/2.f,0.f,1.f);
 float c=std::cos(angle),s=std::sin(angle);
 for(auto& q:card.corners){P d=q-anchor;q=anchor+P{d.x*c-d.y*s,d.x*s+d.y*c};}
}
// Front textures are indexed in image-space, not skeleton-space. Back reverses the view.
inline char direction(const View&v){return v.s>.707106f?'F':v.s<-.707106f?'B':'S';}
inline std::string limbName(char dir,const char* name,int k){
 return std::string(1,dir)+name+(dir=='S'?"":std::to_string(dir=='F'?1-k:k));
}
inline float chainDepth(const View&v,const Pose&p,int a){
 return (v.depth(p.j[a])+v.depth(p.j[a+1])+v.depth(p.j[a+2]))/3.f;
}
// Separate the leg ordering from the arms. Keep the waistband over both thigh roots.
// A forward-reaching arm can cover the shirt even when the opposite arm also reaches forward.
inline std::vector<Card> cards(const Pose& pose,float heading,bool armed,int sector=-1,float daylight=0.f,float sunAngle=0.f){
 View v(heading);auto&j=pose.j;char dir=sector<0?direction(v):rigvisual::textureDirection(sector);std::string prefix(1,dir);
 float flip=sector<0?(dir=='S'&&v.c<0?-1.f:1.f):rigvisual::textureFlip(sector);
 std::vector<Card> out;out.reserve(16);
 auto put=[&](std::string name,int a,int b,float order){if(auto p=part(name)){
  P root=v.project(j[a]);P target=root;
  Card card=b>=0?buildPlane(*p,v,j[a],j[b],flip,order):build(*p,root,target,flip,order,false);
  if(a==2&&b<0){auto f=boneframe::from(j[2],j[3]);orientTerminal(card,root,v.project(f.origin+f.y*f.length)-root,{0,-1},1.05f);}
  V axis=b>=0?j[b]-j[a]:V{0,0,1};
  if(a==2&&b<0)axis=j[3]-j[2];
  if(b<0&&name!="gun"&&(a==6||a==9||a==12||a==15)){
   axis=j[a]-j[a-1];
   bool hand=a==6||a==9;
   orientTerminal(card,root,v.project(j[a])-v.project(j[a-1]),{0,1},hand?2.35f:.48f);
  }
  if(name=="gun"){
   // The atlas pistol points right; keep the grip anchored at the wrist.
   axis={0,1,0};
   P f=v.project(j[a]+axis)-root;
   float horizontal=std::clamp(std::abs(v.c),.23f,1.f);
   float gunFlip=v.c<0?-1.f:1.f;
   card=build(*p,root,root,gunFlip,order,false);
   for(auto& q:card.corners)q.x=root.x+(q.x-root.x)*horizontal;
   orientTerminal(card,root,f,{gunFlip,0},.8f);
  }
  // Reduce terminal artwork around its own pivot rather than shifting attachment points.
  if(b<0){float factor=name=="gun"?.90f:a==2?.88f:a==12||a==15?.92f:.94f;for(auto& q:card.corners)q=root+(q-root)*factor;}
  card.light=rigvisual::shade(axis,heading,daylight,sunAngle);
  out.push_back(card);
 }};
 float torsoDepth=(v.depth(j[1])+v.depth(j[2]))*.5f;
 for(int k=0;k<2;k++){
  int a=4+3*k,l=10+3*k;
  float ld=chainDepth(v,pose,l),otherLeg=chainDepth(v,pose,10+3*(1-k));
  float ad=chainDepth(v,pose,a),otherArm=chainDepth(v,pose,4+3*(1-k));
  float leg=(ld>otherLeg||(ld==otherLeg&&k==1))?-1.f:-2.f;
  float arm=(ad>=torsoDepth-.0001f?2.f:-4.f)+(ad>otherArm||(ad==otherArm&&k==1)?.5f:0.f);
  put(limbName(dir,"thigh",k),l,l+1,leg-.2f);put(limbName(dir,"calf",k),l+1,l+2,leg-.1f);put(limbName(dir,"foot",k),l+2,-1,leg);
  put(limbName(dir,"upper",k),a,a+1,arm);put(limbName(dir,"lower",k),a+1,a+2,arm+.1f);put(limbName(dir,"hand",k),a+2,-1,arm+.2f);
 }
 put(prefix+"pelvis",0,1,0);put(prefix+"torso",1,2,.1f);put(prefix+"head",2,-1,.2f);
 if(armed)put("gun",9,-1,5);
 std::stable_sort(out.begin(),out.end(),[](auto a,auto b){return a.layer<b.layer;});return out;
}
// Project the actual 3D proxy triangles and union their coverage before drawing.
inline std::vector<shadowmask::Quad> meshShadow(const Pose&p,float heading){
 View v(heading);shadowmask::Mask mask;
 skinproxy::mesh(p,[&](V a,V b,V c){
  auto x=v.shadow(a),y=v.shadow(b),z=v.shadow(c);
  mask.add({x.x,x.y},{y.x,y.y},{z.x,z.y});
 });
 return mask.finish();
}
// Invisible 3D proxy casts a single silhouette hull; no visible mesh or double-blended triangles.
inline std::vector<P> shadow(const Pose&p,float heading){
 View v(heading);std::vector<P> pts;pts.reserve(1440);skeleton::proxy(p,[&](V a,V b,V c){pts.push_back(v.shadow(a));pts.push_back(v.shadow(b));pts.push_back(v.shadow(c));});
 std::sort(pts.begin(),pts.end(),[](P a,P b){return a.x<b.x||(a.x==b.x&&a.y<b.y);});
 std::vector<P> hull;hull.reserve(64);
 for(auto q:pts){while(hull.size()>=2&&cross2(hull.back()-hull[hull.size()-2],q-hull.back())<=0)hull.pop_back();hull.push_back(q);}
 size_t lower=hull.size();for(int i=int(pts.size())-2;i>=0;i--){auto q=pts[i];while(hull.size()>lower&&cross2(hull.back()-hull[hull.size()-2],q-hull.back())<=0)hull.pop_back();hull.push_back(q);}if(hull.size()>1)hull.pop_back();return hull;
}
// Visual-only alignment: preserve arm and leg segment lengths and use a common two-hand aim target.
inline void refinePose(Pose& p,float aimWeight,float reload){
 auto& j=p.j;float w=std::clamp(aimWeight,0.f,1.f);
 for(int k=0;k<2;k++){
  int a=4+3*k,l=10+3*k;float sign=k?1.f:-1.f;
  auto target=j[a+2];j[a].x=sign*.195f;j[a].z-=.015f;
  if(reload<0){V grip{.045f+(k?.025f:-.025f),.405f+(k?0.f:.025f),j[0].z+.36f};target=target*(1-w)+grip*w;}
  skeleton::solve(j[a],target,{sign*.22f,0,-1},.26f,.25f,j[a+1],j[a+2]);
  V foot=j[l+2];j[l].x=sign*.13f;foot.x=sign*std::max(.13f,std::abs(foot.x));
  skeleton::solve(j[l],foot,{0,1,0},.40f,.40f,j[l+1],j[l+2]);
 }
}
inline Pose pose(float distance,float speed,bool aim,float relative,float clock,float recoil,float reload=-1.f,float phaseOverride=-1.f,float aimWeight=-1.f){
 Pose p=skeleton::make(distance,speed,aim,relative,phaseOverride,aimWeight);
 if(speed<1&&!aim){float breath=.012f*std::sin(clock*2.8f);for(int k=0;k<10;k++)p.j[k].z+=breath;}
 if(aim&&reload<0&&recoil>0){for(int k=0;k<2;k++){int a=4+k*3;V target=p.j[a+2]-V{-std::sin(relative),std::cos(relative),0}*(.035f*std::clamp(recoil,0.f,1.f));skeleton::solve(p.j[a],target,{k?.3f:-.3f,0,-1},.26f,.25f,p.j[a+1],p.j[a+2]);}}
 if(aim&&reload>=0)skeleton::reloadPose(p,reload);
 return p;
}
}
