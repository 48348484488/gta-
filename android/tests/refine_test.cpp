#include "../app/src/main/cpp/articulated.hpp"
#include "../app/src/main/cpp/posture.hpp"
#include <cassert>
#include <iostream>
int main(){long checks=0,frames=0;for(float speed:{0.f,91.f,175.f,245.f})for(int phase=0;phase<32;phase++)for(float aim:{0.f,.5f,1.f})for(int mode=0;mode<4;mode++){
 bool armed=aim>0;float reload=mode==3&&armed?.5f:-1.f;auto p=articulated::pose(phase*5.f,speed,armed,0,1.2f,0,reload,-1,aim);articulated::refinePose(p,aim,reload);posture::State st;if(mode==1){st.toggleCrouch();for(int i=0;i<12;i++)st.step(1.f/60);}if(mode==2){st.jump();for(int i=0;i<27;i++)st.step(1.f/60);}posture::apply(p,st,armed);
 for(int a:{4,7,10,13})for(int k=0;k<2;k++){float want=a>=10?.4f:k?.25f:.26f;assert(std::abs(skeleton::len(p.j[a+k+1]-p.j[a+k])-want)<.0001f);checks++;}
 for(int h=0;h<72;h++){auto cs=articulated::cards(p,h*2*rigvisual::pi/72,armed);assert(cs.size()==(armed?16u:15u));checks++;frames++;for(auto c:cs){assert(std::abs(articulated::cross2(c.corners[1]-c.corners[0],c.corners[3]-c.corners[0]))>.001f);checks++;for(auto q:c.corners){assert(std::isfinite(q.x)&&std::isfinite(q.y));checks++;}}}
}std::cout<<frames<<" frames, "<<checks<<" checks passed\n";}
