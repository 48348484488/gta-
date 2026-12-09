package dev.valepaz.game;
import java.nio.*;
import java.util.Arrays;

public final class Mesh {
    private float[] a=new float[24576];
    private int len;
    private Mesh fineTarget;
    private boolean fine;
    boolean uvMaterials,photoTrees,enhancedFoliage;
    int extraLeafCards;
    java.util.List<float[]> obstacles;
    void obstacle(float x,float z,float rx,float rz){if(obstacles!=null)obstacles.add(new float[]{x,z,rx,rz});}
    public Mesh(){}
    Mesh(Mesh fineTarget){this.fineTarget=fineTarget;}
    void fine(boolean enabled){fine=enabled;}
    private float windBase,windHeight=1,windAmplitude;
    void wind(float base,float height,float amplitude){windBase=base;windHeight=Math.max(.01f,height);windAmplitude=amplitude;}
    public int size(){return len/7;}
    void vertex(float x,float y,float z,float r,float g,float b) {
        if(fine&&fineTarget!=null){fineTarget.wind(windBase,windHeight,windAmplitude);fineTarget.vertex(x,y,z,r,g,b);return;}
        if(len+7>a.length) a=Arrays.copyOf(a,a.length*2);
        a[len++]=x; a[len++]=y; a[len++]=z; a[len++]=r; a[len++]=g; a[len++]=b; float t=Math.max(0,Math.min(1,(y-windBase)/windHeight));a[len++]=windAmplitude*t*t;
    }
    public void tri(float ax,float ay,float az,float bx,float by,float bz,float cx,float cy,float cz,float r,float g,float b){
        float ux=bx-ax,uy=by-ay,uz=bz-az,vx=cx-ax,vy=cy-ay,vz=cz-az;
        float nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
        float length=(float)Math.sqrt(nx*nx+ny*ny+nz*nz);
        float l=length>0?Math.max(-1,Math.min(1,(nx*-.42f+ny*.28f+nz*-.86f)/length)):0;
        float k=.82f+.18f*l;
        vertex(ax,ay,az,r*k,g*k,b*k);vertex(bx,by,bz,r*k,g*k,b*k);vertex(cx,cy,cz,r*k,g*k,b*k);
    }
    public void quad(float ax,float ay,float az,float bx,float by,float bz,float cx,float cy,float cz,float dx,float dy,float dz,float r,float g,float b){
        tri(ax,ay,az,bx,by,bz,cx,cy,cz,r,g,b);tri(ax,ay,az,cx,cy,cz,dx,dy,dz,r,g,b);
    }
    public void box(float cx,float y,float cz,float w,float h,float d,float r,float g,float b){
        float x=cx-w/2,X=cx+w/2,z=cz-d/2,Z=cz+d/2,Y=y+h;
        quad(x,y,z,x,Y,z,X,Y,z,X,y,z,r,g,b);
        quad(X,y,Z,X,Y,Z,x,Y,Z,x,y,Z,r,g,b);
        quad(x,y,Z,x,Y,Z,x,Y,z,x,y,z,r,g,b);
        quad(X,y,z,X,Y,z,X,Y,Z,X,y,Z,r,g,b);
        quad(x,Y,z,x,Y,Z,X,Y,Z,X,Y,z,r,g,b);
        quad(x,y,Z,x,y,z,X,y,z,X,y,Z,r,g,b);
    }
    void woodBoard(float x,float y,float z,float w,float h,float d,float r,float g,float b){
        // Add material tag after box's per-face shading, not before.
        if(fine&&fineTarget!=null){fineTarget.woodBoard(x,y,z,w,h,d,r,g,b);return;}
        int start=len;box(x,y,z,w,h,d,r,g,b);
        for(int i=start+3;i<len;i+=7)a[i]+=6f;
    }
    // Fixed-topology extraction of a star-convex implicit field. No dense voxel grid.
    // Material tags: +2 fabric, +4 stone. Both decoded by the world fragment shader.
    static final int MATTRESS=0,PILLOW=1,BLANKET=2,ROCK=3,WOOD=4;
    private static double field(double x,double y,double z,int kind,double seed){
        if(kind==ROCK){
            double ripple=.085*Math.sin(x*5.4+z*2.1+seed)*Math.cos(y*4.7-z*3.1)
                +.045*Math.sin(z*8.1+y*3.2+seed*1.7);
            return Math.sqrt(x*x+y*y+z*z)-.88+ripple;
        }
        double round=kind==WOOD?.09:kind==PILLOW?.38:kind==BLANKET?.17:.19;
        double qx=Math.abs(x)-(1-round),qy=Math.abs(y)-(1-round),qz=Math.abs(z)-(1-round);
        double a=Math.max(0,qx),b=Math.max(0,qy),c=Math.max(0,qz);
        double d=Math.sqrt(a*a+b*b+c*c)+Math.min(0,Math.max(qx,Math.max(qy,qz)))-round;
        if(kind==PILLOW)d+=.10*Math.exp(-3.8*(x*x+z*z))*Math.max(0,y)
            +.045*Math.cos(x*7+seed)*Math.cos(z*4)*Math.abs(y);
        if(kind==BLANKET)d+=.09*Math.sin(x*9+z*2+seed)*Math.max(0,y)
            +.035*Math.sin(z*12+x*3)*Math.abs(y);
        return d;
    }
    private static float[] implicitPoint(double dx,double dy,double dz,int kind,double seed,
                                         float x,float y,float z,float sx,float sy,float sz){
        double lo=0,hi=1.9;
        for(int i=0;i<18;i++){double r=(lo+hi)*.5;if(field(dx*r,dy*r,dz*r,kind,seed)<0)lo=r;else hi=r;}
        double r=(lo+hi)*.5;
        // Keep the original collision envelope and object footprint.
        return new float[]{x+sx*(float)Math.max(-1,Math.min(1,dx*r)),y+sy*(float)Math.max(-1,Math.min(1,dy*r)),z+sz*(float)Math.max(-1,Math.min(1,dz*r))};
    }
    private void implicitTri(float[] a,float[] b,float[] c,float r,float g,float blue,int kind){
        float tag=kind==WOOD?6f:kind==ROCK?4f:2f;
        for(float[] p:new float[][]{a,b,c})vertex(p[0],p[1],p[2],r+tag,g,blue);
    }
    // A lobed radial field: F(r,d)=r-radius(d). Preserve the existing ring topology.
    static float crownRadius(float x,float y,float z,float seed){
        float l=(float)Math.sqrt(x*x+y*y+z*z);if(l<.0001f)return 1;
        x/=l;y/=l;z/=l;
        double v=.10*Math.sin(5*x+3*z+seed)*Math.cos(4*y-2*z)
                 +.055*Math.sin(8*z+4*y+seed*1.3);
        return (float)(1+v);
    }
    // Rings and sectors set a hard triangle budget: 2*sectors*(rings-1).
    void implicit(float x,float y,float z,float sx,float sy,float sz,int kind,int rings,int sectors,
                  float r,float g,float b,double seed){
        float[][][] p=new float[rings-1][sectors][];
        float[] top=implicitPoint(0,1,0,kind,seed,x,y,z,sx,sy,sz);
        float[] bottom=implicitPoint(0,-1,0,kind,seed,x,y,z,sx,sy,sz);
        for(int j=1;j<rings;j++){
            double t=Math.PI*j/rings,st=Math.sin(t),ct=Math.cos(t);
            for(int i=0;i<sectors;i++){
                double a=2*Math.PI*i/sectors;
                p[j-1][i]=implicitPoint(st*Math.cos(a),ct,st*Math.sin(a),kind,seed,x,y,z,sx,sy,sz);
            }
        }
        for(int i=0;i<sectors;i++){
            int n=(i+1)%sectors;
            implicitTri(top,p[0][n],p[0][i],r,g,b,kind);
            for(int j=0;j<rings-2;j++){
                implicitTri(p[j][i],p[j][n],p[j+1][i],r,g,b,kind);
                implicitTri(p[j][n],p[j+1][n],p[j+1][i],r,g,b,kind);
            }
            implicitTri(bottom,p[rings-2][i],p[rings-2][n],r,g,b,kind);
        }
    }
    void append(Mesh other){if(other==this)throw new IllegalArgumentException("self append");int needed=len+other.len;if(needed>a.length)a=Arrays.copyOf(a,Math.max(needed,a.length*2));System.arraycopy(other.a,0,a,len,other.len);len=needed;}
    void clear(){len=0;windAmplitude=0;fine=false;}
    void copyTo(FloatBuffer out){out.clear();out.put(a,0,len);out.flip();}
    public FloatBuffer buffer(){
        FloatBuffer out=ByteBuffer.allocateDirect(len*4).order(ByteOrder.nativeOrder()).asFloatBuffer();
        out.put(a,0,len).position(0);return out;
    }
}
