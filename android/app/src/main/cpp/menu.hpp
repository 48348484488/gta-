#pragma once
namespace port {
enum class Phase {Playing=0,Paused=2,Defeat=3,Title=5};
struct Menu {
 bool title=true,paused=false;
 Phase phase(int hp)const{if(title)return Phase::Title;if(hp<=0)return Phase::Defeat;return paused?Phase::Paused:Phase::Playing;}
 void start(){title=false;paused=false;}
 void returnTitle(){title=true;paused=false;}
 void toggle(int hp){auto p=phase(hp);if(p==Phase::Playing||p==Phase::Paused)paused=!paused;}
};
}
