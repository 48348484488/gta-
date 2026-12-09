package dev.valepaz.game;
public final class CheckFilamentQuality {
    static void check(boolean ok,String why){if(!ok)throw new AssertionError(why);}
    public static void main(String[] args){
        FilamentQuality q=new FilamentQuality();
        check(q.tier()==2,"initial balanced");
        check(!q.sample(20,0)&&q.sample(20,0)&&q.tier()==1,"sustained low fps");
        for(int i=0;i<3;i++)check(!q.sample(60,0),"cooldown");
        for(int i=0;i<4;i++)check(!q.sample(60,0),"hysteresis");
        check(q.sample(60,0)&&q.tier()==2,"recover quality");
        check(q.sample(60,4)&&q.tier()==1,"thermal protection");
        q.setMode(3);check(!q.sample(1,4)&&q.tier()==3,"fixed quality");
        q.setMode(0);check(q.tier()==2,"auto reset");
        check(!q.sample(Double.NaN,0),"invalid sample");
        for(int i=0;i<50;i++)check(!q.sample(59,0)&&q.tier()==2,"stable auto cap");
        check(q.sample(1,0)&&q.tier()==1,"emergency FPS recovery");
        check(FilamentQuality.minScale(1)<=FilamentQuality.maxScale(1),"resolution bounds");
        check(!FilamentQuality.reflections(1)&&!FilamentQuality.reflections(2)&&FilamentQuality.reflections(3),"reflection policy");
        check(FilamentQuality.bufferLongEdge(1)==640&&FilamentQuality.bufferLongEdge(3)==1280,"physical buffer caps");
        System.out.println("Quality PASS: hysteresis, cooldown, thermal protection, fixed modes and ranges");
    }
}
