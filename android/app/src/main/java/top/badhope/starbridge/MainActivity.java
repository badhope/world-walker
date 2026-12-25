package top.badhope.starbridge;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.res.ColorStateList;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.text.TextUtils;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.webkit.CookieManager;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;

/**
 * StarBridge（星桥）Android 客户端。
 *
 * 一个轻量的 WebView 外壳：加载 https://starbridge.badhope.top 移动端页面，
 * 站内导航与 GitHub / Gitee OAuth 登录留在应用内；去往代码托管平台的仓库链接
 * 交给系统浏览器，避免在应用里越走越远。分享链接通过 App Links 唤起本应用。
 */
public class MainActivity extends Activity {
    private static final String HOME_URL = "https://starbridge.badhope.top/";
    private static final String SITE_HOST = "starbridge.badhope.top";
    private static final int PAPER = Color.parseColor("#f3efe5");
    private static final int INK = Color.parseColor("#1f3f6e");
    private static final int GOLD = Color.parseColor("#b9791e");
    private static final int MUTED = Color.parseColor("#6f6a60");

    private WebView webView;
    private ProgressBar progressBar;
    private LinearLayout offlineView;
    private boolean authInProgress = false;
    private long lastBackPressed = 0L;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        Window window = getWindow();
        window.setStatusBarColor(PAPER);
        window.setNavigationBarColor(PAPER);
        int flags = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            flags |= View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
        }
        window.getDecorView().setSystemUiVisibility(flags);

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(PAPER);
        setContentView(root);

        webView = new WebView(this);
        webView.setBackgroundColor(PAPER);
        root.addView(
            webView,
            new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            )
        );

        progressBar = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        progressBar.setIndeterminate(false);
        progressBar.setMax(100);
        progressBar.setProgressTintList(ColorStateList.valueOf(GOLD));
        progressBar.setProgressBackgroundTintList(ColorStateList.valueOf(Color.parseColor("#ded6c5")));
        progressBar.setVisibility(View.GONE);
        FrameLayout.LayoutParams progressParams = new FrameLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT,
            dp(3)
        );
        progressParams.gravity = Gravity.TOP;
        root.addView(progressBar, progressParams);

        offlineView = buildOfflineView();
        offlineView.setVisibility(View.GONE);
        root.addView(
            offlineView,
            new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            )
        );

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setMediaPlaybackRequiresUserGesture(true);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);
        settings.setUserAgentString(settings.getUserAgentString() + " StarBridgeAndroid/0.0.4");

        CookieManager cookies = CookieManager.getInstance();
        cookies.setAcceptCookie(true);
        cookies.setAcceptThirdPartyCookies(webView, true);

        webView.setWebViewClient(new StarBridgeWebViewClient());
        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onProgressChanged(WebView view, int newProgress) {
                if (newProgress >= 100) {
                    progressBar.setVisibility(View.GONE);
                } else {
                    progressBar.setVisibility(View.VISIBLE);
                    progressBar.setProgress(newProgress);
                }
            }
        });

        String startUrl = resolveStartUrl(getIntent());
        webView.loadUrl(startUrl);
    }

    private String resolveStartUrl(Intent intent) {
        Uri data = intent != null ? intent.getData() : null;
        if (data != null && "https".equals(data.getScheme()) && SITE_HOST.equals(data.getHost())) {
            return data.toString();
        }
        return HOME_URL;
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        Uri data = intent != null ? intent.getData() : null;
        if (data != null && "https".equals(data.getScheme()) && SITE_HOST.equals(data.getHost())) {
            offlineView.setVisibility(View.GONE);
            webView.loadUrl(data.toString());
        }
    }

    private LinearLayout buildOfflineView() {
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setGravity(Gravity.CENTER);
        box.setPadding(dp(32), dp(48), dp(32), dp(48));
        box.setBackgroundColor(PAPER);
        box.setClickable(true);

        ImageView logo = new ImageView(this);
        logo.setImageResource(R.mipmap.ic_launcher);
        box.addView(logo, new LinearLayout.LayoutParams(dp(76), dp(76)));

        TextView title = new TextView(this);
        title.setText("星桥暂时没有连上");
        title.setTextColor(Color.parseColor("#1b2c48"));
        title.setTextSize(TypedValue.COMPLEX_UNIT_SP, 22);
        title.setTypeface(Typeface.create("serif", Typeface.BOLD));
        title.setGravity(Gravity.CENTER);
        LinearLayout.LayoutParams titleParams = new LinearLayout.LayoutParams(
            ViewGroup.LayoutParams.WRAP_CONTENT,
            ViewGroup.LayoutParams.WRAP_CONTENT
        );
        titleParams.topMargin = dp(18);
        box.addView(title, titleParams);

        TextView desc = new TextView(this);
        desc.setText("检查一下网络，或者稍后再试。\n星桥就在这儿等你回来。");
        desc.setTextColor(MUTED);
        desc.setTextSize(TypedValue.COMPLEX_UNIT_SP, 14);
        desc.setLineSpacing(dp(4), 1f);
        desc.setGravity(Gravity.CENTER);
        LinearLayout.LayoutParams descParams = new LinearLayout.LayoutParams(
            ViewGroup.LayoutParams.WRAP_CONTENT,
            ViewGroup.LayoutParams.WRAP_CONTENT
        );
        descParams.topMargin = dp(10);
        box.addView(desc, descParams);

        TextView retry = new TextView(this);
        retry.setText("重新连接");
        retry.setTextColor(Color.parseColor("#fbf7ee"));
        retry.setTextSize(TypedValue.COMPLEX_UNIT_SP, 15);
        retry.setTypeface(Typeface.DEFAULT_BOLD);
        retry.setGravity(Gravity.CENTER);
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(INK);
        bg.setCornerRadius(dp(12));
        retry.setBackground(bg);
        LinearLayout.LayoutParams retryParams = new LinearLayout.LayoutParams(dp(168), dp(46));
        retryParams.topMargin = dp(22);
        box.addView(retry, retryParams);
        retry.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                offlineView.setVisibility(View.GONE);
                progressBar.setVisibility(View.VISIBLE);
                progressBar.setProgress(8);
                String current = webView.getUrl();
                if (TextUtils.isEmpty(current) || current.startsWith("about:")) {
                    webView.loadUrl(HOME_URL);
                } else {
                    webView.reload();
                }
            }
        });
        return box;
    }

    private class StarBridgeWebViewClient extends WebViewClient {
        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            return handleUri(request.getUrl());
        }

        @SuppressWarnings("deprecation")
        @Override
        public boolean shouldOverrideUrlLoading(WebView view, String url) {
            return handleUri(Uri.parse(url));
        }

        @Override
        public void onPageStarted(WebView view, String url, android.graphics.Bitmap favicon) {
            super.onPageStarted(view, url, favicon);
            if (url != null && url.startsWith("https://" + SITE_HOST + "/oauth/")) {
                authInProgress = true;
            }
            offlineView.setVisibility(View.GONE);
            progressBar.setVisibility(View.VISIBLE);
            if (progressBar.getProgress() < 8) {
                progressBar.setProgress(8);
            }
        }

        @Override
        public void onPageFinished(WebView view, String url) {
            super.onPageFinished(view, url);
            progressBar.setVisibility(View.GONE);
            if (url != null && url.startsWith("https://" + SITE_HOST) && !url.contains("/oauth/")) {
                authInProgress = false;
            }
        }

        @Override
        public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
            super.onReceivedError(view, request, error);
            if (request != null && request.isForMainFrame()) {
                progressBar.setVisibility(View.GONE);
                offlineView.setVisibility(View.VISIBLE);
            }
        }

        @Override
        public void onReceivedSslError(
            WebView view,
            android.webkit.SslErrorHandler handler,
            android.net.http.SslError error
        ) {
            handler.cancel();
            Toast.makeText(MainActivity.this, "安全连接失败，请检查网络后重试", Toast.LENGTH_SHORT).show();
        }
    }

    private boolean handleUri(Uri uri) {
        if (uri == null) {
            return false;
        }
        String scheme = uri.getScheme();
        String host = uri.getHost();
        if (scheme == null) {
            return false;
        }
        if (!"http".equals(scheme) && !"https".equals(scheme)) {
            openExternal(uri);
            return true;
        }
        if (SITE_HOST.equals(host)) {
            String path = uri.getPath() == null ? "" : uri.getPath();
            authInProgress = path.startsWith("/oauth/");
            return false;
        }
        if (authInProgress && isAuthHost(host)) {
            return false;
        }
        openExternal(uri);
        return true;
    }

    private boolean isAuthHost(String host) {
        return "github.com".equals(host)
            || "www.github.com".equals(host)
            || "gitee.com".equals(host)
            || "www.gitee.com".equals(host);
    }

    private void openExternal(Uri uri) {
        try {
            Intent intent = new Intent(Intent.ACTION_VIEW, uri);
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(intent);
        } catch (ActivityNotFoundException e) {
            Toast.makeText(this, "没有找到可以打开这个链接的应用", Toast.LENGTH_SHORT).show();
        }
    }

    @Override
    public void onBackPressed() {
        if (offlineView.getVisibility() == View.VISIBLE) {
            offlineView.setVisibility(View.GONE);
            return;
        }
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
            return;
        }
        long now = System.currentTimeMillis();
        if (now - lastBackPressed < 2000L) {
            super.onBackPressed();
            return;
        }
        lastBackPressed = now;
        Toast.makeText(this, "再按一次退出星桥", Toast.LENGTH_SHORT).show();
    }

    private int dp(int value) {
        return (int) TypedValue.applyDimension(
            TypedValue.COMPLEX_UNIT_DIP,
            value,
            getResources().getDisplayMetrics()
        );
    }
}