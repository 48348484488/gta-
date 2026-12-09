package dev.valepaz.game;
public final class CheckTerrainCache {
    public static void main(String[] args){
        final int n=20000;float[] x=new float[n],z=new float[n],reference=new float[n];
        java.util.Random r=new java.util.Random(1432);
        for(int i=0;i<n;i++){x[i]=r.nextFloat()*280-140;z[i]=r.nextFloat()*280-140;}
        Terrain.surface(0,0); // warm up grid before timing.
        long start=System.nanoTime();
        for(int i=0;i<n;i++)reference[i]=Terrain.surfaceUncached(x[i],z[i]);
        long baseline=System.nanoTime()-start;start=System.nanoTime();
        for(int i=0;i<n;i++)if(Float.floatToIntBits(reference[i])!=Float.floatToIntBits(Terrain.surface(x[i],z[i])))throw new AssertionError("Terrain mismatch "+i);
        long cached=System.nanoTime()-start;
        System.out.printf(java.util.Locale.US,"TERRAIN_CACHE PASS %d identical heights; uncached %.3f ms; cached %.3f ms%n",n,baseline/1e6,cached/1e6);
    }
}
