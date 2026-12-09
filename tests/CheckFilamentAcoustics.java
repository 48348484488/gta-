package dev.valepaz.game;
public final class CheckFilamentAcoustics {
    private static void check(boolean v,String why){if(!v)throw new AssertionError(why);}
    public static void main(String[] args){
        check(FilamentAcoustics.pan(0,0,5,0,0)>.99f,"Right");
        check(FilamentAcoustics.pan(0,0,-5,0,0)<-.99f,"Left");
        check(Math.abs(FilamentAcoustics.pan(0,0,5,0,(float)Math.PI/2))<.001f,"Turn");
        check(FilamentAcoustics.gain(0,9)==1&&FilamentAcoustics.gain(81,9)==.5f,"Distance");
        check(FilamentAcoustics.transmission(1,0)<FilamentAcoustics.transmission(1,1),"Door occlusion");
        check(FilamentAcoustics.transmission(0,0)==1,"Outside");
        check(FilamentAcoustics.roof(-29,6.5f,0)>.9f&&FilamentAcoustics.roof(-20,6.5f,0)==0,"Porch roof");
        Fauna fauna=new Fauna();float[] bird=new float[3];
        fauna.update(0,1,0);
        check(fauna.nearestBird(0,0,bird)&&bird[1]>0,"Visible flock source");
        fauna.update(0,0,0);
        check(!fauna.nearestBird(0,0,bird),"Night birds");
        System.out.println("ACOUSTICS PASS stereo, distance, roof, door and visible bird source");
    }
}
