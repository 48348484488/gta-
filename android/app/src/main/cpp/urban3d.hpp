#pragma once
#include <algorithm>
#include <cmath>
#include <string_view>
#include "market3d.hpp"
namespace urban3d {
using Mat=market3d::Material;
enum class Kind{Lamp,Hydrant,Bench,Crate,Palm,Unknown};
inline Kind classify(std::string_view s){
 if(s=="lamp")return Kind::Lamp;if(s=="hydrant")return Kind::Hydrant;if(s=="bench")return Kind::Bench;if(s=="crate")return Kind::Crate;if(s=="palm")return Kind::Palm;return Kind::Unknown;
}
template<class Emit> void prop(Kind kind,Emit emit){
 auto b=[&](float x,float y,float z,float w,float d,float h,Mat m){emit(market3d::Box{x,y,z,w,d,h,m});};
 switch(kind){
 case Kind::Lamp:
  b(-3,-3,0,6,6,3,Mat::Metal);b(-1,-1,3,2,2,39,Mat::Dark);b(-1,-1,40,10,2,2,Mat::Dark);b(6,-2.5f,38.5f,6,5,2,Mat::Shelf);break;
 case Kind::Hydrant:
  b(-3,-3,0,6,6,2,Mat::Metal);b(-2.5f,-2.5f,2,5,5,9,Mat::Red);b(-3,-3,11,6,6,2,Mat::Red);b(-5,-1.5f,6,10,3,3,Mat::Red);b(-1.5f,-4,6,3,2,3,Mat::Metal);break;
 case Kind::Bench:
  for(float x:{-8.f,6.f}){b(x,-4,0,2,2,7,Mat::Metal);b(x,2,0,2,2,7,Mat::Metal);b(x,3,7,2,1.5f,8,Mat::Metal);}
  for(int j=0;j<4;++j)b(-10,-4+j*2,7,20,1.7f,1,Mat::Stock);
  for(int j=0;j<3;++j)b(-10,3,9+j*2,20,1,1.7f,Mat::Stock);break;
 case Kind::Crate:
  b(-8,-8,0,16,16,15,Mat::Stock);for(float z:{1.f,12.f}){b(-8.2f,-8.2f,z,16.4f,1,2,Mat::Dark);b(-8.2f,7.2f,z,16.4f,1,2,Mat::Dark);}break;
 case Kind::Palm:
  for(int j=0;j<8;++j){float t=j/8.f,w=3.6f-1.5f*t;b(-w/2+t*2,-w/2,6.f*j,w,w,6.1f,Mat::Stock);}break;
 default:break;
 }
}
struct V{float x,y,z;};
template<class Emit> void palmLeaves(Emit emit){
 constexpr float pi=3.14159265358979323846f;
 for(int i=0;i<9;++i){float a=2*pi*i/9,c=std::cos(a),s=std::sin(a);V center{2,0,48},mid{2+c*12,s*12,53},tip{2+c*23,s*23,43};V left{mid.x-s*4,mid.y+c*4,mid.z-1},right{mid.x+s*4,mid.y-c*4,mid.z-1};
  emit(center,left,mid,.75f);emit(center,mid,right,1.f);emit(mid,left,tip,.72f);emit(mid,tip,right,.92f);
 }
}
template<class R,class Emit> void curb(R r,Emit emit){
 constexpr float t=2.5f;
 if(r.w<=2*t||r.h<=2*t)return;
 emit(market3d::Box{r.x,r.y,0,t,r.h,1.1f,Mat::Tile});emit(market3d::Box{r.x+r.w-t,r.y,0,t,r.h,1.1f,Mat::Tile});
 emit(market3d::Box{r.x+t,r.y,0,r.w-2*t,t,1.1f,Mat::Tile});emit(market3d::Box{r.x+t,r.y+r.h-t,0,r.w-2*t,t,1.1f,Mat::Tile});
}
}
