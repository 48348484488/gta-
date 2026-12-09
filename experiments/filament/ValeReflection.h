#pragma once
// Experimental planar reflection using a separate half-resolution GPU render target.
// Camera reflection follows the Filament rendertarget sample, with oblique water-plane clipping.
#include <filament/Engine.h>
#include <filament/Camera.h>
#include <filament/View.h>
#include <filament/Scene.h>
#include <filament/Renderer.h>
#include <filament/Texture.h>
#include <filament/TextureSampler.h>
#include <filament/RenderTarget.h>
#include <filament/MaterialInstance.h>
#include <utils/EntityManager.h>
#include <cmath>
#include <stdexcept>
class ValeReflection {
    filament::Engine* engine;
    filament::View* view;
    filament::Camera* camera;
    filament::Texture *color,*depth;
    filament::RenderTarget* target;
    utils::Entity entity;
public:
    ValeReflection(filament::Engine* e,filament::Scene* scene,filament::MaterialInstance* lake,unsigned w,unsigned h):engine(e){
        using namespace filament;
        entity=utils::EntityManager::get().create();
        camera=engine->createCamera(entity);
        view=engine->createView();
        view->setScene(scene);view->setCamera(camera);view->setViewport({0,0,w,h});
        view->setPostProcessingEnabled(false);view->setFrontFaceWindingInverted(true);
        view->setShadowingEnabled(false);
        color=Texture::Builder().width(w).height(h).levels(1)
            .usage(Texture::Usage::COLOR_ATTACHMENT|Texture::Usage::SAMPLEABLE)
            .format(Texture::InternalFormat::RGBA8).build(*engine);
        depth=Texture::Builder().width(w).height(h).levels(1)
            .usage(Texture::Usage::DEPTH_ATTACHMENT).format(Texture::InternalFormat::DEPTH24).build(*engine);
        target=RenderTarget::Builder().texture(RenderTarget::AttachmentPoint::COLOR,color)
            .texture(RenderTarget::AttachmentPoint::DEPTH,depth).build(*engine);
        view->setRenderTarget(target);
        TextureSampler sampler(TextureSampler::MinFilter::LINEAR,TextureSampler::MagFilter::LINEAR,TextureSampler::WrapMode::CLAMP_TO_EDGE);
        lake->setParameter("reflectionMap",color,sampler);
        lake->setParameter("reflectionEnabled",0.f);
    }
    void render(filament::Renderer* renderer,const filament::Camera& source){
        using namespace filament::math;
        mat4 reflection;reflection[1][1]=-1.;
        const mat4 model=reflection*source.getModelMatrix();
        camera->setModelMatrix(model);
        mat4 projection=source.getCullingProjectionMatrix();
        const mat4 culling=projection;
        // Keep world y >= 0.02 m, rejecting submerged geometry before rasterization.
        double4 plane=transpose(model)*double4{0.,1.,0.,-.02};
        double4 q=inverse(projection)*double4{plane.x>=0?1.:-1.,plane.y>=0?1.:-1.,1.,1.};
        double denom=dot(plane,q);
        if(std::abs(denom)<1e-8)throw std::runtime_error("Degenerate reflection clip plane");
        double4 row=plane*(2./denom);
        for(int j=0;j<4;j++)projection[j][2]=row[j]-projection[j][3];
        camera->setCustomProjection(projection,culling,source.getNear(),source.getCullingFar());
        camera->setExposure(16.f,1.f/125.f,100.f);
        renderer->renderStandaloneView(view);
        engine->flushAndWait();
    }
    ~ValeReflection(){
        engine->destroy(view);engine->destroy(target);engine->destroy(color);engine->destroy(depth);
        engine->destroyCameraComponent(entity);utils::EntityManager::get().destroy(entity);
    }
    ValeReflection(const ValeReflection&)=delete;
    ValeReflection& operator=(const ValeReflection&)=delete;
};
