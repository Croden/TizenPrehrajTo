package cz.croden.prehrajto;

import android.app.Activity;
import android.content.pm.ApplicationInfo;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.os.Bundle;
import android.os.Message;
import android.view.KeyEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.util.Arrays;
import java.util.HashSet;

/**
 * TizenPrehrajTo pro Android TV: WebView přes celou obrazovku s
 * prehrajto.cz, do každé stránky webu se vloží zavaděč modu
 * (assets/loader.js = webos/loader.js s přibaleným dist/userScript.js).
 *
 * Klávesy ovladače, které WebView stránce nepředá (Zpět, Menu, média,
 * Channel), se překládají na kódy kláves Tizenu – mod je zná.
 */
public class MainActivity extends Activity {

    private static final String START_URL = "https://prehrajto.cz/oblibena-videa/";
    // Android TV má při 1080p hustotu 2× → stránka by byla široká 960 px.
    // Mod počítá s 1920 px (jako Samsung/LG): viewport webu se proto už
    // při startu dokumentu přepíše na pevnou šířku, WebView ji pak
    // zmenší na obrazovku (useWideViewPort + loadWithOverviewMode).
    private static final String VIEWPORT_JS = "(function(){"
            + "if(window!==window.top)return;"
            + "var C='width=1920';"
            + "function fix(){var m=document.querySelectorAll('meta[name=viewport]');"
            + "for(var i=0;i<m.length;i++)if(m[i].getAttribute('content')!==C)m[i].setAttribute('content',C);"
            + "return m.length;}"
            + "function add(){if(fix()||!document.head)return;"
            + "var m=document.createElement('meta');m.name='viewport';m.content=C;document.head.appendChild(m);}"
            + "var mo=null;"
            + "try{mo=new MutationObserver(fix);mo.observe(document,{childList:true,subtree:true});}catch(e){}"
            + "function done(){add();if(mo)mo.disconnect();}"
            + "if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',done);else done();"
            + "})();";
    private static final String[] MOD_ORIGINS = {"https://prehrajto.cz", "https://*.prehrajto.cz"};

    private FrameLayout root;
    private WebView web;
    private String loader = "";
    // starý WebView bez addDocumentStartJavaScript – vkládat při načítání
    private boolean legacyInject;
    private View customView;
    private WebChromeClient.CustomViewCallback customViewCallback;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);

        loader = readAsset("loader.js");
        // ladění přes chrome://inspect jen v ladicím buildu (assembleDebug)
        if ((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0) {
            WebView.setWebContentsDebuggingEnabled(true);
        }

        root = new FrameLayout(this);
        root.setBackgroundColor(Color.rgb(0x1a, 0x1a, 0x1a));
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(0x1a, 0x1a, 0x1a));
        web.setVerticalScrollBarEnabled(false);
        web.setHorizontalScrollBarEnabled(false);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        root.addView(web, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        setContentView(root);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setTextZoom(100);
        // televize není mobil – ať web neposílá mobilní variantu
        s.setUserAgentString(s.getUserAgentString().replace(" Mobile Safari/", " Safari/"));
        s.setUseWideViewPort(true);
        s.setLoadWithOverviewMode(true);
        s.setBuiltInZoomControls(false);
        s.setSupportZoom(false);
        // vyskakovací okna (reklamy) se neotevírají – viz onCreateWindow
        s.setSupportMultipleWindows(true);
        s.setJavaScriptCanOpenWindowsAutomatically(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);

        CookieManager.getInstance().setAcceptCookie(true);

        // jediné, co mod od aplikace potřebuje: ukončit ji
        web.addJavascriptInterface(new Bridge(), "PtAndroid");

        if (WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) {
            HashSet<String> origins = new HashSet<>(Arrays.asList(MOD_ORIGINS));
            WebViewCompat.addDocumentStartJavaScript(web, VIEWPORT_JS, origins);
            WebViewCompat.addDocumentStartJavaScript(web, loader, origins);
        } else {
            legacyInject = true;
        }

        web.setWebViewClient(new WebViewClient() {
            @Override
            public void onPageStarted(WebView view, String url, Bitmap favicon) {
                injectLegacy(url);
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                injectLegacy(url);
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onCreateWindow(WebView view, boolean isDialog, boolean isUserGesture, Message resultMsg) {
                return false;
            }

            @Override
            public void onShowCustomView(View view, CustomViewCallback callback) {
                if (customView != null) {
                    callback.onCustomViewHidden();
                    return;
                }
                customView = view;
                customViewCallback = callback;
                root.addView(view, new FrameLayout.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
                web.setVisibility(View.GONE);
            }

            @Override
            public void onHideCustomView() {
                if (customView == null) return;
                root.removeView(customView);
                customView = null;
                web.setVisibility(View.VISIBLE);
                if (customViewCallback != null) customViewCallback.onCustomViewHidden();
                customViewCallback = null;
                web.requestFocus();
            }
        });

        if (savedInstanceState == null || web.restoreState(savedInstanceState) == null) {
            web.loadUrl(START_URL);
        }
        web.requestFocus();
    }

    private static boolean isModUrl(String url) {
        if (url == null) return false;
        return url.startsWith("https://prehrajto.cz/") || url.matches("^https://[a-z0-9.-]+\\.prehrajto\\.cz/.*");
    }

    private void injectLegacy(String url) {
        if (!legacyInject || !isModUrl(url)) return;
        web.evaluateJavascript(VIEWPORT_JS, null);
        web.evaluateJavascript(loader, null);
    }

    private String readAsset(String name) {
        try (InputStream in = getAssets().open(name)) {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buf = new byte[16384];
            int n;
            while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
            return out.toString("UTF-8");
        } catch (Exception e) {
            return "";
        }
    }

    /** Kód klávesy Tizenu pro klávesu ovladače, 0 = nechat na WebView. */
    private static int tizenKey(int keyCode) {
        switch (keyCode) {
            case KeyEvent.KEYCODE_BACK:
            case KeyEvent.KEYCODE_ESCAPE:
                return 10009;
            case KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE:
                return 10252;
            case KeyEvent.KEYCODE_MEDIA_PLAY:
                return 415;
            case KeyEvent.KEYCODE_MEDIA_PAUSE:
                return 19;
            case KeyEvent.KEYCODE_MEDIA_STOP:
                return 413;
            case KeyEvent.KEYCODE_MEDIA_FAST_FORWARD:
                return 417;
            case KeyEvent.KEYCODE_MEDIA_REWIND:
                return 412;
            case KeyEvent.KEYCODE_CHANNEL_UP:
                return 427;
            case KeyEvent.KEYCODE_CHANNEL_DOWN:
            // ovladače bez Channel (projektory XGIMI apod.): Menu = titulky
            case KeyEvent.KEYCODE_MENU:
                return 428;
            default:
                return 0;
        }
    }

    @Override
    public boolean dispatchKeyEvent(KeyEvent event) {
        final int code = tizenKey(event.getKeyCode());
        if (code == 0) return super.dispatchKeyEvent(event);
        if (event.getAction() == KeyEvent.ACTION_DOWN) sendKey(code);
        return true;
    }

    /** Pošle stránce keydown s daným keyCode; vrací se, jestli na ní běží mod. */
    private void sendKey(final int code) {
        String js = "(function(c){var ev;"
                + "try{ev=new KeyboardEvent('keydown',{bubbles:true,cancelable:true});}"
                + "catch(e){ev=document.createEvent('Event');ev.initEvent('keydown',true,true);}"
                + "Object.defineProperty(ev,'keyCode',{get:function(){return c;}});"
                + "Object.defineProperty(ev,'which',{get:function(){return c;}});"
                + "(document.activeElement||document.body||document).dispatchEvent(ev);"
                + "return !!window.__TIZENPREHRAJTO__;})(" + code + ")";
        web.evaluateJavascript(js, value -> {
            // stránka bez modu (chybová, cizí web): Zpět řeší aplikace
            if (code == 10009 && !"true".equals(value)) nativeBack();
        });
    }

    private void nativeBack() {
        if (web.canGoBack()) {
            web.goBack();
        } else {
            finish();
        }
    }

    private final class Bridge {
        @JavascriptInterface
        public void exit() {
            runOnUiThread(MainActivity.this::finish);
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        web.saveState(outState);
    }

    @Override
    protected void onPause() {
        web.onPause();
        CookieManager.getInstance().flush();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
    }

    @Override
    protected void onDestroy() {
        root.removeView(web);
        web.destroy();
        super.onDestroy();
    }
}
