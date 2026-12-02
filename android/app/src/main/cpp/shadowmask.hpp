#pragma once
#include <algorithm>
#include <array>
#include <cmath>
#include <vector>
namespace shadowmask {
struct Point{float x,y;};
struct Span{float l,r;};
struct Quad{float l,r,y0,y1;};
// Half-world-unit scan bands, capped at 256 world units in either axis.
// Merge triangle coverage before alpha blending; overlapping bones never darken twice.
class Mask {
 static constexpr float step=.5f,limit=128.f;
 static constexpr int rows=512;
 std::array<std::vector<Span>,rows> bands;
public:
 void add(Point a,Point b,Point c){
  Point p[3]={a,b,c};
  for(auto v:p)if(!std::isfinite(v.x)||!std::isfinite(v.y))return;
  float lo=std::min({a.y,b.y,c.y}),hi=std::max({a.y,b.y,c.y});
  int first=int(std::floor(std::clamp((lo+limit)/step,0.f,float(rows))));
  int last=int(std::ceil(std::clamp((hi+limit)/step,0.f,float(rows))));
  for(int k=first;k<last;k++){
   float y=-limit+(k+.5f)*step,x[3];int n=0;
   for(int i=0;i<3;i++){auto u=p[i],v=p[(i+1)%3];if(u.y>v.y)std::swap(u,v);
    if(y>=u.y&&y<v.y)x[n++]=u.x+(v.x-u.x)*(y-u.y)/(v.y-u.y);
   }
   if(n==2){float l=std::clamp(std::min(x[0],x[1]),-limit,limit),r=std::clamp(std::max(x[0],x[1]),-limit,limit);if(r>l)bands[k].push_back({l,r});}
  }
 }
 std::vector<Quad> finish(){
  std::vector<Quad> out;
  for(int k=0;k<rows;k++){auto& row=bands[k];if(row.empty())continue;
   std::sort(row.begin(),row.end(),[](Span a,Span b){return a.l<b.l;});
   Span s=row[0];float y=-limit+k*step;
   for(size_t i=1;i<row.size();i++){auto v=row[i];if(v.l<=s.r)s.r=std::max(s.r,v.r);else{out.push_back({s.l,s.r,y,y+step});s=v;}}
   out.push_back({s.l,s.r,y,y+step});
  }return out;
 }
};
}
