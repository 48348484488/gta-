package dev.valepaz.game;

/** Column-major reflection and oblique clip plane, matching the desktop pass. */
public final class FilamentReflectionMath {
    private FilamentReflectionMath(){}
    public static void mirror(double[] source,double[] out){
        mirror(source,out,0);
    }
    public static void mirror(double[] source,double[] out,float level){
        for(int i=0;i<16;i++)out[i]=source[i]*(i%4==1?-1:1);out[13]+=2*level;
    }
    public static boolean clip(double[] model,double[] projection,double[] out){
        return clip(model,projection,out,0);
    }
    public static boolean clip(double[] model,double[] projection,double[] out,float level){
        // Perspective matrices produced by Filament Camera.setProjection.
        if(Math.abs(projection[0])<1e-9||Math.abs(projection[5])<1e-9||Math.abs(projection[14])<1e-9)return false;
        double a=model[1],b=model[5],c=model[9],d=model[13]-level-.02;
        double qx=(Math.copySign(1,a)+projection[8])/projection[0];
        double qy=(Math.copySign(1,b)+projection[9])/projection[5];
        double qz=-1,qw=(1+projection[10])/projection[14];
        double denom=a*qx+b*qy+c*qz+d*qw;
        if(!Double.isFinite(denom)||Math.abs(denom)<1e-8)return false;
        System.arraycopy(projection,0,out,0,16);
        out[2]=a*2/denom-projection[3];out[6]=b*2/denom-projection[7];
        out[10]=c*2/denom-projection[11];out[14]=d*2/denom-projection[15];
        for(double v:out)if(!Double.isFinite(v))return false;
        return true;
    }
    /** Rows of P * inverse(reflectedModel), including a mirrored rigid basis. */
    public static void projectRows(double[] model,double[] projection,float[] rows){
        for(int r=0;r<3;r++){
            int row=r==2?3:r;
            for(int j=0;j<3;j++){
                double v=0;
                for(int k=0;k<3;k++)v+=projection[k*4+row]*model[k*4+j];
                rows[4*r+j]=(float)v;
            }
            rows[4*r+3]=(float)(projection[12+row]-rows[4*r]*model[12]-rows[4*r+1]*model[13]-rows[4*r+2]*model[14]);
        }
    }
    public static float translationBlend(float dx,float dy,float dz){
        float d=(float)Math.sqrt(dx*dx+dy*dy+dz*dz);
        float a=Math.max(0,Math.min(1,(d-.08f)/.9f));
        return 1-a*a*(3-2*a);
    }
    /** Conservative homogeneous frustum test of the lake rectangle.
     * Reject only if every corner is outside the SAME clip plane.
     * The rectangle contains the complete lake mesh; no visible water is rejected.
     */
    public static boolean lakeInFrustum(double[] model,double[] projection,float[] rows){
        return lakeInFrustum(model,projection,rows,0);
    }
    public static boolean lakeInFrustum(double[] model,double[] projection,float[] rows,float level){
        projectRows(model,projection,rows);
        int outside=31;
        for(int i=0;i<4;i++){
            float x=(i&1)==0?-19:39,z=(i&2)==0?-32:6;
            float cx=rows[0]*x+rows[1]*level+rows[2]*z+rows[3];
            float cy=rows[4]*x+rows[5]*level+rows[6]*z+rows[7];
            float w=rows[8]*x+rows[9]*level+rows[10]*z+rows[11];
            int mask=0;
            // Small safety margin for animated surface and numerical precision.
            if(cx < -w*1.04f)mask|=1;
            if(cx >  w*1.04f)mask|=2;
            if(cy < -w*1.04f)mask|=4;
            if(cy >  w*1.04f)mask|=8;
            if(w<-.05f)mask|=16;
            outside&=mask;
        }
        return outside==0;
    }
    /** Cap expensive recaptures while stationary, in rain, or under frame pressure. */
    public static boolean captureDue(float elapsed,long frames,boolean moving,float rain,int hz,double fps){
        if(frames<10)return false;
        int rate=moving?Math.max(1,hz):1;
        if(rain>.45f)rate=Math.min(rate,2);
        if(fps>0&&fps<40)rate=Math.min(rate,2);
        long gap=fps>0&&fps<40?15:10;
        return frames>=gap&&elapsed>=1f/rate;
    }
    public static boolean visible(float x,float y,float z,float yaw){
        return visible(x,y,z,yaw,0);
    }
    public static boolean visible(float x,float y,float z,float yaw,float level){
        if(y<=level+.15f)return false;
        double dx=10-x,dz=-13-z,d=Math.hypot(dx,dz);
        return d<85&&(d<32||(dx*Math.sin(yaw)-dz*Math.cos(yaw))/d>-.12);
    }
}
