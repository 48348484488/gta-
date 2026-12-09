package dev.valepaz.game;
public final class CheckFilamentPuddles {
    public static void main(String[] args){
        float[][] sites=FilamentPuddles.sites();
        if(sites.length==0||sites.length>48)throw new AssertionError("Puddle site budget "+sites.length);
        for(float[] s:sites){
            if(s[4]-Terrain.surface(s[5],s[6])<.0039f||s[7]>.076f)throw new AssertionError("Depth");
            for(int i=0;i<=10;i++){
                float x=s[0]+(s[2]-s[0])*i/10,z=s[1]+(s[3]-s[1])*i/10;
                if(Terrain.surface(x,s[1])<s[4]-.0001f||Terrain.surface(x,s[3])<s[4]-.0001f||Terrain.surface(s[0],z)<s[4]-.0001f||Terrain.surface(s[2],z)<s[4]-.0001f)throw new AssertionError("Uncontained rim");
            }
        }
        if(FilamentPuddles.visibility(0)!=0||FilamentPuddles.visibility(1)!=1||FilamentPuddles.visibility(.5f)<=0)throw new AssertionError("Wetness response");
        System.out.println("PUDDLES PASS contained depressions="+sites.length+" triangles="+sites.length*2);
    }
}
