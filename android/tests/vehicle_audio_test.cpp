#include "../app/src/main/cpp/vehicle_audio.hpp"
#include <cassert>
#include <iostream>
int main(){
 using namespace vehicle3d;
 using namespace vehicleaudio;
 unsigned boxesNear=0,boxesMid=0,boxesFar=0;
 for(unsigned i=0;i<names.size();++i){
  auto k=Kind(i);auto s=spec(k);unsigned near=0,mid=0,far=0;
  body(k,[&](Box){++near;});cabinDetails(k,[&](Box){++near;});
  simplified(k,Detail::Mid,[&](Box b){assert(b.w>0&&b.d>0&&b.h>0);assert(b.x>=-s.length/2-.01f&&b.x+b.w<=s.length/2+.01f);++mid;});
  simplified(k,Detail::Far,[&](Box b){assert(b.w>0&&b.d>0&&b.h>0);++far;});
  assert(near>mid&&mid>=far&&far>0);boxesNear+=near;boxesMid+=mid;boxesFar+=far;
  int previous=1;
  for(int j=0;j<=100;++j){auto a=mix(k,float(j),100,.5f,0,0,true,false);assert(a.rpm>=.15f&&a.rpm<=1&&a.family>=0&&a.family<4&&a.gear>=previous&&a.gear<=5);previous=a.gear;}
  auto nearSound=mix(k,30,100,1,25,.8f,false,false),farSound=mix(k,30,100,1,200,.8f,false,false);
  assert(nearSound.gain>farSound.gain&&nearSound.pan==.8f);
  assert(mix(k,30,100,1,0,1,true,true).gain<mix(k,30,100,1,0,1,true,false).gain);
 }
 assert(detail(179,false)==Detail::Near&&detail(180,false)==Detail::Mid&&detail(420,false)==Detail::Far&&detail(900,true)==Detail::Near);
 assert(family(Kind::Moto)==3&&family(Kind::Cargo)==2&&family(Kind::Sports)==1&&family(Kind::Taxi)==0);
 std::cout<<"15 classes: near boxes="<<boxesNear<<" mid="<<boxesMid<<" far="<<boxesFar<<"; engine gears, panning, attenuation validated\n";
}
