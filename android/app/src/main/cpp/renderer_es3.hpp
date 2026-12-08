#pragma once
// OpenGL ES 3 renderer for existing world geometry. No ES1 context or library.
// The scene submits colored/textured triangles using a thin compatibility API.
#include <GLES3/gl3.h>
#include <array>
#include <vector>
#include <cmath>
#include <algorithm>
#include <cstring>
#include <cstdio>
#define GL_MODELVIEW 0x1700
#define GL_PROJECTION 0x1701
#define GL_TEXTURE 0x1702
#define GL_VERTEX_ARRAY 0x8074
#define GL_COLOR_ARRAY 0x8076
#define GL_TEXTURE_COORD_ARRAY 0x8078
#define GL_ALPHA_TEST 0x0BC0
#define GL_GREATER 0x0204
#define GL_FOG 0x0B60
#define GL_FOG_MODE 0x0B65
#define GL_FOG_START 0x0B63
#define GL_FOG_END 0x0B64
#define GL_FOG_COLOR 0x0B66
namespace modern {
using Mat=std::array<float,16>;
inline Mat identity(){return {1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1};}
inline Mat multiply(const Mat&a,const Mat&b){Mat m{};for(int c=0;c<4;++c)for(int r=0;r<4;++r)for(int k=0;k<4;++k)m[c*4+r]+=a[k*4+r]*b[c*4+k];return m;}
struct Attribute{int size=0;GLenum type=GL_FLOAT;int stride=0;const unsigned char* ptr=nullptr;bool enabled=false;};
struct Vertex{float p[3],c[4],uv[2];};
inline constexpr const char* vertexShader=R"GLSL(#version 300 es
layout(location=0) in vec3 position;
layout(location=1) in vec4 color;
layout(location=2) in vec2 uv;
uniform mat4 modelView,projection,textureMatrix;
out vec3 eyePosition;
out vec4 baseColor;
out vec2 texcoord;
void main(){vec4 p=modelView*vec4(position,1);eyePosition=p.xyz;baseColor=color;texcoord=(textureMatrix*vec4(uv,0,1)).xy;gl_Position=projection*p;}
)GLSL";
inline constexpr const char* fragmentShader=R"GLSL(#version 300 es
precision highp float;
in vec3 eyePosition;
in vec4 baseColor;
in vec2 texcoord;
uniform sampler2D albedo;
uniform bool textured,alphaTest,world;
uniform vec3 sunDirection,skyColor,worldUp,sunColor;
uniform float interiorAmbient;
uniform vec2 fogRange;
uniform float daylight;
out vec4 outColor;
float grain(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){
 vec4 c=baseColor*(textured?texture(albedo,texcoord):vec4(1));
 if(alphaTest&&c.a<0.5)discard;
 if(world&&c.a>0.95){
  vec3 n=cross(dFdx(eyePosition),dFdy(eyePosition));
  float len=length(n);n=len>0.00001?n/len:vec3(0,1,0);
  if(dot(n,-eyePosition)<0.0)n=-n;
  vec3 l=normalize(sunDirection),v=normalize(-eyePosition),h=normalize(l+v);
  float diffuse=max(dot(n,l),0.0);
  float sky=0.55+0.45*max(dot(n,normalize(worldUp)),0.0);
  vec3 ambient=mix(vec3(0.15,0.20,0.32),vec3(0.54,0.62,0.71),daylight)*sky;
  ambient=max(ambient,vec3(interiorAmbient));
  vec3 light=ambient+sunColor*diffuse*0.72*daylight;
  float spec=pow(max(dot(n,h),0.0),32.0)*diffuse*0.04;
  vec3 linear=pow(clamp(c.rgb,0.0,1.0),vec3(2.2));
  linear=linear*light+spec*daylight;
  c.rgb=pow(max(linear,vec3(0)),vec3(1.0/2.2));
 }
 if(world){float f=smoothstep(fogRange.x,fogRange.y,length(eyePosition));c.rgb=mix(c.rgb,skyColor*c.a,f);}
 outColor=c;
}
)GLSL";
struct Renderer{
 GLuint program=0,vao=0,vbo=0;
 GLint mv=-1,proj=-1,tm=-1,tex=-1,alpha=-1,world=-1,sun=-1,sky=-1,fog=-1,day=-1,up=-1,sunTint=-1,insideLight=-1;
 Mat model=identity(),projection=identity(),texture=identity();
 std::vector<Mat> modelStack,projectionStack,textureStack;
 GLenum mode=GL_MODELVIEW;
 Attribute pos,col,uv;
 std::array<float,4> color{1,1,1,1};
 std::array<float,3> sunDir{.5f,.8f,.3f},skyColor{.5f,.65f,.8f};
 std::array<float,3> upDir{0,1,0},sunTintColor{1,.9f,.76f};
 float fogStart=650,fogEnd=1700,daylight=1,interiorAmbient=0;
 bool textured=false,alphaTest=false,fogEnabled=false;
 std::vector<Vertex> staging;
 Mat& matrix(){return mode==GL_PROJECTION?projection:mode==GL_TEXTURE?texture:model;}
 std::vector<Mat>& stack(){return mode==GL_PROJECTION?projectionStack:mode==GL_TEXTURE?textureStack:modelStack;}
 GLuint compile(GLenum type,const char* source){
  GLuint sh=glCreateShader(type);glShaderSource(sh,1,&source,nullptr);glCompileShader(sh);GLint ok=0;glGetShaderiv(sh,GL_COMPILE_STATUS,&ok);
  if(!ok){char log[4096]{};glGetShaderInfoLog(sh,sizeof(log),nullptr,log);std::fprintf(stderr,"GTA shader: %s\n",log);glDeleteShader(sh);return 0;}return sh;
 }
 bool init(){
  *this=Renderer{};auto vs=compile(GL_VERTEX_SHADER,vertexShader),fs=compile(GL_FRAGMENT_SHADER,fragmentShader);
  if(!vs||!fs)return false;
  program=glCreateProgram();glAttachShader(program,vs);glAttachShader(program,fs);glLinkProgram(program);glDeleteShader(vs);glDeleteShader(fs);GLint ok=0;glGetProgramiv(program,GL_LINK_STATUS,&ok);
  if(!ok){char log[4096]{};glGetProgramInfoLog(program,sizeof(log),nullptr,log);std::fprintf(stderr,"GTA link: %s\n",log);glDeleteProgram(program);program=0;return false;}
  glUseProgram(program);auto u=[&](const char* n){return glGetUniformLocation(program,n);};
  mv=u("modelView");proj=u("projection");tm=u("textureMatrix");tex=u("textured");alpha=u("alphaTest");world=u("world");sun=u("sunDirection");sky=u("skyColor");fog=u("fogRange");day=u("daylight");up=u("worldUp");sunTint=u("sunColor");insideLight=u("interiorAmbient");glUniform1i(u("albedo"),0);
  glGenVertexArrays(1,&vao);glGenBuffers(1,&vbo);glBindVertexArray(vao);glBindBuffer(GL_ARRAY_BUFFER,vbo);
  for(int i=0;i<3;++i)glEnableVertexAttribArray(i);
  glVertexAttribPointer(0,3,GL_FLOAT,GL_FALSE,sizeof(Vertex),(void*)0);
  glVertexAttribPointer(1,4,GL_FLOAT,GL_FALSE,sizeof(Vertex),(void*)(3*sizeof(float)));
  glVertexAttribPointer(2,2,GL_FLOAT,GL_FALSE,sizeof(Vertex),(void*)(7*sizeof(float)));
  return glGetError()==GL_NO_ERROR;
 }
 static float component(const Attribute&a,int i,int c,float fallback){
  if(!a.enabled||!a.ptr||c>=a.size)return fallback;
  int bytes=a.type==GL_UNSIGNED_BYTE?1:4;auto p=a.ptr+i*(a.stride?a.stride:a.size*bytes)+c*bytes;
  if(a.type==GL_UNSIGNED_BYTE)return *p/255.f;
  float f;std::memcpy(&f,p,4);return f;
 }
 void draw(GLenum primitive,GLint first,GLsizei count){
  if(!program||!pos.enabled||!pos.ptr||count<=0)return;
  staging.resize(count);
  for(int i=0;i<count;++i){auto& v=staging[i];for(int k=0;k<3;++k)v.p[k]=component(pos,first+i,k,0);for(int k=0;k<4;++k)v.c[k]=component(col,first+i,k,color[k]);for(int k=0;k<2;++k)v.uv[k]=component(uv,first+i,k,0);}
  glUseProgram(program);glBindVertexArray(vao);glBindBuffer(GL_ARRAY_BUFFER,vbo);
  glBufferData(GL_ARRAY_BUFFER,staging.size()*sizeof(Vertex),staging.data(),GL_STREAM_DRAW);
  glUniformMatrix4fv(mv,1,GL_FALSE,model.data());glUniformMatrix4fv(proj,1,GL_FALSE,projection.data());glUniformMatrix4fv(tm,1,GL_FALSE,texture.data());
  glUniform1i(tex,textured);glUniform1i(alpha,alphaTest);glUniform1i(world,fogEnabled);glUniform3fv(sun,1,sunDir.data());glUniform3fv(sky,1,skyColor.data());glUniform2f(fog,fogStart,fogEnd);glUniform1f(day,daylight);glUniform3fv(up,1,upDir.data());glUniform3fv(sunTint,1,sunTintColor.data());glUniform1f(insideLight,interiorAmbient);
  glDrawArrays(primitive,0,count);
 }
};
inline Renderer r;
inline void matrixMode(GLenum x){r.mode=x;}
inline void loadIdentity(){r.matrix()=identity();}
inline void loadMatrix(const float* v){std::copy(v,v+16,r.matrix().begin());}
inline void mult(Mat m){r.matrix()=multiply(r.matrix(),m);}
inline void push(){r.stack().push_back(r.matrix());}
inline void pop(){auto& s=r.stack();if(!s.empty()){r.matrix()=s.back();s.pop_back();}}
inline void translate(float x,float y,float z){auto m=identity();m[12]=x;m[13]=y;m[14]=z;mult(m);}
inline void scale(float x,float y,float z){auto m=identity();m[0]=x;m[5]=y;m[10]=z;mult(m);}
inline void rotate(float a,float x,float y,float z){float l=std::sqrt(x*x+y*y+z*z);if(l<=0)return;x/=l;y/=l;z/=l;a*=.01745329252f;float c=std::cos(a),s=std::sin(a),t=1-c;mult({t*x*x+c,t*x*y+s*z,t*x*z-s*y,0,t*x*y-s*z,t*y*y+c,t*y*z+s*x,0,t*x*z+s*y,t*y*z-s*x,t*z*z+c,0,0,0,0,1});}
inline void frustum(float l,float rr,float b,float t,float n,float f){mult({2*n/(rr-l),0,0,0,0,2*n/(t-b),0,0,(rr+l)/(rr-l),(t+b)/(t-b),-(f+n)/(f-n),-1,0,0,-2*f*n/(f-n),0});}
inline void ortho(float l,float rr,float b,float t,float n,float f){mult({2/(rr-l),0,0,0,0,2/(t-b),0,0,0,0,-2/(f-n),0,-(rr+l)/(rr-l),-(t+b)/(t-b),-(f+n)/(f-n),1});}
inline void color(float a,float b,float c,float d){r.color={a,b,c,d};}
inline Attribute& attribute(GLenum a){return a==GL_COLOR_ARRAY?r.col:a==GL_TEXTURE_COORD_ARRAY?r.uv:r.pos;}
inline void clientEnable(GLenum a){attribute(a).enabled=true;}
inline void clientDisable(GLenum a){attribute(a).enabled=false;}
inline void pointer(GLenum a,int size,GLenum type,int stride,const void* data){auto& p=attribute(a);p.size=size;p.type=type;p.stride=stride;p.ptr=static_cast<const unsigned char*>(data);}
inline void vertexPointer(int n,GLenum t,int s,const void* p){pointer(GL_VERTEX_ARRAY,n,t,s,p);}
inline void colorPointer(int n,GLenum t,int s,const void* p){pointer(GL_COLOR_ARRAY,n,t,s,p);}
inline void uvPointer(int n,GLenum t,int s,const void* p){pointer(GL_TEXTURE_COORD_ARRAY,n,t,s,p);}
inline void enable(GLenum a){if(a==GL_TEXTURE_2D)r.textured=true;else if(a==GL_ALPHA_TEST)r.alphaTest=true;else if(a==GL_FOG)r.fogEnabled=true;else glEnable(a);}
inline void disable(GLenum a){if(a==GL_TEXTURE_2D)r.textured=false;else if(a==GL_ALPHA_TEST)r.alphaTest=false;else if(a==GL_FOG)r.fogEnabled=false;else glDisable(a);}
inline void fogf(GLenum a,float v){if(a==GL_FOG_START)r.fogStart=v;else if(a==GL_FOG_END)r.fogEnd=v;}
inline void fogfv(GLenum a,const float* v){if(a==GL_FOG_COLOR)std::copy(v,v+3,r.skyColor.begin());}
inline void alphaFunc(GLenum,float){}
inline void drawArrays(GLenum p,int f,int n){r.draw(p,f,n);}
}
// Native scene API remapped to GLES3 shader submissions.
#define glMatrixMode modern::matrixMode
#define glLoadIdentity modern::loadIdentity
#define glLoadMatrixf modern::loadMatrix
#define glPushMatrix modern::push
#define glPopMatrix modern::pop
#define glTranslatef modern::translate
#define glScalef modern::scale
#define glRotatef modern::rotate
#define glFrustumf modern::frustum
#define glOrthof modern::ortho
#define glColor4f modern::color
#define glVertexPointer modern::vertexPointer
#define glColorPointer modern::colorPointer
#define glTexCoordPointer modern::uvPointer
#define glEnableClientState modern::clientEnable
#define glDisableClientState modern::clientDisable
#define glEnable modern::enable
#define glDisable modern::disable
#define glFogf modern::fogf
#define glFogfv modern::fogfv
#define glAlphaFunc modern::alphaFunc
#define glDrawArrays modern::drawArrays
