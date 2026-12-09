package dev.valepaz.game;
public final class CheckFilamentSunVisibility {
    public static void main(String[] args){
        float[] v=new float[4];
        FilamentSunVisibility.lake(0,1,0,v);
        for(float f:v)if(f!=1)throw new AssertionError("Overhead sun");
        FilamentSunVisibility.lake(1,-.1f,0,v);
        for(float f:v)if(f!=0)throw new AssertionError("Below horizon");
        int blocked=0,lit=0;
        for(int i=0;i<360;i+=5){
            double a=Math.toRadians(i);
            float x=(float)Math.sin(a),z=(float)Math.cos(a);
            FilamentSunVisibility.lake(x,.015f,z,v);
            for(float f:v){if(!Float.isFinite(f)||f<0||f>1)throw new AssertionError("Visibility range");if(f<.1f)blocked++;}
            FilamentSunVisibility.lake(x,4,z,v);
            for(float f:v)if(f>.99f)lit++;
        }
        if(blocked==0||lit==0)throw new AssertionError("Missing terrain occlusion or clear sun");
        System.out.println("SUN_HORIZON PASS blocked low rays="+blocked+" clear high rays="+lit);
    }
}
