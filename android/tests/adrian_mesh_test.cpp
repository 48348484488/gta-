#include "../app/src/main/cpp/adrian_mesh.hpp"
#include <cassert>
#include <fstream>
#include <iostream>
#include <iterator>
#include <limits>
int main(int argc,char**argv){
 using namespace adrianmesh;
 constexpr unsigned count=1002,frames=frameCount;
 std::vector<unsigned char> bytes(16+frames*count*sizeof(Vertex));
 std::memcpy(bytes.data(),"ADRNM003",8);
 auto u32=[&](unsigned offset,unsigned value){for(unsigned i=0;i<4;++i)bytes[offset+i]=(value>>(8*i))&255;};
 u32(8,frames);u32(12,count);
 for(unsigned f=0;f<frames;++f)for(unsigned i=0;i<count;++i){
  Vertex v{float(f),0,100,.25f,.75f,.8f};
  std::memcpy(bytes.data()+16+(std::size_t(f)*count+i)*sizeof(Vertex),&v,sizeof(v));
 }
 Cache cache;
 assert(cache.load(bytes.data(),bytes.size())&&cache.count()==count);
 assert(cache.sample(0,0)[0].x==0);
 assert(cache.sample(0,1)[0].x==1);
 constexpr float step=6.283185307179586f/16;
 assert(std::abs(cache.sample(step*.5f,1)[0].x-1.5f)<.001f);
 assert(std::abs(cache.sample(step*.5f,.5f)[0].x-.75f)<.001f);
 assert(std::abs(cache.sample(step*15.5f,1)[0].x-8.5f)<.001f);
 Actions action;
 action.crouch=.5f;assert(std::abs(cache.sample(0,0,action)[0].x-8.5f)<.001f);
 action={};action.tuck=1;assert(cache.sample(0,0,action)[0].x==18);
 action={};action.aim=1;assert(cache.sample(0,0,action)[0].x==19);
 action.longgun=true;assert(cache.sample(0,0,action)[0].x==20);
 action.recoil=1;assert(cache.sample(0,0,action)[0].x==22);
 action.reload=1;assert(cache.sample(0,0,action)[0].x==23);
 action={};action.drive=1;assert(cache.sample(0,0,action)[0].x==24);
 action.steer=-1;assert(cache.sample(0,0,action)[0].x==25);
 action.steer=1;assert(cache.sample(0,0,action)[0].x==26);
 action.steer=.5f;assert(std::abs(cache.sample(0,0,action)[0].x-25)<.001f);
 action.drive=.5f;assert(std::abs(cache.sample(0,0,action)[0].x-12.5f)<.001f);

 assert(!cache.sample(std::numeric_limits<float>::quiet_NaN(),1));
 assert(!cache.load(bytes.data(),bytes.size()-1));
 assert(cache.count()==0);
 bytes[0]=0;
 assert(!cache.load(bytes.data(),bytes.size()));
 if(argc>1){
  std::ifstream input(argv[1],std::ios::binary);
  std::vector<char> original((std::istreambuf_iterator<char>(input)),std::istreambuf_iterator<char>());
  assert(cache.load(original.data(),original.size())&&cache.count()==7932);
  for(int i=0;i<64;++i){auto v=cache.sample(i*step/4,1);assert(v);for(unsigned j=0;j<cache.count();++j)assert(v[j].z>=0&&v[j].z<=180);}
  for(int a=0;a<7;++a){Actions pose;pose.crouch=a==0;pose.tuck=a==1;pose.aim=a>=2;pose.longgun=a==3||a==5;pose.recoil=a==4||a==5;pose.reload=a==6;auto v=cache.sample(0,0,pose);assert(v);for(unsigned j=0;j<cache.count();++j)assert(std::isfinite(v[j].x)&&std::isfinite(v[j].y)&&v[j].z>=0&&v[j].z<=180);}
  for(float steer:{-1.f,-.5f,0.f,.5f,1.f}){Actions pose;pose.drive=1;pose.steer=steer;auto v=cache.sample(0,0,pose);assert(v);for(unsigned j=0;j<cache.count();++j)assert(std::isfinite(v[j].x)&&std::isfinite(v[j].y)&&v[j].z>=0&&v[j].z<=180);}
  std::cout<<"Original Adrian cache: "<<cache.count()/3<<" triangles per pose\n";
 }
 std::cout<<"Adrian mesh binary loader and cyclic interpolation validated\n";
}
