#include "../app/src/main/cpp/adrian_ragdoll.hpp"
#include <cassert>
#include <iostream>
int main(){
 using namespace adrianragdoll;
 auto rest=skeleton::make(0,0,false);
 const adrianmesh::Vertex vertices[]={{0,0,170,.2f,.3f,.8f},{0,20,100,.3f,.4f,.8f},{0,-20,100,.4f,.5f,.9f},{0,10,8,.5f,.6f,.9f}};
 Skin skin;skin.bind(vertices,4);assert(skin.count()==4);
 auto p=skin.sample(rest,false);
 for(int i=0;i<4;i++){assert(std::abs(p[i].x-vertices[i].x)<.001f);assert(std::abs(p[i].y-vertices[i].y)<.001f);assert(std::abs(p[i].z-vertices[i].z)<.001f);assert(p[i].u==vertices[i].u&&p[i].v==vertices[i].v);}
 auto translated=rest;for(auto&j:translated.j)j=j+V{.1f,.2f,.3f};
 p=skin.sample(translated,false);
 for(int i=0;i<4;i++){assert(std::abs(p[i].x-vertices[i].x-20)<.001f);assert(std::abs(p[i].y-vertices[i].y-10)<.001f);assert(std::abs(p[i].z-vertices[i].z-30)<.001f);}
 auto reverse=rotate({1,0,0},{1,0,0},{-1,0,0});assert(std::abs(reverse.x+1)<.001f);
 skeleton::Ragdoll r;r.begin(rest,{.25f,-.5f,.1f});
 for(int t=0;t<300;t++){r.step(1.f/60);p=skin.sample(r.pose());for(int i=0;i<4;i++)assert(std::isfinite(p[i].x)&&std::isfinite(p[i].y)&&std::isfinite(p[i].z)&&p[i].z>=0);}
 assert(p[0].z<vertices[0].z);
 std::cout<<"Adrian ragdoll binding, rigid translation and 300 physics steps validated\n";
}
