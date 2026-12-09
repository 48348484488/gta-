package dev.valepaz.game;

import java.nio.*;
/** Deterministic autonomous wildlife; no player interaction. World units are metres. */
public final class Fauna {
    static final int DEER=3,BIRDS=7,BUTTERFLIES=12,FISH=8,COUNT=DEER+BIRDS+BUTTERFLIES+FISH;
    public static final int MAX_VERTICES=24000;
    static final class Pose {
        float x,y,z,yaw,phase,activity;
        boolean visible;
        int kind;
    }
    final Pose[] poses=new Pose[COUNT];
    private final Mesh mesh=new Mesh();
    private final FloatBuffer data=ByteBuffer.allocateDirect(MAX_VERTICES*28).order(ByteOrder.nativeOrder()).asFloatBuffer();
    private float ox,oy,oz,cs,sn;
    public Fauna(){for(int i=0;i<COUNT;i++)poses[i]=new Pose();}
    static float sin(float x){return (float)Math.sin(x);} static float cos(float x){return (float)Math.cos(x);}
    private static float heading(float dx,float dz){return (float)Math.atan2(dx,dz);}
    public void update(float t,float day,float rain){
        for(int i=0;i<COUNT;i++){
            Pose p=poses[i];p.visible=true;
            if(i<DEER){
                p.kind=0;float a=t*.105f+i*2.0944f+.32f*sin(t*.21f+i);float speed=.105f+.0672f*cos(t*.21f+i);
                p.x=-7+5.6f*cos(a);p.z=18+4.6f*sin(a);p.y=Terrain.surface(p.x,p.z)+.025f;
                p.yaw=heading(-5.6f*sin(a),4.6f*cos(a));p.activity=Math.max(0,Math.min(1,(speed-.038f)/.13f));p.phase=t*5.2f+i*2;
            }else if(i<DEER+BIRDS){
                int j=i-DEER;p.kind=1;float a=t*.115f-j*.125f;float r=17+j*.32f;
                p.x=2+r*cos(a);p.z=-10+12*sin(a)-j*.35f;p.y=Math.max(9.5f,Terrain.surface(p.x,p.z)+5.0f)+1.5f*sin(a*2+j*.5f);
                p.yaw=heading(-r*sin(a),12*cos(a));p.phase=t*8.5f+j*.7f;p.activity=1;p.visible=day>.20f&&rain<.86f;
            }else if(i<DEER+BIRDS+BUTTERFLIES){
                int j=i-DEER-BIRDS;p.kind=2;float a=t*(.7f+.025f*j)+j*2.39996f;
                float cx=-24+(j%4)*2.7f,cz=17+(j/4)*3.2f;
                p.x=cx+1.2f*cos(a);p.z=cz+.8f*sin(a);p.y=Terrain.surface(p.x,p.z)+.58f+.22f*sin(a*2+j);
                p.yaw=heading(-1.2f*sin(a),.8f*cos(a));p.phase=t*25+j;p.activity=1;p.visible=day>.45f&&rain<.35f;
            }else{
                int j=i-DEER-BIRDS-BUTTERFLIES;p.kind=3;float a=1.80f+t*.09f+(j/2)*.060f+(j%2)*.018f;float r=.84f+(j%2)*.045f+.006f*sin(t*.8f+j);
                p.x=10+27*r*cos(a);p.z=-13+17*r*sin(a);float floor=Terrain.surface(p.x,p.z);
                p.y=Math.min(-.17f,Math.max(floor+.12f,-.28f+.055f*sin(t*2+j)));p.yaw=heading(-27*r*sin(a),17*r*cos(a));p.phase=t*8+j;p.activity=1;p.visible=floor<p.y-.09f;
            }
        }
    }
    /** Closest visible bird from the same poses used by the renderer. */
    public boolean nearestBird(float x,float z,float[] out){
        float best=Float.POSITIVE_INFINITY;Pose nearest=null;
        for(int i=DEER;i<DEER+BIRDS;i++){
            Pose p=poses[i];if(!p.visible||p.kind!=1)continue;
            float dx=p.x-x,dz=p.z-z,d=dx*dx+dz*dz;
            if(d<best){best=d;nearest=p;}
        }
        if(nearest==null)return false;
        out[0]=nearest.x;out[1]=nearest.y;out[2]=nearest.z;return true;
    }
    public FloatBuffer geometry(float x,float z){
        mesh.clear();
        for(int i=0;i<COUNT;i++){
            Pose p=poses[i];float dx=p.x-x,dz=p.z-z,dist=dx*dx+dz*dz;
            float radius=p.kind==1?95:p.kind==0?65:p.kind==2?18:32;
            if(!p.visible||dist>radius*radius)continue;
            ox=p.x;oy=p.y;oz=p.z;cs=cos(p.yaw);sn=sin(p.yaw);
            switch(p.kind){case 0:deer(p,i);break;case 1:bird(p);break;case 2:butterfly(p,i);break;default:fish(p);}
        }
        if(mesh.size()>MAX_VERTICES)throw new IllegalStateException("fauna vertex budget");
        mesh.copyTo(data);return data;
    }
    private void v(float x,float y,float z,float r,float g,float b){mesh.vertex(ox+x*cs+z*sn,oy+y,oz-x*sn+z*cs,r,g,b);}
    private void tri(float ax,float ay,float az,float bx,float by,float bz,float cx,float cy,float cz,float r,float g,float b){
        float nx=(by-ay)*(cz-az)-(bz-az)*(cy-ay),ny=(bz-az)*(cx-ax)-(bx-ax)*(cz-az),nz=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);
        float len=(float)Math.sqrt(nx*nx+ny*ny+nz*nz);float k=len>1e-6f?.84f+.16f*Math.abs((nx*.4f+ny*.8f-nz*.44f)/len):1;
        v(ax,ay,az,r*k,g*k,b*k);v(bx,by,bz,r*k,g*k,b*k);v(cx,cy,cz,r*k,g*k,b*k);
    }
    private void ell(float x,float y,float z,float rx,float ry,float rz,int n,int rings,float r,float g,float b){
        for(int j=0;j<rings;j++){
            float a=(float)(Math.PI*j/rings-Math.PI/2),d=(float)(Math.PI*(j+1)/rings-Math.PI/2);
            float ca=cos(a),cd=cos(d),ya=y+ry*sin(a),yd=y+ry*sin(d);
            for(int i=0;i<n;i++){
                float u=(float)(i*2*Math.PI/n),w=(float)((i+1)*2*Math.PI/n);
                float ax=x+rx*ca*cos(u),az=z+rz*ca*sin(u),bx=x+rx*ca*cos(w),bz=z+rz*ca*sin(w),cx=x+rx*cd*cos(w),cz=z+rz*cd*sin(w),dx=x+rx*cd*cos(u),dz=z+rz*cd*sin(u);
                if(j>0)tri(ax,ya,az,bx,ya,bz,cx,yd,cz,r,g,b);
                if(j<rings-1)tri(ax,ya,az,cx,yd,cz,dx,yd,dz,r,g,b);
            }
        }
    }
    // Thin tapered limb in the local Y/Z plane, six sides.
    private void limb(float x,float y,float z,float Y,float Z,float radius,float tip,float r,float g,float b){
        float dy=Y-y,dz=Z-z,len=(float)Math.sqrt(dy*dy+dz*dz);if(len<.001f)return;
        for(int i=0;i<6;i++){
            float a=i*1.04719755f,w=(i+1)*1.04719755f;
            float ax=cos(a),ay=sin(a)*dz/len,az=-sin(a)*dy/len,bx=cos(w),by=sin(w)*dz/len,bz=-sin(w)*dy/len;
            tri(x+ax*radius,y+ay*radius,z+az*radius,x+bx*radius,y+by*radius,z+bz*radius,x+bx*tip,Y+by*tip,Z+bz*tip,r,g,b);
            tri(x+ax*radius,y+ay*radius,z+az*radius,x+bx*tip,Y+by*tip,Z+bz*tip,x+ax*tip,Y+ay*tip,Z+az*tip,r,g,b);
        }
    }
    private void deer(Pose p,int index){
        float bob=.025f*sin(p.phase*2)*p.activity;
        float r=.57f+index*.025f,g=.37f,b=.22f;
        ell(0,.85f+bob,0,.235f,.32f,.55f,14,7,r,g,b);
        ell(0,.68f+bob,-.34f,.18f,.19f,.23f,8,4,.72f,.60f,.44f);
        float graze=1-p.activity,headY=1.29f-.70f*graze,headZ=.59f+.25f*graze;
        limb(0,.93f+bob,.34f,headY,headZ,.145f,.092f,r,g,b);
        ell(0,headY,headZ+.08f,.12f,.14f,.23f,12,5,r,g,b);
        ell(0,headY-.046f,headZ+.25f,.10f,.075f,.085f,8,3,.28f,.20f,.14f);
        for(int side=-1;side<=1;side+=2){
            ell(side*.104f,headY+.047f,headZ+.11f,.018f,.024f,.025f,6,3,.06f,.045f,.035f);
            tri(side*.055f,headY+.09f,headZ,side*.24f,headY+.24f,headZ-.07f,side*.11f,headY+.20f,headZ+.04f,r,g,b);
            tri(side*.072f,headY+.10f,headZ+.009f,side*.216f,headY+.224f,headZ-.05f,side*.112f,headY+.18f,headZ+.051f,.73f,.53f,.41f);
            for(int leg=0;leg<2;leg++){
                float zz=leg==0?.34f:-.35f,xx=side*.145f;
                float swing=sin(p.phase+(side>0?3.14159f:0)+leg*3.14159f),lift=Math.max(0,cos(p.phase+(side>0?3.14159f:0)+leg*3.14159f))*.12f*p.activity;
                float foot=zz+.23f*swing*p.activity,knee=zz+.12f*swing*p.activity;
                // Conform each hoof to the actual mesh rather than the analytical height field.
                float gx=ox+xx*cs+foot*sn,gz=oz-xx*sn+foot*cs;
                float footY=Terrain.surface(gx,gz)-oy+.055f+lift;
                limb(xx,.73f+bob,zz,.39f,knee,.075f,.039f,r,g,b);
                limb(xx,.39f,knee,footY,foot,.039f,.025f,r*.77f,g*.77f,b*.77f);
                ell(xx,footY,foot,.045f,.043f,.075f,6,3,.18f,.13f,.10f);
            }
        }
        ell(0,.91f,-.56f,.085f,.10f,.14f,6,3,.72f,.58f,.38f);
    }
    private void bird(Pose p){
        ell(0,0,0,.095f,.085f,.25f,8,4,.28f,.31f,.30f);ell(0,.04f,.23f,.08f,.077f,.10f,6,3,.33f,.35f,.32f);
        tri(-.035f,.02f,.30f,.035f,.02f,.30f,0,.02f,.40f,.68f,.51f,.22f);
        tri(-.08f,0,-.16f,.08f,0,-.16f,0,0,-.42f,.21f,.24f,.23f);
        float flap=sin(p.phase)*.35f;
        for(int s=-1;s<=1;s+=2){
            tri(s*.06f,.02f,.11f,s*.38f,flap*.65f,.02f,s*.35f,flap*.65f,-.20f,.42f,.44f,.40f);
            tri(s*.06f,.02f,.11f,s*.35f,flap*.65f,-.20f,s*.06f,0,-.16f,.31f,.34f,.33f);
            tri(s*.38f,flap*.65f,.02f,s*.68f,flap,-.19f,s*.35f,flap*.65f,-.20f,.23f,.27f,.26f);
        }
    }
    private void butterfly(Pose p,int i){
        float flap=.35f+.65f*Math.abs(sin(p.phase));float y=.09f*flap,w=.13f*(1-.65f*flap);
        float r=i%3==0?.97f:i%3==1?.80f:.32f,g=i%3==0?.53f:i%3==1?.83f:.64f,b=i%3==0?.12f:i%3==1?.22f:.96f;
        ell(0,0,0,.012f,.012f,.045f,6,3,.13f,.10f,.08f);
        for(int s=-1;s<=1;s+=2){
            tri(0,0,.045f,s*w,y,.09f,s*w*.86f,y,-.015f,r,g,b);
            tri(0,0,.045f,s*w*.86f,y,-.015f,0,0,-.055f,r,g,b);
            tri(0,0,-.005f,s*w*.86f,y,-.015f,s*w*.52f,y*.7f,-.10f,r*.83f,g*.83f,b*.83f);
            tri(0,0,-.005f,s*w*.52f,y*.7f,-.10f,0,0,-.055f,r*.83f,g*.83f,b*.83f);
        }
    }
    private void fish(Pose p){
        ell(0,0,0,.066f,.085f,.23f,8,4,.65f,.69f,.54f);
        float swing=.095f*sin(p.phase);tri(0,0,-.16f,swing,.115f,-.33f,swing,-.105f,-.33f,.50f,.54f,.43f);
        tri(0,.04f,.08f,0,.145f,-.045f,0,.065f,-.13f,.46f,.52f,.41f);
        for(int s=-1;s<=1;s+=2){tri(s*.04f,0,.06f,s*.13f,-.03f,-.04f,s*.04f,-.03f,-.07f,.52f,.56f,.44f);ell(s*.044f,.025f,.157f,.012f,.015f,.017f,6,3,.08f,.10f,.08f);}
    }
}
