package com.urbanpixel.viceoriginal;
import android.app.Activity;
import android.os.Bundle;
import android.net.Uri;
import android.webkit.*;
import android.view.View;
import java.io.*;
import java.util.Collections;
import java.util.Locale;

public final class MainActivity extends Activity {
 private WebView web;
 private static final String HOST="appassets.androidplatform.net";
 private void immersive(){getWindow().getDecorView().setSystemUiVisibility(5894);}
 @Override public void onCreate(Bundle state){
  super.onCreate(state);immersive();web=new WebView(this);
  WebSettings s=web.getSettings();s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);
  s.setAllowFileAccess(false);s.setAllowContentAccess(false);s.setMediaPlaybackRequiresUserGesture(false);
  s.setSupportZoom(false);s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
  web.setBackgroundColor(0xff070a12);web.setOverScrollMode(View.OVER_SCROLL_NEVER);
  web.setWebViewClient(new WebViewClient(){
    @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest req){return !local(req.getUrl());}
    @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest req){
      Uri url=req.getUrl();
      if(!local(url))return error(403,"Forbidden");
      String p=url.getPath();if(p==null||p.equals("/"))p="/index.html";
      if(p.contains("..")||p.contains("\\"))return error(403,"Forbidden");
      try{
        InputStream in=getAssets().open("game"+p);
        String mime=mime(p);
        return new WebResourceResponse(mime,mime.startsWith("text/")||mime.equals("application/javascript")||mime.equals("application/json")?"UTF-8":null,in);
      }catch(IOException e){return error(404,"Not found");}
    }
    @Override public void onPageFinished(WebView v,String u){v.evaluateJavascript("document.body.classList.add('android-original')",null);}
  });
  setContentView(web);web.loadUrl("https://"+HOST+"/index.html");
 }
 private static boolean local(Uri u){return "https".equals(u.getScheme())&&HOST.equals(u.getHost());}
 private static String mime(String p){p=p.toLowerCase(Locale.ROOT);if(p.endsWith(".html"))return "text/html";if(p.endsWith(".js")||p.endsWith(".mjs"))return "application/javascript";if(p.endsWith(".css"))return "text/css";if(p.endsWith(".png"))return "image/png";if(p.endsWith(".jpg")||p.endsWith(".jpeg"))return "image/jpeg";if(p.endsWith(".svg"))return "image/svg+xml";if(p.endsWith(".json"))return "application/json";if(p.endsWith(".webp"))return "image/webp";if(p.endsWith(".woff2"))return "font/woff2";if(p.endsWith(".wasm"))return "application/wasm";return "application/octet-stream";}
 private static WebResourceResponse error(int status,String reason){return new WebResourceResponse("text/plain","UTF-8",status,reason,Collections.emptyMap(),new ByteArrayInputStream(new byte[0]));}
 @Override public void onWindowFocusChanged(boolean has){super.onWindowFocusChanged(has);if(has)immersive();}
 @Override protected void onPause(){if(web!=null){web.evaluateJavascript("window.dispatchEvent(new Event('blur'))",null);web.onPause();web.pauseTimers();}super.onPause();}
 @Override protected void onResume(){super.onResume();if(web!=null){web.onResume();web.resumeTimers();}}
 @Override public void onBackPressed(){web.evaluateJavascript("window.dispatchEvent(new KeyboardEvent('keydown',{code:'Escape'}))",null);}
 @Override protected void onDestroy(){if(web!=null){web.destroy();web=null;}super.onDestroy();}
}
