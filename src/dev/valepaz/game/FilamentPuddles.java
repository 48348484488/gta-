package dev.valepaz.game;
public final class FilamentPuddles {
    private FilamentPuddles(){}
    public static float[][] sites(){return Terrain.puddleSites();}
    public static float visibility(float wet){
        float t=Math.max(0,Math.min(1,(wet-.30f)/.55f));return t*t*(3-2*t);
    }
}
