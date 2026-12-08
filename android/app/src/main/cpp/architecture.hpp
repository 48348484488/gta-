#pragma once
#include <algorithm>
#include <array>
#include <cmath>
#include <string_view>
#include <vector>
#include "building3d.hpp"
namespace architecture {
struct V{float x,y,z;};
struct Face{V a,b,c;float shade;};
enum class Roof{Flat,Gable,Hip};
inline Roof style(std::string_view kind,std::string_view archetype){
 if(kind=="safehouse")return Roof::Gable;
 if(kind!="house")return Roof::Flat;
 return archetype=="l_villa"||archetype=="u_courtyard"?Roof::Hip:Roof::Gable;
}
inline float rise(building3d::Rect r,Roof roof){return roof==Roof::Flat?0.f:std::clamp(std::min(r.w,r.h)*.14f,8.f,25.f);}
// Roof over each existing solid footprint cell. No overhang across a courtyard.
template<class Emit> void roof(building3d::Rect r,float z,Roof type,Emit emit){
 if(!building3d::valid(r)||type==Roof::Flat)return;
 float h=rise(r,type);
 V a{r.x,r.y,z},b{r.x+r.w,r.y,z},c{r.x+r.w,r.y+r.h,z},d{r.x,r.y+r.h,z};
 bool longX=r.w>=r.h;float inset=type==Roof::Hip?std::min(r.w,r.h)*.28f:0;
 V p=longX?V{r.x+inset,r.y+r.h*.5f,z+h}:V{r.x+r.w*.5f,r.y+inset,z+h};
 V q=longX?V{r.x+r.w-inset,r.y+r.h*.5f,z+h}:V{r.x+r.w*.5f,r.y+r.h-inset,z+h};
 auto tri=[&](V x,V y,V t,float shade){emit(Face{x,y,t,shade});};
 if(longX){tri(a,b,q,.94f);tri(a,q,p,.94f);tri(d,p,q,.72f);tri(d,q,c,.72f);tri(a,p,d,.83f);tri(b,c,q,.86f);}
 else{tri(a,p,q,.83f);tri(a,q,d,.83f);tri(b,c,q,.94f);tri(b,q,p,.94f);tri(a,b,p,.72f);tri(d,q,c,.86f);}
}
// Triangle primitives for future non-orthogonal footprints. Do not substitute
// them for the existing orthogonal collision plans until collision is migrated.
struct Point{float x,y;};
inline float cross(Point a,Point b,Point c){return (b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);}
inline bool insideTriangle(Point p,std::array<Point,3> t){
 float a=cross(t[0],t[1],p),b=cross(t[1],t[2],p),c=cross(t[2],t[0],p);
 return std::abs(cross(t[0],t[1],t[2]))>.001f&&((a>=0&&b>=0&&c>=0)||(a<=0&&b<=0&&c<=0));
}
template<class Emit> void triangleShell(std::array<Point,3> t,float base,float height,Emit emit){
 if(height<=0||std::abs(cross(t[0],t[1],t[2]))<.001f)return;
 V a{t[0].x,t[0].y,base},b{t[1].x,t[1].y,base},c{t[2].x,t[2].y,base};
 V A{a.x,a.y,base+height},B{b.x,b.y,base+height},C{c.x,c.y,base+height};
 emit(Face{a,b,c,.8f});emit(Face{A,B,C,1.f});
 for(auto edge:{std::array<V,4>{a,b,B,A},std::array<V,4>{b,c,C,B},std::array<V,4>{c,a,A,C}}){
  emit(Face{edge[0],edge[1],edge[2],.8f});emit(Face{edge[0],edge[2],edge[3],.8f});
 }
}
}
