#pragma once
#include "adrian_mesh.hpp"
#include "skeleton.hpp"
#include <array>
#include <limits>
namespace adrianragdoll {
using skeleton::V;
struct Influence {unsigned bone=0;float weight=0,t=0;V offset;};
using Binding=std::array<Influence,3>;
inline V toMesh(V p){return {100*p.y,100*p.x,100*p.z};}
// Shortest-arc rotation, with a stable antiparallel branch.
inline V rotate(V v,V from,V to){
 from=skeleton::unit(from);to=skeleton::unit(to);
 float c=std::clamp(skeleton::dot(from,to),-1.f,1.f);
 V axis=skeleton::cross(from,to);
 if(c<-.9999f){
  V u=skeleton::unit(skeleton::cross(from,std::abs(from.z)>.8f?V{1,0,0}:V{0,0,1}));
  return u*(2*skeleton::dot(u,v))-v;
 }
 return v+skeleton::cross(axis,v)+skeleton::cross(axis,skeleton::cross(axis,v))*(1.f/(1.f+c));
}
class Skin {
 skeleton::Pose rest_=skeleton::make(0,0,false);
 std::vector<Binding> bind_;
 std::vector<adrianmesh::Vertex> out_;
 struct Segment {V a,b;};
 static auto segments(const skeleton::Pose&p){
  std::array<Segment,15> s{};unsigned i=0;
  for(auto b:skeleton::bones)s[i++]={toMesh(p.j[b.a]),toMesh(p.j[b.b])};
  return s;
 }
public:
 void bind(const adrianmesh::Vertex* vertices,unsigned count){
  bind_.clear();out_.clear();if(!vertices||!count)return;
  bind_.resize(count);out_.assign(vertices,vertices+count);
  auto s=segments(rest_);
  for(unsigned i=0;i<count;++i){
   V p{vertices[i].x,vertices[i].y,vertices[i].z};
   std::array<float,3> best{1e30f,1e30f,1e30f};
   auto& weights=bind_[i];
   for(unsigned k=0;k<s.size();++k){
    V axis=s[k].b-s[k].a;
    float t=std::clamp(skeleton::dot(p-s[k].a,axis)/std::max(.001f,skeleton::dot(axis,axis)),0.f,1.f);
    V offset=p-(s[k].a+axis*t);
    float d=skeleton::dot(offset,offset);
    for(unsigned j=0;j<3;++j)if(d<best[j]){
     for(unsigned q=2;q>j;--q){best[q]=best[q-1];weights[q]=weights[q-1];}
     best[j]=d;weights[j]={k,0,t,offset};break;
    }
   }
   float sum=0;
   for(unsigned j=0;j<3;++j){float w=1.f/((best[j]+4)*(best[j]+4));weights[j].weight=w;sum+=w;}
   for(auto& w:weights)w.weight/=sum;
  }
 }
 unsigned count()const{return unsigned(bind_.size());}
 const adrianmesh::Vertex* sample(const skeleton::Pose& target,bool ground=true){
  if(bind_.empty())return nullptr;
  auto from=segments(rest_),to=segments(target);
  for(unsigned i=0;i<bind_.size();++i){
   V p{};
   for(auto w:bind_[i]){
    auto a=from[w.bone],b=to[w.bone];
    V q=b.a+(b.b-b.a)*w.t+rotate(w.offset,a.b-a.a,b.b-b.a);
    p=p+q*w.weight;
   }
   out_[i].x=p.x;out_[i].y=p.y;out_[i].z=ground?std::max(0.f,p.z):p.z;
  }
  return out_.data();
 }
};
}
