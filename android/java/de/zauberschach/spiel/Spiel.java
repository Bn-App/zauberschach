package de.zauberschach.spiel;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.ConsoleMessage;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Map;

/** Zeigt das Spiel bildschirmfüllend an. Alle Dateien kommen aus dem Paket, die App hat keinen Internetzugriff. */
public class Spiel extends Activity {
  static final String HOST = "zauberschach.localhost", START = "https://" + HOST + "/index.html";
  private WebView web;

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    WindowManager.LayoutParams p = getWindow().getAttributes();
    p.preferredRefreshRate = 60f; // spart Akku, das Spiel zeichnet ohnehin höchstens 60 Bilder
    getWindow().setAttributes(p);
    awake();
    open();
  }

  // Bildschirm nur wach halten, solange gespielt wird: Nach fünf Minuten ohne Berührung darf er ausgehen.
  private final android.os.Handler timer = new android.os.Handler(android.os.Looper.getMainLooper());
  private final Runnable rest = () -> getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
  private void awake() {
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    timer.removeCallbacks(rest);
    timer.postDelayed(rest, 5 * 60 * 1000);
  }
  @Override public void onUserInteraction() { super.onUserInteraction(); awake(); }

  @SuppressLint("SetJavaScriptEnabled")
  private void open() {
    web = new WebView(this);
    web.setBackgroundColor(0xFF0B0C0F);
    web.setOverScrollMode(View.OVER_SCROLL_NEVER);
    web.setVerticalScrollBarEnabled(false);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setMediaPlaybackRequiresUserGesture(false);
    s.setAllowFileAccess(false);
    s.setAllowContentAccess(false);
    s.setTextZoom(100);
    s.setUserAgentString(s.getUserAgentString() + " ZauberschachApp");
    web.setWebChromeClient(new WebChromeClient() {
      @Override public boolean onConsoleMessage(ConsoleMessage m) { android.util.Log.i("Zauberschach", m.message() + " @" + m.lineNumber()); return true; }
    });
    web.setWebViewClient(new WebViewClient() {
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) { return HOST.equals(r.getUrl().getHost()) ? serve(r.getUrl().getPath()) : null; }
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return !HOST.equals(r.getUrl().getHost()); }
      // Räumt Android den Grafikprozess ab, startet das Spiel neu; der Spielstand ist gespeichert.
      @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { v.destroy(); open(); return true; }
    });
    setContentView(web);
    web.loadUrl(START);
    fullscreen();
  }

  private WebResourceResponse serve(String path) {
    String type = path.endsWith(".html") ? "text/html" : path.endsWith(".js") ? "text/javascript" : path.endsWith(".css") ? "text/css" : path.endsWith(".woff2") ? "font/woff2" : "text/plain";
    Map<String, String> h = new HashMap<>();
    h.put("Cache-Control", "no-cache");
    try {
      InputStream in = getAssets().open("www" + path);
      return new WebResourceResponse(type, type.startsWith("text") ? "utf-8" : null, 200, "OK", h, in);
    } catch (IOException e) {
      return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", h, new ByteArrayInputStream(new byte[0]));
    }
  }

  private void fullscreen() {
    if (Build.VERSION.SDK_INT >= 30) {
      getWindow().setDecorFitsSystemWindows(false);
      WindowInsetsController c = getWindow().getDecorView().getWindowInsetsController();
      if (c != null) { c.hide(WindowInsets.Type.systemBars()); c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE); }
    } else {
      getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }
  }

  @Override public void onWindowFocusChanged(boolean focus) { super.onWindowFocusChanged(focus); if (focus) fullscreen(); }
  @Override protected void onPause() { super.onPause(); web.onPause(); }
  @Override protected void onResume() { super.onResume(); web.onResume(); }

  /** Zurück öffnet erst das Menü, vom Menü aus verlässt es das Spiel. */
  @Override public void onBackPressed() {
    web.evaluateJavascript("document.body.classList.contains('menu')&&document.getElementById('panel').dataset.pg!=='home'?(document.querySelector('.back').click(),0):document.body.classList.contains('menu')||!document.body.classList.contains('ready')?1:(document.querySelector('.m')?.click(),0)", v -> { if ("1".equals(v)) moveTaskToBack(true); });
  }
}
