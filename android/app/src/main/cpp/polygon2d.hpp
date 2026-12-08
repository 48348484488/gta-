#pragma once
#include <algorithm>
#include <array>
#include <cmath>
#include <limits>
namespace polygon2d {
struct Point {float x=0,y=0;};
inline Point operator+(Point a,Point b){return {a.x+b.x,a.y+b.y};}
inline Point operator-(Point a,Point b){return {a.x-b.x,a.y-b.y};}
inline Point operator*(Point a,float s){return {a.x*s,a.y*s};}
inline float dot(Point a,Point b){return a.x*b.x+a.y*b.y;}
inline float cross(Point a,Point b){return a.x*b.y-a.y*b.x;}
struct Result {Point center;bool hit;};
template<std::size_t N> float signedArea(const std::array<Point,N>& p){
 float a=0;for(std::size_t i=0;i<N;++i)a+=cross(p[i],p[(i+1)%N]);return a*.5f;
}
template<std::size_t N> bool contains(const std::array<Point,N>& p,Point q){
 float sign=signedArea(p);if(std::abs(sign)<1e-5f)return false;
 for(std::size_t i=0;i<N;++i)if(cross(p[(i+1)%N]-p[i],q-p[i])*(sign>0?1:-1)<-1e-5f)return false;
 return true;
}
// Convex solid, either winding. Inside centers exit along closest face;
// outside centers use nearest edge or corner. Circle contact is nonpenetrating.
template<std::size_t N> Result resolve(const std::array<Point,N>& p,Point q,float radius){
 float area=signedArea(p);if(std::abs(area)<1e-5f||radius<=0)return {q,false};
 float closest=std::numeric_limits<float>::infinity(),depth=closest;
 Point nearest{},normal{};bool inside=true;
 for(std::size_t i=0;i<N;++i){
  Point a=p[i],edge=p[(i+1)%N]-a;float len2=dot(edge,edge);if(len2<1e-10f)continue;
  float len=std::sqrt(len2),sign=area>0?1.f:-1.f;
  Point n{sign*edge.y/len,-sign*edge.x/len};float d=dot(q-a,n);
  if(d>0)inside=false;
  if(-d<depth){depth=-d;normal=n;}
  Point c=a+edge*std::clamp(dot(q-a,edge)/len2,0.f,1.f);float ds=dot(q-c,q-c);
  if(ds<closest){closest=ds;nearest=c;}
 }
 if(inside)return {q+normal*(radius+depth),true};
 if(closest>=radius*radius)return {q,false};
 float d=std::sqrt(closest);
 if(d<1e-6f)return {q+normal*radius,true};
 return {nearest+(q-nearest)*(radius/d),true};
}
template<std::size_t N> bool blocksSegment(const std::array<Point,N>& p,Point a,Point b){
 float area=signedArea(p);if(std::abs(area)<1e-5f)return false;
 float lo=0,hi=1;Point delta=b-a;
 for(std::size_t i=0;i<N;++i){
  Point edge=p[(i+1)%N]-p[i];float sign=area>0?1.f:-1.f;
  float s=sign*cross(edge,a-p[i]),v=sign*cross(edge,delta);
  if(std::abs(v)<1e-6f){if(s<0)return false;continue;}
  float t=-s/v;if(v>0)lo=std::max(lo,t);else hi=std::min(hi,t);
  if(lo>hi)return false;
 }
 return hi>.01f&&lo<.99f;
}
// Keep the legacy tie order for rectangular collision fixtures.
inline Result rectangle(Point q,float radius,float x,float y,float w,float h){
 if(q.x+radius<=x||q.x-radius>=x+w||q.y+radius<=y||q.y-radius>=y+h)return {q,false};
 float dx=q.x-std::clamp(q.x,x,x+w),dy=q.y-std::clamp(q.y,y,y+h),ds=dx*dx+dy*dy;
 if(ds>=radius*radius)return {q,false};
 if(ds>1e-8f){float d=std::sqrt(ds);return {{q.x+dx/d*(radius-d),q.y+dy/d*(radius-d)},true};}
 float l=q.x-x,r=x+w-q.x,t=q.y-y,b=y+h-q.y,m=std::min({l,r,t,b});
 if(m==l)q.x=x-radius;else if(m==r)q.x=x+w+radius;else if(m==t)q.y=y-radius;else q.y=y+h+radius;
 return {q,true};
}
}
