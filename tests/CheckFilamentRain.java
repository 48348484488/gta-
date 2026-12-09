package dev.valepaz.game;
import java.nio.*;
public final class CheckFilamentRain {
    static void check(boolean ok,String why){if(!ok)throw new AssertionError(why);}
    public static void main(String[] args){
        FilamentRain r=new FilamentRain();
        FloatBuffer a=FloatBuffer.allocate(FilamentRain.VERTICES*5),b=FloatBuffer.allocate(FilamentRain.VERTICES*5);
        int n=r.fill(a,-26,4.22f,29,.24f,12,.4f);
        check(n>0&&n<=FilamentRain.DROPS&&a.remaining()==n*20,"budget");
        FloatBuffer copy=a.duplicate();while(copy.hasRemaining()){float x=copy.get();copy.get();float z=copy.get();copy.get();copy.get();check(Math.hypot(x+26,z-29)>2.99,"clear near-eye zone");}
        int drizzle=r.fill(b,-26,4.22f,29,.24f,12,.4f,.15f);check(drizzle<n,"drizzle density");
        check(r.fill(b,-26,4.22f,29,.24f,12,.4f)==n&&a.equals(b),"deterministic");
        r.fill(b,-26,4.22f,29,.24f,12.2f,.4f);check(!a.equals(b),"motion");
        r.fill(b,-26,4.22f,29,.24f,12,.9f);check(!a.equals(b),"wind");
        int m=r.fill(b,-29,3.97f,4.05f,0,12,.4f);check(m<=FilamentRain.DROPS,"indoor budget");
        while(b.hasRemaining()){float x=b.get(),y=b.get(),z=b.get();b.get();b.get();check(Float.isFinite(x)&&Float.isFinite(y)&&Float.isFinite(z),"finite");}
        check(FilamentRain.covered(-29,3.97f,2),"roof coverage");
        check(!FilamentRain.covered(-26,4.22f,29),"outside coverage");
        System.out.println("Rain PASS: deterministic, motion, wind, roof mask and budget "+n+" drops");
    }
}
