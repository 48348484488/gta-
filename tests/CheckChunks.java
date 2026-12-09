package dev.valepaz.game;
import java.nio.*;
public final class CheckChunks {
    public static void main(String[] args){
        float[] identity={1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1};
        if(!SceneChunks.visible(identity,-.5f,-.5f,.5f,.5f,-.5f,.5f)||SceneChunks.visible(identity,2,0,3,1,0,1)||SceneChunks.visible(identity,-3,0,-2,1,0,1)||!SceneChunks.visible(identity,.9f,0,2,1,0,1))throw new AssertionError("clip");
        for(int i=0;i<3;i++){
            Mesh m=new Mesh();if(i==0)Terrain.build(m);else if(i==1)Vegetation.build(m);else Cabin.build(m);
            SceneChunks c=new SceneChunks(m.buffer());int n=0;for(SceneChunks.Part part:c.parts){if(part.first!=n||part.count%3!=0)throw new AssertionError("range");n+=part.count;}
            if(n!=m.size())throw new AssertionError("count");
            System.out.println("PASS mesh "+i+" chunks="+c.parts.length+" vertices="+n);
        }
    }
}
