#pragma once
// Quarter-resolution darkness mask with destination-out equivalent CPU lights.
namespace lighting {
struct Tint {float r,g,b,a;};
inline Tint tint(float clock){
 float t=std::fmod(std::fmod(clock,1440.f)+1440,1440.f);
 if(t<432||t>=1296)return {0,0,0,0};
 if(t<624){float p=(t-432)/192;return p<.5f?Tint{76/255.f,24/255.f,36/255.f,.34f*p+.432f*std::max(0.f,p-.45f)}:Tint{9/255.f,15/255.f,43/255.f,.34f*p+.432f*std::max(0.f,p-.45f)};}
 if(t<1104){float deep=std::min({1.f,(t-624)/72,(1104-t)/72});return {2/255.f,6/255.f,20/255.f,.68f+deep*.16f};}
 float p=(t-1104)/192;return p>.5f?Tint{66/255.f,30/255.f,48/255.f,.52f*(1-p)}:Tint{11/255.f,18/255.f,48/255.f,.52f*(1-p)};
}
constexpr int S=128;
std::array<float,S*S> mask;
std::array<unsigned char,S*S*4> rgba;
GLuint texture=0;
void clear(){texture=0;}
void draw(const port::Game& game,float cx,float cy,float vw,float vh,int inside){
 auto t=tint(game.clock);if(t.a<=.01f)return;mask.fill(t.a);
 float strength=port::night(game.clock),sx=S/vw,sy=S/vh;
 auto circle=[&](float x,float y,float r,float a){
  int l=std::max(0,int(std::floor((x-r-cx)*sx))),rr=std::min(S-1,int(std::ceil((x+r-cx)*sx))),top=std::max(0,int(std::floor((y-r-cy)*sy))),bot=std::min(S-1,int(std::ceil((y+r-cy)*sy)));
  for(int j=top;j<=bot;j++)for(int i=l;i<=rr;i++){float dx=(cx+(i+.5f)/sx-x)/r,dy=(cy+(j+.5f)/sy-y)/r,k=std::max(0.f,1-dx*dx-dy*dy);mask[j*S+i]*=1-std::clamp(a*k*k,0.f,1.f);}
 };
 if(strength>=.25f){
  if(inside>=0){auto b=original::buildings[inside];int l=std::max(0,int((b.x-cx)*sx)),r=std::min(S-1,int((b.x+b.w-cx)*sx)),u=std::max(0,int((b.y-cy)*sy)),d=std::min(S-1,int((b.y+b.h-cy)*sy));for(int j=u;j<=d;j++)for(int i=l;i<=r;i++)mask[j*S+i]*=.12f;}
  for(auto p:game.props)if(!p.broken&&port::eq(p.p.kind,"lamp"))circle(p.p.x,p.p.y-6,122,.94f*strength);
  for(auto d:original::doors)if(d.building>=0&&game.open(d.building))circle(d.x+d.w*.5f,d.y+d.h*.5f,62,.72f*strength);
  for(auto c:game.cars){auto v=c.v;if(c.dead||v.driver==0||v.x<cx-200||v.x>cx+vw+200||v.y<cy-200||v.y>cy+vh+200)continue;float fx=std::cos(v.angle),fy=std::sin(v.angle);for(int i=0;i<5;i++){float d=38+i*26,r=18+i*7;circle(v.x+fx*d,v.y+fy*d,r,(.6f-i*.07f)*strength);}}
  if(game.inCar<0)circle(game.x,game.y,44,.42f*strength);
 }
 for(int i=0;i<S*S;i++){float a=std::clamp(mask[i],0.f,1.f);rgba[i*4]=static_cast<unsigned char>(t.r*a*255);rgba[i*4+1]=static_cast<unsigned char>(t.g*a*255);rgba[i*4+2]=static_cast<unsigned char>(t.b*a*255);rgba[i*4+3]=static_cast<unsigned char>(a*255);}
 if(!texture){glGenTextures(1,&texture);glBindTexture(GL_TEXTURE_2D,texture);glTexParameterf(GL_TEXTURE_2D,GL_TEXTURE_MIN_FILTER,GL_LINEAR);glTexParameterf(GL_TEXTURE_2D,GL_TEXTURE_MAG_FILTER,GL_LINEAR);glTexParameterf(GL_TEXTURE_2D,GL_TEXTURE_WRAP_S,GL_CLAMP_TO_EDGE);glTexParameterf(GL_TEXTURE_2D,GL_TEXTURE_WRAP_T,GL_CLAMP_TO_EDGE);glTexImage2D(GL_TEXTURE_2D,0,GL_RGBA,S,S,0,GL_RGBA,GL_UNSIGNED_BYTE,rgba.data());}
 else{glBindTexture(GL_TEXTURE_2D,texture);glTexSubImage2D(GL_TEXTURE_2D,0,0,0,S,S,GL_RGBA,GL_UNSIGNED_BYTE,rgba.data());}
 GLfloat v[]={cx,cy,cx+vw,cy,cx+vw,cy+vh,cx,cy+vh},uv[]={0,0,1,0,1,1,0,1};
 glEnable(GL_TEXTURE_2D);glEnableClientState(GL_TEXTURE_COORD_ARRAY);glTexCoordPointer(2,GL_FLOAT,0,uv);glVertexPointer(2,GL_FLOAT,0,v);glColor4f(1,1,1,1);glDrawArrays(GL_TRIANGLE_FAN,0,4);glDisableClientState(GL_TEXTURE_COORD_ARRAY);glDisable(GL_TEXTURE_2D);
}
}
