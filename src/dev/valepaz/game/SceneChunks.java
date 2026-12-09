package dev.valepaz.game;
import java.nio.*;
import java.util.*;
/** Triangle centroid buckets; conservative bounds include wind deformation. */
final class SceneChunks {
    static final class Part {
        int first,count;float minX=Float.POSITIVE_INFINITY,minY=minX,minZ=minX,maxX=Float.NEGATIVE_INFINITY,maxY=maxX,maxZ=maxX;
        void add(FloatBuffer f,int i){for(int j=0;j<3;j++){int k=i+j*7;float x=f.get(k),y=f.get(k+1),z=f.get(k+2),w=Math.abs(f.get(k+6));minX=Math.min(minX,x-w);maxX=Math.max(maxX,x+w);minY=Math.min(minY,y);maxY=Math.max(maxY,y);minZ=Math.min(minZ,z-w);maxZ=Math.max(maxZ,z+w);}}
        boolean near(float x,float z,float radius){float dx=Math.max(0,Math.max(minX-x,x-maxX)),dz=Math.max(0,Math.max(minZ-z,z-maxZ));return dx*dx+dz*dz<=radius*radius;}
        boolean visible(float[] m){return SceneChunks.visible(m,minX,minY,maxX,maxY,minZ,maxZ);}
    }
    FloatBuffer data;final Part[] parts;
    SceneChunks(FloatBuffer source){this(source,32f);}
    SceneChunks(FloatBuffer source,float cell){
        TreeMap<Long,ArrayList<Integer>> buckets=new TreeMap<>();
        for(int i=0;i<source.limit();i+=21){int x=(int)Math.floor((source.get(i)+source.get(i+7)+source.get(i+14))/(3*cell));int z=(int)Math.floor((source.get(i+2)+source.get(i+9)+source.get(i+16))/(3*cell));long key=((long)x<<32)|(z&0xffffffffL);ArrayList<Integer> list=buckets.get(key);if(list==null){list=new ArrayList<>();buckets.put(key,list);}list.add(i);}
        data=ByteBuffer.allocateDirect(source.limit()*4).order(ByteOrder.nativeOrder()).asFloatBuffer();parts=new Part[buckets.size()];int j=0;
        for(ArrayList<Integer> indices:buckets.values()){Part p=new Part();p.first=data.position()/7;for(int i:indices){p.add(source,i);for(int k=0;k<21;k++)data.put(source.get(i+k));}p.count=data.position()/7-p.first;parts[j++]=p;}data.flip();
    }
    static boolean visible(float[] m,float minX,float minY,float maxX,float maxY,float minZ,float maxZ){
        // Six homogeneous clip planes, column-major matrix. Positive-vertex AABB test.
        for(int plane=0;plane<6;plane++){int row=plane/2;float sign=(plane%2==0)?1:-1;float a=m[3]+sign*m[row],b=m[7]+sign*m[4+row],c=m[11]+sign*m[8+row],d=m[15]+sign*m[12+row];if(a*(a>=0?maxX:minX)+b*(b>=0?maxY:minY)+c*(c>=0?maxZ:minZ)+d<0)return false;}return true;
    }
}
