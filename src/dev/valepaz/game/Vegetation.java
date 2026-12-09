package dev.valepaz.game;

import java.util.Random;

final class Vegetation {
    private static final float TAU=6.2831853f;
    private static float rand(Random r,float lo,float hi){ return lo+(hi-lo)*r.nextFloat(); }
    private static boolean open(float x,float z,float margin){
        if(Waterfall.channel(x,z,margin+.65f))return false;
        float dx=x+29, dz=z-2;
        if(dx*dx+dz*dz<(8+margin)*(8+margin)) return false;
        dx=x+24; dz=z-24;
        if(dx*dx+dz*dz<(4.6f+margin)*(4.6f+margin)) return false;
        return !(z>=0 && z<=27 && Math.abs(x-(-29+z*.20f))<1.65f+margin);
    }
    private static float lake(float x,float z) {
        return Terrain.radius(x,z);
    }
    static int build(Mesh m){return build(m,false);}
    static int build(Mesh m,boolean uvMaterials){return build(m,uvMaterials,false);}
    static int build(Mesh m,boolean uvMaterials,boolean photoTrees){
        m.uvMaterials=uvMaterials;m.photoTrees=photoTrees;
        Random rng=new Random(64998562L);
        // Deliberately frame the meadow without blocking the cabin and lake at the start.
        float[][] anchors={{-35,22,7.8f},{-16,14,6.3f},{-42,5,8.2f},{-16,36,7.1f},
              {-37,33,8.8f},{-3,11,5.9f},{11,12,7.5f},{-31,-11,7.9f},
              {-26,-20,6.4f},{37,4,7.4f},{41,-19,7.5f},{-18,-32,6.5f}};
        for(float[] a:anchors) if(Terrain.surface(a[0],a[1])>.20f && lake(a[0],a[1])>1.05f)
            leafTree(m,rng,a[0],a[1],a[2]);
        float[] px=new float[400], pz=new float[400];
        int count=0;
        for(int t=0;t<3300&&count<250;t++){
            float x=rand(rng,-133,133), z=rand(rng,-133,133), y=Terrain.surface(x,z);
            if(y<.4f||lake(x,z)<1.072f||!open(x,z,2.8f)||Terrain.pathDistance(x,z)<3.0f)continue;
            if(Math.abs(Terrain.surface(x+.7f,z)-Terrain.surface(x-.7f,z))+Math.abs(Terrain.surface(x,z+.7f)-Terrain.surface(x,z-.7f))>2.3f)continue;
            boolean meadow=x>-51&&x<35&&z>-39&&z<36;
            if(meadow&&rng.nextFloat()<.94f)continue;
            boolean tooClose=false;
            for(int j=0;j<count;j++) {
                float dx=x-px[j],dz=z-pz[j];
                if(dx*dx+dz*dz<21){tooClose=true;break;}
            }
            if(tooClose)continue;
            for(float[] a:anchors)if((x-a[0])*(x-a[0])+(z-a[1])*(z-a[1])<23){tooClose=true;break;}
            if(tooClose)continue;
            px[count]=x;pz[count++]=z;
            if(z<-40 || x<-62 || (x*x+z*z>4500 && rng.nextFloat()<.75f)) pine(m,rng,x,z,rand(rng,5.5f,14));
            else if(rng.nextFloat()>.52f) leafTree(m,rng,x,z,rand(rng,4.7f,8.8f));
            else pine(m,rng,x,z,rand(rng,5,10));
        }
        // Independent RNG preserves the base scatter and makes woodland groves reproducible.
        int groveCount=groves(m,px,pz,count,anchors)-count;
        for(int i=0;i<92;i++){
            float x=rand(rng,-69,61), z=rand(rng,-55,58), y=Terrain.surface(x,z);
            if(y<.22f||!open(x,z,1)||lake(x,z)<1.05f)continue;
            float s=rand(rng,.38f,1.12f);
            for(int j=0;j<3;j++) {
                float ox=rand(rng,-.61f,.61f)*s,oz=rand(rng,-.61f,.61f)*s;
                clump(m,rng,x+ox,Terrain.surface(x+ox,z+oz)+s*.36f,z+oz,s*.68f,s*.58f,s*.56f,6,1,
                    rand(rng,.13f,.21f),rand(rng,.27f,.38f),rand(rng,.095f,.16f));
            }
        }
        for(int i=0;i<4600;i++){
            boolean foreground=i>=2800;
            float x=foreground?rand(rng,-44,2):rand(rng,-70,65);
            float z=foreground?rand(rng,10,40):rand(rng,-56,62);
            float y=Terrain.surface(x,z);
            if(y<.10f||!open(x,z,0)||lake(x,z)<1.00f||Terrain.pathDistance(x,z)<1.05f)continue;
            boolean reeds=lake(x,z)<1.081f && y<1.2f;
            float h=reeds?rand(rng,.48f,.95f):rand(rng,.18f,.52f);
            float green=rand(rng,.31f,.51f);
            for(int j=0;j<(reeds?5:3);j++){
                float a=rand(rng,0,TAU);
                blade(m,x+rand(rng,-.22f,.22f),y-.035f,z+rand(rng,-.22f,.22f),
                    a,rand(rng,.52f,1)*h,rand(rng,.028f,.070f),green,reeds);
            }
            if(!reeds && i%12==0) flower(m,x,y,z,h*.83f,i%4==0);
        }
        // Dense patches of low meadow grass close to the starting trail.
        // Independent RNG; reserve at most 5400 vertices.
        Random meadow=new Random(86231);
        int patches=0;
        for(int i=0;i<1900&&patches<300;i++){
            float x=rand(meadow,-44,1),z=rand(meadow,8,40);
            if(!groundOK(x,z)||Math.sin(x*.73+z*.47)+Math.cos(z*.81-x*.38)<.05)continue;
            for(int k=0;k<2;k++){
                float gx=x+rand(meadow,-.14f,.14f),gz=z+rand(meadow,-.14f,.14f);
                if(!groundOK(gx,gz))continue;
                blade(m,gx,Terrain.surface(gx,gz),gz,rand(meadow,0,TAU),rand(meadow,.085f,.23f),rand(meadow,.035f,.065f),rand(meadow,.29f,.43f),false);
            }
            patches++;
        }
        // Reed clusters hug the shoreline rather than being uniformly scattered in the grass.
        for(int i=0;i<180;i++){
            float a=rand(rng,0,TAU), q=rand(rng,1.005f,1.10f);
            float x=10+(float)Math.cos(a)*27*q,z=-13+(float)Math.sin(a)*17*q;
            float y=Terrain.surface(x,z);
            if(y<.02f||y>1.6f||!open(x,z,0))continue;
            for(int j=0;j<5;j++)
                blade(m,x+rand(rng,-.34f,.34f),y-.03f,z+rand(rng,-.34f,.34f),
                    rand(rng,0,TAU),rand(rng,.42f,1.04f),rand(rng,.019f,.048f),rand(rng,.32f,.47f),true);
        }
        // Small clustered shoreline plants; use a separate seed and hard cap.
        // At most 90 * 3 * 9 = 2430 additional vertices.
        Random wetland=new Random(98061);
        int tufts=0;
        for(int i=0;i<1000&&tufts<90;i++){
            float a=rand(wetland,0,TAU),q=rand(wetland,1.022f,1.13f);
            float x=10+(float)Math.cos(a)*27*q,z=-13+(float)Math.sin(a)*17*q;
            if(Terrain.pathDistance(x,z)<1.8f||!open(x,z,.4f))continue;
            float y=Terrain.surface(x,z);
            if(y<.09f||y>1.6f||Math.sin(a*9+.6)+.4*Math.cos(a*17)<-.15)continue;
            float h=rand(wetland,.22f,.47f);
            for(int j=0;j<3;j++){
                float grassX=x+rand(wetland,-.15f,.15f),grassZ=z+rand(wetland,-.15f,.15f);
                if(Terrain.surface(grassX,grassZ)<.035f)continue;
                blade(m,grassX,y,grassZ,rand(wetland,0,TAU),h*rand(wetland,.6f,1.1f),rand(wetland,.022f,.043f),rand(wetland,.34f,.52f),false);
            }
            tufts++;
        }
        // Pebbles and exposed rock break up the clean banks.
        int detailedRocks=0;
        Mesh discardRock=new Mesh();
        for(int i=0;i<270;i++){
            float a=rand(rng,0,TAU),q=rand(rng,.995f,1.16f);
            float x=10+(float)Math.cos(a)*27*q,z=-13+(float)Math.sin(a)*17*q;
            float y=Terrain.surface(x,z);if(y<-.12f||y>2.2f||!open(x,z,0))continue;
            float k=rand(rng,.09f,.46f),tone=rand(rng,.25f,.43f);
            float sz=k*rand(rng,.75f,1.38f);
            if(k>=.35f)m.obstacle(x,z,k*.85f,sz*.85f);
            if(detailedRocks<12&&x<5&&z>-19&&k>.26f){
                // Consume the exact old random sequence so unrelated vegetation is unchanged.
                discardRock.clear();
                clump(discardRock,rng,x,y+k*.13f,z,k,k*.49f,sz,7,2,tone,tone*.96f,tone*.86f);
                m.implicit(x,Math.max(y+k*.28f,rootBase(x,z,k*.50f,.02f)+k*.34f),z,k,k*.49f,sz,Mesh.ROCK,7,12,tone,tone*.96f,tone*.86f,i*.73);
                detailedRocks++;
                if(Boolean.getBoolean("vale.visualRock"))System.out.println("implicit rock "+x+" "+(y+k*.28f)+" "+z+" "+k);
            }else clump(m,rng,x,y+k*.13f,z,k,k*.49f,sz,7,2,tone,tone*.96f,tone*.86f);
        }

        understory(m,new Random(60631));
        Random bank=new Random(802608);
        for(int i=0;i<48;i++){
            float z=rand(bank,-40.8f,-29.9f), side=i%2==0?-1:1;
            float size=rand(bank,.32f,1.15f),x=Waterfall.center(z)+side*(Waterfall.width(z)+size*.85f+rand(bank,.22f,2.1f));
            float y=Terrain.surface(x,z)-size*.43f,tone=rand(bank,.30f,.41f);
            if(size>=.65f)m.obstacle(x,z,size*.80f,size*.65f);
            clump(m,bank,x,y,z,size,size*.84f,size*.78f,9,3,tone*.91f,tone,tone*.81f);
            if(i%3==0)clump(m,bank,x,y+size*.64f,z,size*.69f,size*.23f,size*.55f,7,2,.16f,.29f,.115f);
        }
        for(int i=0;i<145;i++){
            float z=rand(bank,-42,-29.5f),x=Waterfall.center(z)+(i%2==0?-1:1)*rand(bank,2.3f,6.4f);
            if(!groundOK(x,z))continue;
            float y=Terrain.surface(x,z)-.025f;
            for(int j=0;j<3;j++)blade(m,x+rand(bank,-.16f,.16f),y,z+rand(bank,-.16f,.16f),rand(bank,0,TAU),rand(bank,.26f,.68f),.028f,rand(bank,.32f,.49f),false);
        }
        Random stones=new Random(4404);
        for(int i=0;i<170;i++){
            float x=rand(stones,-115,115),z=rand(stones,-125,90),y=Terrain.surface(x,z);
            if(y<5||!open(x,z,3)||lake(x,z)<1.18f||Terrain.pathDistance(x,z)<3)continue;
            float slope=Math.abs(Terrain.surface(x+1,z)-Terrain.surface(x-1,z))+Math.abs(Terrain.surface(x,z+1)-Terrain.surface(x,z-1));
            if(slope<1.1f||slope>2.8f)continue;
            float size=rand(stones,.65f,2.6f),tone=rand(stones,.31f,.44f);
            float sz=size*rand(stones,.6f,1.2f);
            // Anchor the lower half of the boulder to the actual triangle, even downhill.
            float base=rootBase(x,z,Math.max(size,sz)*.70f,size*.20f);
            m.obstacle(x,z,size*.80f,sz*.80f);
            clump(m,stones,x,base,z,size,size*.89f,sz,9,3,tone,tone*.99f,tone*.94f);
        }
        return groveCount;
    }
    // The entire trunk footprint is embedded, not just its center.
    static float rootBase(float x,float z,float radius,float depth){
        float y=Terrain.surface(x,z);
        for(int i=0;i<8;i++){
            float a=i*TAU/8;
            y=Math.min(y,Terrain.surface(x+radius*(float)Math.cos(a),z+radius*(float)Math.sin(a)));
        }
        return y-depth;
    }
    private static int groves(Mesh m,float[] px,float[] pz,int count,float[][] anchors){
        Random r=new Random(100104);int initial=count;
        float[][] centers={{-55,-48},{-79,-55},{45,-48},{66,-67},{-64,55},{61,44},{87,67},{-90,15}};
        for(int i=0;i<3200&&count<initial+64;i++){
            float[] c=centers[i%centers.length];float a=rand(r,0,TAU),d=rand(r,0,17);
            float x=c[0]+(float)Math.cos(a)*d,z=c[1]+(float)Math.sin(a)*d;
            float y=Terrain.surface(x,z);
            if(y<.6f||y>36||x*x+z*z<2700||lake(x,z)<1.2f||!open(x,z,3)||Terrain.pathDistance(x,z)<4)continue;
            if(Math.abs(Terrain.surface(x+.8f,z)-Terrain.surface(x-.8f,z))+Math.abs(Terrain.surface(x,z+.8f)-Terrain.surface(x,z-.8f))>1.7f)continue;
            boolean ok=true;
            for(int j=0;j<count;j++)if((x-px[j])*(x-px[j])+(z-pz[j])*(z-pz[j])<22){ok=false;break;}
            for(float[] q:anchors)if((x-q[0])*(x-q[0])+(z-q[1])*(z-q[1])<28){ok=false;break;}
            if(!ok)continue;
            px[count]=x;pz[count++]=z;
            if(i%5==0)leafTree(m,r,x,z,rand(r,4.4f,7.2f));else pine(m,r,x,z,rand(r,5.0f,10.5f));
        }
        return count;
    }
    private static void blade(Mesh m,float x,float y,float z,float a,float h,float w,float g,boolean reed){
        y=Terrain.surface(x,z)-.035f;
        float patch=.5f+.5f*(float)Math.sin(x*.73f+z*.42f)*(float)Math.cos(z*.61f-x*.18f);
        if(!reed){w*=.46f+.31f*patch;h*=.70f+.55f*patch;}
        m.wind(y,h,reed?.22f:.13f);
        float dx=(float)Math.cos(a),dz=(float)Math.sin(a);
        float curl=.72f+.48f*patch;float tx=x+dx*h*.47f*curl-dz*h*.085f*(patch-.5f),tz=z+dz*h*.47f*curl+dx*h*.085f*(patch-.5f),mx=x+dx*h*.13f,mz=z+dz*h*.13f,my=y+h*.60f;
        float dry=reed?.15f:Math.max(0f,(patch-.62f)*2.3f);
        float r=(reed?.22f:.12f)+dry*.15f,b=(reed?.10f:.075f)+dry*.018f;
        g*=.89f+.13f*patch-dry*.15f;
        if(!reed && (x<-47||x>40||z<-38||z>43)){m.tri(x-dz*w,y,z+dx*w,x+dz*w,y,z-dx*w,tx,y+h,tz,r,g,b);m.wind(0,1,0);return;}
        m.quad(x-dz*w,y,z+dx*w,x+dz*w,y,z-dx*w,mx+dz*w*.54f,my,mz-dx*w*.54f,mx-dz*w*.54f,my,mz+dx*w*.54f,r*.82f,g*.83f,b*.8f);
        m.tri(mx-dz*w*.54f,my,mz+dx*w*.54f,mx+dz*w*.54f,my,mz-dx*w*.54f,tx,y+h,tz,r*1.12f,g*1.12f,b*1.05f);m.wind(0,1,0);
    }
    private static void flower(Mesh m,float x,float y,float z,float h,boolean gold){
        y=Terrain.surface(x,z);
        h=Math.min(.34f,h);
        m.wind(y,h,.13f);
        float r=gold?.74f:.62f,g=gold?.57f:.54f,b=gold?.14f:.69f;
        float lean=.045f*(float)Math.sin(x*7.4f+z*5.1f);
        m.tri(x-.007f,y,z,x+.007f,y,z,x+lean,y+h,z,.19f,.32f,.10f);
        float a=(float)Math.sin(x*3.7f+z*2.1f)*TAU,rad=.023f+.008f*(float)Math.cos(x*8.2f+z);
        for(int k=0;k<5;k++){
            float t=a+k*TAU/5,dx=(float)Math.cos(t),dz=(float)Math.sin(t);
            m.tri(x+lean,y+h,z,x+lean+rad*(dx-dz*.48f),y+h+.004f,z+rad*(dz+dx*.48f),
                x+lean+rad*(dx+dz*.48f),y+h+.009f,z+rad*(dz-dx*.48f),r,g,b);
        }
        m.wind(0,1,0);
    }
    private static void leafTree(Mesh m,Random r,float x,float z,float h){
        m.obstacle(x,z,h*.044f,h*.044f);
        float y=rootBase(x,z,h*.044f*(x*x+z*z<3200?1.40f:1),.24f);
        m.wind(y,h,.38f);
        float dx=rand(r,-.45f,.45f),dz=rand(r,-.45f,.45f);
        if(x*x+z*z<3200) trunk(m,x,y,z,x+dx,y+h*.88f,z+dz,h*.044f,h*.004f,8,.27f,.19f,.12f);
        else limb(m,x,y,z,x+dx,y+h*.88f,z+dz,h*.044f,h*.004f,7,.27f,.19f,.12f);
        float cr=rand(r,.135f,.195f),cg=rand(r,.29f,.39f),cb=rand(r,.09f,.15f);
        float yaw=rand(r,0,TAU);
        boolean near=x*x+z*z<1900;
        Random twig=new Random(Float.floatToIntBits(x)*31L+Float.floatToIntBits(z));
        // Reallocate twig triangles to leaf cards, keeping the total vertex budget.
        Mesh discarded=near?new Mesh():null;
        for(int j=0;j<7;j++){
            float a=yaw+j*TAU/7+rand(r,-.31f,.31f), reach=rand(r,.14f,.27f)*h;
            float tx=x+dx+(float)Math.cos(a)*reach,tz=z+dz+(float)Math.sin(a)*reach;
            float ty=y+h*rand(r,.64f,.83f), heightJitter=rand(r,-.012f,.012f);
            float attach=.32f+j*.055f+heightJitter,by=y+h*attach;
            float u=attach/.88f,phase=(float)Math.sin(x*.33f+z*.57f)*3.14f;
            float bend=x*x+z*z<3200?(float)Math.sin(u*3.14159f)*h*.044f*1.07f:0;
            float bx=x+dx*u+bend*(float)Math.cos(phase),bz=z+dz*u+bend*(float)Math.sin(phase);
            ty=Math.max(ty,by+h*.13f);
            float mx=bx+(tx-bx)*.47f,mz=bz+(tz-bz)*.47f,my=by+(ty-by)*.62f;
            float radius=h*(.011f-j*.00065f);
            limb(m,bx,by,bz,mx,my,mz,radius,radius*.56f,5,.29f,.205f,.13f);
            limb(m,mx,my,mz,tx,ty,tz,radius*.56f,radius*.19f,5,.29f,.205f,.13f);
            float k=rand(r,.83f,1.16f);
            clump(m,r,tx,ty,tz,rand(r,.13f,.21f)*h*(near?.58f:1),rand(r,.15f,.22f)*h*(near?.67f:1),rand(r,.13f,.20f)*h*(near?.58f:1),
                (x*x+z*z<3200?10:7),(x*x+z*z<3200?3:2),cr*k,cg*k,cb*k);
            if(near) for(int q=0;q<3;q++){
                float angle=a+(q-1)*.76f, spread=h*.09f;
                float ex=tx+(float)Math.cos(angle)*spread,ez=tz+(float)Math.sin(angle)*spread,ey=ty+h*rand(twig,-.025f,.09f);
                limb(m,tx,ty,tz,ex,ey,ez,h*.0019f,h*.0006f,4,.27f,.19f,.11f);
                float tint=rand(twig,.90f,1.15f);
                discarded.clear();
                clump(discarded,twig,ex,ey,ez,h*.063f,h*.070f,h*.060f,7,2,cr*k*tint,cg*k*tint,cb*k*tint);
                // Retain a smaller opaque core for coarse distance rendering.
                clump(m,new Random(Float.floatToIntBits(ex)*31L+Float.floatToIntBits(ez)),ex,ey,ez,h*.042f,h*.048f,h*.044f,5,1,cr*k*tint,cg*k*tint,cb*k*tint);
                foliageSpray(m,twig,ex,ey,ez,h*.139f,cr*k,cg*k,cb*k,25);
            }
        }
        clump(m,r,x+dx,y+h*.89f,z+dz,h*(near?.17f:.23f),h*(near?.18f:.23f),h*(near?.16f:.21f),(x*x+z*z<3200?15:9),(x*x+z*z<3200?4:2),cr*1.07f,cg*1.07f,cb*1.07f);
        if(near)foliageSpray(m,twig,x+dx,y+h*.96f,z+dz,h*.20f,cr,cg,cb,32);
        m.wind(0,1,0);
    }
    private static void pine(Mesh m,Random r,float x,float z,float h){
        m.obstacle(x,z,h*.026f,h*.026f);
        float y=rootBase(x,z,h*.026f*(x*x+z*z<3200?1.40f:1),.38f);
        Mesh output=m;
        boolean photo=m.photoTrees&&x*x+z*z>8000;
        // Generate into a scratch mesh to preserve the original RNG sequence and all scatter.
        if(photo)m=new Mesh();
        m.wind(y,h,.34f);
        if(x*x+z*z<3200) trunk(m,x,y,z,x+.10f,y+h*.85f,z,h*.026f,h*.008f,7,.26f,.18f,.115f);
        else limb(m,x,y,z,x+.10f,y+h*.85f,z,h*.026f,h*.008f,6,.26f,.18f,.115f);
        float base=rand(r,.15f,.23f)*h, yaw=rand(r,0,TAU);
        float tone=rand(r,.83f,1.13f);
        boolean distant=x*x+z*z>5200;
        int layers=distant?4:7+(int)(r.nextFloat()*3), n=distant?8:14;
        Random boughs=new Random(0x6a23L+Float.floatToIntBits(x)*37L+Float.floatToIntBits(z));
        for(int t=0;t<layers;t++){
            float progress=t/(float)layers;
            float radius=base*(1-progress*.82f)*rand(r,.87f,1.09f);
            float level=y+h*(.22f+progress*.70f), peak=Math.min(y+h,level+h*(.31f-progress*.14f));
            float[][] rim=new float[n][3], middle=new float[n][3];
            for(int j=0;j<n;j++){
                float a=yaw+j*TAU/n+t*.39f;
                float k=radius*rand(r,.81f,1.13f)*(j%2==0?1.04f:.86f);
                float c=(float)Math.cos(a),d=(float)Math.sin(a);
                rim[j][0]=x+k*c;rim[j][1]=level+h*rand(r,-.029f,.025f);rim[j][2]=z+k*d;
                middle[j][0]=x+k*c*.60f;middle[j][1]=level+(peak-level)*.39f;middle[j][2]=z+k*d*.60f;
            }
            // Individual tapered boughs, staggered around the trunk rather than concentric cones.
            boolean close=x*x+z*z<2600;
            if(!distant){
                int branches=close?6:5;
                for(int j=0;j<branches;j++){
                    float a=yaw+j*TAU/branches+t*2.39996f+rand(boughs,-.26f,.26f);
                    float dx=(float)Math.cos(a),dz=(float)Math.sin(a);
                    float reach=radius*rand(boughs,.72f,1.25f),by=level+h*rand(boughs,.018f,.067f);
                    float ex=x+dx*reach,ez=z+dz*reach,ey=by+h*rand(boughs,-.068f,.018f);
                    if(close)limb(m,x,by,z,ex,ey,ez,h*.0048f*(1-progress*.75f),h*.0009f,4,.25f,.18f,.11f);
                    for(int k=1;k<=(close?3:2);k++){
                        float u=k*.27f,bx=x+dx*reach*u,bz=z+dz*reach*u,cy=by+(ey-by)*u;
                        float side=reach*(.33f-.066f*k);
                        for(int sign=-1;sign<=1;sign+=2){
                            float tx=bx+dx*reach*.24f-dz*side*sign,tz=bz+dz*reach*.24f+dx*side*sign;
                            float shade=tone*rand(boughs,.78f,1.22f);
                            if(close)needleFan(m,bx,cy,bz,tx,cy+h*.018f,tz,side*.46f,.105f*shade,.255f*shade,.132f*shade);else needleSilhouette(m,bx,cy,bz,tx,cy+h*.018f,tz,side*.46f,.105f*shade,.255f*shade,.132f*shade);
                        }
                    }
                    if(close)needleFan(m,x+dx*reach*.57f,by+(ey-by)*.57f,z+dz*reach*.57f,ex,ey+h*.032f,ez,reach*.09f,.13f*tone,.29f*tone,.14f*tone);
                }
                // Smaller irregular central foliage, leaving visible gaps around the boughs.
                for(int j=0;j<n;j++){
                    rim[j][0]=x+(rim[j][0]-x)*.46f;rim[j][2]=z+(rim[j][2]-z)*.46f;
                    middle[j][0]=x+(middle[j][0]-x)*.51f;middle[j][2]=z+(middle[j][2]-z)*.51f;
                    middle[j][1]=level+(peak-level)*.24f;
                }
                peak=level+(peak-level)*.55f;
            }
            for(int j=0;j<n;j++){
                float[] u=rim[j],v=rim[(j+1)%n],a=middle[j],b=middle[(j+1)%n];
                float k=tone*rand(r,.87f,1.13f)*(1+t*.027f);
                if(distant){
                    // Two crossed silhouette triangles per radial bough: same count as old cone wedges.
                    float rx=u[0]-x,rz=u[2]-z,az=yaw+j*TAU/n+t*.39f;
                    float spread=radius*.24f;
                    float sx=(float)Math.cos(az+TAU*.25f)*spread,sz=(float)Math.sin(az+TAU*.25f)*spread;
                    float by=level+h*.045f;
                    float ex=x+rx*1.04f,ez=z+rz*1.04f,ey=u[1]+h*.01f*(j%3-1);
                    m.tri(x+rx*.22f+sx,by,z+rz*.22f+sz,x+rx*.34f-sx,by+h*.035f,z+rz*.34f-sz,ex,ey,ez,.11f*k,.28f*k,.14f*k);
                    m.tri(x+rx*.09f,by+h*.075f,z+rz*.09f,x+rx*.30f,by-h*.025f,z+rz*.30f,ex,ey,ez,.10f*k,.245f*k,.13f*k);
                    continue;
                }
                else {m.tri(u[0],u[1],u[2],x+.08f,peak,z-.08f,v[0],v[1],v[2],.112f*k,.278f*k,.151f*k);}
                m.tri(v[0],v[1],v[2],x,level+h*.05f,z,u[0],u[1],u[2],.074f*k,.179f*k,.095f*k);
            }
        }
        m.wind(0,1,0);
        if(photo)photoConifer(output,x,y,z,h,yaw,((Float.floatToIntBits(x)^Float.floatToIntBits(z))>>>6)&1);
    }
    // Three intersecting textured silhouettes, 6 triangles total. Fixed distant-zone pilot.
    private static void photoConifer(Mesh m,float x,float y,float z,float h,float yaw,int slot){
        m.wind(y,h,.075f);
        for(int i=0;i<3;i++){
            float angle=yaw+i*TAU/6,dx=(float)Math.cos(angle)*h*.25f,dz=(float)Math.sin(angle)*h*.25f;
            float bottom=y-h*.008f,top=y+h;
            m.vertex(x-dx,bottom,z-dz,-6,0,slot);
            m.vertex(x+dx,bottom,z+dz,-7,0,slot);
            m.vertex(x+dx,top,z+dz,-7,1,slot);
            m.vertex(x-dx,bottom,z-dz,-6,0,slot);
            m.vertex(x+dx,top,z+dz,-7,1,slot);
            m.vertex(x-dx,top,z-dz,-6,1,slot);
        }
        m.wind(0,1,0);
    }


    // Individual folded leaf silhouettes and branch fans, only in the central area.
    private static void foliageSpray(Mesh m,Random r,float x,float y,float z,float radius,float cr,float cg,float cb,int count){
        m.fine(true);
        for(int i=0;i<count;i++){
            float az=rand(r,0,TAU), u=rand(r,-1,1), rr=radius*rand(r,.48f,.82f), flat=(float)Math.sqrt(1-u*u);
            float px=x+(float)Math.cos(az)*rr*flat, pz=z+(float)Math.sin(az)*rr*flat,py=y+u*rr*.65f;
            float a=az+rand(r,-.45f,.45f), dx=(float)Math.cos(a),dz=(float)Math.sin(a),l=radius*rand(r,.13f,.23f),w=l*.46f;
            float k=rand(r,.85f,1.38f)*(u>0?1.08f:.90f);
            // UV packed in a reserved negative red range, preserving 28-byte stride.
            float L=l*(1.92f+.30f*(1-u*u)),W=w*(1.84f+.40f*(1-u*u)),tilt=(u*.82f+.15f)*L;
            float ax=px-dx*L+dz*W,az0=pz-dz*L-dx*W;
            float bx=px+dx*L+dz*W,bz=pz+dz*L-dx*W;
            float cx=px+dx*L-dz*W,cz=pz+dz*L+dx*W;
            float ex=px-dx*L-dz*W,ez=pz-dz*L+dx*W;
            float tone=Math.max(.55f,Math.min(1.45f,k*cg/.34f*(.92f+.12f*(float)Math.sin(az*3+px*.16f))));
            m.vertex(ax,py-tilt-W*.30f,az0,-1,0,tone);
            m.vertex(bx,py+tilt-W*.30f,bz,-2,0,tone);
            m.vertex(cx,py+tilt+W*.30f,cz,-2,1,tone);
            m.vertex(ax,py-tilt-W*.30f,az0,-1,0,tone);
            m.vertex(cx,py+tilt+W*.30f,cz,-2,1,tone);
            m.vertex(ex,py-tilt+W*.30f,ez,-1,1,tone);
        }
        m.fine(false);
    }
    // One triangular silhouette per medium-distance twig; close trees keep folded fans.
    private static void needleSilhouette(Mesh m,float x,float y,float z,float ex,float ey,float ez,float w,float r,float g,float b){
        float dx=ex-x,dz=ez-z,len=Math.max(.001f,(float)Math.sqrt(dx*dx+dz*dz));
        float nx=-dz/len*w,nz=dx/len*w;
        m.tri(x+dx*.25f+nx,y+w*.25f,z+dz*.25f+nz,x+dx*.25f-nx,y,z+dz*.25f-nz,ex,ey,ez,r,g,b);
    }
    private static void needleFan(Mesh m,float x,float y,float z,float ex,float ey,float ez,float w,float r,float g,float b){
        float dx=ex-x,dz=ez-z,len=Math.max(.001f,(float)Math.sqrt(dx*dx+dz*dz));float nx=-dz/len*w,nz=dx/len*w;
        float mx=x+dx*.48f,my=y+(ey-y)*.48f,mz=z+dz*.48f;
        m.tri(x,y,z,mx+nx,my,mz+nz,ex,ey,ez,r,g,b);
        m.tri(x,y,z,ex,ey,ez,mx-nx,my,mz-nz,r*.82f,g*.86f,b*.87f);
        m.tri(x,y,z,mx,my+w*.8f,mz,ex,ey,ez,r*.93f,g*.95f,b);
    }
    private static boolean groundOK(float x,float z){
        float y=Terrain.surface(x,z);
        return y>.12f&&open(x,z,.45f)&&lake(x,z)>1.035f&&Terrain.pathDistance(x,z)>1.65f
            &&Math.abs(Terrain.surface(x+.35f,z)-Terrain.surface(x-.35f,z))+Math.abs(Terrain.surface(x,z+.35f)-Terrain.surface(x,z-.35f))<.55f;
    }
    private static void understory(Mesh m,Random r){
        for(int i=0;i<80;i++){
            float x=rand(r,-46,34),z=rand(r,-41,46);if(!groundOK(x,z))continue;
            float y=Terrain.surface(x,z)-.025f,h=rand(r,.28f,.65f);m.wind(y,h,.15f);
            for(int q=0;q<4;q++){
                float a=q*TAU/4+rand(r,-.3f,.3f),dx=(float)Math.cos(a),dz=(float)Math.sin(a);
                float lastX=x,lastY=y,lastZ=z;
                for(int k=1;k<=5;k++){
                    float u=k/5f, bx=x+dx*h*u,bz=z+dz*h*u,by=y+h*(.25f*u+.56f*(float)Math.sin(u*3.14159f));
                    limb(m,lastX,lastY,lastZ,bx,by,bz,.009f,.006f,3,.22f,.37f,.12f);lastX=bx;lastY=by;lastZ=bz;
                    float len=h*.25f*(1-u*.75f);
                    for(int sign=-1;sign<=1;sign+=2)needleFan(m,bx,by,bz,bx+dx*len*.46f-dz*len*sign,by-.03f,bz+dz*len*.46f+dx*len*sign,len*.28f,.18f,.39f,.12f);
                }
            }
            m.wind(0,1,0);
        }
        // Additional grass in organic patches along the lake and nearby meadow.
        for(int i=0;i<1000;i++){
            float a=rand(r,0,TAU),q=rand(r,1.09f,1.30f);
            float x=10+(float)Math.cos(a)*27*q,z=-13+(float)Math.sin(a)*17*q;
            if(!groundOK(x,z))continue;
            if((float)Math.sin(x*.36f+z*.29f)+(float)Math.cos(z*.51f-x*.13f)<-.30f)continue;
            float y=Terrain.surface(x,z)-.025f,h=rand(r,.19f,.46f),tone=rand(r,.32f,.48f);
            for(int j=0;j<3;j++)blade(m,x+rand(r,-.15f,.15f),y,z+rand(r,-.15f,.15f),rand(r,0,TAU),h*rand(r,.65f,1),rand(r,.018f,.036f),tone,false);
        }
        for(int i=0;i<45;i++){
            float x=rand(r,-45,38),z=rand(r,-40,46);if(!groundOK(x,z))continue;
            float y=Terrain.surface(x,z),size=rand(r,.28f,.98f),tone=rand(r,.30f,.43f);
            clump(m,r,x,y-size*.10f,z,size,size*.69f,size*.76f,9,3,tone,tone*.98f,tone*.89f);
            for(int j=0;j<3;j++){
                float ox=rand(r,-1.3f,1.3f)*size,oz=rand(r,-1.3f,1.3f)*size;
                if(!groundOK(x+ox,z+oz))continue;
                clump(m,r,x+ox,Terrain.surface(x+ox,z+oz),z+oz,size*.38f,size*.29f,size*.35f,6,2,tone*.92f,tone*.94f,tone*.87f);
            }
        }
    }
    private static void clump(Mesh m,Random r,float x,float y,float z,float sx,float sy,float sz,
                              int segments,int rings,float red,float green,float blue){
        // Only the Filament visual export enables this. Preserve original scatter RNG.
        boolean leafy=green>red*1.35f&&green>blue*1.45f;
        float canopyRadius=Math.max(sx,sz);
        boolean detail=m.enhancedFoliage&&leafy&&canopyRadius>=.32f&&x*x+z*z<2600&&m.extraLeafCards<7500;
        float core=detail?(rings==1?.70f:.83f):1f;
        float[][][] pts=new float[rings][segments][3];
        float yaw=rand(r,0,TAU);
        for(int j=0;j<rings;j++){
            float angle=rings==1?1.57f:.72f+j*1.65f/(rings-1);
            float height=(float)Math.cos(angle), radius=(float)Math.sin(angle);
            for(int i=0;i<segments;i++){
                float a=yaw+i*TAU/segments+j*.3f;
                float k=rand(r,.90f,1.10f);
                // Organic asymmetry for foliage only: leave rock footprints unchanged.
                boolean foliage=green>red*1.35f&&green>blue*1.45f;
                float lobes=foliage?Mesh.crownRadius((float)Math.cos(a)*radius,height,(float)Math.sin(a)*radius,yaw):1f;
                pts[j][i][0]=x+(float)Math.cos(a)*sx*radius*k*lobes*core;
                pts[j][i][1]=y+sy*(height+rand(r,-.19f,.19f)+(foliage?.08f*(float)Math.sin(a*2+j*.7f):0f))*core;
                pts[j][i][2]=z+(float)Math.sin(a)*sz*radius*k*lobes*core;
            }
        }
        float tx=x+sx*rand(r,-.24f,.24f)*core,tz=z+sz*rand(r,-.24f,.24f)*core;
        for(int i=0;i<segments;i++){
            int next=(i+1)%segments;
            float[] a=pts[0][i],b=pts[0][next],d=pts[rings-1][i],e=pts[rings-1][next];
            float k=rand(r,.96f,1.15f);
            smoothTri(m,a,new float[]{tx,y+sy*core,tz},b,x,y,z,sx,sy,sz,red,green,blue,k);
            for(int j=0;j<rings-1;j++) {
                float[] v=pts[j][i],w=pts[j][next],q=pts[j+1][next],p=pts[j+1][i];
                k=rand(r,.88f,1.11f);
                smoothTri(m,v,w,q,x,y,z,sx,sy,sz,red,green,blue,k);smoothTri(m,v,q,p,x,y,z,sx,sy,sz,red,green,blue,k);
            }
            k=rand(r,.63f,.83f);
            smoothTri(m,e,new float[]{x,y-sy*core,z},d,x,y,z,sx,sy,sz,red,green,blue,k);
        }
        if(detail){
            int count=Math.min(7500-m.extraLeafCards,rings==1?20:12);
            Random leaves=new Random(0x41feL+Float.floatToIntBits(x)*31L+Float.floatToIntBits(y)*17L+Float.floatToIntBits(z));
            // Folded, alpha-tested leaf sprays break up the opaque core silhouette.
            foliageSpray(m,leaves,x,y,z,canopyRadius,red,green,blue,count);
            m.extraLeafCards+=count;
        }
    }
    // Shared radial lighting across faces; keep geometry irregular without faceted dark triangles.
    private static void smoothTri(Mesh m,float[] a,float[] b,float[] c,float x,float y,float z,float sx,float sy,float sz,float r,float g,float blue,float variation){
        smoothVertex(m,a,x,y,z,sx,sy,sz,r,g,blue,variation);
        smoothVertex(m,b,x,y,z,sx,sy,sz,r,g,blue,variation);
        smoothVertex(m,c,x,y,z,sx,sy,sz,r,g,blue,variation);
    }
    private static void smoothVertex(Mesh m,float[] a,float x,float y,float z,float sx,float sy,float sz,float r,float g,float b,float v){
        float nx=(a[0]-x)/sx,ny=(a[1]-y)/sy,nz=(a[2]-z)/sz;
        float len=Math.max(.001f,(float)Math.sqrt(nx*nx+ny*ny+nz*nz));
        float l=(-.42f*nx+.65f*ny-.63f*nz)/len;
        float k=(.80f+.20f*l)*(.92f+.08f*v);
        if(g>r*1.35f&&g>b*1.45f){
            float tint=.5f+.5f*(float)Math.sin(a[0]*.83f+a[2]*.57f+a[1]*.38f);
            m.vertex(a[0],a[1],a[2],r*k*(.90f+.17f*tint),g*k*(.91f+.11f*tint),b*k*(.91f+.09f*tint));
        }else m.vertex(a[0],a[1],a[2],r*k,g*k,b*k);
    }
    // Connected irregular rings, tapered and curved, embedded at the base.
    private static void trunk(Mesh m,float x,float y,float z,float ex,float ey,float ez,float r0,float r1,int n,float r,float g,float b){
        float[] t={0,.085f,.39f,.71f,1}, scale={1.20f,.89f,.70f,.46f,0};
        float[][][] p=new float[t.length][n][3];
        float phase=(float)Math.sin(x*.33f+z*.57f)*3.14f;
        for(int j=0;j<t.length;j++)for(int i=0;i<n;i++){
            float u=t[j],a=i*TAU/n+phase;
            float rr=j==t.length-1?r1:r0*scale[j];
            rr*=1+.075f*(float)Math.sin(a*3+phase)+.045f*(float)Math.cos(a*2-phase)+.045f*(1-u)*(float)Math.cos(a*4+phase);
            float bend=(float)Math.sin(u*3.14159f)*r0*1.07f;
            p[j][i][0]=x+(ex-x)*u+bend*(float)Math.cos(phase)+rr*(float)Math.cos(a);
            p[j][i][1]=y+(ey-y)*u;
            p[j][i][2]=z+(ez-z)*u+bend*(float)Math.sin(phase)+rr*(float)Math.sin(a);
        }
        for(int j=0;j<t.length-1;j++)for(int i=0;i<n;i++){
            int k=(i+1)%n;float[] a=p[j][i],c=p[j][k],d=p[j+1][k],e=p[j+1][i];
            float tone=.89f+.10f*(float)Math.cos(i*TAU/n+phase)+.045f*(float)Math.sin(i*2.5f);
            if(m.uvMaterials){float u=i/(float)n,v=(i+1)/(float)n;float t0=t[j],t1=t[j+1];
                bark(m,a,u,t0);bark(m,c,v,t0);bark(m,d,v,t1);bark(m,a,u,t0);bark(m,d,v,t1);bark(m,e,u,t1);
            }else m.quad(a[0],a[1],a[2],c[0],c[1],c[2],d[0],d[1],d[2],e[0],e[1],e[2],r*tone,g*tone,b*tone);
        }
    }
    private static void bark(Mesh m,float[] p,float u,float v){m.vertex(p[0],p[1],p[2],-4-u,v,3);}
    private static void limb(Mesh m,float x,float y,float z,float ex,float ey,float ez,
                             float r0,float r1,int n,float r,float g,float b){
        float ux=ex-x,uy=ey-y,uz=ez-z;
        float len=(float)Math.sqrt(ux*ux+uy*uy+uz*uz);
        ux/=len; uy/=len; uz/=len;
        float ax=uy, ay=-ux,az=0;
        float length=(float)Math.sqrt(ax*ax+ay*ay);
        if(length<.001f){ax=1;ay=0;length=1;}
        ax/=length;ay/=length;
        float bx=uy*az-uz*ay,by=uz*ax-ux*az,bz=ux*ay-uy*ax;
        for(int i=0;i<n;i++){
            float a=i*TAU/n,q=(i+1)*TAU/n;
            float ca=(float)Math.cos(a),sa=(float)Math.sin(a),cq=(float)Math.cos(q),sq=(float)Math.sin(q);
            float dx=ax*ca+bx*sa,dy=ay*ca+by*sa,dz=az*ca+bz*sa;
            float fx=ax*cq+bx*sq,fy=ay*cq+by*sq,fz=az*cq+bz*sq;
            float k=.88f+.12f*ca;
            float[] A={x+dx*r0,y+dy*r0,z+dz*r0},B={x+fx*r0,y+fy*r0,z+fz*r0};
            float[] C={ex+fx*r1,ey+fy*r1,ez+fz*r1},D={ex+dx*r1,ey+dy*r1,ez+dz*r1};
            if(m.uvMaterials){
                float u=i/(float)n,v=(i+1)/(float)n;
                float end=Math.min(1f,Math.max(.08f,len*.32f));
                bark(m,A,u,0);bark(m,B,v,0);bark(m,C,v,end);
                bark(m,A,u,0);bark(m,C,v,end);bark(m,D,u,end);
            }else m.quad(A[0],A[1],A[2],B[0],B[1],B[2],C[0],C[1],C[2],D[0],D[1],D[2],r*k,g*k,b*k);
        }
    }
}
