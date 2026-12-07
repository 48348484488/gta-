#pragma once
#include <algorithm>
#include <cmath>
#include <string_view>
#include <vector>
#include "market3d.hpp"
#include "metric.hpp"
namespace building3d {
using Mat=market3d::Material;
struct Rect {float x,y,w,h;};
inline constexpr float floorHeight=metric::storey,wallHeight=metric::wall,slab=metric::slab;
inline bool valid(Rect r){return r.w>0&&r.h>0&&std::isfinite(r.x)&&std::isfinite(r.y)&&std::isfinite(r.w)&&std::isfinite(r.h);}
inline bool contains(Rect r,float x,float y){return x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h;}
// Partition overlapping rooms into disjoint cells. Courtyards and recesses remain empty.
inline std::vector<Rect> partition(const std::vector<Rect>& rooms){
 std::vector<float> xs,ys;for(auto r:rooms)if(valid(r)){xs.insert(xs.end(),{r.x,r.x+r.w});ys.insert(ys.end(),{r.y,r.y+r.h});}
 auto unique=[](auto& a){std::sort(a.begin(),a.end());a.erase(std::unique(a.begin(),a.end()),a.end());};unique(xs);unique(ys);
 std::vector<Rect> out;for(unsigned y=1;y<ys.size();++y)for(unsigned x=1;x<xs.size();++x){
  Rect r{xs[x-1],ys[y-1],xs[x]-xs[x-1],ys[y]-ys[y-1]};
  if(std::any_of(rooms.begin(),rooms.end(),[&](Rect q){return valid(q)&&contains(q,r.x+r.w*.5f,r.y+r.h*.5f);}))out.push_back(r);
 }return out;
}
// Subtract stairwell aperture without changing the surrounding floor polygon.
inline std::vector<Rect> subtract(Rect r,Rect hole){
 float x0=std::max(r.x,hole.x),y0=std::max(r.y,hole.y),x1=std::min(r.x+r.w,hole.x+hole.w),y1=std::min(r.y+r.h,hole.y+hole.h);
 if(x0>=x1||y0>=y1)return {r};
 std::vector<Rect> out;
 for(auto q:{Rect{r.x,r.y,r.w,y0-r.y},Rect{r.x,y1,r.w,r.y+r.h-y1},Rect{r.x,y0,x0-r.x,y1-y0},Rect{x1,y0,r.x+r.w-x1,y1-y0}})if(valid(q))out.push_back(q);
 return out;
}
inline Mat wallMaterial(std::string_view material){if(material=="brick")return Mat::Red;if(material=="steel")return Mat::Metal;if(material=="marble")return Mat::Shelf;return Mat::Wall;}
inline Mat floorMaterial(std::string_view floor){if(floor=="wood")return Mat::Stock;if(floor=="garage")return Mat::Metal;if(floor=="brick")return Mat::Red;if(floor=="club")return Mat::Dark;if(floor=="casino")return Mat::Green;return Mat::Floor;}
template<class Emit> void box(Rect r,float z,float height,Mat material,Emit emit){
 if(valid(r)&&height>0)emit(market3d::Box{r.x,r.y,z,r.w,r.h,height,material});
}
template<class Emit> void stairs(Rect r,float base,bool upper,Emit emit){
 if(!valid(r))return;constexpr int steps=12;
 for(int i=0;i<steps;++i){float height=(i+1)*floorHeight/steps;Rect q{r.x,r.y+r.h*i/steps,r.w,r.h/steps};
  if(upper){box(q,base-floorHeight,height,Mat::Stock,emit);}else box(q,base,height,Mat::Stock,emit);
 }
}
template<class Emit> void furniture(std::string_view kind,Rect r,float base,Emit emit){
 if(!valid(r))return;
 auto part=[&](float x,float y,float w,float h,float z,float height,Mat m){box({r.x+x*r.w,r.y+y*r.h,w*r.w,h*r.h},base+z,height,m,emit);};
 auto prefix=[&](std::string_view p){return kind.substr(0,p.size())==p;};
 if(kind=="rug"){part(0,0,1,1,.1f,.2f,Mat::Red);return;}
 if(kind=="bed"){part(0,0,1,1,0,4,Mat::Stock);part(.04f,.04f,.92f,.92f,4,5,Mat::Shelf);part(.08f,.06f,.37f,.22f,9,2.4f,Mat::Wall);part(.55f,.06f,.37f,.22f,9,2.4f,Mat::Wall);part(.02f,.3f,.96f,.65f,9,1,Mat::Blue);return;}
 if(prefix("sofa")){part(0,0,1,1,0,5,Mat::Dark);part(.08f,.18f,.84f,.76f,5,6,Mat::Stock);part(0,0,1,.2f,5,13,Mat::Dark);part(0,.2f,.12f,.8f,5,8,Mat::Dark);part(.88f,.2f,.12f,.8f,5,8,Mat::Dark);return;}
 if(prefix("desk")||prefix("coffeeTable")||kind=="diningTable"||prefix("poolTable")||prefix("pokerTable")||kind=="rouletteTable"){
  float h=prefix("coffee")?10:17;for(float x:{.04f,.82f})for(float y:{.04f,.82f})part(x,y,.14f,.14f,0,h,Mat::Stock);
  part(0,0,1,1,h,2,prefix("pool")||prefix("poker")||kind=="rouletteTable"?Mat::Green:Mat::Stock);return;
 }
 if(kind=="retailShelf"||kind=="gunRack"){part(0,0,1,.12f,0,29,Mat::Metal);for(float z:{2.f,10.f,18.f,26.f})part(0,0,1,1,z,1.2f,Mat::Shelf);part(0,0,.06f,1,0,29,Mat::Metal);part(.94f,0,.06f,1,0,29,Mat::Metal);return;}
 if(prefix("display")){part(0,0,1,1,0,10,Mat::Dark);part(.03f,.03f,.94f,.94f,10,6,Mat::Glass);return;}
 if(prefix("vault")){part(0,0,1,1,0,32,Mat::Metal);part(.12f,.85f,.76f,.15f,4,24,Mat::Dark);return;}
 if(kind=="jailCell"){part(0,0,1,.1f,0,32,Mat::Metal);for(int i=0;i<9;++i)part(i/9.f,.9f,.025f,.08f,0,32,Mat::Metal);return;}
 if(prefix("slotMachines")){part(0,0,1,1,0,25,Mat::Dark);part(.1f,.8f,.8f,.2f,15,8,Mat::Blue);return;}
 if(prefix("counter")||kind=="kitchen"||prefix("garageBench")||prefix("djBooth")){part(0,0,1,1,0,15,Mat::Stock);part(0,0,1,1,15,2,Mat::Metal);return;}
 if(prefix("showroomCar")){part(0,0,1,1,3,10,Mat::Blue);part(.22f,.2f,.5f,.6f,13,8,Mat::Glass);return;}
 if(kind=="lift"){part(0,0,1,1,0,3,Mat::Metal);part(0,0,.08f,1,3,30,Mat::Blue);part(.92f,0,.08f,1,3,30,Mat::Blue);return;}
 part(0,0,1,1,0,std::clamp(std::min(r.w,r.h)*.45f,6.f,25.f),Mat::Stock);
}
}
