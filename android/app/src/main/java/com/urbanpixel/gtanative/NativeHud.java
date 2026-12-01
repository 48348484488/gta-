package com.urbanpixel.gtanative;
import android.content.Context;
import android.graphics.*;
import android.view.View;
import java.util.Locale;

final class NativeHud extends View {
 private final Paint p=new Paint(Paint.ANTI_ALIAS_FLAG);
 private final Bitmap portrait;
 private int[] s=new int[27];private String[] words={"","","","",""};
 private float scale=1;private String[] worldLabels=new String[0];
 NativeHud(Context c){super(c);setClickable(false);Bitmap b=null;try(java.io.InputStream in=c.getAssets().open("hud_rico.png")){b=BitmapFactory.decodeStream(in);}catch(Exception ignored){}portrait=b;}
 void update(int[] state,String[] text,String[] labels){worldLabels=labels==null?new String[0]:labels;if(state!=null&&state.length>=27)s=state;if(text!=null&&text.length>=5)words=text;invalidate();}
 private void rect(Canvas c,float x,float y,float w,float h,int col){p.setColor(col);p.setStyle(Paint.Style.FILL);c.drawRect(x,y,x+w,y+h,p);}
 private void label(Canvas c,String text,float x,float y,float size,int col,boolean bold){p.setColor(col);p.setTextSize(size);p.setTypeface(bold?Typeface.create("sans-serif-condensed",Typeface.BOLD):Typeface.SANS_SERIF);c.drawText(text==null?"":text,x,y,p);}
 private void panel(Canvas c,float x,float y,float w,float h){rect(c,x,y,w,h,0xe60b101a);p.setColor(0xff475569);p.setStyle(Paint.Style.STROKE);p.setStrokeWidth(1);c.drawRect(x,y,x+w,y+h,p);p.setStyle(Paint.Style.FILL);}
 private void bar(Canvas c,float x,float y,float w,int val,int col){rect(c,x,y,w,7,0xff1e293b);rect(c,x,y,w*Math.max(0,Math.min(100,val))/100f,7,col);}
 private void wrap(Canvas c,String text,float x,float y,float w,int lines){if(text==null)return;p.setTextSize(12);p.setTypeface(Typeface.SANS_SERIF);String line="";for(String word:text.split(" ")){String candidate=line.isEmpty()?word:line+" "+word;if(p.measureText(candidate)>w&&!line.isEmpty()){label(c,line,x,y,12,0xffe2e8f0,false);if(--lines==0)return;y+=14;line=word;}else line=candidate;}if(lines>0)label(c,line,x,y,12,0xffe2e8f0,false);}
 @Override protected void onDraw(Canvas c){super.onDraw(c);scale=Math.min(getWidth()/900f,getHeight()/400f);if(scale<=0)return;c.save();c.scale(scale,scale);float W=getWidth()/scale,H=getHeight()/scale;
 if(s[16]==5){p.setShader(new LinearGradient(0,0,W*.78f,0,0xe6070a12,0x00070a12,Shader.TileMode.CLAMP));c.drawRect(0,0,W,H,p);p.setShader(null);label(c,"VICE PIXEL",32,H*.30f,54,0xfff8fafc,true);rect(c,35,H*.34f,165,29,0xffe11d48);label(c,"MODO HISTÓRIA",42,H*.34f+21,19,0xfffef08a,true);label(c,"GTA 2D",210,H*.34f+21,15,0xff22d3ee,true);wrap(c,"Assuma o papel de Rico Vega: enfrente os Lobos Roxos, assalte o Banco Central, despiste a polícia e derrube Don Viktor no Cassino da Orla.",35,H*.49f,360,4);label(c,"Joystick · Correr · Carro · Atirar · Recarga · Arma · Usar",32,H-12,11,0xffcbd5e1,false);c.restore();return;}
 if(s[16]==1){rect(c,0,0,W,43,0xff05070c);label(c,"CENA DE ABERTURA · "+(s[24]+1)+" / "+s[25],20,26,14,0xffffcc70,true);rect(c,0,H-132,W,132,0xff05070c);if(portrait!=null){p.setFilterBitmap(false);c.drawBitmap(portrait,null,new RectF(24,H-115,84,H-55),p);}wrap(c,words[2],96,H-110,W-120,4);c.restore();return;}
 if(s[16]==0)for(String record:worldLabels){try{String[] v=record.split("\\t",6);float px=Float.parseFloat(v[0])*W,py=Float.parseFloat(v[1])*H,alpha=Float.parseFloat(v[2]);int col=(int)Long.parseLong(v[3]);String msg=v[5];boolean bubble=v[4].equals("1");p.setTypeface(Typeface.MONOSPACE);p.setTextSize(bubble?10:12);float ww=p.measureText(msg);if(bubble){rect(c,px-ww/2-4,py-13,ww+8,17,0xef0f172a);rect(c,px-ww/2-4,py-13,ww+8,1,0xfff59e0b);}p.setStyle(Paint.Style.STROKE);p.setStrokeWidth(2);p.setColor(0xff05070c);p.setAlpha((int)(255*alpha));c.drawText(msg,px-ww/2,py,p);p.setStyle(Paint.Style.FILL);p.setColor(col);p.setAlpha((int)(255*alpha));c.drawText(msg,px-ww/2,py,p);p.setAlpha(255);}catch(RuntimeException ignored){}}
 panel(c,10,10,210,49);if(portrait!=null){p.setFilterBitmap(false);c.drawBitmap(portrait,null,new RectF(14,14,54,54),p);}label(c,"HP",59,25,11,0xfffb7185,true);bar(c,82,19,112,s[0],0xfff43f5e);label(c,""+s[0],196,25,10,0xffffffff,true);label(c,"COL",59,43,10,0xff7dd3fc,true);bar(c,82,37,112,s[1],0xff38bdf8);label(c,""+s[1],196,43,10,0xffffffff,true);
 panel(c,10,65,244,62);label(c,words[0],18,81,13,0xffffce73,true);wrap(c,words[1],18,97,227,2);
 float x=W-252;panel(c,x,10,242,52);label(c,"CAIXA",x+8,23,10,0xff94a3b8,true);label(c,String.format(new Locale("pt","BR"),"$%,d",s[2]),x+8,46,23,0xff34d399,true);label(c,s[3]==0?"PROCURADO":s[4]==1?"AVISTADO":s[4]==2?"DISFARCE":"BUSCANDO",x+110,23,10,0xffcbd5e1,true);for(int i=0;i<5;i++)label(c,i<s[3]?"★":"☆",x+109+i*19,44,19,i<s[3]?(s[4]==2?0xff22d3ee:0xfffbbf24):0xff64748b,true);label(c,String.format(Locale.US,"%02d:%02d",s[11]/60,s[11]%60),x+184,57,10,0xfffbbf24,true);
 panel(c,x,68,242,40);String[] names={"PUNHOS","PISTOLA","SMG"};label(c,names[Math.max(0,Math.min(2,s[5]))],x+8,83,12,0xffffd582,true);label(c,s[5]==0?"∞":s[6]+"/"+s[7]+"  ·  "+s[8],x+8,100,14,0xff7dd3fc,true);if(s[9]>=0){label(c,"RECARREGANDO",x+114,83,10,0xfffbbf24,true);bar(c,x+114,91,118,s[9],0xfffbbf24);}else if(s[12]>0){label(c,s[14]+" km/h · MOTOR "+s[13]+"%",x+105,100,11,0xffe2e8f0,true);}
 label(c,"FPS "+s[19]+(s[15]>0?" · 2º ANDAR":""),W/2-43,15,10,0xffe2e8f0,true);
 if(words[3]!=null&&!words[3].isEmpty()){panel(c,W*.30f,H-150,W*.40f,25);label(c,words[3],W*.30f+9,H-133,12,0xffffce73,true);}
 if(words[2]!=null&&!words[2].isEmpty()){panel(c,W*.23f,H-215,W*.54f,58);wrap(c,words[2],W*.23f+10,H-197,W*.54f-20,3);}
 if(!words[4].isEmpty()){panel(c,W*.32f,H*.27f,W*.36f,26);label(c,words[4],W*.32f+8,H*.27f+17,12,0xff34d399,true);}
 if(s[16]>=2){rect(c,0,0,W,H,0xc005070c);float x0=W*.27f,y0=H*.18f,ww=W*.46f;panel(c,x0,y0,ww,170);label(c,s[16]==2?"JOGO PAUSADO":s[16]==3?"WASTED":"CIDADE DOMINADA!",x0+16,y0+32,28,s[16]==3?0xfffb7185:s[16]==4?0xff34d399:0xfff8fafc,true);wrap(c,s[16]==2?words[0]:s[16]==3?"Rico Vega caiu nas ruas de Vice Pixel antes de concluir a história.":"Don Viktor foi derrotado e Rico Vega assumiu o controle absoluto de Vice Pixel!",x0+16,y0+54,ww-32,3);label(c,"Caixa: $"+s[2]+"  ·  Recorde: $"+s[20],x0+16,y0+110,15,0xff34d399,true);label(c,"Capítulo "+s[17]+"/5  ·  "+s[26]+"s  ·  Baixas "+s[21],x0+16,y0+133,13,0xffe2e8f0,false);label(c,"Veículos "+s[23]+"  ·  Procurado "+s[3]+"/5",x0+16,y0+152,12,0xffcbd5e1,false);}
 c.restore();
 }
}
