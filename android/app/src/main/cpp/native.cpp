#include <jni.h>
#include <GLES/gl.h>
#include <chrono>
#include <vector>
#include <string>
#include "generated/rig_meta.hpp"
#include "core.hpp"
using gta::Vec3;
namespace {
gta::Game game; gta::Input input; int width=1,height=1; bool bones=false; GLuint road=0,roof=0,player=0;
auto last=std::chrono::steady_clock::now();
void color(float r,float g,float b,float a=1){glColor4f(r,g,b,a);}
void mesh(const GLfloat* v,int count,GLenum mode=GL_TRIANGLE_FAN){
 glVertexPointer(3,GL_FLOAT,0,v);glDrawArrays(mode,0,count);
}
void quad(float x,float y,float w,float h,float z,GLuint tex=0,float repeat=1){
 const GLfloat v[]={x,z,y,x+w,z,y,x+w,z,y+h,x,z,y+h};
 const GLfloat uv[]={0,0,repeat,0,repeat,repeat,0,repeat};
 if(tex){glEnable(GL_TEXTURE_2D);glBindTexture(GL_TEXTURE_2D,tex);glEnableClientState(GL_TEXTURE_COORD_ARRAY);glTexCoordPointer(2,GL_FLOAT,0,uv);}
 mesh(v,4);
 if(tex){glDisableClientState(GL_TEXTURE_COORD_ARRAY);glDisable(GL_TEXTURE_2D);}
}
void box(const city::Rect& b,float h){
 float x=b.x,y=b.y,X=x+b.w,Y=y+b.h;
 const GLfloat s[]={x,0,y,X,0,y,X,h,y,x,h,y,
 X,0,y,X,0,Y,X,h,Y,X,h,y,
 X,0,Y,x,0,Y,x,h,Y,X,h,Y,
 x,0,Y,x,0,y,x,h,y,x,h,Y};
 for(int i=0;i<4;i++){float shade=(i%2)?.55f:.72f;color(shade,shade*.89f,shade*.75f);mesh(s+i*12,4);}
 color(.86f,.86f,.86f);quad(x,y,b.w,b.h,h,roof,1);
}
#include "rig_render.hpp"
bool near(const city::Rect& b){return b.x<game.x+850&&b.x+b.w>game.x-850&&b.y<game.y+850&&b.y+b.h>game.y-850;}
void actor(){
 bool ready=rigReady();if(ready)drawRigCards();
 glPushMatrix();glTranslatef(game.x,game.z,game.y);
 glPushMatrix();glRotatef(-game.camera*180/gta::pi,0,1,0);
 if(!ready&&player&&!bones){
   float bob=std::abs(std::sin(game.phase))*std::min(std::hypot(game.vx,game.vy)/230.f,1.f)*2;
   const GLfloat v[]={-16,bob,0,16,bob,0,16,64+bob,0,-16,64+bob,0};
   const GLfloat uv[]={0,1,1,1,1,0,0,0};
   glEnable(GL_TEXTURE_2D);glBindTexture(GL_TEXTURE_2D,player);
   glEnableClientState(GL_TEXTURE_COORD_ARRAY);glTexCoordPointer(2,GL_FLOAT,0,uv);
   glEnable(GL_ALPHA_TEST);glAlphaFunc(GL_GREATER,.5f);color(1,1,1);
   mesh(v,4);glDisable(GL_ALPHA_TEST);glDisableClientState(GL_TEXTURE_COORD_ARRAY);glDisable(GL_TEXTURE_2D);
 }
 glPopMatrix();
 if(bones||(!ready&&!player)){
   Vec3 j[16];game.pose(j);glRotatef(game.facing*180/gta::pi,0,1,0);
   const int pairs[][2]={{0,1},{1,2},{2,3},{2,4},{4,5},{5,6},{2,7},{7,8},{8,9},{0,10},{10,11},{11,12},{0,13},{13,14},{14,15}};
   color(.97f,.76f,.30f);glLineWidth(4);
   for(auto& p:pairs){auto a=j[p[0]],b=j[p[1]];const GLfloat v[]={a.x,a.y,a.z,b.x,b.y,b.z};mesh(v,2,GL_LINES);}
   glPointSize(6);color(1,1,1);for(auto a:j){const GLfloat v[]={a.x,a.y,a.z};mesh(v,1,GL_POINTS);}
 }
 glPopMatrix();
}
}
extern "C" JNIEXPORT void JNICALL Java_com_urbanpixel_gtanative_MainActivity_nativeInit(JNIEnv*,jclass,jint a,jint b,jint c){
 road=a;roof=b;player=c;last=std::chrono::steady_clock::now();
 glEnable(GL_DEPTH_TEST);glEnableClientState(GL_VERTEX_ARRAY);glDisable(GL_CULL_FACE);
 glClearColor(.58f,.73f,.82f,1);
}
extern "C" JNIEXPORT void JNICALL Java_com_urbanpixel_gtanative_MainActivity_nativeRig(JNIEnv* env,jclass,jintArray arr){
 jsize n=env->GetArrayLength(arr);std::vector<jint> tmp(n);env->GetIntArrayRegion(arr,0,n,tmp.data());rigIds.assign(tmp.begin(),tmp.end());
}
extern "C" JNIEXPORT void JNICALL Java_com_urbanpixel_gtanative_MainActivity_nativeSize(JNIEnv*,jclass,jint w,jint h){
 width=std::max(1,(int)w);height=std::max(1,(int)h);glViewport(0,0,width,height);
}
extern "C" JNIEXPORT void JNICALL Java_com_urbanpixel_gtanative_MainActivity_nativeInput(JNIEnv*,jclass,jfloat x,jfloat y,jboolean r,jboolean j,jboolean f){input={x,y,bool(r),bool(j),bool(f)};}
extern "C" JNIEXPORT void JNICALL Java_com_urbanpixel_gtanative_MainActivity_nativeToggle(JNIEnv*,jclass,jint action){
 if(action==0)game.camera=std::fmod(game.camera+gta::pi/4,2*gta::pi);
 else if(action==1)bones=!bones;else if(action==2)game.ammo=12;else if(action==3){game.armed=!game.armed;game.shot=0;}
}
extern "C" JNIEXPORT void JNICALL Java_com_urbanpixel_gtanative_MainActivity_nativeFrame(JNIEnv*,jclass){
 auto now=std::chrono::steady_clock::now();game.step(input,std::chrono::duration<float>(now-last).count());last=now;
 glClear(GL_COLOR_BUFFER_BIT|GL_DEPTH_BUFFER_BIT);
 glMatrixMode(GL_PROJECTION);glLoadIdentity();float a=float(width)/height;glOrthof(-260*a,260*a,-260,260,-2000,2000);
 glMatrixMode(GL_MODELVIEW);glLoadIdentity();glRotatef(40,1,0,0);glRotatef(game.camera*180/gta::pi,0,1,0);glTranslatef(-game.x,0,-game.y);
 color(.38f,.43f,.37f);quad(0,0,city::width,city::height,-2);
 for(auto b:city::blocks)if(near(b)){color(.63f,.61f,.55f);quad(b.x,b.y,b.w,b.h,-1);}
 for(auto b:city::roads)if(near(b)){color(.63f,.63f,.63f);quad(b.x,b.y,b.w,b.h,0,road,4);
   color(.88f,.79f,.49f);if(b.w>b.h){for(float x=b.x+20;x<b.x+b.w-20;x+=48)quad(x,b.y+b.h*.5f-1,24,2,.15f);}
   else{for(float y=b.y+20;y<b.y+b.h-20;y+=48)quad(b.x+b.w*.5f-1,y,2,24,.15f);}
 }
 for(auto b:city::buildings)if(near(b))box(b,68);
 color(.18f,.19f,.20f);quad(game.x-13,game.y-7,26,14,.3f);
 actor();
}
