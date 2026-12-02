#pragma once
// Included inside the native renderer namespace after mesh() and color().
std::vector<GLuint> rigIds;
struct V2 {float x,y;};
Vec3 add(Vec3 a,Vec3 b){return {a.x+b.x,a.y+b.y,a.z+b.z};}
Vec3 mul(Vec3 a,float s){return {a.x*s,a.y*s,a.z*s};}
Vec3 sub(Vec3 a,Vec3 b){return add(a,mul(b,-1));}
float dot(Vec3 a,Vec3 b){return a.x*b.x+a.y*b.y+a.z*b.z;}
V2 rotate2(V2 a,float q){float c=std::cos(q),s=std::sin(q);return {c*a.x-s*a.y,s*a.x+c*a.y};}
struct ViewBasis {
 Vec3 right,up,depth;
 explicit ViewBasis(float a){
  constexpr float pitch=40*gta::pi/180;
  float c=std::cos(a),s=std::sin(a),p=std::sin(pitch),q=std::cos(pitch);
  right={c,0,s};up={p*s,q,-p*c};depth={-q*s,p,q*c};
 }
};
int textureIndex(const std::string& name){
 for(size_t i=0;i<sizeof(rigMeta)/sizeof(rigMeta[0]);i++)if(name==rigMeta[i].name)return int(i);
 return -1;
}
bool rigReady(){return rigIds.size()==sizeof(rigMeta)/sizeof(rigMeta[0])&&std::all_of(rigIds.begin(),rigIds.end(),[](GLuint x){return x!=0;});}
struct Card {int tex;Vec3 anchor,target;bool segment;float order;};
void card(const Card& c,const ViewBasis& view,float flip,float scale){
 const auto& t=rigMeta[c.tex];
 V2 d{dot(sub(c.target,c.anchor),view.right),dot(sub(c.target,c.anchor),view.up)};
 float local=std::atan2(-t.ey,t.ex*flip),target=std::atan2(d.y,d.x);
 float ratio=std::clamp(std::hypot(d.x,d.y)/std::max(.001f,std::hypot(t.ex,t.ey)*scale),.4f,1.28f);
 const float xs[]={0,t.w,t.w,0},ys[]={t.h,t.h,0,0};
 GLfloat v[12];
 for(int k=0;k<4;k++){
  V2 p{(xs[k]-t.px)*scale*flip,-(ys[k]-t.py)*scale};
  if(c.segment&&t.end){p=rotate2(p,-local);p.x*=ratio;p=rotate2(p,target);}
  Vec3 w=add(c.anchor,add(mul(view.right,p.x),mul(view.up,p.y)));
  v[k*3]=w.x;v[k*3+1]=w.y;v[k*3+2]=w.z;
 }
 GLfloat uv[]={0,t.h/t.th,t.w/t.tw,t.h/t.th,t.w/t.tw,0,0,0};
 glBindTexture(GL_TEXTURE_2D,rigIds[c.tex]);glTexCoordPointer(2,GL_FLOAT,0,uv);mesh(v,4);
}
void setupCards(){glEnable(GL_TEXTURE_2D);glEnableClientState(GL_TEXTURE_COORD_ARRAY);glEnable(GL_BLEND);glBlendFunc(GL_ONE,GL_ONE_MINUS_SRC_ALPHA);glEnable(GL_ALPHA_TEST);glAlphaFunc(GL_GREATER,.15f);glDepthMask(GL_FALSE);color(1,1,1);}
void endCards(){glDepthMask(GL_TRUE);glDisable(GL_ALPHA_TEST);glDisable(GL_BLEND);glDisableClientState(GL_TEXTURE_COORD_ARRAY);glDisable(GL_TEXTURE_2D);}
void drawRigCards(){
 Vec3 j[16];game.pose(j);
 float c=std::cos(game.facing),s=std::sin(game.facing);
 for(auto& v:j){float x=v.x,z=v.z;v={game.x+c*x+s*z,game.z+v.y,game.y-s*x+c*z};}
 ViewBasis view(game.camera);
 float rel=game.facing+game.camera,cosrel=std::cos(rel);
 std::string pref=cosrel>.7071f?"F":cosrel<-.7071f?"B":"S";
 float flip=pref=="S"&&std::sin(rel)<0?-1.f:1.f;
 std::vector<Card> cards;
 auto put=[&](std::string name,int a,int b,float order){
  int ix=textureIndex(name);if(ix>=0)cards.push_back({ix,j[a],j[b<0?a:b],b>=0,order});
 };
 auto limb=[&](const char* n,int k){return pref+n+(pref=="S"?"":std::to_string(pref=="B"?1-k:k));};
 for(int k=0;k<2;k++){
  int a=4+k*3,l=10+k*3,other=4+(1-k)*3;
  float order=dot(j[a],view.depth)>dot(j[other],view.depth)?3.f:-3.f;
  put(limb("thigh",k),l,l+1,order);put(limb("calf",k),l+1,l+2,order+.1f);
  put(limb("foot",k),l+2,-1,order+.2f);put(limb("upper",k),a,a+1,order+.4f);
  put(limb("lower",k),a+1,a+2,order+.5f);put(limb("hand",k),a+2,-1,order+.6f);
 }
 put(pref+"pelvis",0,1,0);put(pref+"torso",1,2,.1f);put(pref+"head",2,-1,.2f);
 std::stable_sort(cards.begin(),cards.end(),[](const Card&a,const Card&b){return a.order<b.order;});
 setupCards();constexpr float scale=58.f/344;
 for(const Card& p:cards)card(p,view,flip,scale);
 if(game.armed){
  int ix=textureIndex("gun");if(ix>=0){
   Card p{ix,add(j[9],mul(view.up,-2)),j[9],false,8};card(p,view,flip,scale);
  }
 }
 endCards();
}
