#include <jni.h>
#include <GLES/gl.h>
#include <chrono>
#include <cstdio>
#include <vector>
#include <string>
#include <algorithm>
#include <unordered_map>
#include <array>
#include "gameplay.hpp"
namespace {
port::Game game;port::Input input;int W=1,H=1;bool paused=false,started=false;float zoom=1.48f;std::vector<GLuint> tex;auto last=std::chrono::steady_clock::now();
void color(float r,float g,float b,float a=1){glColor4f(r,g,b,a);}
void quad(float x,float y,float w,float h,int t=-1,bool flip=false){
 GLfloat v[]={x,y,x+w,y,x+w,y+h,x,y+h};glVertexPointer(2,GL_FLOAT,0,v);
 if(t>=0&&t<int(tex.size())&&tex[t]){auto m=original::textures[t];float u=float(m.w)/m.tw,k=float(m.h)/m.th;GLfloat uv[]={flip?u:0,0,flip?0:u,0,flip?0:u,k,flip?u:0,k};
 glEnable(GL_TEXTURE_2D);glBindTexture(GL_TEXTURE_2D,tex[t]);glEnableClientState(GL_TEXTURE_COORD_ARRAY);glTexCoordPointer(2,GL_FLOAT,0,uv);glDrawArrays(GL_TRIANGLE_FAN,0,4);glDisableClientState(GL_TEXTURE_COORD_ARRAY);glDisable(GL_TEXTURE_2D);}
 else if(t==-1)glDrawArrays(GL_TRIANGLE_FAN,0,4);
}
using AnimTable=std::array<std::vector<int>,12>;
const auto& animCache(){static const auto cache=[](){std::unordered_map<std::string,AnimTable> m;for(auto f:original::animations)m[f.key][f.d*4+f.s].push_back(f.tex);return m;}();return cache;}
int anim(const char* key,float angle,int state,float phase){
 float x=std::cos(angle),y=std::sin(angle);int dir=std::abs(y)>std::abs(x)*1.15f?(y<0?1:0):2;
 const auto& cache=animCache();auto it=cache.find(key);static const std::vector<int> empty;const auto& list=it==cache.end()?empty:it->second[dir*4+state];
 if(list.empty()&&state!=0)return anim(key,angle,0,phase);if(list.empty()&&!port::eq(key,"player"))return anim("player",angle,state,phase);
 return list.empty()?-2:list[int(std::abs(phase))%list.size()];
}
void actor(const char* key,float x,float y,float angle,int state,float phase,bool dead=false){
 color(1,1,1);quad(x-12,y+11,24,10,original::shadow);glPushMatrix();glTranslatef(x,y,0);
 if(dead)glRotatef(90,0,0,1);
 quad(-25,-34,50,50,anim(key,angle,state,phase),std::cos(angle)<0&&std::abs(std::cos(angle))>=std::abs(std::sin(angle))/1.15f);
 glPopMatrix();
}
struct Draw {float y;int kind,i;};
bool visible(float x,float y,float cx,float cy,float vw,float vh){return x>=cx-110&&y>=cy-110&&x<=cx+vw+110&&y<=cy+vh+110;}
}
extern "C" JNIEXPORT void JNICALL Java_com_urbanpixel_gtanative_MainActivity_nativeInit(JNIEnv*,jclass,jint,jint,jint){last=std::chrono::steady_clock::now();if(!started){game.startStory();started=true;}glDisable(GL_DEPTH_TEST);glEnableClientState(GL_VERTEX_ARRAY);glEnable(GL_BLEND);glBlendFunc(GL_ONE,GL_ONE_MINUS_SRC_ALPHA);glClearColor(.09f,.12f,.17f,1);}
extern "C" JNIEXPORT void JNICALL Java_com_urbanpixel_gtanative_MainActivity_nativeRig(JNIEnv*e,jclass,jintArray a){std::vector<jint> v(e->GetArrayLength(a));e->GetIntArrayRegion(a,0,v.size(),v.data());tex.assign(v.begin(),v.end());}
extern "C" JNIEXPORT void JNICALL Java_com_urbanpixel_gtanative_MainActivity_nativeSize(JNIEnv*,jclass,jint w,jint h){W=std::max(1,int(w));H=std::max(1,int(h));glViewport(0,0,W,H);}
extern "C" JNIEXPORT void JNICALL Java_com_urbanpixel_gtanative_MainActivity_nativeInput(JNIEnv*,jclass,jfloat x,jfloat y,jboolean r,jboolean,jboolean f){input={x,y,bool(r),bool(f)};}
extern "C" JNIEXPORT void JNICALL Java_com_urbanpixel_gtanative_MainActivity_nativeAim(JNIEnv*,jclass,jfloat x,jfloat y){game.angle=std::atan2(y,x);}
extern "C" JNIEXPORT void JNICALL Java_com_urbanpixel_gtanative_MainActivity_nativeToggle(JNIEnv*,jclass,jint a){
 if(a==8){game.advanceStory();return;}if(a==9){game.skipStory();return;}if(a==10){game.muted=!game.muted;return;}if(game.cut>=0&&a!=5)return;
 if(a==0){if(!started){game.reset();started=true;paused=false;}else paused=!paused;}else if(a==1)game.carToggle();else if(a==2){if(game.stats.startReload())game.sound(11);}else if(a==3)game.select((game.stats.weapon+1)%(game.stats.hasSmg?3:2));else if(a==4)game.clock+=720;else if(a==5){game.startStory();started=true;paused=false;}else if(a==6)zoom=zoom>1.6f?1.48f:2.0f;else if(a==7)game.interact();
}
extern "C" JNIEXPORT jstring JNICALL Java_com_urbanpixel_gtanative_MainActivity_nativeHud(JNIEnv* e,jclass){
 if(game.cut>=0){auto s=original::opening[game.cut];std::string v=std::string(s.speaker)+": "+s.text;return e->NewStringUTF(v.c_str());}
 char buf[300];auto&s=game.stats;const char* goals[]={"Encontre Vinnie no Clube Vice","Derrote 3 rivais","Vá ao cofre do Banco Central","Use o Pay'n'Spray","Derrote Don Viktor no Cassino"};
 std::string msg=(!started?"VICE PIXEL • TOQUE EM JOGAR":paused?"PAUSADO":s.health<=0?"FIM DE JOGO":game.mission.completed?"VITÓRIA":goals[std::clamp(game.mission.chapter-1,0,4)]);
 snprintf(buf,sizeof(buf),"$%d  |  VIDA %d  |  COLETE %d  |  PROCURADO %d  |  %s %d/%d%s\nCAP. %d  •  %s",s.money,s.health,s.armor,s.wanted,s.weapon==0?"PUNHOS":s.weapon==1?"PISTOLA":"SMG",s.weapon?s.mag():0,s.reserve,s.reload>0?" RECARGA":"",game.mission.chapter,msg.c_str());std::string out=buf;out+=game.upper?" | 2o ANDAR":"";if(s.wanted)out+=game.seen?" | POLICIA AVISTOU":" | EM BUSCA";if(game.speechTime>0&&game.speech>=0){auto s=original::missionSpeech[game.speech];out+="\n";out+=s.speaker;out+=": ";out+=s.text;}return e->NewStringUTF(out.c_str());
}
extern "C" JNIEXPORT jintArray JNICALL Java_com_urbanpixel_gtanative_MainActivity_nativeSounds(JNIEnv*e,jclass){jintArray a=e->NewIntArray(game.sounds.size());if(!game.sounds.empty())e->SetIntArrayRegion(a,0,game.sounds.size(),game.sounds.data());game.sounds.clear();return a;}
extern "C" JNIEXPORT jboolean JNICALL Java_com_urbanpixel_gtanative_MainActivity_nativeStory(JNIEnv*,jclass){return game.cut>=0;}
extern "C" JNIEXPORT void JNICALL Java_com_urbanpixel_gtanative_MainActivity_nativeFrame(JNIEnv*,jclass){
 auto now=std::chrono::steady_clock::now();float dt=std::chrono::duration<float>(now-last).count();last=now;if(started&&!paused)game.step(input,dt);
 glClear(GL_COLOR_BUFFER_BIT);float scale=zoom*std::max(1.f,H/540.f),vw=W/scale,vh=H/scale;float focusX=game.cut>=0?original::opening[game.cut].x:game.x,focusY=game.cut>=0?original::opening[game.cut].y:game.y;float cx=std::clamp(focusX-vw/2,0.f,std::max(0.f,city::width-vw)),cy=std::clamp(focusY-vh/2,0.f,std::max(0.f,city::height-vh));
 glMatrixMode(GL_PROJECTION);glLoadIdentity();glOrthof(cx,cx+vw,cy+vh,cy,-1,1);glMatrixMode(GL_MODELVIEW);glLoadIdentity();
 color(1,1,1);for(auto t:original::tiles)if(t.x+t.w>=cx&&t.x<=cx+vw&&t.y+t.h>=cy&&t.y<=cy+vh)quad(t.x,t.y,t.w,t.h,t.tex);
 int inside=game.inside(game.x,game.y);std::vector<Draw> q;int j=0;
 for(auto b:original::buildings){if(j==inside&&b.inside>=0){int tx=game.upper&&b.upper>=0?b.upper:b.inside;auto m=original::textures[tx];quad(b.x,b.y,m.w,m.h,tx);}else if(b.x+b.w>=cx-90&&b.x<=cx+vw+90&&b.y+b.h>=cy-90&&b.y<=cy+vh+90)q.push_back({b.sort,0,j});j++;}
 j=0;for(auto p:game.props){if(!game.upper&&!p.broken&&visible(p.p.x,p.p.y,cx,cy,vw,vh))q.push_back({p.p.y+4,1,j});j++;}
 for(int i=0;i<int(game.cars.size());i++){auto v=game.cars[i].v;if(!game.upper&&visible(v.x,v.y,cx,cy,vw,vh))q.push_back({v.y+16,2,i});}
 for(int i=0;i<int(game.peds.size());i++){auto&p=game.peds[i];if(!game.upper&&game.inside(p.x,p.y)==inside&&visible(p.x,p.y,cx,cy,vw,vh))q.push_back({p.y+16,3,i});}
 for(int i=0;i<int(game.items.size());i++){auto&p=game.items[i];if(!game.upper&&!p.taken&&game.inside(p.p.x,p.p.y)==inside&&visible(p.p.x,p.p.y,cx,cy,vw,vh))q.push_back({p.p.y+8,4,i});}
 if(game.inCar<0)q.push_back({game.y+16,5,0});std::stable_sort(q.begin(),q.end(),[](auto a,auto b){return a.y<b.y||(a.y==b.y&&a.kind<b.kind);});
 for(auto d:q){color(1,1,1);switch(d.kind){
 case 0:{auto b=original::buildings[d.i];int tx=!game.open(d.i)&&b.closed>=0?b.closed:b.roof;if(tx>=0){auto m=original::textures[tx];quad(b.x,b.y,m.w,m.h,tx);}break;}
 case 1:{auto p=game.props[d.i].p;bool tree=port::eq(p.kind,"palm"),lamp=port::eq(p.kind,"lamp");float w=tree?40:lamp?28:22,h=tree?52:lamp?36:22;quad(p.x-w/2,p.y-h+8,w,h,p.tex);break;}
 case 2:{auto c=game.cars[d.i];auto v=c.v;glPushMatrix();glTranslatef(v.x,v.y,0);glRotatef((v.angle+port::pi/2)*180/port::pi,0,0,1);quad(-26,-40,52,80,c.dead&&v.wreck>=0?v.wreck:v.tex);glPopMatrix();break;}
 case 3:{auto&p=game.peds[d.i];actor(p.p.anim,p.x,p.y,p.angle,p.windup>0?3:p.moving?(p.state==2?2:1):0,p.phase/12,p.hp<=0);break;}
 case 4:{auto&p=game.items[d.i].p;quad(p.x-16,p.y-16+std::sin(game.clock*4)*3,32,32,p.tex);break;}
 case 5:actor("player",game.x,game.y,game.angle,game.moving?(game.running?2:1):game.cooldown>.04f?3:0,game.walk/(game.running?10:14));break;
 }}
 color(1,.86f,.36f,1);for(auto b:game.bullets)if(b.floor==game.upper)quad(b.x-2,b.y-2,4,4);
 color(.8f,.65f,.1f,1);quad(game.mission.x-3,game.mission.y-3,6,6);
 float n=port::night(game.clock);if(n>0){color(.015f*n,.025f*n,.08f*n,n*.63f);quad(cx,cy,vw,vh);}
}
