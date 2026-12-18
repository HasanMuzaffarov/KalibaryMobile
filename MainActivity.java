package uz.qunduz.jang;

import android.app.Activity;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import org.json.JSONObject;

public class MainActivity extends Activity {
    private WebView web;
    private final Net net = new Net((type, data) -> web.post(() -> web.evaluateJavascript(
            "window.onNet&&onNet(" + JSONObject.quote(type) + "," + JSONObject.quote(data) + ")", null)));

    /** Methods the game page can call as window.Android.* */
    public class Bridge {
        @JavascriptInterface public void host() { net.host(); }
        @JavascriptInterface public void join(String ip) { net.join(ip); }
        @JavascriptInterface public void send(String line) { net.send(line); }
        @JavascriptInterface public void close() { net.close(); }
        @JavascriptInterface public String ip() { return Net.addresses(); }
    }

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setTextZoom(100);
        web.addJavascriptInterface(new Bridge(), "Android");
        setContentView(web);
        web.loadUrl("file:///android_asset/index.html");
        fullscreen();
    }

    private void fullscreen() {
        getWindow().getDecorView().setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                | View.SYSTEM_UI_FLAG_FULLSCREEN
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) fullscreen();
    }

    @Override
    protected void onDestroy() {
        net.close();
        super.onDestroy();
    }

    @Override
    protected void onPause() {
        web.evaluateJavascript("window.onAndroidPause&&onAndroidPause()", null);
        web.onPause();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
        web.evaluateJavascript("window.onAndroidResume&&onAndroidResume()", null);
    }

    @Override
    public void onBackPressed() {
        web.evaluateJavascript("window.onAndroidBack?onAndroidBack():false", handled -> {
            if (!"true".equals(handled)) finish();
        });
    }
}
