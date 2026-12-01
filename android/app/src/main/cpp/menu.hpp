#pragma once
namespace port {
enum class Phase {Playing=0,Story=1,Paused=2,Defeat=3,Victory=4,Title=5};
struct Menu {
 bool title=true,paused=false;
 Phase phase(int cut,int hp,bool won)const{
  if(title)return Phase::Title;
  if(cut>=0)return Phase::Story;
  if(hp<=0)return Phase::Defeat;
  if(won)return Phase::Victory;
  return paused?Phase::Paused:Phase::Playing;
 }
 void start(){title=false;paused=false;}
 void returnTitle(){title=true;paused=false;}
 void toggle(int cut,int hp,bool won){auto p=phase(cut,hp,won);if(p==Phase::Playing||p==Phase::Paused)paused=!paused;}
};
}
