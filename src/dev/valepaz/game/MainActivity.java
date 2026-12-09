package dev.valepaz.game;

import android.app.Activity;
import android.os.Bundle;
import android.opengl.GLSurfaceView;
import android.view.View;
import android.view.WindowManager;
import android.widget.FrameLayout;

public final class MainActivity extends Activity {
    private GLSurfaceView gl;
    private Ambience audio;
    private ObserverHud hud;
    private Valley valley;
    @Override public void onCreate(Bundle state){
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        immersive();
        audio=new Ambience(this);valley=new Valley(audio,new AssetPack(path->getAssets().open(path)));
        gl=new GLSurfaceView(this);
        gl.setEGLContextClientVersion(2);
        // Prefer 24-bit depth to reduce distant z-fighting; retain GLES2 16-bit fallback.
        gl.setEGLConfigChooser((egl,display)->{
            for(int depth:new int[]{24,16}){
                int[] attributes={0x3024,8,0x3023,8,0x3022,8,0x3025,depth,0x3040,4,0x3033,4,0x3038};
                javax.microedition.khronos.egl.EGLConfig[] configs=new javax.microedition.khronos.egl.EGLConfig[1];
                int[] count=new int[1];
                if(egl.eglChooseConfig(display,attributes,configs,1,count)&&count[0]>0)return configs[0];
            }
            throw new IllegalArgumentException("No compatible GLES2 window configuration");
        });
        gl.setPreserveEGLContextOnPause(true);
        gl.setRenderer(valley);
        gl.setRenderMode(GLSurfaceView.RENDERMODE_CONTINUOUSLY);
        hud=new ObserverHud(this,valley);
        FrameLayout root=new FrameLayout(this);
        root.addView(gl,new FrameLayout.LayoutParams(-1,-1));root.addView(hud,new FrameLayout.LayoutParams(-1,-1));
        setContentView(root);
    }
    private void immersive(){
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE|View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION|
            View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN|View.SYSTEM_UI_FLAG_FULLSCREEN|View.SYSTEM_UI_FLAG_HIDE_NAVIGATION|View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
    }
    @Override public void onWindowFocusChanged(boolean focus){super.onWindowFocusChanged(focus);if(focus)immersive();}
    @Override protected void onResume(){super.onResume();gl.onResume();valley.resume();audio.start();}
    @Override protected void onPause(){valley.move(0,0);gl.onPause();audio.stop();super.onPause();}
    @Override protected void onDestroy(){audio.close();super.onDestroy();}
}
