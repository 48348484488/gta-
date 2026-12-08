#pragma once
#include <algorithm>
#include <array>
#include <cmath>
namespace worldlight {
struct Environment {std::array<float,3> sun,sky,tint;float daylight;};
inline Environment at(float hour,float darkness){
 constexpr float pi=3.141592653589793f;
 hour=std::fmod(std::fmod(hour,24.f)+24.f,24.f);
 darkness=std::clamp(darkness,0.f,1.f);
 float phase=(hour-6.f)*pi/12.f;
 float elevation=std::max(0.f,std::sin(phase));
 float z=std::max(.12f,elevation),x=-std::cos(phase),y=-.32f;
 float norm=std::sqrt(x*x+y*y+z*z);
 float twilight=(1.f-elevation)*(1.f-darkness);
 std::array<float,3> sky{.36f,.58f,.78f},night{.045f,.075f,.15f};
 for(int i=0;i<3;++i)sky[i]+=(night[i]-sky[i])*darkness;
 sky[0]+=.19f*twilight;sky[1]-=.06f*twilight;sky[2]-=.10f*twilight;
 return {{x/norm,y/norm,z/norm},sky,{1.f,.92f-.28f*twilight,.79f-.43f*twilight},1.f-darkness};
}
}
