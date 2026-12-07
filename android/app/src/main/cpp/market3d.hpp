#pragma once
#include <array>
#include <cstddef>
#include <algorithm>
namespace market3d {
// Metric blockout port from labs/dot/mercadinho/Studio-Mercadinho-Adrian-3D.html.
// Local x/y in centimeters, origin at the shop center; south entrance at +y.
// City footprint and fixture collisions are shared with src/gameLogic.ts.
inline constexpr float width=910, depth=1050, height=270, entrance=184;
enum class Kind { Rack, Checkout, Freezer, Fridge, Produce };
struct Fixture { float x,y,w,d,h; Kind kind; };
constexpr auto fixtures() {
 std::array<Fixture,34> f{}; std::size_t n=0;
 auto rack=[&](float x,float y){f[n++]={x-22,y-60,44,120,150,Kind::Rack};};
 for(int j=0;j<4;j++){float y=-224+128*j;for(float x:{-174.f,-128.f,124.f,170.f})rack(x,y);}
 for(int j=0;j<4;j++)rack(-428,-232+128*j);
 for(int j=0;j<3;j++)rack(424,-226+128*j);
 for(float y:{288.f,412.f})f[n++]={-429,y,185,71,94,Kind::Checkout};
 for(float x:{-406.f,-201.f})f[n++]={x,-508,170,70,91,Kind::Freezer};
 for(int j=0;j<3;j++)f[n++]={36.f+87*j,-509,78,60,205,Kind::Fridge};
 for(int j=0;j<2;j++)f[n++]={299.f+76*j,-509,70,60,205,Kind::Fridge};
 // Produce footprints are preliminary; recover full mesh and stock textures separately.
 f[n++]={204,229,156,88,90,Kind::Produce};
 f[n++]={211,361,156,88,90,Kind::Produce};
 return f;
}
inline constexpr auto layout=fixtures();
constexpr bool validLayout(){
 for(auto f:layout)if(f.w<=0||f.d<=0||f.h<=0||f.x< -width/2||f.x+f.w>width/2||f.y< -depth/2||f.y+f.d>depth/2||f.h>height)return false;
 return true;
}
static_assert(validLayout(),"Market fixtures must fit the original metric shell");
static_assert(layout.size()==34,"Expected 23 racks and 11 other fixtures");
struct Transform {
 float x,y,w,d;
 float sx() const {return w/width;}
 float sy() const {return d/depth;}
 float scale() const {return std::min(sx(),sy());}
 float px(float local) const {return x+(local+width/2)*sx();}
 float py(float local) const {return y+(local+depth/2)*sy();}
 float pz(float local) const {return local*scale();}
};
enum class Material { Wall, Trim, Glass, Door, Roof, Shelf, Stock, Floor, Tile, Metal, Red, Yellow, Green, Blue, Dark };
struct Box {float x,y,z,w,d,h;Material material;};
// Exterior facade preview. Glass is represented by opaque colored panels on GLES1.
// Detailed glass, textures and moving doors belong to the interior/collision phase.
template<class Emit> void exterior(Emit emit,bool roof=true,bool doors=true){
 emit(Box{-455,-525,0,7,1050,270,Material::Wall});
 emit(Box{448,-525,0,7,1050,270,Material::Wall});
 emit(Box{-448,-525,0,896,8,270,Material::Wall});
 for(float x:{-448.f,92.f}){
  emit(Box{x,517,0,356,8,28,Material::Wall});
  emit(Box{x,517,28,356,8,195,Material::Glass});
  emit(Box{x,517,223,356,8,47,Material::Trim});
 }
 emit(Box{-92,517,225,184,8,45,Material::Trim});
 if(doors){emit(Box{-90,519,0,89,4,225,Material::Door});emit(Box{1,519,0,89,4,225,Material::Door});}
 if(roof)emit(Box{-455,-525,270,910,1050,4,Material::Roof});
}
template<class Emit> void slidingDoors(float opening,Emit emit){
 float slide=89*std::clamp(opening,0.f,1.f);
 emit(Box{-90-slide,522,0,89,3,225,Material::Door});
 emit(Box{1+slide,522,0,89,3,225,Material::Door});
}
// Faces are selected from the same sixteen product labels used by Dot's studio.
// +1 means the aisle faces east; -1 means it faces west.
constexpr int rackFacing(int i){return i<16?(i%2?1:-1):i<20?1:-1;}
struct Label {float x,y,z,w,h;int facing,product;};
template<class Emit> void productLabels(Emit emit){
 constexpr int groups[6][3][2]={
  {{0,8},{1,7},{4,13}},{{0,10},{1,3},{2,10}},{{2,11},{3,2},{9,11}},
  {{9,9},{2,7},{9,4}},{{6,6},{5,12},{12,5}},{{8,0},{7,13},{4,13}}
 };
 constexpr int shelfGroups[23]={0,0,1,4,5,2,0,4,1,0,2,3,2,1,5,2,4,4,0,3,3,2,1};
 for(int i=0;i<23;++i){
  auto f=layout[i];int face=rackFacing(i);
  for(int tier=0;tier<3;++tier)for(int j=0;j<8;++j){
   float h=face>0?17+(j%2)*4.f:20+(j%3)*2.f;
   emit(Label{f.x+(face>0?37.06f:6.94f),f.y+5.f+j*14,20.f+43*tier,10,h,face,groups[shelfGroups[i]][tier][j<4?0:1]});
  }
 }
}
template<class Emit> void interior(Emit emit){
 using M=Material;
 emit(Box{-455,-525,0,910,1050,1,M::Floor});
 // Low-poly checker tiles, with no per-tile draw calls after batching.
 for(int i=0;i<10;++i)for(int j=0;j<12;++j)if((i+j)%2==0)
  emit(Box{-455+91.f*i,-525+87.5f*j,1,91,87.5f,.2f,M::Tile});
 int index=0;
 constexpr M palette[]={M::Red,M::Yellow,M::Green,M::Blue,M::Stock};
 for(auto f:layout){
  auto box=[&](float x,float y,float z,float w,float d,float h,M m){emit(Box{f.x+x,f.y+y,z,w,d,h,m});};
  if(f.kind==Kind::Rack){
   box(0,0,0,f.w,f.d,10,M::Dark);
   const bool east=rackFacing(index)>0;
   const float rear=east?0:f.w-4,front=east?f.w-4:0;
   box(rear,0,10,4,f.d,140,M::Metal);
   box(front,0,10,4,4,140,M::Metal);
   box(front,f.d-4,10,4,4,140,M::Metal);
   for(int tier=0;tier<3;++tier){
    const float z=20.f+43*tier;
    box(0,0,z-3,f.w,f.d,3,M::Shelf);
    for(int j=0;j<8;++j){
     const M m=palette[(index+tier+j/2)%5];
     box(7,5.f+j*14,z,13,10,20+(j%3)*2.f,m);
     box(24,5.f+j*14,z,13,10,17+(j%2)*4.f,m);
    }
   }
  }else if(f.kind==Kind::Checkout){
   box(0,0,0,f.w,f.d,90,M::Trim);
   box(0,0,90,f.w,f.d,4,M::Shelf);
   box(8,8,94,95,54,2,M::Dark);
   box(136,22,94,22,22,8,M::Metal);
   box(143,30,102,7,6,14,M::Dark);
   box(132,30,116,32,5,18,M::Dark);
  }else if(f.kind==Kind::Fridge){
   box(0,0,0,f.w,f.d,205,M::Metal);
   box(3,f.d-3,15,f.w-6,3,174,M::Glass);
   for(int tier=0;tier<4;++tier){
    box(4,f.d-1,18.f+tier*42,f.w-8,1,3,M::Shelf);
    for(int j=0;j<4;++j)box(7.f+j*(f.w-14)/4,f.d-1,21.f+tier*42,8,2,23,palette[(index+j+tier)%5]);
   }
  }else if(f.kind==Kind::Freezer){
   box(0,0,0,f.w,f.d,85,M::Metal);
   box(2,2,85,f.w-4,f.d-4,6,M::Glass);
   box(f.w/2-2,0,91,4,f.d,2,M::Dark);
  }else{
   box(6,6,0,f.w-12,f.d-12,67,M::Trim);
   box(0,0,67,f.w,f.d,9,M::Shelf);
   for(int a=0;a<8;++a)for(int b=0;b<4;++b)
    box(7.f+18*a,6.f+19*b,76,12,12,10,palette[(index+a+b)%3]);
  }
  ++index;
 }
}

}
