#pragma once
#include <array>
#include <algorithm>
#include <string_view>
#include <cmath>
#include "metric.hpp"
namespace vehicle3d {
// Local coordinates: +X forward, +Y left, Z up. World units match the old
// vehicle footprint; the exterior is a first-pass low-poly model, not a scan.
enum class Kind {Sports,Police,Taxi,Muscle,Pickup,Van,Convertible,Ambulance,Moto,Hatch,Swat,Limo,Suv,Lowrider,Cargo};
inline constexpr std::array<std::string_view,15> names={"sports","police","taxi","muscle","pickup","van","convertible","ambulance","moto","hatch","swat","limo","suv","lowrider","cargo"};
inline Kind classify(std::string_view k){for(unsigned i=0;i<names.size();++i)if(names[i]==k)return Kind(i);return Kind::Hatch;}
struct Spec {float length,width,hood,roof,wheelbase,radius;bool open,truck;};
inline constexpr std::array<Spec,15> specs={{
 {88,37,17,25,53,6.6f,false,false},{96,38,19,30,57,6.8f,false,false},
 {92,36,19,30,55,6.5f,false,false},{98,39,19,29,58,7,false,false},
 {108,40,23,37,65,8,false,true},{100,39,22,40,61,7,false,false},
 {87,36,17,26,52,6.5f,true,false},{108,41,22,46,64,7.5f,false,false},
 {43,15,16,24,28,6.5f,true,false},{80,34,18,30,50,6.2f,false,false},
 {106,42,24,44,63,8,false,false},{136,39,19,32,93,6.8f,false,false},
 {94,39,22,36,56,7.5f,false,false},{100,39,18,27,60,6.5f,false,false},
 {124,45,25,49,76,9,false,true}
}};
inline const Spec& spec(Kind k){return specs[unsigned(k)];}
inline float topSeat(Spec s){return s.roof-2;}
 // Preserve the wheelbase and maximum width while rounding the bumper corners
 // and giving the cabin a narrower roofline and raked windshield.
 inline float cabinX(Spec s,float x,float z){
  float t=std::clamp((z-s.hood)/std::max(1.f,s.roof-s.hood),0.f,1.f);
  return x*(1.f-.20f*t);
 }
 inline float contourY(Spec s,float x,float y,float z){
  float end=std::clamp((std::abs(x)-s.length*.38f)/std::max(1.f,s.length*.12f),0.f,1.f);
  float upper=std::clamp((z-s.hood)/std::max(1.f,s.roof-s.hood),0.f,1.f);
  return y*(1.f-.10f*end*end)*(1.f-.11f*upper);
 }

enum class Mat {Body,Dark,Glass,Seat,Metal,Headlight,Tail,Signal};
struct Box {float x,y,z,w,d,h;Mat mat;};
struct Wheel {float x,y,z,radius,width;};
struct Door {float x,y,z,length,height,thickness;int side;};
template<class Emit> void body(Kind kind,Emit emit){
 auto s=spec(kind);float L=s.length,W=s.width,H=s.hood;
 auto b=[&](float x,float y,float z,float w,float d,float h,Mat m){emit(Box{x,y,z,w,d,h,m});};
 if(kind==Kind::Moto){
  b(-15,-3,8,30,6,6,Mat::Dark);b(-2,-5,13,17,10,5,Mat::Body);
  b(-14,-4,14,14,8,3,Mat::Seat);b(10,-7,22,3,14,2,Mat::Metal);
  b(16,-3,16,4,6,5,Mat::Headlight);b(-20,-3,12,3,6,3,Mat::Tail);return;
 }
 // Floor pan, rocker panels, engine bay and rear cargo/trunk. No solid cabin block.
 b(-L/2,-W/2,3,L,W,5,Mat::Dark);
 b(-L/2,-W/2,8,L,2,2,Mat::Body);b(-L/2,W/2-2,8,L,2,2,Mat::Body);
 float front=L*.22f,back=-L*.23f;
 // Openable bays: floor, surrounding panels, simple engine and luggage well.
 float fl=L/2-front,rl=back+L/2;
 b(front,-W/2,8,fl,2,H-8,Mat::Body);b(front,W/2-2,8,fl,2,H-8,Mat::Body);
 b(L/2-2,-W/2,8,2,W,H-8,Mat::Body);
 b(front+2,-W*.26f,8,fl-5,W*.52f,std::max(1.f,H-10),Mat::Metal);
 b(-L/2,-W/2,8,rl,2,s.truck?4.f:H-8,Mat::Body);
 b(-L/2,W/2-2,8,rl,2,s.truck?4.f:H-8,Mat::Body);
 b(-L/2,-W/2,8,2,W,s.truck?4.f:H-8,Mat::Body);
 b(L/2-2,-W/2,4,2,W,5,Mat::Metal);b(-L/2,-W/2,4,2,W,5,Mat::Metal);
 for(float y:{-W/2+2,W/2-9}){
  b(L/2-1,y,H-4,1,7,3,Mat::Headlight);b(-L/2,y,H-4,1,7,3,Mat::Tail);
 }
 // Cabin floor, dashboard and individual seats, visible from the side or above.
 b(front-4,-W/2+2,8,4,W-4,std::max(6.f,H-9),Mat::Dark);
 for(float y:{-W*.34f,W*.08f}){
  b(-2,y,8,11,W*.26f,4,Mat::Seat);b(-3,y,12,3,W*.26f,std::min(10.f,topSeat(s)-12),Mat::Seat);
  if(!s.truck){b(back+3,y,8,10,W*.26f,4,Mat::Seat);b(back+1,y,12,3,W*.26f,10,Mat::Seat);}
 }
 float top=s.roof;
 for(float y:{-W/2+1,W/2-3}){
  b(front-2,y,H,2,2,top-H,Mat::Body);
  if(!s.open)b(back,y,H,2,2,top-H,Mat::Body);
 }
 // Windshield is a tinted prototype panel; transparent glazing is a later pass.
 // Windshield frame; glass drawn separately to keep the driver's view clear.
 b(front-2,-W/2+3,H,1,W-6,1,Mat::Metal);
 if(!s.open){
  b(back,-W/2+3,H,1,W-6,top-H-1,Mat::Glass);
  b(back,-W/2+1,top-2,front-back,W-2,2,Mat::Body);
 }
 if(s.truck){
  b(-L/2,-W/2,12,back+L/2,2,8,Mat::Body);b(-L/2,W/2-2,12,back+L/2,2,8,Mat::Body);
  b(-L/2,-W/2,12,2,W,8,Mat::Body);
 }
 if(kind==Kind::Police||kind==Kind::Swat||kind==Kind::Ambulance)b(-4,-W*.30f,top,8,W*.60f,3,Mat::Signal);
 if(kind==Kind::Taxi)b(-3,-5,top,6,10,3,Mat::Signal);
}
// Cabin fixtures use the same driver-side seat position as vehicle_access.
struct Cabin {float wheelX,wheelY,wheelZ,wheelRadius,eyeX,eyeY,eyeZ;};
inline Cabin cabin(Kind k){
 auto s=spec(k);
 if(k==Kind::Moto)return {11,0,23,5,-4,0,35};
 return {s.length*.22f-8,s.width*.22f,std::min(s.roof-5,s.hood+3.5f),4.5f,-1,s.width*.22f,s.roof-3.5f};
}
template<class Emit> void cabinDetails(Kind k,Emit emit){
 if(k==Kind::Moto)return;
 auto s=spec(k);auto c=cabin(k);float front=s.length*.22f;
 auto b=[&](float x,float y,float z,float w,float d,float h,Mat m){emit(Box{x,y,z,w,d,h,m});};
 // Center console, gear selector, vents, instrument cluster and steering column.
 b(-5,-2.5f,9,front-3,5,3,Mat::Dark);
 b(4,-.9f,12,2,1.8f,3,Mat::Metal);b(3.5f,-1.4f,15,3,2.8f,1.5f,Mat::Dark);
 b(front-5,-s.width*.32f,s.hood-1,1,s.width*.22f,1.5f,Mat::Metal);
 b(front-6,c.wheelY-5,s.hood,2,10,2.5f,Mat::Dark);
 b(c.wheelX,c.wheelY-1,c.wheelZ-1,front-c.wheelX-2,2,2,Mat::Metal);
 b(front-3,-s.width*.36f,10,1,s.width*.25f,1,Mat::Metal);
}
// Distance levels are deterministic and always preserve the active vehicle.
enum class Detail {Near,Mid,Far};
inline Detail detail(float distance,bool interactive){
 if(interactive||distance<180)return Detail::Near;
 return distance<420?Detail::Mid:Detail::Far;
}
template<class Emit> void simplified(Kind k,Detail lod,Emit emit){
 auto s=spec(k);float L=s.length,W=s.width,H=s.hood;
 auto b=[&](float x,float y,float z,float w,float d,float h,Mat m){emit(Box{x,y,z,w,d,h,m});};
 if(k==Kind::Moto){b(-L*.36f,-W*.23f,8,L*.72f,W*.46f,8,Mat::Body);b(-L*.23f,-W*.28f,15,L*.35f,W*.56f,3,Mat::Seat);return;}
 b(-L/2,-W/2,5,L,W,H-5,Mat::Body);
 if(!s.open)b(-L*.23f,-W*.42f,H,L*.45f,W*.84f,s.roof-H,Mat::Glass);
 if(!s.open)b(-L*.23f,-W*.42f,s.roof-1,L*.45f,W*.84f,1,Mat::Body);
 if(s.open)b(-L*.2f,-W*.3f,H,L*.25f,W*.6f,3,Mat::Seat);
 if(lod==Detail::Mid){
  for(float y:{-W/2+2,W/2-8}){b(L/2-.6f,y,H-4,.6f,6,2.5f,Mat::Headlight);b(-L/2,y,H-4,.6f,6,2.5f,Mat::Tail);}
 }
 if(k==Kind::Police||k==Kind::Swat||k==Kind::Ambulance)b(-3,-W*.25f,s.roof,6,W*.5f,2,Mat::Signal);
 if(k==Kind::Taxi)b(-3,-4,s.roof,6,8,2,Mat::Signal);
}
struct Lid {float x,y,z,length,width;int direction;};
template<class Emit> void lids(Kind kind,Emit emit){
 if(kind==Kind::Moto)return;
 auto s=spec(kind);float front=s.length*.22f,back=-s.length*.23f;
 emit(Lid{front,0,s.hood,s.length/2-front,s.width,1});
 if(!s.truck)emit(Lid{back,0,s.hood,back+s.length/2,s.width,-1});
}
template<class Emit> void wheels(Kind kind,Emit emit){
 auto s=spec(kind);for(float x:{-s.wheelbase/2,s.wheelbase/2}){
  if(kind==Kind::Moto)emit(Wheel{x,0,s.radius,s.radius,5});
  else for(float y:{-s.width/2+2.2f,s.width/2-2.2f})emit(Wheel{x,y,s.radius,s.radius,4.4f});
 }
}
template<class Emit> void doors(Kind kind,Emit emit){
 if(kind==Kind::Moto)return;
 auto s=spec(kind);float front=s.length*.22f,back=-s.length*.23f;
 for(int side:{-1,1})emit(Door{front-2,side*(s.width/2-1),8,front-back-4,s.hood-8,2,side});
}
}
