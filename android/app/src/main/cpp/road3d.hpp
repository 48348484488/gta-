#pragma once
#include "building3d.hpp"
#include <array>
#include <cmath>
#include <vector>
namespace road3d {
using Rect=building3d::Rect;
struct Point {float x,y;};
struct Edge {Point a,b;};
enum class Mark {Center,EdgeLine,Stop,Zebra};
struct Stripe {Rect rect;Mark type;};
inline bool horizontal(Edge e){return std::abs(e.a.y-e.b.y)<.01f&&std::abs(e.a.x-e.b.x)>.01f;}
inline bool vertical(Edge e){return std::abs(e.a.x-e.b.x)<.01f&&std::abs(e.a.y-e.b.y)>.01f;}
inline Rect surface(Edge e,float half){
 if(horizontal(e))return {std::min(e.a.x,e.b.x)-half,e.a.y-half,std::abs(e.a.x-e.b.x)+2*half,2*half};
 if(vertical(e))return {e.a.x-half,std::min(e.a.y,e.b.y)-half,2*half,std::abs(e.a.y-e.b.y)+2*half};
 return {};
}
template<class Emit> void markings(Edge e,float half,Emit emit){
 if(!horizontal(e)&&!vertical(e))return;
 bool h=horizontal(e);float a=h?std::min(e.a.x,e.b.x):std::min(e.a.y,e.b.y),b=h?std::max(e.a.x,e.b.x):std::max(e.a.y,e.b.y),center=h?e.a.y:e.a.x;
 float lo=a+half,hi=b-half;if(hi-lo<32)return;
 auto strip=[&](float t,float s,float len,float width,Mark type){if(len<=0||width<=0)return;Rect r=h?Rect{t,s,len,width}:Rect{s,t,width,len};emit(Stripe{r,type});};
 // Crossings occupy the approaches, never the central junction.
 for(float end:{lo,hi-14}){
  for(float offset=-half+16;offset<half-16;offset+=14)strip(end,center+offset,14,7,Mark::Zebra);
 }
 strip(lo+20,center,3,half-9,Mark::Stop);
 strip(hi-23,center-half+9,3,half-9,Mark::Stop);
 float start=lo+30,finish=hi-30;
 for(float t=start;t<finish;t+=48)strip(t,center-1.2f,std::min(24.f,finish-t),2.4f,Mark::Center);
 if(finish>start){strip(start,center-half+5,finish-start,1.6f,Mark::EdgeLine);strip(start,center+half-6.6f,finish-start,1.6f,Mark::EdgeLine);}
}
// Sidewalk outside the existing block; the original walkable coordinates stay unchanged.
template<class Emit> void sidewalk(Rect r,float width,Emit emit){
 if(!building3d::valid(r)||width<=0)return;
 emit(Rect{r.x-width,r.y-width,r.w+2*width,width});
 emit(Rect{r.x-width,r.y+r.h,r.w+2*width,width});
 emit(Rect{r.x-width,r.y,width,r.h});
 emit(Rect{r.x+r.w,r.y,width,r.h});
}
inline std::vector<Rect> roadUnion(const std::vector<Edge>& edges,float half){
 std::vector<Rect> r;for(auto e:edges){auto q=surface(e,half);if(building3d::valid(q))r.push_back(q);}return building3d::partition(r);
}
}
