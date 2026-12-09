package dev.valepaz.game;

final class Cabin {
    private final Mesh m;
    private final float x=-29f,z=2f;
    private final float y;
    private final boolean textured;
    private Cabin(Mesh m,boolean textured){ this.m=m;this.textured=textured; y=Terrain.height(x,z)+.38f; }
    static void build(Mesh m){build(m,null);}
    static void build(Mesh m,AssetPack assets){new Cabin(m,assets!=null&&assets.uvAvailable()).make();if(assets==null||!assets.bench(m))beachBench(m); }
    private void box(float a,float b,float c,float w,float h,float d,float r,float g,float k){
        m.box(x+a,y+b,z+c,w,h,d,r,g,k);
    }
    // Low-poly bevels only on major furniture; boards retain straight edges.
    private void board(float a,float b,float c,float w,float h,float d,float r,float g,float k){
        m.woodBoard(x+a,y+b,z+c,w,h,d,r,g,k);
    }
    private void shapedWood(float a,float b,float c,float w,float h,float d,float r,float g,float k){
        m.implicit(x+a,y+b+h*.5f,z+c,w*.5f,h*.5f,d*.5f,Mesh.WOOD,6,12,r,g,k,a+c);
    }
    private void quad(float ax,float ay,float az,float bx,float by,float bz,float cx,float cy,float cz,float dx,float dy,float dz,float r,float g,float b){
        m.quad(x+ax,y+ay,z+az,x+bx,y+by,z+bz,x+cx,y+cy,z+cz,x+dx,y+dy,z+dz,r,g,b);
    }
    private void wood(float a,float b,float c,float w,float h,float d){
        box(a,b,c,w,h,d,.34f,.21f,.12f);
    }
    private void trim(float a,float b,float c,float w,float h,float d){
        box(a,b,c,w,h,d,.49f,.33f,.20f);
    }
    private void stone(float a,float b,float c,float w,float h,float d){
        box(a,b,c,w,h,d,.31f,.32f,.29f);
    }
    // Chamfered eight-sided logs with the same bounds as the original wall pieces.
    private void log(float a,float b,float c,float w,float h,float d,float r,float g,float blue){
        boolean alongX=w>d;float length=alongX?w:d,thickness=alongX?d:w;
        // Slightly asymmetric hewn logs, contained within the previous collision envelope.
        float shift=.035f*(float)Math.sin(a*2.1+b*19+c*.7);
        float[][] section={{-.29f+shift,0},{.29f+shift,0},{.5f,.24f},{.48f,.78f},{.30f-shift,1},{-.30f-shift,1},{-.48f,.77f},{-.5f,.22f}};
        float[][][] v=new float[2][8][3];
        for(int e=0;e<2;e++)for(int j=0;j<8;j++){float u=(e-.5f)*length,t=section[j][0]*thickness;v[e][j]=new float[]{a+(alongX?u:t),b+section[j][1]*h,c+(alongX?t:u)};}
        for(int j=0;j<8;j++){int k=(j+1)%8;float[] A=v[0][j],B=v[1][j],C=v[1][k],D=v[0][k];if(textured){int slot=((int)(b*1000+Math.abs(a*11)+Math.abs(c*7)))%2+1;float v0=.08f+.16f*((j+((int)(b*17)))%4),v1=v0+.16f;mapped(A,0,v0,slot);mapped(B,1,v0,slot);mapped(C,1,v1,slot);mapped(A,0,v0,slot);mapped(C,1,v1,slot);mapped(D,0,v1,slot);}else quad(A[0],A[1],A[2],B[0],B[1],B[2],C[0],C[1],C[2],D[0],D[1],D[2],r,g,blue);}
        for(int e=0;e<2;e++)for(int j=1;j<7;j++){float[] A=v[e][0],B=v[e][j],C=v[e][j+1];m.tri(x+A[0],y+A[1],z+A[2],x+B[0],y+B[1],z+B[2],x+C[0],y+C[1],z+C[2],r*.87f,g*.87f,blue*.87f);}
    }
    private void mapped(float[] p,float u,float v,int slot){m.vertex(x+p[0],y+p[1],z+p[2],-4-u,v,slot);}
    private void make(){make(true);}
    static void buildInteractive(Mesh m,AssetPack assets){new Cabin(m,assets!=null&&assets.uvAvailable()).make(false);if(assets==null||!assets.bench(m))beachBench(m);}
    static final float HINGE_X=-28.33f,HINGE_Z=4.98f,DOOR_LENGTH=1.40f;
    static Mesh doorMesh(){Mesh m=new Mesh();new Cabin(m,false).door();return m;}
    private void door(){
        for(int i=0;i<7;i++)box(.67f,.16f,2.90f-i*.20f,.075f,2.03f,.187f,.29f+(i%3)*.02f,.164f,.079f);
        trim(.67f,.25f,2.31f,.12f,.13f,1.28f);
        trim(.67f,1.86f,2.31f,.12f,.13f,1.28f);
        box(.58f,1.12f,1.78f,.10f,.10f,.078f,.68f,.49f,.21f);
    }
    private void make(boolean staticDoor){
        // Locally gathered stone piers with timber sill beams, rather than a slab.
        for(int a=-1;a<=1;a+=2)for(int b=-1;b<=1;b++){
            float px=a*3.42f,pz=b*2.48f;
            m.implicit(x+px,y-.34f,z+pz,.40f,.31f,.40f,Mesh.ROCK,5,8,.31f,.31f,.27f,px+pz);
        }
        for(int a=-1;a<=1;a+=2)wood(a*3.55f,-.18f,0,.25f,.19f,5.88f);
        for(int b=-1;b<=1;b+=2)wood(0,-.18f,b*2.78f,7.9f,.19f,.25f);
        for(int i=0;i<8;i++){
            stone(-3.5f+i,-.51f,2.97f,.96f,.23f,.15f);
            if(i<7)stone(-3f+i,-.25f,2.97f,.96f,.23f,.15f);
        }
        box(0,0,-2.94f,7.8f,2.94f,.12f,.29f,.17f,.09f);
        for(int sign=-1;sign<=1;sign+=2)box(sign*3.93f,0,0,.14f,2.94f,5.76f,.29f,.17f,.09f);
        for(int i=0;i<14;i++){
            float py=i*.211f;
            float dr=((i*43)%11)*.005f;
            log(0,py,-2.92f,7.9f,.202f,.18f,.32f+dr,.19f+dr*.7f,.105f+dr*.4f);
            for(int sign=-1;sign<=1;sign+=2){
                log(sign*3.9f,py,0,.20f,.202f,5.72f,.35f+dr,.212f+dr*.7f,.119f+dr*.4f);
                if(i>=6&&i<=10){
                    log(sign*1.26f,py,2.91f,.73f,.211f,.18f,.38f+dr,.236f+dr*.7f,.133f+dr*.4f);
                    log(sign*3.59f,py,2.91f,.72f,.211f,.18f,.38f+dr,.236f+dr*.7f,.133f+dr*.4f);
                }else log(sign*2.42f,py,2.91f,3.05f,.211f,.18f,.38f+dr,.236f+dr*.7f,.133f+dr*.4f);
            }
        }
        for(int i=0;i<4;i++){
            float px=(i%2==0?-3.91f:3.91f), pz=(i<2?-2.93f:2.93f);
            wood(px,0,pz,.23f,3f,.22f);
        }
        wood(0,0,2.95f,1.71f,.14f,.18f);
        wood(0,2.22f,2.95f,1.71f,.71f,.19f);
        if(staticDoor)door();
        trim(-.77f,.14f,3.01f,.13f,2.19f,.19f);
        trim(.77f,.14f,3.01f,.13f,2.19f,.19f);
        trim(0,2.25f,3.01f,1.7f,.14f,.19f);
        window(-2.43f); window(2.43f);
        roof();
        porch();
        interior();
    }
    private void interior(){
        // Floor boards, ceiling beams, bed, table, chair and shelving.
        for(int i=0;i<30;i++){
            float width=.245f+.006f*(float)Math.sin(i*7.3f);
            float tone=.30f+.055f*(float)Math.sin(i*2.41f);
            board(-3.78f+i*.257f,.01f,0,width,.09f,5.64f,tone,tone*.67f,tone*.43f);
        }
        for(int i=0;i<6;i++)wood(0,2.76f,-2.4f+i*.96f,7.55f,.18f,.16f);
        shapedWood(-2.56f,.10f,-1.42f,1.38f,.35f,2.12f,.34f,.21f,.12f);
        // Implicit soft surfaces: same footprint, rounded edges and subtle fabric folds.
        // Thin straw-filled sack, worn blanket and a rolled cloth instead of a factory pillow.
        m.implicit(x-2.56f,y+.495f,z-1.42f,.625f,.056f,.995f,Mesh.MATTRESS,10,16,.39f,.34f,.24f,.7);
        m.implicit(x-2.53f,y+.565f,z-.99f,.585f,.030f,.55f,Mesh.BLANKET,12,18,.33f,.29f,.22f,2.7);
        m.implicit(x-2.59f,y+.577f,z-2.14f,.32f,.051f,.125f,Mesh.PILLOW,8,14,.39f,.32f,.22f,4.1);
        for(int i=0;i<4;i++)wood(2.46f+(i%2==0?-.55f:.55f),.10f,-1.36f+(i<2?-.36f:.36f),.10f,.74f,.10f);
        shapedWood(2.46f,.84f,-1.36f,1.43f,.10f,1.03f,.46f,.30f,.17f);
        chair(2.46f,.10f);lantern(2.24f,.94f,-1.36f);
        for(int i=0;i<4;i++)trim(0,.18f+i*.52f,-2.62f,1.58f,.09f,.43f);
        wood(-.77f,.11f,-2.62f,.09f,1.68f,.43f);wood(.77f,.11f,-2.62f,.09f,1.68f,.43f);
    }
    static boolean walkable(float x,float z){return walkable(x,z,1f);}
    static boolean doorBlocks(float x,float z,float open){
        double angle=open*Math.PI*.5;
        float dx=(float)(-DOOR_LENGTH*Math.cos(angle)),dz=(float)(-DOOR_LENGTH*Math.sin(angle));
        float px=x-HINGE_X,pz=z-HINGE_Z;
        float t=Math.max(0,Math.min(1,(px*dx+pz*dz)/(dx*dx+dz*dz)));
        return Math.hypot(px-t*dx,pz-t*dz)<.23f;
    }
    static boolean walkable(float x,float z,float open){
        float a=x+29f,b=z-2f;
        if(Math.abs(a)>4.18f||b>5.48f||b<-3.20f)return true;
        if(Math.abs(a)>3.62f&&Math.abs(b)<3.16f)return false;
        if(b<-2.66f)return false;
        if(b>2.66f&&b<3.25f&&(a<-.62f||a>.43f))return false;
        if(b>3.25f && (Math.abs(a)>3.54f|| (b>4.72f&&Math.abs(a)>1.03f)))return false;
        if(doorBlocks(x,z,open))return false;
        if(a>-3.48f&&a<-1.64f&&b>-2.7f&&b<-.14f)return false;
        if(a>1.52f&&a<3.37f&&b>-2.05f&&b<.54f)return false;
        if(Math.abs(a)<1.01f&&b<-2.15f)return false;
        return true;
    }
    static float floorHeight(float x,float z){
        float a=x+29f,b=z-2f,ground=Terrain.height(x,z),floor=Terrain.height(-29,2)+.48f;
        if(Math.abs(a)<3.85f&&b>-2.9f&&b<5.20f)return Math.max(ground,floor);
        if(Math.abs(a)<1.22f&&b>=5.20f&&b<6.0f)return Math.max(ground,floor-(b-5.20f)*.55f);
        return ground;
    }
    private void window(float a){
        trim(a,1.01f,3.18f,2.01f,.13f,.34f);
        trim(a,2.35f,3.18f,1.87f,.13f,.22f);
        trim(a-.84f,1.13f,3.18f,.12f,1.24f,.19f);
        trim(a+.84f,1.13f,3.18f,.12f,1.24f,.19f);
        wood(a,1.13f,3.19f,.074f,1.24f,.14f);
        wood(a,1.71f,3.19f,1.62f,.072f,.14f);
        for(int s=-1;s<=1;s+=2){
            wood(a+s*1.15f,1.16f,3.12f,.39f,1.15f,.13f);
            for(int i=0;i<7;i++)trim(a+s*1.15f,1.24f+i*.145f,3.20f,.33f,.045f,.045f);
        }
    }
    private static float slope(float a){return 5.06f-Math.abs(a)*.49f;}
    private void roof(){
        for(int s=-1;s<=1;s+=2){
            for(int i=0;i<10;i++){
                float h=2.92f+i*.202f;
                float extent=Math.min(3.9f,(5.06f-h)/.49f);
                box(0,h,s*2.925f,extent*2,.194f,.18f,.36f+(i%3)*.026f,.23f,.136f);
            }
            float e=s*4.66f;
            quad(0,slope(0)-.14f,-3.66f,e,slope(e)-.14f,-3.66f,e,slope(e)-.14f,3.65f,0,slope(0)-.14f,3.65f,.22f,.14f,.088f);
            for(int face=-1;face<=1;face+=2)
                quad(0,5.12f,face*3.66f,e,slope(e)+.06f,face*3.66f,e,slope(e)-.13f,face*3.66f,0,4.92f,face*3.66f,.40f,.262f,.151f);
            for(int i=0;i<13;i++){
                float a=s*i*.358f, c=s*(i+1)*.358f;
                for(int j=-1;j<8;j++){
                    float d=Math.max(-3.65f,-3.65f+j*1.05f+(i%2)*.525f);
                    float f=Math.min(3.65f,-3.65f+(j+1)*1.05f+(i%2)*.525f-.012f);
                    if(f<=d)continue;
                    float v=((i*73+j*17+s*103)&15)*.0038f;
                    if(s>0)quad(a,slope(a)+.033f,d,a,slope(a)+.033f,f,c,slope(c)+.051f,f,c,slope(c)+.051f,d,.235f+v,.168f+v*.65f,.105f+v*.45f);
                    else quad(a,slope(a)+.033f,d,c,slope(c)+.051f,d,c,slope(c)+.051f,f,a,slope(a)+.033f,f,.235f+v,.168f+v*.65f,.105f+v*.45f);
                }
            }
            wood(e,slope(e)-.18f,0,.13f,.20f,7.32f);
        }
        for(int i=0;i<15;i++)box(0,5.046f,-3.43f+i*.49f,.24f,.067f,.47f,.197f,.163f,.122f);
        for(int i=0;i<8;i++){
            float cy=3.86f+i*.16f;
            stone(2.35f,cy,-1.34f,.74f,.151f,.70f);
            float off=(i%2)*.16f;
            box(2.10f+off,cy,-.984f,.32f,.143f,.022f,.42f,.38f,.30f);
        }
        stone(2.35f,5.12f,-1.34f,.91f,.127f,.89f);
        box(2.35f,5.24f,-1.34f,.64f,.065f,.65f,.19f,.17f,.13f);
    }
    private void porch(){
        for(int i=0;i<24;i++){
            float v=.015f*(i%4);
            board(-3.84f+i*.333f,-.045f,4.06f,.319f,.13f,2.32f,.37f+v,.23f+v,.138f+v);
        }
        wood(0,-.19f,5.17f,8.10f,.17f,.18f);
        for(int s=-1;s<=1;s+=2){
            float px=s*3.77f;
            stone(px,-.74f,4.96f,.36f,.60f,.36f);
            trim(px,.03f,4.96f,.15f,2.33f,.15f);
            wood(s*2.51f,.57f,5.07f,2.55f,.12f,.13f);
            for(int i=0;i<7;i++)trim(s*(1.35f+i*.36f),.08f,5.07f,.071f,.50f,.09f);
            quad(px-.11f,2.07f,4.95f,px-.11f,2.30f,4.52f,px+.11f,2.30f,4.52f,px+.11f,2.07f,4.95f,.34f,.21f,.12f);
        }
        for(int i=0;i<12;i++){
            float px=-4.12f+i*.697f;
            float v=(i%3)*.027f;
            quad(px,2.86f,3.04f,px,2.31f,5.29f,px+.68f,2.31f,5.29f,px+.68f,2.86f,3.04f,.23f+v,.196f+v,.147f+v);
        }
        wood(0,2.20f,5.29f,8.38f,.14f,.10f);
        for(int i=0;i<3;i++)trim(0,-.13f-i*.142f,5.24f+i*.32f,2.47f,.14f,.34f);
        chair(-2.39f,4.12f);
        trim(2.49f,.07f,4.24f,.48f,.42f,.46f);
        lantern(2.49f,.49f,4.24f);
        // Small stock of split firewood under the covered porch, clear of the entrance.
        for(int row=0;row<3;row++)for(int i=0;i<4;i++){
            float a=3.22f+(i-1.5f)*.14f,c=3.40f+(row%2)*.035f;
            log(a,.08f+row*.13f,c,.12f,.11f,.43f,.26f+i*.022f,.16f,.085f);
        }
    }
    private void chair(float a,float c){
        for(int i=0;i<4;i++){
            wood(a+(i%2==0?-.26f:.26f),.08f,c+(i<2?-.25f:.25f),.078f,.51f,.076f);
        }
        for(int i=0;i<5;i++)trim(a-.24f+i*.12f,.56f,c,.109f,.073f,.62f);
        for(int i=0;i<2;i++){
            float sx=a+(i==0?-.30f:.30f);
            wood(sx,.58f,c-.27f,.075f,.51f,.074f);
            wood(sx,.61f,c+.24f,.073f,.22f,.074f);
            trim(sx,.81f,c,.09f,.06f,.63f);
        }
        for(int i=0;i<4;i++)trim(a,.68f+i*.113f,c-.28f,.56f,.084f,.07f);
    }
    private static void beachBench(Mesh m){
        float x=-14.3f,z=6.5f,y=Terrain.height(x,z);
        for(int i=-1;i<=1;i+=2){
            m.box(x+i*.73f,y-.05f,z,.15f,.46f,.44f,.27f,.23f,.18f);
            m.box(x+i*.73f,y+.41f,z+.24f,.085f,.52f,.09f,.28f,.22f,.15f);
        }
        for(int i=0;i<3;i++){
            m.box(x,y+.43f,z-.19f+i*.16f,1.87f,.075f,.145f,.44f,.306f,.184f);
            m.box(x,y+.61f+i*.116f,z+.27f,1.87f,.093f,.065f,.46f,.323f,.191f);
        }
    }
    private void lantern(float a,float b,float c){
        box(a,b,c,.231f,.048f,.231f,.16f,.12f,.074f);
        box(a,b+.045f,c,.169f,.221f,.169f,.97f,.66f,.24f);
        for(int i=0;i<4;i++)box(a+(i%2==0?-.082f:.082f),b+.041f,c+(i<2?-.082f:.082f),.02f,.224f,.02f,.25f,.15f,.07f);
        box(a,b+.265f,c,.238f,.047f,.238f,.19f,.126f,.068f);
        box(a,b+.31f,c,.136f,.052f,.145f,.27f,.18f,.091f);
    }
}
