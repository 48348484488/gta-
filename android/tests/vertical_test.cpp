#include "../app/src/main/cpp/vertical.hpp"
#include <cassert>
#include <iostream>
int main(){using namespace vertical;int checks=0;for(int h=0;h<=48;h++)for(int b=0;b<=100;b++){float z=h*.01f,bend=b*.01f;auto r=body(z,bend);assert(r.lo==z);assert(r.hi>r.lo);assert(intersects(r,muzzle(z,bend)));assert(!intersects(r,r.lo-.01f));assert(!intersects(r,r.hi+.01f));assert(intersects(r,r.lo));assert(intersects(r,r.hi));checks+=7;}
for(int h=0;h<=48;h++){float z=h*.01f;assert(clearsProp("bench",z)==(z>.24f+.03f));assert(clearsProp("crate",z)==(z>.32f+.03f));for(auto k:{"palm","lamp","hydrant","unknown"}){assert(!clearsProp(k,z));checks++;}checks+=2;}
assert(!clearsProp("bench",NAN));assert(!intersects(body(0,0),NAN));assert(!intersects(body(0,0),1,-1));checks+=3;std::cout<<checks<<" checks passed\n";}
