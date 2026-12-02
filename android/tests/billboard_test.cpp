#include "../app/src/main/cpp/billboard.hpp"
#include "../app/src/main/cpp/posture.hpp"
#include <cassert>
#include <iostream>
int main(){using namespace skeleton;long checks=0,planes=0,fallback=0;float maxError=0;
 for(float speed:{0.f,91.f,175.f,245.f})for(int phase=0;phase<32;phase++)for(bool armed:{false,true})for(int mode=0;mode<3;mode++){
 auto p=make(phase*5.f,speed,armed);posture::State st;if(mode==1){st.toggleCrouch();for(int k=0;k<12;k++)st.step(1.f/60);}if(mode==2){st.jump();for(int k=0;k<27;k++)st.step(1.f/60);}posture::apply(p,st,armed);
 for(int h=0;h<72;h++){float heading=h*6.283185307f/72;V view{std::cos(heading),std::sin(heading),.45f};for(auto b:bones){auto f=billboard::make(p.j[b.a],p.j[b.b],heading);if(!f.valid){fallback++;continue;}planes++;
 auto e0=len(billboard::point(f,0,0)-p.j[b.a]),e1=len(billboard::point(f,1,0)-p.j[b.b]);maxError=std::max({maxError,e0,e1});assert(e0<1e-5&&e1<1e-5);assert(std::abs(dot(f.along,f.across))<1e-5);assert(std::abs(dot(f.across,view))<1e-5);assert(std::abs(len(f.across)-1)<1e-5);for(float t:{-.2f,0.f,.5f,1.f,1.2f})for(float w:{-.1f,.1f}){auto q=billboard::point(f,t,w);assert(std::isfinite(q.x)&&std::isfinite(q.y)&&std::isfinite(q.z));checks++;}checks+=4;
 }}}
 assert(!billboard::make({0,0,0},{0,0,0},0).valid);assert(!billboard::make({0,0,0},{1,0,.45f},0).valid);checks+=2;
 std::cout<<"planes="<<planes<<" fallback="<<fallback<<" checks="<<checks<<" maxError="<<maxError<<"\n";
}
