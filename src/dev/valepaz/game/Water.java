package dev.valepaz.game;

import android.opengl.GLES20;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.FloatBuffer;

/** A calm lake surface. The terrain depth buffer defines the actual shoreline. */
final class Water {
    private static final String VERTEX =
        "attribute vec3 aPosition;\n"
        + "uniform mat4 uViewProjection;\n"
        + "varying mediump vec2 vLakeXZ; varying mediump vec4 vClip;\n"
        + "void main(){\n"
        + " vLakeXZ=aPosition.xz;\n"
        + " gl_Position=uViewProjection*vec4(aPosition,1.0);vClip=gl_Position;\n"
        + "}\n";

    private static final String FRAGMENT =
        "#ifdef GL_FRAGMENT_PRECISION_HIGH\n"
        + "precision highp float;\n"
        + "#else\n"
        + "precision mediump float;\n"
        + "#endif\n"
        + "uniform vec3 uEye;uniform sampler2D reflection;uniform float reflectionEnabled;\n"
        + "uniform float uTime,daylight,rain,wind;uniform vec3 sunDir;\n"
        + "varying mediump vec2 vLakeXZ; varying mediump vec4 vClip;\n"
        + "void main(){\n"
        + " vec2 p=vLakeXZ;\n"
        + " float a=dot(p,vec2(1.07,0.61))-uTime*1.12;\n"
        + " float b=dot(p,vec2(-.63,1.42))+uTime*0.91;\n"
        + " float c=dot(p,vec2(0.51,-0.61))-uTime*0.68;\n"
        + " vec2 slope=vec2(0.010,0.006)*cos(a)+vec2(-0.006,0.009)*cos(b)\n"
        + "           +vec2(0.008,-0.009)*cos(c)+vec2(.003,.004)*cos(dot(p,vec2(4.1,3.3))+uTime*1.8);\n"
        + " float dist=length(uEye-vec3(p.x,0.,p.y));float fineFade=1.-smoothstep(12.,55.,dist);float gust=.5+.5*sin(dot(p,vec2(.17,.23))-uTime*.45);slope*=.65+wind*(1.15+.65*gust);slope+=fineFade*(.004+.009*rain)*vec2(sin(dot(p,vec2(8.3,11.7))+uTime*5.1),cos(dot(p,vec2(-12.1,7.9))-uTime*4.4));vec3 n=normalize(vec3(-slope.x,1.0,-slope.y));\n"
        + " vec3 view=normalize(uEye-vec3(p.x,0.0,p.y));\n"
        + " vec3 r=reflect(-view,n);\n"
        + " vec3 sun=sunDir;\n"
        + " float facing=clamp(dot(n,view),0.0,1.0);\n"
        + " float f=1.0-facing;\n"
        + " float f2=f*f;\n"
        + " float fresnel=0.035+0.965*f2*f2*f;\n"
        + " float glow=pow(max(dot(r,sun),0.0),7.0);\n"
        + " float elev=max(r.y,0.0);\n"
        + " vec3 sky=mix(vec3(0.75,0.70,0.60),vec3(0.39,0.62,0.73),\n"
        + "              smoothstep(0.0,0.60,elev));\n"
        + " sky+=vec3(0.29,0.12,0.016)*glow;float lowSun=(1.-smoothstep(.12,.65,sun.y))*daylight*(1.-rain);sky=mix(sky,vec3(.91,.65,.43),lowSun*(1.-smoothstep(0.,.38,elev))*(.35+.48*pow(max(0.,dot(r,sun)),4.)));sky=mix(sky,vec3(.40,.46,.50),rain*.65);\n"
        + " // Receding blue hills and irregular dark trees mirrored at grazing angles.\n"
        + " float ridge=0.122+0.037*sin(r.x*8.5+r.z*12.7)\n"
        + "                  +0.018*sin(r.x*21.2-r.z*16.4);\n"
        + " float trees=0.062+0.012*sin(r.x*34.0+r.z*24.0)\n"
        + "                  +0.007*sin(r.x*63.0-r.z*51.0);\n"
        + " float hillMask=1.0-smoothstep(ridge-0.018,ridge+0.025,elev);\n"
        + " float treeMask=1.0-smoothstep(trees-0.013,trees+0.016,elev);\n"
        + " sky=mix(sky,vec3(0.286,0.355,0.406),hillMask*0.68);\n"
        + " sky=mix(sky,vec3(0.100,0.221,0.237),treeMask*0.72);\n"
        + " vec2 lake=(p-vec2(10.0,-13.0))/vec2(27.0,17.0);\n"
        + " float radial=length(lake);float shallows=smoothstep(.70,1.01,radial);float depthApprox=max(0.,5.1*(1.-radial)*(.55+.45*(1.-radial)));\n"
        + " vec3 water=mix(vec3(.045,.17,.19),vec3(.23,.32,.23),exp(-depthApprox*.85));float caustic=pow(.5+.5*sin(a*3.1+sin(b*2.4)),7.)*pow(.5+.5*sin(c*4.3+b*1.6),4.);water+=vec3(.08,.12,.073)*caustic*shallows*daylight*(1.-rain)*fineFade;\n"
        + " water+=0.012*sin(a+b)*sin(c)*vec3(0.70,1.0,0.92);float plunge=length((p-vec2(10.,-29.8))*vec2(.70,1.));float rings=pow(.5+.5*cos(plunge*10.-uTime*7.+sin(a)*.65),6.)*(1.-smoothstep(.35,4.8,plunge));float bubbles=(.5+.5*sin(dot(p,vec2(15.,21.))+sin(b*3.)-uTime*4.));float churn=(1.-smoothstep(.18,1.65,plunge))*(.23+.38*bubbles);water=mix(water,vec3(.70,.83,.80),clamp(rings*.32+churn,0.,.75));\n"
        + " float spec=pow(max(dot(r,sun),0.0),mix(220.,48.,clamp(wind*.55+rain*.45,0.,1.)));\n"
        + " vec2 uv=vClip.xy/vClip.w*.5+.5;vec2 wave=uv+slope*vec2(.30,.40)*(1.+.25*rain);float edge=smoothstep(0.,.035,min(min(wave.x,wave.y),min(1.-wave.x,1.-wave.y)));vec3 reflected=texture2D(reflection,clamp(wave,vec2(.002),vec2(.998))).rgb;vec3 color=mix(water,sky,fresnel*0.96);\n"
        + " color*=mix(vec3(.16,.22,.39),vec3(1.),daylight);color+=vec3(1.0,0.61,0.26)*(0.047*glow+0.52*spec)*daylight*(1.-rain);color+=vec3(.30,.39,.55)*pow(max(dot(r,-sun),0.),130.)*(1.-daylight)*(1.-rain);\n"
        + " float avg=(1.+4.*exp(-max(0.,uEye.y*.5-1.5)*.075)+exp(-max(0.,uEye.y-1.5)*.075))/6.;float fog=1.-exp(-dist*(.0029+.012*rain+avg*(.006+.016*rain)));vec3 haze=mix(vec3(.075,.105,.175),mix(vec3(.64,.74,.77),vec3(.48,.55,.59),rain),daylight);haze=mix(haze,vec3(.91,.65,.43),lowSun*.45);color=mix(color,haze,clamp(fog,0.,.96));color=mix(color,reflected,fresnel*reflectionEnabled*edge*(1.-rain*.23));color+=vec3(1.,.86,.65)*spec*daylight*(1.-rain)*.13;float opacity=clamp(1.-exp(-depthApprox*1.15)*(1.-fresnel)*.73,.27,.98); gl_FragColor=vec4(color,opacity);\n"
        + "}\n";

    private final FloatBuffer plane = ByteBuffer.allocateDirect(12 * 4)
        .order(ByteOrder.nativeOrder()).asFloatBuffer();
    private int program;
    private int position;
    private int viewProjection;
    private int eye;
    private int reflUniform,reflEnabled;
    private int timeUniform,sunUniform,dayUniform,rainUniform,windUniform;

    Water() {
        // Triangle strip, counterclockwise when viewed from above.
        plane.put(new float[] {-19f,0f,6f, 39f,0f,6f, -19f,0f,-32f, 39f,0f,-32f});
        plane.position(0);
    }

    void init() {
        int vertex = compile(GLES20.GL_VERTEX_SHADER, VERTEX);
        int fragment = compile(GLES20.GL_FRAGMENT_SHADER, FRAGMENT);
        program = GLES20.glCreateProgram();
        GLES20.glAttachShader(program, vertex);
        GLES20.glAttachShader(program, fragment);
        GLES20.glLinkProgram(program);
        int[] ok = new int[1];
        GLES20.glGetProgramiv(program, GLES20.GL_LINK_STATUS, ok, 0);
        GLES20.glDeleteShader(vertex);
        GLES20.glDeleteShader(fragment);
        if (ok[0] == 0) {
            String message = GLES20.glGetProgramInfoLog(program);
            GLES20.glDeleteProgram(program);
            program = 0;
            throw new IllegalStateException("Water shader link: " + message);
        }
        reflUniform=GLES20.glGetUniformLocation(program,"reflection");reflEnabled=GLES20.glGetUniformLocation(program,"reflectionEnabled");
        position = GLES20.glGetAttribLocation(program, "aPosition");
        viewProjection = GLES20.glGetUniformLocation(program, "uViewProjection");
        eye = GLES20.glGetUniformLocation(program, "uEye");
        timeUniform = GLES20.glGetUniformLocation(program, "uTime");
        sunUniform=GLES20.glGetUniformLocation(program,"sunDir");dayUniform=GLES20.glGetUniformLocation(program,"daylight");rainUniform=GLES20.glGetUniformLocation(program,"rain");windUniform=GLES20.glGetUniformLocation(program,"wind");
    }

    void render(float[] vp, float eyeX, float eyeY, float eyeZ, float time, Climate climate,int reflectionTex,boolean reflectionReady) {
        GLES20.glUseProgram(program);
        GLES20.glActiveTexture(GLES20.GL_TEXTURE2);GLES20.glBindTexture(GLES20.GL_TEXTURE_2D,reflectionTex);GLES20.glUniform1i(reflUniform,2);GLES20.glUniform1f(reflEnabled,reflectionReady?1:0);GLES20.glActiveTexture(GLES20.GL_TEXTURE0);
        GLES20.glUniformMatrix4fv(viewProjection, 1, false, vp, 0);
        GLES20.glUniform3f(eye, eyeX, eyeY, eyeZ);
        // Limit the uniform magnitude on hardware with mediump fragment arithmetic.
        GLES20.glUniform1f(timeUniform, time % 628.31854f);
        GLES20.glUniform3f(sunUniform,climate.sx,climate.sy,climate.sz);
        GLES20.glUniform1f(dayUniform,climate.daylight);
        GLES20.glUniform1f(rainUniform,climate.rain);
        GLES20.glUniform1f(windUniform,climate.wind);
        plane.position(0);
        GLES20.glEnableVertexAttribArray(position);
        GLES20.glVertexAttribPointer(position, 3, GLES20.GL_FLOAT, false, 0, plane);
        GLES20.glEnable(GLES20.GL_BLEND);
        GLES20.glBlendFunc(GLES20.GL_SRC_ALPHA,GLES20.GL_ONE_MINUS_SRC_ALPHA);
        GLES20.glDepthMask(false);
        GLES20.glDrawArrays(GLES20.GL_TRIANGLE_STRIP, 0, 4);
        GLES20.glDepthMask(true);
        GLES20.glDisable(GLES20.GL_BLEND);
        GLES20.glDisableVertexAttribArray(position);
    }

    private static int compile(int type, String source) {
        int shader = GLES20.glCreateShader(type);
        GLES20.glShaderSource(shader, source);
        GLES20.glCompileShader(shader);
        int[] ok = new int[1];
        GLES20.glGetShaderiv(shader, GLES20.GL_COMPILE_STATUS, ok, 0);
        if (ok[0] == 0) {
            String message = GLES20.glGetShaderInfoLog(shader);
            GLES20.glDeleteShader(shader);
            throw new IllegalStateException("Water shader compile: " + message);
        }
        return shader;
    }
}
