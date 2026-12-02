#pragma once
#include <array>
#include <queue>
#include <limits>
namespace port {
class Navigator {
 static constexpr int C=original::navCols,R=original::navRows,N=C*R;
 std::array<float,N> cost{};
 std::array<int,N> parent{};
 std::array<unsigned,N> seen{},closed{};
 unsigned stamp=0;
 static int nearest(float x,float y){
  int c=std::clamp(int(std::floor(x/original::navCell)),0,C-1),r=std::clamp(int(std::floor(y/original::navCell)),0,R-1);
  if(original::navGrid[r*C+c])return r*C+c;
  for(int rad=1;rad<=4;rad++)for(int dy=-rad;dy<=rad;dy++)for(int dx=-rad;dx<=rad;dx++){int a=c+dx,b=r+dy;if(a>=0&&a<C&&b>=0&&b<R&&original::navGrid[b*C+a])return b*C+a;}return r*C+c;
 }
 static Position center(int i){return {(i%C+.5f)*original::navCell,(i/C+.5f)*original::navCell,false};}
public:
 int expanded=0;
 template<class Sight> Position next(float x,float y,float gx,float gy,Sight sight){
  expanded=0;int start=nearest(x,y),goal=nearest(gx,gy);if(start==goal)return {gx,gy,false};
  if(++stamp==0){seen.fill(0);closed.fill(0);stamp=1;}
  auto heuristic=[&](int i){return float(std::abs(i%C-goal%C)+std::abs(i/C-goal/C));};
  using Entry=std::pair<float,int>;std::priority_queue<Entry,std::vector<Entry>,std::greater<Entry>> open;
  seen[start]=stamp;cost[start]=0;parent[start]=-1;open.push({heuristic(start),start});
  int best=start;float bestH=heuristic(start);
  constexpr int dx[]={1,-1,0,0,1,-1,1,-1},dy[]={0,0,1,-1,1,1,-1,-1};
  while(!open.empty()&&expanded<320){int i=open.top().second;open.pop();if(closed[i]==stamp)continue;closed[i]=stamp;expanded++;
   float h=heuristic(i);if(h<bestH){best=i;bestH=h;}if(i==goal){best=i;break;}
   int c=i%C,r=i/C;for(int k=0;k<8;k++){int a=c+dx[k],b=r+dy[k];if(a<0||a>=C||b<0||b>=R)continue;int ni=b*C+a;int w=original::navGrid[ni];if(!w||closed[ni]==stamp)continue;
    if(k>=4&&(!original::navGrid[r*C+a]||!original::navGrid[b*C+c]))continue;
    float v=cost[i]+w*(k<4?1.f:1.42f);if(seen[ni]!=stamp||v<cost[ni]){seen[ni]=stamp;cost[ni]=v;parent[ni]=i;open.push({v+heuristic(ni),ni});}
   }
  }
  if(best==start)return {x,y,false};std::vector<int> path;for(int i=best;i!=start&&i>=0&&path.size()<N;i=parent[i])path.push_back(i);
  if(path.empty())return {x,y,false};int chosen=path.back();for(int k=std::min(2,int(path.size())-1);k>=1;k--){int i=path[path.size()-1-k];auto p=center(i);if(sight(x,y,p.x,p.y)){chosen=i;break;}}auto p=center(chosen);return resolve(p.x,p.y,15);
 }
};
}
