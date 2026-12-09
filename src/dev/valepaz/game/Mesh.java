package dev.valepaz.game;
import java.nio.*;
import java.util.Arrays;

public final class Mesh {
    private float[] a=new float[24576];
    private int len;
    private Mesh fineTarget;
    private boolean fine;
    boolean uvMaterials;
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
    void append(Mesh other){if(other==this)throw new IllegalArgumentException("self append");int needed=len+other.len;if(needed>a.length)a=Arrays.copyOf(a,Math.max(needed,a.length*2));System.arraycopy(other.a,0,a,len,other.len);len=needed;}
    void clear(){len=0;windAmplitude=0;fine=false;}
    void copyTo(FloatBuffer out){out.clear();out.put(a,0,len);out.flip();}
    public FloatBuffer buffer(){
        FloatBuffer out=ByteBuffer.allocateDirect(len*4).order(ByteOrder.nativeOrder()).asFloatBuffer();
        out.put(a,0,len).position(0);return out;
    }
}
