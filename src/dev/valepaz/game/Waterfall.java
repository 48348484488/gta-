package dev.valepaz.game;
/** Terrain-conforming cascade on the northern shore, in metres. */
final class Waterfall {
 static final float START=-40, END=-29.3f;
 static float smooth(float a,float b,float v){float t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t);}
 static float center(float z){return 10+.38f*(float)Math.sin((z-START)*.46f);}
 static float width(float z){return 1.02f+.30f*(float)Math.sin((z-START)*.32f)+.22f*smooth(-33,END,z);}
 static float ridge(float x,float z){return 6.2f*smooth(-47,-39,z)*(1-smooth(-36.8f,-30.4f,z))*(1-smooth(2.5f,10,Math.abs(x-center(z))));}
 static boolean channel(float x,float z,float margin){return z>START-margin&&z<END+margin&&Math.abs(x-center(z))<width(z)+margin;}
 static float level(float x,float z){return Math.max(.045f,Terrain.surface(x,z)+.25f);}
 static void build(Mesh m){for(int i=0;i<72;i++){float z=START+(END-START)*i/72,Z=START+(END-START)*(i+1)/72;for(int j=0;j<10;j++){float u=2f*j/10-1,v=2f*(j+1)/10-1;point(m,z,u);point(m,z,v);point(m,Z,v);point(m,z,u);point(m,Z,v);point(m,Z,u);}}}
 private static void point(Mesh m,float z,float u){float x=center(z)+width(z)*u;m.vertex(x,level(x,z),z,(u+1)*.5f,Math.abs(u),0);}
}
