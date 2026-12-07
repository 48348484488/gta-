#pragma once
#include <array>
#include <cstddef>
#include <algorithm>
namespace market3d {
// Metric blockout port from labs/dot/mercadinho/Studio-Mercadinho-Adrian-3D.html.
// Local x/y in centimeters, origin at the shop center; south entrance at +y.
// The original city footprint stays authoritative until the collision migration.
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
enum class Material { Wall, Trim, Glass, Door, Roof, Shelf, Stock };
struct Box {float x,y,z,w,d,h;Material material;};
// Exterior facade preview. Glass is represented by opaque colored panels on GLES1.
// Detailed glass, textures and moving doors belong to the interior/collision phase.
template<class Emit> void exterior(Emit emit){
 emit(Box{-455,-525,0,7,1050,270,Material::Wall});
 emit(Box{448,-525,0,7,1050,270,Material::Wall});
 emit(Box{-448,-525,0,896,8,270,Material::Wall});
 for(float x:{-448.f,92.f}){
  emit(Box{x,517,0,356,8,28,Material::Wall});
  emit(Box{x,517,28,356,8,195,Material::Glass});
  emit(Box{x,517,223,356,8,47,Material::Trim});
 }
 emit(Box{-92,517,225,184,8,45,Material::Trim});
 emit(Box{-90,519,0,89,4,225,Material::Door});
 emit(Box{1,519,0,89,4,225,Material::Door});
 emit(Box{-455,-525,270,910,1050,4,Material::Roof});
}
}
