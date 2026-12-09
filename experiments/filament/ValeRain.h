#pragma once
// Experimental world-space rain: one batched mesh, deterministic particles,
// depth tested against scene geometry. No per-drop entity allocation.
#include <filament/Engine.h>
#include <filament/Material.h>
#include <filament/MaterialInstance.h>
#include <filament/VertexBuffer.h>
#include <filament/IndexBuffer.h>
#include <filament/RenderableManager.h>
#include <filament/Scene.h>
#include <utils/EntityManager.h>
#include <cmath>
#include <fstream>
#include <vector>
#include <iterator>
#include <stdexcept>
class ValeRain {
    using Engine=filament::Engine;
    using float3=filament::math::float3;
    Engine* engine;
    filament::Material* mat;
    filament::MaterialInstance* instance;
    filament::VertexBuffer* vb;
    filament::IndexBuffer* ib;
    utils::Entity entity;
    static constexpr unsigned N=1800;
    struct Vertex {float x,y,z,u,v;};
    std::vector<Vertex> verts;
    std::vector<uint16_t> indices;
    static float rand01(unsigned x){
        x^=x>>16;x*=0x7feb352dU;x^=x>>15;x*=0x846ca68bU;x^=x>>16;
        return float(x&0xffffff)/16777216.f;
    }
public:
    ValeRain(Engine* e,const char* filename):engine(e),verts(N*4),indices(N*6){
        using namespace filament;
        std::ifstream in(filename,std::ios::binary);
        std::vector<uint8_t> bytes((std::istreambuf_iterator<char>(in)),{});
        if(bytes.empty())throw std::runtime_error("Missing rain material");
        mat=Material::Builder().package(bytes.data(),bytes.size()).build(*engine);
        instance=mat->createInstance();instance->setParameter("intensity",1.f);
        vb=VertexBuffer::Builder().vertexCount(N*4).bufferCount(1)
            .attribute(VertexAttribute::POSITION,0,VertexBuffer::AttributeType::FLOAT3,0,sizeof(Vertex))
            .attribute(VertexAttribute::UV0,0,VertexBuffer::AttributeType::FLOAT2,12,sizeof(Vertex)).build(*engine);
        for(unsigned i=0;i<N;i++){unsigned v=i*4,k=i*6;indices[k]=v;indices[k+1]=v+1;indices[k+2]=v+2;indices[k+3]=v+2;indices[k+4]=v+1;indices[k+5]=v+3;}
        ib=IndexBuffer::Builder().indexCount(N*6).bufferType(IndexBuffer::IndexType::USHORT).build(*engine);
        ib->setBuffer(*engine,IndexBuffer::BufferDescriptor(indices.data(),indices.size()*sizeof(uint16_t)));
        entity=utils::EntityManager::get().create();
        RenderableManager::Builder(1).boundingBox({{0,0,0},{400,400,400}})
            .material(0,instance).geometry(0,RenderableManager::PrimitiveType::TRIANGLES,vb,ib,0,N*6)
            .culling(false).castShadows(false).receiveShadows(false).build(*engine,entity);
    }
    void update(float3 eye,float yaw,float seconds,float wind,float intensity){
        using namespace filament;
        float3 forward={std::sin(yaw),0,-std::cos(yaw)};
        float3 right={std::cos(yaw),0,std::sin(yaw)};
        instance->setParameter("intensity",intensity);
        for(unsigned i=0;i<N;i++){
            float depth=.8f+21.f*rand01(i*7+1);
            float lateral=(rand01(i*7+2)-.5f)*depth*1.95f;
            float h=depth*1.55f+2.f;
            float speed=5.5f+3.2f*rand01(i*7+3);
            float fall=std::fmod(rand01(i*7+4)*h+seconds*speed,h);
            float3 p=eye+forward*depth+right*(lateral+.09f*wind*fall)+float3{0,h*.5f-fall,0};
            float length=.14f+.30f*rand01(i*7+5);
            float width=.0035f+.0055f*rand01(i*7+6);
            float3 tail=p+float3{-.18f*wind*length,length,0};
            float3 r=right*width;
            auto put=[&](unsigned k,float3 x,float u,float v){verts[i*4+k]={x.x,x.y,x.z,u,v};};
            put(0,p-r,0,0);put(1,p+r,1,0);put(2,tail-r,0,1);put(3,tail+r,1,1);
        }
        vb->setBufferAt(*engine,0,VertexBuffer::BufferDescriptor(verts.data(),verts.size()*sizeof(Vertex)));
        engine->flushAndWait();
    }
    void add(filament::Scene* scene){scene->addEntity(entity);}
    void remove(filament::Scene* scene){scene->remove(entity);}
    ~ValeRain(){
        engine->flushAndWait();
        engine->destroy(entity);utils::EntityManager::get().destroy(entity);
        engine->destroy(instance);engine->destroy(mat);engine->destroy(vb);engine->destroy(ib);
    }
    ValeRain(const ValeRain&)=delete;
    ValeRain& operator=(const ValeRain&)=delete;
};
