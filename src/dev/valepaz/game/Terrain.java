package dev.valepaz.game;

final class Terrain {
    private Terrain() {}

    // x, z, horizontal radii, peak height, heading. Interlocking peaks and shoulders.
    private static final float[][] MASSIFS = {
        {-94,-99,35,34,33,-.31f}, {-67,-106,39,37,53,.36f},
        {-45,-115,26,36,32,.15f}, {-28,-122,30,33,58,-.30f},
        { -6,-115,30,38,47,-.35f}, { 20,-124,37,37,35,.26f},
        { 48,-111,33,30,61,-.30f}, { 69,-103,38,30,45,-.38f},
        { 96,-94,40,33,40,.50f}, {120,-77,30,33,28,.36f},
        {-111,-42,40,48,29,.12f}, {105,-18,35,48,20,.42f},
        {-107,46,43,38,20,-.22f}, {103,62,40,52,29,-.42f},
        {-57,98,51,39,17,.21f}, {51,108,37,48,16,.37f}
    };
    private static final float[][] PATHS = {
        {-26,38,-24,24}, {-24,24,-25.5f,16}, {-25.5f,16,-27,9},
        {-27,9,-29,5}, {-25.5f,16,-19,11}, {-19,11,-15,7},
        {-15,7,-18,-1}, {-18,-1,-21,-9}, {-21,-9,-21,-18},
        {-21,-18,-17,-26}, {-17,-26,-11,-32}, {-11,-32,1,-35},
        {-19,11,-9,10}, {-9,10,2,9}, {2,9,15,8}
    };

    static float height(float x,float z){
        float base=baseHeight(x,z);
        if(Math.abs(x)<=57f&&z>=-48f&&z<=53f)return base;
        return base+Erosion.sample(x,z);
    }
    // Coarse deterministic hydraulic erosion. One lazy startup pass, no per-frame simulation.
    // The inhabited valley, waterfall and lake are masked out.
    private static final class Erosion {
        static final int N=141;
        static final float STEP=2f,ORIGIN=-140f;
        static final float[] DELTA=generate();
        static float mobility(float x,float z,float h){
            float edge=Math.max(smooth(57,77,Math.abs(x)),Math.max(smooth(48,72,-z),smooth(53,76,z)));
            return edge*smooth(6,22,h);
        }
        static float[] generate(){
            int n=N*N;
            float[] original=new float[n],h=new float[n],mask=new float[n],water=new float[n],sediment=new float[n];
            float[] dw=new float[n],ds=new float[n],dh=new float[n];
            for(int j=0;j<N;j++)for(int i=0;i<N;i++){
                int k=j*N+i;float x=ORIGIN+i*STEP,z=ORIGIN+j*STEP;
                original[k]=h[k]=baseHeight(x,z);mask[k]=mobility(x,z,h[k]);
            }
            for(int pass=0;pass<48;pass++){
                java.util.Arrays.fill(dw,0);java.util.Arrays.fill(ds,0);java.util.Arrays.fill(dh,0);
                for(int k=0;k<n;k++)water[k]+=mask[k]*.085f;
                for(int j=1;j<N-1;j++)for(int i=1;i<N-1;i++){
                    int k=j*N+i;if(mask[k]<=.001f)continue;
                    int best=k;float drop=0;
                    for(int dz=-1;dz<=1;dz++)for(int dx=-1;dx<=1;dx++){
                        if(dx==0&&dz==0)continue;
                        int q=k+dz*N+dx;if(mask[q]<=.001f)continue;
                        float fall=(h[k]-h[q])/(dx!=0&&dz!=0?1.4142f:1f);
                        if(fall>drop){drop=fall;best=q;}
                    }
                    float flow=best==k?0:Math.min(water[k]*.72f,drop*.36f);
                    float capacity=flow*Math.min(2.8f,drop/STEP)*1.15f;
                    float exchange=Math.max(-.095f,Math.min(.095f,(capacity-sediment[k])*.28f))*mask[k];
                    exchange=Math.max(exchange,-sediment[k]);
                    exchange=Math.min(exchange,Math.max(0,h[k]-original[k]+2.8f));
                    exchange=Math.max(exchange,Math.min(0,h[k]-original[k]-1.8f));
                    dh[k]-=exchange;ds[k]+=exchange;
                    if(best!=k&&flow>0){
                        float carried=Math.max(0,sediment[k]+exchange)*Math.min(1,flow/Math.max(.0001f,water[k]));
                        dw[k]-=flow;dw[best]+=flow;ds[k]-=carried;ds[best]+=carried;
                    }
                }
                for(int k=0;k<n;k++){
                    h[k]+=dh[k];water[k]=Math.max(0,water[k]+dw[k])*.87f;
                    sediment[k]=Math.max(0,sediment[k]+ds[k]);
                }
            }
            for(int k=0;k<n;k++)h[k]=Math.max(-2.8f,Math.min(1.8f,h[k]-original[k]))*mask[k];
            return h;
        }
        static float sample(float x,float z){
            float u=Math.max(0,Math.min(N-1,(x-ORIGIN)/STEP)),v=Math.max(0,Math.min(N-1,(z-ORIGIN)/STEP));
            int i=Math.min(N-2,(int)u),j=Math.min(N-2,(int)v);
            float a=u-i,b=v-j;
            float edge=Math.max(smooth(57,77,Math.abs(x)),Math.max(smooth(48,72,-z),smooth(53,76,z)));
            return mix(mix(DELTA[j*N+i],DELTA[j*N+i+1],a),mix(DELTA[(j+1)*N+i],DELTA[(j+1)*N+i+1],a),b)*edge;
        }
    }

    private static float baseHeight(float x, float z) {
        float broad = fbm(x*.034f,z*.034f);
        float detail = fbm(8+x*.10f,-9+z*.10f);
        float y = 2.1f + broad * 2.5f + detail * .70f;

        float north = 0;
        if (z < -39 || z > 36 || Math.abs(x) > 56) {
            // Warp in x and z before measuring distance to avoid evenly rounded peaks.
            float px=x+6*fbm(x*.048f,z*.048f);
            float pz=z+6*fbm(52+x*.047f,65+z*.047f);
            for (float[] p : MASSIFS) {
                float dx=px-p[0], dz=pz-p[1];
                if (Math.abs(dx)>64 || Math.abs(dz)>68) continue;
                // Small-angle rotation is sufficient for anisotropic slopes.
                float u=(dx+p[5]*dz)/p[2], v=(dz-p[5]*dx)/p[3];
                float d=(float)Math.sqrt(u*u+v*v);
                float f=1-smooth(.11f,1.55f,d);
                float h=p[4]*f*f*(.95f+.07f*detail);
                // Blend overlapping flanks without adding stacked spike heights.
                if (h > north) north=h+north*.13f; else north+=h*.13f;
            }
            float mask=Math.max(smooth(39,66,-z),Math.max(smooth(36,67,z),smooth(56,82,Math.abs(x))));
            float strata=fbm(-12+x*.22f,25+z*.13f);
            float ridges=1-Math.abs(fbm(80+x*.12f,15+z*.16f));
            // Broad shoulders plus oblique, warped erosion gullies; restricted to high terrain.
            float warp=fbm(x*.064f+71,z*.064f-31);
            float grooves=1-Math.abs(fbm((x+z*.43f)*.105f+warp*.65f, (z-x*.31f)*.045f+warp*.35f));
            float erosion=smooth(.54f,.91f,grooves);
            float ledges=fbm(x*.16f+z*.09f+11,z*.075f-31);
            float alpine=smooth(12,36,north);
            float fold=fbm(x*.053f+91,z*.064f-73);
            float channel=1-Math.abs(fbm((x+z*.61f)*.072f+fold*1.1f+15,(z-x*.23f)*.036f+fold*.6f));
            float spur=fbm(x*.092f-z*.043f+40,z*.088f+x*.019f-27);
            float bench=fbm(x*.042f+z*.071f+88,z*.031f-32);
            // A warped ridge field on the distant massifs, with rounded erosion cuts.
            // Preserve the walkable central valley and the existing terrain grid.
            float qx=x*.083f+fold*.58f,qz=z*.071f+warp*.53f;
            float foldRidge=1-Math.abs(fbm(qx+19,qz-51));
            float cliff=fbm(x*.11f+z*.041f,y*.025f+z*.083f);
            float high=smooth(24,47,north);
            float geological=alpine*(spur*4.0f+bench*2.6f-3.1f*smooth(.59f,.95f,channel))
                +high*(2.8f*(foldRidge-.55f)+1.25f*cliff);
            y += mask * (north + (detail*3.0f+strata*2.25f+(ridges-.72f)*3.2f)*smooth(4,32,north)
                + alpine*(ledges*4.4f-erosion*5.2f+2.0f)+geological);
        }
        float clearing = smooth(.58f,1.22f,(float)Math.sqrt(sq((x+28)/15)+sq((z-12)/26)));
        y = mix(1.8f+detail*.13f,y,clearing);

        float shore = radius(x,z);
        if (shore < 1.27f) {
            if (shore < 1) {
                return -5.1f * (1-shore) * (.55f+.45f*(1-shore)) + detail*.16f*(1-shore);
            }
            float t=smooth(1,1.25f,shore);
            y=mix((shore-1)*2.5f,Math.max(y,1.04f),t);
        }
        return y+Waterfall.ridge(x,z);
    }

    // Exposed to other scene builders if they need a vegetation mask.
    static float radius(float x, float z) {
        float dx=(x-10)/27, dz=(z+13)/17;
        float warp=.024f*fbm(18+x*.16f,27+z*.16f);
        return (float)Math.sqrt(dx*dx+dz*dz)+warp;
    }

    private static final float[] GRID_X=axis(-140,-42,45,140),GRID_Z=axis(-140,-39,40,140);
    private static int cell(float[] a,float v){int lo=0,hi=a.length-1;while(hi-lo>1){int m=(lo+hi)/2;if(a[m]<=v)lo=m;else hi=m;}return lo;}
    // Lazy immutable grid: height is deterministic and must never be recomputed for every collision query.
    private static final class Heights {
        static final float[][] VALUES=compute();
        private static float[][] compute(){
            float[][] grid=new float[GRID_X.length][GRID_Z.length];
            for(int i=0;i<GRID_X.length;i++)for(int j=0;j<GRID_Z.length;j++)grid[i][j]=height(GRID_X[i],GRID_Z[j]);
            return grid;
        }
    }
    static float surfaceUncached(float x,float z){return surfaceAt(x,z,false);}
    // Interpolate the exact triangle rendered by the shared terrain grid; no floating props on slopes.
    static float surface(float x,float z){return surfaceAt(x,z,true);}
    private static float surfaceAt(float x,float z,boolean cached){
        int i=cell(GRID_X,x),j=cell(GRID_Z,z);float x0=GRID_X[i],x1=GRID_X[i+1],z0=GRID_Z[j],z1=GRID_Z[j+1];
        float u=clamp((x-x0)/(x1-x0)),v=clamp((z-z0)/(z1-z0));
        float[][] grid=cached?Heights.VALUES:null;
        float a=cached?grid[i][j]:height(x0,z0),b=cached?grid[i][j+1]:height(x0,z1),c=cached?grid[i+1][j+1]:height(x1,z1),d=cached?grid[i+1][j]:height(x1,z0);
        if(((i+j)&1)==0)return v>=u?a*(1-v)+b*(v-u)+c*u:a*(1-u)+c*v+d*(u-v);
        return u+v<=1?a*(1-u-v)+b*v+d*u:b*(1-u)+c*(u+v-1)+d*(1-v);
    }
    // Planar water over actual grid depressions. The surrounding 8 vertices
    // are higher than the water plane, so the terrain clips each puddle naturally.
    static float[][] puddleSites(){
        java.util.ArrayList<float[]> sites=new java.util.ArrayList<>();
        float[][] h=Heights.VALUES;
        for(int i=3;i<GRID_X.length-3;i++)for(int j=3;j<GRID_Z.length-3;j++){
            float x=GRID_X[i],z=GRID_Z[j],y=h[i][j];
            if(x< -68||x>68||z< -60||z>60||y<.2f||y>18||radius(x,z)<1.17f||Waterfall.channel(x,z,4f))continue;
            if(Math.abs(x+29)<10&&z>-8&&z<13)continue;
            boolean spaced=true;
            for(float[] s:sites)if(Math.hypot(x-s[5],z-s[6])<6){spaced=false;break;}
            if(!spaced)continue;
            for(int ring=1;ring<=3;ring++){
                float rim=Float.POSITIVE_INFINITY;
                for(int dx=-ring;dx<=ring;dx++)for(int dz=-ring;dz<=ring;dz++)
                    if(Math.abs(dx)==ring||Math.abs(dz)==ring)rim=Math.min(rim,h[i+dx][j+dz]);
                float depth=Math.min(.075f,(rim-y)*.65f);
                if(depth<.004f)continue;
                float x0=GRID_X[i-ring],x1=GRID_X[i+ring],z0=GRID_Z[j-ring],z1=GRID_Z[j+ring];
                if(x1-x0>12||z1-z0>12)continue;
                sites.add(new float[]{x0,z0,x1,z1,y+depth,x,z,depth});
                break;
            }
            if(sites.size()>=48)return sites.toArray(new float[0][]);
        }
        return sites.toArray(new float[0][]);
    }
    static void build(Mesh m) {
        // 1.2m sampling at the lake and trail, 3m farther away; a shared grid avoids seams.
        float[] xs=GRID_X;
        float[] zs=GRID_Z;
        float[][] ys=Heights.VALUES;
        // Shared vertex colours and smooth terrain normals eliminate square trail tiles.
        float[][][] colors=new float[xs.length][zs.length][3];
        for(int i=0;i<xs.length;i++) for(int j=0;j<zs.length;j++) {
            float x=xs[i],z=zs[j],y=ys[i][j],e=.45f;
            float dx=(height(x+e,z)-height(x-e,z))/(2*e);
            float dz=(height(x,z+e)-height(x,z-e))/(2*e);
            float slope=(float)Math.sqrt(dx*dx+dz*dz);
            float[] c=colors[i][j];color(x,z,y,slope,c);
            float lambert=(.42f*dx+.28f+.86f*dz)/(float)Math.sqrt(1+dx*dx+dz*dz);
            // Curvature-based ambient cavity shading, independent of moving sunlight.
            float cavity=(height(x-1.7f,z)+height(x+1.7f,z)+height(x,z-1.7f)+height(x,z+1.7f)-4*y)*.25f;
            // Approximate ambient occlusion from the surrounding terrain horizon.
            // Evaluate on the shared height grid once, never per fragment or frame.
            float horizon=0;
            for(int az=0;az<8;az++){
                double angle=az*Math.PI*.25;
                float vx=(float)Math.cos(angle),vz=(float)Math.sin(angle);
                float obstruction=0;
                for(int ring=1;ring<=3;ring++){
                    float reach=ring*2.6f;
                    float rise=sampleGrid(xs,zs,ys,x+vx*reach,z+vz*reach)-y;
                    obstruction=Math.max(obstruction,rise/reach-vx*dx-vz*dz);
                }
                horizon+=smooth(.10f,.90f,obstruction);
            }
            float ao=1-.19f*horizon/8;
            float k=(.90f+.10f*Math.max(-.4f,lambert))*(1-.14f*smooth(.10f,1.35f,cavity))*ao;
            for(int l=0;l<3;l++)c[l]*=k;
        }
        for(int i=0;i<xs.length-1;i++) for(int j=0;j<zs.length-1;j++) {
            int[][] corners=((i+j)&1)==0 ? new int[][]{{i,j},{i,j+1},{i+1,j+1},{i,j},{i+1,j+1},{i+1,j}} :
                new int[][]{{i,j},{i,j+1},{i+1,j},{i,j+1},{i+1,j+1},{i+1,j}};
            for(int[] v:corners){int u=v[0],w=v[1];float[] c=colors[u][w];m.vertex(xs[u],ys[u][w],zs[w],c[0],c[1],c[2]);}
        }
    }

    private static float sampleGrid(float[] xs,float[] zs,float[][] heights,float x,float z){
        int i=cell(xs,x),j=cell(zs,z);
        float u=clamp((x-xs[i])/(xs[i+1]-xs[i])),v=clamp((z-zs[j])/(zs[j+1]-zs[j]));
        return mix(mix(heights[i][j],heights[i+1][j],u),mix(heights[i][j+1],heights[i+1][j+1],u),v);
    }

    private static void color(float x,float z,float y,float slope,float[] out) {
        float macro=fbm(-27+x*.058f,47+z*.058f);
        float foliage=fbm(4+x*.14f,57+z*.14f);
        float fleece=macro*.8f+foliage*.2f;
        float r=.257f+fleece*.105f, g=.372f+fleece*.110f, b=.220f+fleece*.067f;
        float rock=smooth(.53f,1.65f,slope)*smooth(5,21,y);rock=Math.max(rock,smooth(.7f,3.5f,Waterfall.ridge(x,z))*.84f);
        float seams=fbm(x*.16f+z*.09f+11,z*.075f-31);
        rock=Math.max(rock,smooth(26,48,y)*(.76f+.20f*seams));
        float stratum=fbm(x*.058f+z*.032f,y*.16f+z*.025f);
        float mineral=fbm(x*.095f+78,z*.081f-25);
        // Continuous geological bands follow elevation instead of polygon boundaries.
        float layers=.5f+.5f*(float)Math.sin(y*.84f+x*.035f+z*.026f+stratum*1.8f);
        float fractured=fbm(x*.21f+y*.05f+13,z*.19f-11);
        stratum=.52f*stratum+.30f*(layers-.5f)+.18f*fractured;
        r=mix(r,.375f+macro*.070f+seams*.035f+stratum*.035f+mineral*.025f,rock);
        g=mix(g,.376f+macro*.068f+seams*.027f+stratum*.030f,rock);
        b=mix(b,.363f+macro*.080f+seams*.021f+stratum*.025f-mineral*.015f,rock);
        float gravel = (1-smooth(1.025f,1.16f,radius(x,z)+foliage*.034f));
        float trailDist=pathDistance(x,z);
        float trail=(1-smooth(.65f,1.65f,trailDist+foliage*.45f+fbm(x*.52f,z*.52f)*.28f))*.89f;
        float dry=Math.max(gravel,trail);
        float wet = smooth(-.22f,.46f,y);
        r=mix(r,mix(.272f,.521f,wet)+foliage*.072f,dry);
        g=mix(g,mix(.312f,.464f,wet)+foliage*.061f,dry);
        b=mix(b,mix(.249f,.327f,wet)+foliage*.046f,dry);
        out[0]=r; out[1]=g; out[2]=b;
    }

    static float pathDistance(float x,float z) {
        float best=5000;
        for(float[] p:PATHS) {
            float dx=p[2]-p[0], dz=p[3]-p[1];
            float t=clamp(((x-p[0])*dx+(z-p[1])*dz)/(dx*dx+dz*dz));
            best=Math.min(best,sq(x-p[0]-t*dx)+sq(z-p[1]-t*dz));
        }
        return (float)Math.sqrt(best);
    }

    private static float[] axis(float lo,float a,float b,float hi) {
        int left=(int)Math.ceil((a-lo)/2.8f), mid=(int)Math.ceil((b-a)/.78f), right=(int)Math.ceil((hi-b)/2.8f);
        float[] coords=new float[left+mid+right+1]; int c=0;
        for(int i=0;i<left;i++) coords[c++]=mix(lo,a,i/(float)left);
        for(int i=0;i<mid;i++) coords[c++]=mix(a,b,i/(float)mid);
        for(int i=0;i<=right;i++) coords[c++]=mix(b,hi,i/(float)right);
        return coords;
    }

    private static float fbm(float x,float z) {
        return noise(x,z)*.60f+noise(x*2.03f+8,z*2.09f-9)*.28f+noise(x*4.13f-1,z*4.21f+7)*.12f;
    }
    private static float noise(float x,float z) {
        int i=(int)Math.floor(x),j=(int)Math.floor(z);
        float u=smooth(0,1,x-i),v=smooth(0,1,z-j);
        return mix(mix(hash(i,j),hash(i+1,j),u),mix(hash(i,j+1),hash(i+1,j+1),u),v);
    }
    private static float hash(int x,int z) {
        int s=(x*0x2c1b3c6d)^(z*0x297a2d39)^0x95a946a7;
        s ^= s >>> 16; s *= 0x7feb352d; s ^= s >>> 15; s *= 0x846ca68b; s ^= s >>> 16;
        return (s >>> 8) * (2f/16777215)-1;
    }
    private static float smooth(float a,float b,float x) {float t=clamp((x-a)/(b-a));return t*t*(3-2*t);}
    private static float clamp(float x){return Math.max(0,Math.min(1,x));}
    private static float mix(float a,float b,float t){return a+(b-a)*t;}
    private static float sq(float x){return x*x;}
}
