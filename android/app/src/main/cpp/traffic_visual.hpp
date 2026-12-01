#pragma once
// Geometry shared by renderer and native tests. Signal phases come from gameplay.
namespace port {
struct SignalPole {int node;float x,y;bool ns;};
struct StopBar {int node;float x,y,w,h;bool ns;};
struct TrafficGeometry {
 std::vector<SignalPole> poles;
 std::vector<StopBar> bars;
 TrafficGeometry(){
  constexpr int count=sizeof(original::nodes)/sizeof(original::nodes[0]);
  const float h=original::roadHalf;
  for(int i=0;i<count;i++){auto n=original::nodes[i];int degree=0;bool N=false,S=false,W=false,E=false;
   for(int ni:n.neighbors)if(ni>=0&&ni<count){degree++;auto q=original::nodes[ni];N|=q.y<n.y;S|=q.y>n.y;W|=q.x<n.x;E|=q.x>n.x;}
   if(degree<3)continue;
   if(W)bars.push_back({i,n.x-h-6,n.y+4,4,h-8,false});
   if(E)bars.push_back({i,n.x+h+2,n.y-h+4,4,h-8,false});
   if(N)bars.push_back({i,n.x-h+4,n.y-h-6,h-8,4,true});
   if(S)bars.push_back({i,n.x+4,n.y+h+2,h-8,4,true});
   if(N||W)poles.push_back({i,n.x-h-10,n.y-h-10,true});
   if(S||E)poles.push_back({i,n.x+h+10,n.y+h+10,true});
   if(N||E)poles.push_back({i,n.x+h+10,n.y-h-10,false});
   if(S||W)poles.push_back({i,n.x-h-10,n.y+h+10,false});
  }
 }
};
inline float reloadProgress(float time,float duration){return std::clamp(1-time/std::max(.1f,duration),0.f,1.f);}
}
