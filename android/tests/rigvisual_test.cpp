#include "../app/src/main/cpp/rigvisual.hpp"
#include <cassert>
#include <iostream>
int main(){using namespace rigvisual; long n=0; int switches=0;float min=1,max=0;
 for(int direction:{-1,1}){Direction d;int previous=d.choose(0);for(int i=1;i<=3600;i++){int a=d.choose(direction*i*pi/1800);assert(a>=0&&a<=3);n++;if(a!=previous){switches++;assert(a==(previous+direction+4)%4);n++;}previous=a;}assert(previous==0);n++;}
 assert(switches==8);n++;
 for(int k=0;k<4;k++){Direction d;float center=k*pi/2;assert(d.choose(center)==k);n++;for(int i=0;i<100;i++){float a=center+(45+(i%2?1:-1))*pi/180;assert(d.choose(a)==k);n++;}assert(d.choose(center+51*pi/180)==(k+1)%4);n++;assert(d.choose(center+45*pi/180)==(k+1)%4);n++;assert(d.choose(center+39*pi/180)==k);n++;}
 for(float speed:{0.f,91.f,175.f,245.f})for(int p=0;p<32;p++)for(bool aim:{false,true}){auto pose=skeleton::make(p*5.f,speed,aim);for(int h=0;h<32;h++)for(int a:{4,5,7,8,10,11,13,14})for(int sun=0;sun<8;sun++){auto axis=pose.j[a+1]-pose.j[a];float heading=h*pi/16,angle=sun*pi/4;float day=shade(axis,heading,1,angle),night=shade(axis,heading,0,angle),half=shade(axis,heading,.5f,angle);assert(std::isfinite(day)&&day>=.72f&&day<=1);assert(night==1);assert(half>=day-1e-6f&&half<=night);n+=3;min=std::min(min,day);max=std::max(max,day);}}
 std::cout<<"assertions="<<n<<" switches="<<switches<<" min="<<min<<" max="<<max<<"\n";
}
