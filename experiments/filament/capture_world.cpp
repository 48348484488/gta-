// Experimental desktop Filament capture at the same first-person world cameras as EGL.
// Uses the official SDK; does not replace the Android renderer.
#include <filament/Engine.h>
#include <filament/Renderer.h>
#include <filament/SwapChain.h>
#include <filament/View.h>
#include <filament/Viewport.h>
#include <filament/Camera.h>
#include <filament/Scene.h>
#include <filament/LightManager.h>
#include <filament/IndirectLight.h>
#include <filament/Skybox.h>
#include <filament/VertexBuffer.h>
#include <filament/IndexBuffer.h>
#include <filament/Material.h>
#include <filament/MaterialInstance.h>
#include <filament/RenderableManager.h>
#include <backend/PixelBufferDescriptor.h>
#include <gltfio/AssetLoader.h>
#include <gltfio/FilamentAsset.h>
#include <gltfio/MaterialProvider.h>
#include <gltfio/ResourceLoader.h>
#include <gltfio/TextureProvider.h>
#include <utils/EntityManager.h>
#include <cmath>
#include <algorithm>
#include "ValeRain.h"
#include "ValeReflection.h"
#include <fstream>
#include <iostream>
#include <iterator>
#include <vector>
#include <stdexcept>
using namespace filament;
using namespace filament::math;
using namespace filament::gltfio;
constexpr unsigned W=1120,H=630;
static void capture(Engine* engine,Renderer* renderer,SwapChain* swap,View* view,const char* path){
    // Allow shader compilation and view history to settle before synchronous readback.
    unsigned rendered=0;
    for(unsigned tries=0;tries<60&&rendered<6;tries++){
        if(!renderer->beginFrame(swap))continue;
        renderer->render(view);renderer->endFrame();engine->flushAndWait();rendered++;
    }
    if(rendered<6)throw std::runtime_error("Unable to warm up frame");
    std::vector<uint8_t> pixels(W*H*4);
    bool done=false;
    for(unsigned tries=0;tries<60&&!done;tries++){
        if(!renderer->beginFrame(swap))continue;
        renderer->render(view);
        renderer->readPixels(0,0,W,H,backend::PixelBufferDescriptor(pixels.data(),pixels.size(),backend::PixelDataFormat::RGBA,backend::PixelDataType::UBYTE));
        renderer->endFrame();engine->flushAndWait();done=true;
    }
    if(!done)throw std::runtime_error("Unable to capture frame");
    std::ofstream out(path,std::ios::binary);
    out<<"P6\n"<<W<<" "<<H<<"\n255\n";
    for(unsigned y=0;y<H;y++)for(unsigned x=0;x<W;x++)out.write(reinterpret_cast<char*>(pixels.data()+(y*W+x)*4),3);
    if(!out)throw std::runtime_error("Screenshot write failed");
    std::cout<<"Captured "<<path<<std::endl;
}
static size_t applyWind(Engine* engine,FilamentAsset* asset,float t,float w){
    float weights[]={w,w*std::cos(t*1.8f),w*std::sin(t*1.8f),w*std::cos(t*2.2f),w*std::sin(t*2.2f)};
    auto& rm=engine->getRenderableManager();
    size_t count=0;
    for(size_t i=0;i<asset->getRenderableEntityCount();i++){
        auto instance=rm.getInstance(asset->getRenderableEntities()[i]);
        if(!instance)continue;
        auto n=rm.getMorphTargetCount(instance);
        if(!n)continue;
        if(n!=5)throw std::runtime_error("Unexpected wind target count");
        rm.setMorphWeights(instance,weights,5);count++;
    }
    if(!count)throw std::runtime_error("No wind renderables");
    return count;
}
// Same deterministic clock and weather curve as Climate.java; light intensities
// are calibrated for the experimental Filament exposure, not legacy shader parity.
struct ValeClimate {float hour,rain,wind,daylight;float3 sun;};
static float smooth(float a,float b,float x){
    float t=std::max(0.f,std::min(1.f,(x-a)/(b-a)));return t*t*(3.f-2.f*t);
}
static ValeClimate climate(float seconds,int preset){
    float hour=std::fmod(17.f+seconds/30.f,24.f);
    float phase=std::fmod(seconds,210.f)/210.f;
    float rain=smooth(.32f,.46f,phase)*(1.f-smooth(.72f,.90f,phase));
    if(preset==1){hour=12;rain=0;}else if(preset==2){hour=17;rain=0;}else if(preset==3){hour=22;rain=0;}else if(preset==4){hour=15;rain=1;}
    double angle=(hour-6)*3.141592653589793/12.;
    float3 sun={float(.45*std::cos(angle)-.10*std::sin(angle)),float(.85*std::sin(angle)),float(.88*std::cos(angle)-.12*std::sin(angle))};
    sun=normalize(sun);
    return {hour,rain,.36f+.17f*std::sin(seconds*.29f)+.43f*rain,smooth(-.15f,.22f,sun.y),sun};
}
// Exposure compensation is an artistic low-light adaptation, not a physical moonlight simulation.
// Bounded to +2.5 EV; preserve the reference daylight exposure and warm lamp.
static void adaptExposure(Camera* camera,float daylight,bool enabled){
    float gain=enabled?std::exp2(2.5f*(1.f-daylight)):1.f;
    camera->setExposure(16.f,1.f/125.f,100.f*gain);
}
static void applyClimate(Engine* engine,View* view,Skybox* sky,IndirectLight* indirect,utils::Entity sun,MaterialInstance* lake,FilamentAsset* asset,float seconds,int preset){
    auto c=climate(seconds,preset);
    auto& lm=engine->getLightManager();auto light=lm.getInstance(sun);
    float warm=(1.f-smooth(.12f,.65f,c.sun.y))*c.daylight*(1.f-c.rain);
    float3 clear={.18f,.27f,.42f},cloud={.16f,.19f,.23f},night={.009f,.015f,.032f};
    float3 skyColor=(clear*(1.f-c.rain)+cloud*c.rain)*(1.f-warm*.6f)+float3{.48f,.20f,.075f}*(warm*.6f);
    skyColor=night*(1.f-c.daylight)+skyColor*c.daylight;
    sky->setColor({skyColor.x,skyColor.y,skyColor.z,1.f});
    lm.setDirection(light,c.daylight>.01f?-c.sun:c.sun);
    lm.setColor(light,{1.f,.94f-.27f*warm,.84f-.43f*warm});
    lm.setIntensity(light,80000.f*c.daylight*(1.f-.76f*c.rain));
    indirect->setIntensity(1200.f+20800.f*c.daylight*(1.f-.30f*c.rain));
    View::FogOptions fog;fog.enabled=true;fog.distance=1.5f;fog.cutOffDistance=350.f;fog.maximumOpacity=.92f;
    fog.height=0.f;fog.heightFalloff=.075f;fog.density=.009f+.028f*c.rain;
    fog.color=skyColor;fog.inScatteringSize=32.f;fog.inScatteringStart=8.f;
    view->setFogOptions(fog);
    lake->setParameter("phase",seconds);lake->setParameter("wind",c.wind);
    lake->setParameter("daylight",c.daylight);lake->setParameter("rain",c.rain);lake->setParameter("sunDir",c.sun);
    applyWind(engine,asset,seconds,c.wind);
    std::cout<<"Climate hour "<<c.hour<<" rain "<<c.rain<<" wind "<<c.wind<<" daylight "<<c.daylight<<std::endl;
}
int main(int argc,char** argv){
    if(argc!=4)return 2;
    std::ifstream in(argv[1],std::ios::binary);
    std::vector<uint8_t> bytes((std::istreambuf_iterator<char>(in)),{});
    if(bytes.empty())return 3;
    Engine* engine=Engine::create(Engine::Backend::OPENGL);
    if(!engine)return 4;
    auto* swap=engine->createSwapChain(W,H,SwapChain::CONFIG_READABLE);
    auto* renderer=engine->createRenderer();
    auto* scene=engine->createScene();auto* view=engine->createView();
    auto& em=utils::EntityManager::get();auto cameraEntity=em.create();
    auto* camera=engine->createCamera(cameraEntity);
    view->setScene(scene);view->setCamera(camera);view->setViewport({0,0,W,H});
    camera->setProjection(57.0,double(W)/H,.22,360.,Camera::Fov::VERTICAL);
    camera->setExposure(16.f,1.f/125.f,100.f);
    auto* sky=Skybox::Builder().color({.18f,.27f,.42f,1.f}).build(*engine);
    scene->setSkybox(sky);
    // Controlled sun + constant diffuse ambient; the earlier HDRI viewer is a separate test.
    float3 sh[1]={{.7f,.8f,1.f}};
    auto* indirect=IndirectLight::Builder().irradiance(1,sh).intensity(22000.f).build(*engine);
    scene->setIndirectLight(indirect);
    auto sun=em.create();
    LightManager::Builder(LightManager::Type::SUN).direction({-.45f,-.8f,-.35f}).color({1.f,.94f,.84f}).intensity(80000.f).castShadows(true).build(*engine,sun);
    scene->addEntity(sun);
    auto lamp=em.create();
    LightManager::Builder(LightManager::Type::POINT).position({-26.76f,3.34f,.64f}).color({1.f,.63f,.31f}).intensity(650.f).falloff(4.5f).castShadows(false).build(*engine,lamp);
    scene->addEntity(lamp);
    std::ifstream lakeFile(argv[2],std::ios::binary);
    std::vector<uint8_t> lakeBytes((std::istreambuf_iterator<char>(lakeFile)),{});
    if(lakeBytes.empty())throw std::runtime_error("Missing lake material");
    auto* lakeMaterial=Material::Builder().package(lakeBytes.data(),lakeBytes.size()).build(*engine);
    auto* lakeInstance=lakeMaterial->createInstance();
    static const float lakeVertices[]={-19,0,6,0,1, 39,0,6,1,1, -19,0,-32,0,0, 39,0,-32,1,0};
    static const uint16_t lakeIndices[]={0,1,2,2,1,3};
    auto* lakeVB=VertexBuffer::Builder().vertexCount(4).bufferCount(1)
        .attribute(VertexAttribute::POSITION,0,VertexBuffer::AttributeType::FLOAT3,0,20)
        .attribute(VertexAttribute::UV0,0,VertexBuffer::AttributeType::FLOAT2,12,20).build(*engine);
    lakeVB->setBufferAt(*engine,0,VertexBuffer::BufferDescriptor(lakeVertices,sizeof(lakeVertices)));
    auto* lakeIB=IndexBuffer::Builder().indexCount(6).bufferType(IndexBuffer::IndexType::USHORT).build(*engine);
    lakeIB->setBuffer(*engine,IndexBuffer::BufferDescriptor(lakeIndices,sizeof(lakeIndices)));
    auto lake=em.create();
    RenderableManager::Builder(1).boundingBox({{10,0,-13},{29,.01f,19}})
        .material(0,lakeInstance).geometry(0,RenderableManager::PrimitiveType::TRIANGLES,lakeVB,lakeIB,0,6)
        .castShadows(false).receiveShadows(false).build(*engine,lake);
    lakeInstance->setParameter("phase",12.f);
    lakeInstance->setParameter("wind",.35f);
    lakeInstance->setParameter("daylight",1.f);lakeInstance->setParameter("rain",0.f);lakeInstance->setParameter("sunDir",normalize(float3{.45f,.8f,.35f}));
    auto* materials=createJitShaderProvider(engine,false);
    auto* decoder=createStbProvider(engine);
    auto* loader=AssetLoader::create({engine,materials});
    auto* asset=loader->createAsset(bytes.data(),uint32_t(bytes.size()));
    if(!asset)throw std::runtime_error("GLB parse failed");
    {
        ResourceLoader resources({engine,argv[1],true});
        resources.addTextureProvider("image/png",decoder);
        if(!resources.loadResources(asset))throw std::runtime_error("GLB resource loading failed");
        scene->addEntities(asset->getEntities(),asset->getEntityCount());
        asset->releaseSourceData();
        ValeReflection reflection(engine,scene,lakeInstance,W/2,H/2);
        std::cout<<"Wind renderables "<<applyWind(engine,asset,12.f,.35f)<<std::endl;
        engine->flushAndWait();
        View::BloomOptions bloom; bloom.enabled=true;view->setBloomOptions(bloom);
        view->setPostProcessingEnabled(true);
        view->setAntiAliasing(View::AntiAliasing::FXAA);
        struct Pose{const char* name;double3 eye;double yaw,pitch;};
        const Pose poses[]={{"vale",{-26,4.22,29},.24,-.105},{"cabana",{-29.8,3.82,8.3},.12,-.24},{"interior",{-29.35,3.97,4.05},-.30,-.20}};
        scene->addEntity(lake);
        for(auto const& p:poses){
            double3 f={std::sin(p.yaw)*std::cos(p.pitch),std::sin(p.pitch),-std::cos(p.yaw)*std::cos(p.pitch)};
            camera->lookAt(p.eye,p.eye+f,{0,1,0});
            lakeInstance->setParameter("eye",float3(p.eye));
            View::AmbientOcclusionOptions ao;ao.enabled=false;view->setAmbientOcclusionOptions(ao);
            capture(engine,renderer,swap,view,(std::string(p.name)+"-off.ppm").c_str());
            ao.enabled=true;view->setAmbientOcclusionOptions(ao);
            capture(engine,renderer,swap,view,(std::string(p.name)+"-on.ppm").c_str());
        }
        double3 eye={-14,3.45,6};
        double3 direction={std::sin(1.02)*std::cos(-.40),std::sin(-.40),-std::cos(1.02)*std::cos(-.40)};
        camera->lookAt(eye,eye+direction,{0,1,0});
        lakeInstance->setParameter("eye",float3(eye));
        scene->remove(lake);
        capture(engine,renderer,swap,view,"lake-disabled.ppm");
        scene->addEntity(lake);
        lakeInstance->setParameter("phase",12.f);
        capture(engine,renderer,swap,view,"lake-t0.ppm");
        lakeInstance->setParameter("phase",12.7f);
        capture(engine,renderer,swap,view,"lake-t1.ppm");
        // Isolated reflection test: all animation and camera state remain fixed.
        capture(engine,renderer,swap,view,"reflection-off.ppm");
        capture(engine,renderer,swap,view,"reflection-control.ppm");
        scene->remove(lake);
        reflection.render(renderer,*camera);
        scene->addEntity(lake);
        lakeInstance->setParameter("reflectionEnabled",1.f);
        capture(engine,renderer,swap,view,"reflection-on.ppm");
        lakeInstance->setParameter("reflectionEnabled",0.f);
        scene->remove(lake);
        double3 weye={-26,4.22,29};
        double3 wf={std::sin(-.85)*std::cos(.16),std::sin(.16),-std::cos(-.85)*std::cos(.16)};
        camera->lookAt(weye,weye+wf,{0,1,0});
        View::AmbientOcclusionOptions ao;ao.enabled=false;view->setAmbientOcclusionOptions(ao);
        applyWind(engine,asset,12.f,0.f);
        capture(engine,renderer,swap,view,"wind-off.ppm");
        capture(engine,renderer,swap,view,"wind-control.ppm");
        applyWind(engine,asset,12.f,.75f);
        capture(engine,renderer,swap,view,"wind-t0.ppm");
        applyWind(engine,asset,12.7f,.75f);
        capture(engine,renderer,swap,view,"wind-t1.ppm");
        double3 ce={-26,4.22,29};
        double3 cf={std::sin(.24)*std::cos(-.105),std::sin(-.105),-std::cos(.24)*std::cos(-.105)};
        camera->lookAt(ce,ce+cf,{0,1,0});lakeInstance->setParameter("eye",float3(ce));
        scene->addEntity(lake);ao.enabled=true;view->setAmbientOcclusionOptions(ao);
        const char* weatherNames[]={"day","sunset","night","overcast"};
        for(int preset=1;preset<=4;preset++){
            applyClimate(engine,view,sky,indirect,sun,lakeInstance,asset,12.f,preset);
            auto state=climate(12.f,preset);
            if(preset==3){
                adaptExposure(camera,state.daylight,false);
                capture(engine,renderer,swap,view,"night-unadapted.ppm");
            }
            adaptExposure(camera,state.daylight,true);
            capture(engine,renderer,swap,view,(std::string("climate-")+weatherNames[preset-1]+".ppm").c_str());
            if(preset==3){
                double3 ie={-29.35,3.97,4.05};
                double3 id={std::sin(-.30)*std::cos(-.20),std::sin(-.20),-std::cos(-.30)*std::cos(-.20)};
                camera->lookAt(ie,ie+id,{0,1,0});lakeInstance->setParameter("eye",float3(ie));
                capture(engine,renderer,swap,view,"night-interior.ppm");
                camera->lookAt(ce,ce+cf,{0,1,0});lakeInstance->setParameter("eye",float3(ce));
            }
        }
        // Keep all non-rain simulation state frozen at the overcast preset.
        {
            ValeRain rain(engine,argv[3]);
            capture(engine,renderer,swap,view,"rain-off.ppm");
            capture(engine,renderer,swap,view,"rain-control.ppm");
            rain.update(float3(ce),.24f,12.f,.733563f,1.f);
            rain.add(scene);
            capture(engine,renderer,swap,view,"rain-t0.ppm");
            rain.update(float3(ce),.24f,12.18f,.733563f,1.f);
            capture(engine,renderer,swap,view,"rain-t1.ppm");
            rain.remove(scene);
        }
        scene->remove(lake);
        scene->removeEntities(asset->getEntities(),asset->getEntityCount());
        loader->destroyAsset(asset);
    }
    engine->flushAndWait();
    AssetLoader::destroy(&loader);materials->destroyMaterials();delete materials;delete decoder;
    engine->destroy(lake);em.destroy(lake);engine->destroy(lakeInstance);engine->destroy(lakeMaterial);engine->destroy(lakeVB);engine->destroy(lakeIB);
    scene->remove(lamp);engine->destroy(lamp);em.destroy(lamp);
    scene->remove(sun);engine->destroy(sun);em.destroy(sun);
    scene->setIndirectLight(nullptr);scene->setSkybox(nullptr);
    engine->destroy(indirect);engine->destroy(sky);
    engine->destroy(view);engine->destroy(scene);engine->destroyCameraComponent(cameraEntity);em.destroy(cameraEntity);
    engine->destroy(renderer);engine->destroy(swap);Engine::destroy(&engine);
}
