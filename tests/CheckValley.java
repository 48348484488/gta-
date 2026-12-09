package dev.valepaz.game;
public final class CheckValley {
    private static void check(boolean v,String msg){if(!v)throw new AssertionError(msg);}
    public static void main(String[] args){
        for(float z=7.8f;z>=3.5f;z-=.02f)check(Cabin.walkable(-29.35f,z),"door route "+z);
        check(Cabin.walkable(-29.35f,4.98f,1f),"open door center");
        check(!Cabin.walkable(-29.35f,4.98f,0f),"closed door blocks passage");
        check(!Cabin.walkable(-28.33f,3.90f,1f),"open leaf collision");
        check(Cabin.doorBlocks(-28.825f,4.485f,.5f),"half-open leaf collision");
        check(Cabin.doorMesh().size()==360,"door mesh triangle count");
        check(!Cabin.walkable(-31.5f,4.95f),"front wall");
        check(!Cabin.walkable(-32.85f,2f),"side wall");
        check(!Cabin.walkable(-29f,-.87f),"back wall");
        check(Cabin.walkable(-29f,-2f),"outside back");
        check(!Cabin.walkable(-31.55f,.6f),"bed");
        check(!Cabin.walkable(-26.55f,.6f),"table");
        check(Cabin.floorHeight(-29.35f,4f)>Terrain.height(-29.35f,4f),"raised floor");
        for(int i=-140;i<=140;i+=2)for(int j=-140;j<=140;j+=2)check(Float.isFinite(Terrain.height(i,j)),"finite terrain");
        java.nio.ByteBuffer t=SurfaceDetail.pixels(), t2=SurfaceDetail.pixels();check(t.remaining()==SurfaceDetail.SIZE*SurfaceDetail.SIZE*4&&t.equals(t2),"deterministic material atlas");
        int[] lo={255,255,255,255},hi={0,0,0,0};while(t.hasRemaining())for(int k=0;k<4;k++){int v=t.get()&255;lo[k]=Math.min(lo[k],v);hi[k]=Math.max(hi[k],v);}for(int k=0;k<4;k++)check(hi[k]-lo[k]>65,"material contrast "+k);
        for(int i=-135;i<=135;i+=3)for(int j=-135;j<=135;j+=3)check(Float.isFinite(Terrain.surface(i+.37f,j+.16f)),"rendered surface finite");
        System.out.println("PASS 4 material channels deterministic with contrast; 8281 surface samples");
        Climate c=new Climate();
        for(int i=0;i<4000;i++){c.update(i*.25f,0);check(c.day>=0&&c.day<24&&c.rain>=0&&c.rain<=1&&c.wind>=0&&c.wind<=1&&c.daylight>=0&&c.daylight<=1,"climate bounds");check(Math.abs(c.sx*c.sx+c.sy*c.sy+c.sz*c.sz-1)<.0001,"normalized sun");}
        c.update(0,1);check(c.day==12&&c.daylight>.99&&c.rain==0,"noon");
        c.update(0,3);check(c.day==22&&c.daylight<.01,"night");
        c.update(0,4);check(c.rain==1,"rain");
        Mesh m=new Mesh();int groves=Vegetation.build(m);check(groves==64,"64 woodland additions");System.out.println("PASS additional trees: "+groves);java.nio.FloatBuffer b=m.buffer();int moving=0,staticV=0;while(b.remaining()>=7){for(int i=0;i<6;i++)b.get();float w=b.get();check(w>=0&&w<=.38f,"wind weights");if(w>0)moving++;else staticV++;}check(moving>1000&&staticV>1000,"anchored and animated vertices");
        Mesh repeat=new Mesh();Vegetation.build(repeat);check(m.size()==repeat.size()&&m.buffer().equals(repeat.buffer()),"deterministic foliage");
        Mesh fine=new Mesh(), base=new Mesh(fine);Vegetation.build(base);
        check(fine.size()>0&&base.size()+fine.size()==m.size(),"split geometry count");
        java.nio.FloatBuffer all=m.buffer(),a=base.buffer(),f=fine.buffer();
        while(all.hasRemaining()){
            boolean match=a.remaining()>=21;
            if(match)for(int k=0;k<21;k++)if(all.get(all.position()+k)!=a.get(a.position()+k)){match=false;break;}
            java.nio.FloatBuffer next=match?a:f;
            for(int k=0;k<21;k++)check(all.get()==next.get(),"split triangle differs");
        }
        check(!a.hasRemaining()&&!f.hasRemaining(),"split exhausted");
        System.out.println("PASS exact split: base="+base.size()+" fine="+fine.size());
        java.nio.FloatBuffer cards=fine.buffer();int cardV=0;while(cards.remaining()>=7){cards.get();cards.get();cards.get();float red=cards.get(),v=cards.get(),tone=cards.get();cards.get();if(red<0){check((red==-1||red==-2)&&(v==0||v==1)&&tone>=.55f&&tone<=1.45f,"foliage UV packing");cardV++;}}check(cardV>0&&cardV%6==0,"complete foliage cards");System.out.println("PASS alpha-cutout leaf cards="+cardV/6+" vertices="+cardV);
        Mesh falls=new Mesh();Waterfall.build(falls);check(falls.size()==4320,"cascade tessellation");check(Waterfall.level(Waterfall.center(-39),-39)>Waterfall.level(Waterfall.center(-30),-30)+4,"cascade drop");java.nio.FloatBuffer water=falls.buffer();while(water.hasRemaining()){float x=water.get(),y=water.get(),z=water.get();check(y>=Terrain.surface(x,z)+.04f,"cascade above terrain");for(int k=0;k<4;k++)check(Float.isFinite(water.get()),"water attributes");}System.out.println("PASS cascade mesh, drop, terrain clearance");
        Mesh terrain=new Mesh(), cabin=new Mesh();Terrain.build(terrain);Cabin.build(cabin);int total=m.size()+terrain.size()+cabin.size()+falls.size();check(total<720000,"geometry budget "+total);System.out.println("PASS measured static geometry="+total+" under 720000");
        for(int x=-130;x<=130;x+=5)for(int z=-130;z<=130;z+=5){
            float baseY=Vegetation.rootBase(x,z,.55f,.24f);
            for(int k=0;k<8;k++){double angle=k*Math.PI/4;check(baseY<=Terrain.surface(x+.55f*(float)Math.cos(angle),z+.55f*(float)Math.sin(angle))-.239f,"root footprint");}
        }
        System.out.println("PASS 22472 tree-footprint samples, deterministic vegetation and total geometry under 720000 vertices");
        System.out.println("PASS climate: 4000 samples, preset bounds, unit sun, wind weights moving="+moving+" static="+staticV);
        System.out.println("PASS: doorway route, walls, furniture collision, raised floor and 19881 terrain samples");
    }
}
