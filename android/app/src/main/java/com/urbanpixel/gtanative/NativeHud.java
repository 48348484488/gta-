package com.urbanpixel.gtanative;
import android.content.Context;
import android.graphics.*;
import android.view.View;
import java.util.Locale;

final class NativeHud extends View {
 private final Paint p=new Paint(Paint.ANTI_ALIAS_FLAG);
 private int[] s=new int[27];private String[] words={"","","","",""};
 private float scale=1;private String[] worldLabels=new String[0];
 NativeHud(Context c){super(c);setClickable(false);}
 void update(int[] state,String[] text,String[] labels){worldLabels=labels==null?new String[0]:labels;if(state!=null&&state.length>=27)s=state;if(text!=null&&text.length>=5)words=text;invalidate();}
 private void rect(Canvas c,float x,float y,float w,float h,int col){p.setColor(col);p.setStyle(Paint.Style.FILL);c.drawRect(x,y,x+w,y+h,p);}
 private void label(Canvas c,String text,float x,float y,float size,int col,boolean bold){p.setColor(col);p.setTextSize(size);p.setTypeface(bold?Typeface.create("sans-serif-condensed",Typeface.BOLD):Typeface.SANS_SERIF);c.drawText(text==null?"":text,x,y,p);}
 private void panel(Canvas c,float x,float y,float w,float h){rect(c,x,y,w,h,0xe60b101a);p.setColor(0xff475569);p.setStyle(Paint.Style.STROKE);p.setStrokeWidth(1);c.drawRect(x,y,x+w,y+h,p);p.setStyle(Paint.Style.FILL);}
 private void bar(Canvas c,float x,float y,float w,int val,int col){rect(c,x,y,w,7,0xff1e293b);rect(c,x,y,w*Math.max(0,Math.min(100,val))/100f,7,col);}
 private void wrap(Canvas c,String text,float x,float y,float w,int lines){if(text==null)return;p.setTextSize(12);p.setTypeface(Typeface.SANS_SERIF);String line="";for(String word:text.split(" ")){String candidate=line.isEmpty()?word:line+" "+word;if(p.measureText(candidate)>w&&!line.isEmpty()){label(c,line,x,y,12,0xffe2e8f0,false);if(--lines==0)return;y+=14;line=word;}else line=candidate;}if(lines>0)label(c,line,x,y,12,0xffe2e8f0,false);}
 @Override protected void onDraw(Canvas c){super.onDraw(c);scale=Math.min(getWidth()/900f,getHeight()/400f);if(scale<=0)return;c.save();c.scale(scale,scale);float W=getWidth()/scale,H=getHeight()/scale;
 if(s[16]==5){
  p.setShader(new LinearGradient(0,0,W*.7f,0,0xd9070a12,0x00070a12,Shader.TileMode.CLAMP));c.drawRect(0,0,W,H,p);p.setShader(null);
  label(c,"GTA",32,H*.34f,60,0xfff8fafc,true);
  label(c,"MUNDO ABERTO 3D",36,H*.34f+30,20,0xffe2e8f0,true);
  label(c,"Explore a cidade em primeira pessoa.",36,H*.52f,15,0xffe2e8f0,false);
  c.restore();return;
 }
 if(s[16]==0&&s.length>28&&s[28]==1){
  label(c,"LABORATÓRIO 3D",14,27,16,0xffffffff,true);label(c,"Usar: próxima vista · arraste para olhar",14,46,12,0xffe2e8f0,false);label(c,"Powered by Poly Haven · CC0",14,64,10,0xffcbd5e1,false);c.restore();return;
 }
 if(s[16]==0){
  // Compact health, armor, ammo and cash; no portrait, tutorial panels or pixel assets.
  panel(c,12,10,136,38);label(c,"VIDA",20,22,10,0xffe2e8f0,true);bar(c,55,15,80,s[0],0xffef4444);
  label(c,"COLETE",20,38,9,0xffe2e8f0,true);bar(c,65,31,70,s[1],0xff38bdf8);
  float x=W-161;panel(c,x,10,149,48);
  label(c,"$"+s[2],x+8,25,15,0xffe2e8f0,true);
  label(c,s[12]>0?s[14]+" km/h":s[5]==0?"Punhos":s[6]+" / "+s[8],x+8,45,14,0xffe2e8f0,true);
  if(s[3]>0){String stars="";for(int i=0;i<s[3];i++)stars+="★";label(c,stars,x+73,25,14,0xfffbbf24,true);}
  if(s[12]==0){float cx=W/2,cy=H/2;rect(c,cx-6,cy-.65f,12,1.3f,0xcfffffff);rect(c,cx-.65f,cy-6,1.3f,12,0xcfffffff);}
  if(words[4]!=null&&!words[4].isEmpty())label(c,words[4],W*.32f,H*.18f,12,0xffe2e8f0,true);
  if(words[3]!=null&&!words[3].isEmpty())label(c,words[3],W*.32f,H*.75f,12,0xffe2e8f0,true);
  if(s[9]>=0)bar(c,W/2-45,H*.60f,90,s[9],0xffe2e8f0);
 }else if(s[16]>=2){
  rect(c,0,0,W,H,0xc005070c);label(c,s[16]==2?"PAUSADO":"FIM DE JOGO",W*.38f,H*.35f,30,0xfff8fafc,true);
 }
 c.restore();
 }
}
