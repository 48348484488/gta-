package dev.valepaz.game;
public final class CheckFilamentReflection {
    static void check(boolean ok,String why){if(!ok)throw new AssertionError(why);}
    public static void main(String[] args){
        double[] model={1,0,0,0,0,1,0,0,0,0,1,0,2,4,6,1};
        double[] reflected=new double[16],clipped=new double[16];
        double n=.22,f=360;
        double[] p={1,0,0,0,0,1.8,0,0,0,0,-(f+n)/(f-n),-1,0,0,-2*f*n/(f-n),0};
        FilamentReflectionMath.mirror(model,reflected);
        check(reflected[5]==-1&&reflected[13]==-4&&reflected[12]==2,"mirror");
        check(FilamentReflectionMath.clip(reflected,p,clipped),"oblique clip");
        // A point on the world clip plane maps to z=-w in reflected camera space.
        double eyeY=-4.02,eyeZ=-10;
        double clipZ=clipped[6]*eyeY+clipped[10]*eyeZ+clipped[14];
        double clipW=-eyeZ;
        check(Math.abs(clipZ+clipW)<1e-8,"water plane clip");
        check(FilamentReflectionMath.visible(-14,3.45f,6,1.02f),"lake pose visible");
        check(!FilamentReflectionMath.visible(120,4,120,0),"distance cutoff");
        check(!FilamentReflectionMath.visible(10,-1,-13,0),"underwater cutoff");
        float[] rows=new float[12];FilamentReflectionMath.projectRows(reflected,p,rows);
        float[] point={3,0,-4,1};float[] result=new float[3];
        for(int row=0;row<3;row++)for(int j=0;j<4;j++)result[row]+=rows[4*row+j]*point[j];
        check(Math.abs(result[0]-1)<1e-5&&Math.abs(result[1]+7.2)<1e-5&&Math.abs(result[2]-10)<1e-5,"captured projection");
        check(FilamentReflectionMath.translationBlend(0,0,0)==1,"stationary reflection");
        check(FilamentReflectionMath.translationBlend(2,0,0)==0,"stale reflection fades");
        check(FilamentReflectionMath.translationBlend(.5f,0,0)>0&&FilamentReflectionMath.translationBlend(.5f,0,0)<1,"smooth reflection fade");
        double[] facingLake={1,0,0,0,0,1,0,0,0,0,1,0,10,4,25,1};
        check(FilamentReflectionMath.lakeInFrustum(facingLake,p,rows),"lake ahead");
        double[] away={-1,0,0,0,0,1,0,0,0,0,-1,0,10,4,25,1};
        check(!FilamentReflectionMath.lakeInFrustum(away,p,rows),"lake entirely behind camera");
        double[] up={1,0,0,0,0,0,1,0,0,-1,0,0,10,4,-13,1};
        check(!FilamentReflectionMath.lakeInFrustum(up,p,rows),"lake below upward camera");
        check(!FilamentReflectionMath.captureDue(.9f,60,false,0,4,60),"idle capture limited to 1 Hz");
        check(FilamentReflectionMath.captureDue(1.1f,60,false,0,4,60),"idle refresh");
        check(!FilamentReflectionMath.captureDue(.3f,18,true,1,4,60),"rain capture cap");
        check(FilamentReflectionMath.captureDue(.3f,18,true,0,4,60),"clear moving capture");
        check(!FilamentReflectionMath.captureDue(.7f,12,true,0,4,32),"slow frame budget");
        check(FilamentReflectionMath.captureDue(.7f,20,true,0,4,32),"slow frame refresh");
        float level=-.4f;
        FilamentReflectionMath.mirror(model,reflected,level);
        check(Math.abs(reflected[13]-(-4+2*level))<1e-6,"lowered mirror");
        check(FilamentReflectionMath.clip(reflected,p,clipped,level),"lowered oblique clip");
        eyeY=reflected[13]-level-.02;
        clipZ=clipped[6]*eyeY+clipped[10]*eyeZ+clipped[14];
        check(Math.abs(clipZ+clipW)<1e-7,"lowered water plane");
        System.out.println("DYNAMIC_REFLECTION PASS displaced mirror and clip plane");
        System.out.println("Reflection math PASS: mirror, oblique water plane, projective UV, translation fade, frustum and capture budget");
    }
}
