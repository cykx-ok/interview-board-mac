package com.kasa.caiyu;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.graphics.drawable.Icon;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.util.Base64;
import android.view.View;
import android.view.WindowInsetsController;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;

import org.json.JSONObject;

import java.io.BufferedWriter;
import java.io.IOException;
import java.io.OutputStream;
import java.io.OutputStreamWriter;
import java.nio.charset.StandardCharsets;
import java.util.LinkedHashSet;
import java.util.Set;
import java.util.regex.Pattern;

/**
 * 菜鱼面试小助手 · Android 外壳
 * 页面本体是 assets/index.html，数据写在 WebView 的 localStorage 里，全程离线。
 */
public class MainActivity extends Activity {

    private static final String APP_URL = "file:///android_asset/index.html";
    private static final String PICKER_STATE = "pendingPicker";
    private static final int PICK_FILE = 0x51;
    private static final int SAVE_FILE = 0x52;
    private static final int DARK = 0xff151d38;
    private static final int LIGHT = 0xfff7f9fc;
    private static final String NEXT_CHANNEL = "next_interview";
    private static final String NEXT_PREFS = "caiyu_next";
    private static final int NEXT_NOTIFICATION_ID = 0x1120;
    private static final int NEXT_PERMISSION = 0x60;
    private static final Pattern MIME_TYPE = Pattern.compile("[a-zA-Z0-9!#$&^_.+%-]+/[a-zA-Z0-9!#$&^_.+%-]+");

    private FrameLayout root;
    private WebView web;
    private int pendingPicker;
    private ValueCallback<Uri[]> fileCallback;
    private String exportText;
    private byte[] exportBytes;
    private boolean writingExport;
    private boolean backPending;
    private final Handler nextHandler = new Handler(Looper.getMainLooper());
    private Runnable nextRefresh;
    private JSONObject nextState;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        if (savedInstanceState != null) {
            pendingPicker = savedInstanceState.getInt(PICKER_STATE);
        }

        root = new FrameLayout(this);
        web = new WebView(this);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(true);
        settings.setAllowFileAccessFromFileURLs(false);
        settings.setAllowUniversalAccessFromFileURLs(false);
        settings.setBlockNetworkLoads(true);
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setTextZoom(100);
        WebView.setWebContentsDebuggingEnabled(
                (getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0);

        web.addJavascriptInterface(new Object() {
            @JavascriptInterface
            public void appearance(String theme) {
                runOnUiThread(() -> {
                    if (web != null) paintBars("light".equals(theme));
                });
            }

            @JavascriptInterface
            public void saveFile(String filename, String mime, String text) {
                runOnUiThread(() -> createDocument(filename, mime, text, null));
            }

            @JavascriptInterface
            public void saveBase64(String filename, String mime, String base64) {
                runOnUiThread(() -> {
                    try {
                        createDocument(filename, mime, null, Base64.decode(base64, Base64.DEFAULT));
                    } catch (IllegalArgumentException error) {
                        showToast("无法导出：文件内容无效");
                    }
                });
            }

            @JavascriptInterface
            public void copyText(String text) {
                runOnUiThread(() -> {
                    ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
                    if (cm != null) cm.setPrimaryClip(ClipData.newPlainText("菜鱼面试", text == null ? "" : text));
                });
            }

            @JavascriptInterface
            public void openUrl(String url) {
                runOnUiThread(() -> openExternalUrl(url));
            }

            @JavascriptInterface
            public void setNext(String json) {
                runOnUiThread(() -> applyNext(json));
            }
        }, "caiyu");

        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri url = request.getUrl();
                if (request.isForMainFrame() && APP_URL.equals(url.toString())) return false;
                if (request.isForMainFrame() && request.hasGesture()
                        && ("https".equals(url.getScheme()) || "http".equals(url.getScheme()))) {
                    try {
                        startActivity(new Intent(Intent.ACTION_VIEW, url));
                    } catch (ActivityNotFoundException | SecurityException error) {
                        showToast("没有可用的浏览器");
                    }
                }
                return true;
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback,
                                             FileChooserParams params) {
                return openDocument(callback, params);
            }
        });

        createNextChannel();
        SharedPreferences prefs = getSharedPreferences(NEXT_PREFS, MODE_PRIVATE);
        String saved = prefs.getString("next_state", "");
        if (!saved.isEmpty()) applyNext(saved);
        if (Build.VERSION.SDK_INT >= 33
                && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, NEXT_PERMISSION);
        }

        paintBars(false);
        root.addView(web, new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        setContentView(root);
        web.loadUrl(APP_URL);
    }

    private void paintBars(boolean light) {
        int background = light ? LIGHT : DARK;
        root.setBackgroundColor(background);
        web.setBackgroundColor(background);
        getWindow().setStatusBarColor(background);
        getWindow().setNavigationBarColor(Build.VERSION.SDK_INT >= 26 ? background : DARK);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            WindowInsetsController controller = getWindow().getInsetsController();
            if (controller != null) {
                int flags = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                        | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
                controller.setSystemBarsAppearance(light ? flags : 0, flags);
                return;
            }
        }
        int flags = light ? View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR : 0;
        if (light && Build.VERSION.SDK_INT >= 26) flags |= View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
        getWindow().getDecorView().setSystemUiVisibility(flags);
    }

    private void createDocument(String filename, String mime, String text, byte[] bytes) {
        if (web == null || isFinishing()) return;
        if (pendingPicker != 0 || writingExport) {
            showToast("请先完成当前文件操作");
            return;
        }
        if (filename == null || filename.trim().isEmpty() || filename.indexOf('/') >= 0
                || filename.indexOf('\\') >= 0 || filename.indexOf('\0') >= 0
                || mime == null || !MIME_TYPE.matcher(mime).matches()
                || (text == null && bytes == null)) {
            showToast("无法导出：文件名或格式无效");
            return;
        }
        Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT)
                .addCategory(Intent.CATEGORY_OPENABLE)
                .setType(mime)
                .putExtra(Intent.EXTRA_TITLE, filename);
        exportText = text;
        exportBytes = bytes;
        pendingPicker = SAVE_FILE;
        try {
            startActivityForResult(intent, SAVE_FILE);
        } catch (ActivityNotFoundException | SecurityException error) {
            pendingPicker = 0;
            exportText = null;
            exportBytes = null;
            showToast("没有可用的文件保存器");
        }
    }

    private boolean openDocument(ValueCallback<Uri[]> callback, WebChromeClient.FileChooserParams params) {
        int mode = params.getMode();
        if (pendingPicker != 0 || writingExport || (mode != WebChromeClient.FileChooserParams.MODE_OPEN
                && mode != WebChromeClient.FileChooserParams.MODE_OPEN_MULTIPLE)) {
            callback.onReceiveValue(null);
            return true;
        }

        Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT)
                .addCategory(Intent.CATEGORY_OPENABLE)
                .setType("*/*")
                .putExtra(Intent.EXTRA_ALLOW_MULTIPLE, mode == WebChromeClient.FileChooserParams.MODE_OPEN_MULTIPLE);
        Set<String> types = new LinkedHashSet<>();
        for (String accepts : params.getAcceptTypes()) {
            for (String value : accepts.split(",")) {
                String type = value.trim();
                if (".csv".equalsIgnoreCase(type) || "text/csv".equalsIgnoreCase(type)) {
                    types.add("text/*");
                    types.add("application/csv");
                    types.add("application/vnd.ms-excel");
                    types.add("application/octet-stream");
                } else if (".json".equalsIgnoreCase(type) || "application/json".equalsIgnoreCase(type)) {
                    types.add("application/json");
                    types.add("text/plain");
                    types.add("application/octet-stream");
                } else if (MIME_TYPE.matcher(type).matches() || type.matches("[a-zA-Z0-9-]+/\\*")) {
                    types.add(type);
                } else if ("*/*".equals(type)) {
                    types.add(type);
                }
            }
        }
        if (types.size() == 1) {
            intent.setType(types.iterator().next());
        } else if (!types.isEmpty() && !types.contains("*/*")) {
            intent.putExtra(Intent.EXTRA_MIME_TYPES, types.toArray(new String[0]));
        }

        pendingPicker = PICK_FILE;
        fileCallback = callback;
        try {
            startActivityForResult(intent, PICK_FILE);
        } catch (ActivityNotFoundException | SecurityException error) {
            pendingPicker = 0;
            finishFileChooser(null);
            showToast("没有可用的文件选择器");
        }
        return true;
    }

    private Uri[] selectedFiles(Intent data) {
        Set<Uri> selected = new LinkedHashSet<>();
        ClipData clip = data.getClipData();
        if (clip == null) {
            if (isDocumentUri(data.getData())) selected.add(data.getData());
        } else {
            for (int index = 0; index < clip.getItemCount(); index++) {
                Uri uri = clip.getItemAt(index).getUri();
                if (isDocumentUri(uri)) selected.add(uri);
            }
        }
        return selected.isEmpty() ? null : selected.toArray(new Uri[0]);
    }

    private static boolean isDocumentUri(Uri uri) {
        return uri != null && "content".equals(uri.getScheme());
    }

    private void finishFileChooser(Uri[] files) {
        ValueCallback<Uri[]> callback = fileCallback;
        fileCallback = null;
        if (callback != null) callback.onReceiveValue(files);
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        outState.putInt(PICKER_STATE, pendingPicker);
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode != pendingPicker || pendingPicker == 0) return;
        pendingPicker = 0;
        if (requestCode == PICK_FILE) {
            if (resultCode == RESULT_OK && fileCallback == null) showToast("请重新选择要导入的文件");
            finishFileChooser(resultCode == RESULT_OK && data != null ? selectedFiles(data) : null);
        } else if (requestCode == SAVE_FILE) {
            String text = exportText;
            byte[] bytes = exportBytes;
            exportText = null;
            exportBytes = null;
            if (resultCode != RESULT_OK) return;
            Uri uri = data == null ? null : data.getData();
            if (!isDocumentUri(uri)) {
                showToast("无法获取保存位置，请重试");
            } else if (text == null && bytes == null) {
                showToast("导出已中断，请重新导出");
            } else {
                writeDocument(uri, text, bytes);
            }
        }
    }

    private void writeDocument(Uri uri, String text, byte[] bytes) {
        writingExport = true;
        new Thread(() -> {
            boolean saved = false;
            try {
                OutputStream stream = getContentResolver().openOutputStream(uri, "wt");
                if (stream == null) throw new IOException("Document provider returned no stream");
                if (bytes != null) {
                    try (OutputStream out = stream) { out.write(bytes); }
                } else {
                    try (BufferedWriter writer = new BufferedWriter(new OutputStreamWriter(stream, StandardCharsets.UTF_8))) {
                        writer.write(text);
                    }
                }
                saved = true;
            } catch (IOException | RuntimeException error) {
                saved = false;
            }
            boolean success = saved;
            runOnUiThread(() -> {
                writingExport = false;
                if (web != null && !isFinishing()) {
                    showToast(success ? "文件已保存" : "保存失败，请检查目标文件并重试");
                }
            });
        }, "caiyu-document-export").start();
    }

    // MARK: - 下一场倒计时通知
    private void createNextChannel() {
        if (Build.VERSION.SDK_INT < 26) return;
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (nm == null || nm.getNotificationChannel(NEXT_CHANNEL) != null) return;
        NotificationChannel channel = new NotificationChannel(NEXT_CHANNEL, "下一场面试提醒", NotificationManager.IMPORTANCE_DEFAULT);
        channel.setDescription("下一场面试的常驻倒计时与一键入会");
        nm.createNotificationChannel(channel);
    }

    private void openExternalUrl(String url) {
        if (url == null) return;
        Uri uri = Uri.parse(url.trim());
        String scheme = uri.getScheme() == null ? "" : uri.getScheme().toLowerCase();
        if (!"http".equals(scheme) && !"https".equals(scheme)) return;
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, uri));
        } catch (ActivityNotFoundException | SecurityException error) {
            showToast("没有可用的浏览器");
        }
    }

    private void applyNext(String json) {
        if (nextRefresh != null) nextHandler.removeCallbacks(nextRefresh);
        SharedPreferences prefs = getSharedPreferences(NEXT_PREFS, MODE_PRIVATE);
        if (json == null || json.trim().isEmpty()) {
            nextState = null;
            prefs.edit().remove("next_state").apply();
            cancelNextNotification();
            return;
        }
        JSONObject obj;
        try {
            obj = new JSONObject(json);
        } catch (Exception error) {
            return;
        }
        long when = obj.optLong("when", 0L);
        if (when <= 0L || when < System.currentTimeMillis() - 1800000L) {
            nextState = null;
            prefs.edit().remove("next_state").apply();
            cancelNextNotification();
            return;
        }
        nextState = obj;
        prefs.edit().putString("next_state", json).apply();
        renderNextNotification();
        long delay = when - System.currentTimeMillis() + 1000L;
        if (delay < 1000L) delay = 60000L;
        final JSONObject snapshot = obj;
        nextRefresh = () -> {
            if (nextState == snapshot) renderNextNotification();
        };
        nextHandler.postDelayed(nextRefresh, Math.min(delay, 24L * 3600L * 1000L));
    }

    private void cancelNextNotification() {
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (nm != null) nm.cancel(NEXT_NOTIFICATION_ID);
    }

    private void renderNextNotification() {
        JSONObject obj = nextState;
        if (obj == null || isFinishing()) return;
        long when = obj.optLong("when", 0L);
        long now = System.currentTimeMillis();
        if (when <= 0L || when < now - 1800000L) {
            cancelNextNotification();
            return;
        }
        if (Build.VERSION.SDK_INT >= 33
                && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            return;
        }
        boolean started = now >= when;
        String title = obj.optString("title", "下一场面试");
        String text = obj.optString("text", "");
        Notification.Builder b = Build.VERSION.SDK_INT >= 26
                ? new Notification.Builder(this, NEXT_CHANNEL) : new Notification.Builder(this);
        b.setSmallIcon(R.drawable.ic_stat_next);
        b.setContentTitle(started ? "正在进行 · " + title.replaceFirst("^下一场 · ", "") : title);
        b.setContentText(text);
        b.setOngoing(true);
        b.setOnlyAlertOnce(true);
        b.setCategory(Notification.CATEGORY_EVENT);
        b.setVisibility(Notification.VISIBILITY_PUBLIC);
        if (!started) {
            b.setShowWhen(true);
            b.setWhen(when);
            b.setUsesChronometer(true);
            b.setChronometerCountDown(true);
        }
        Intent open = new Intent(this, MainActivity.class)
                .setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        b.setContentIntent(PendingIntent.getActivity(this, 1, open,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));

        String url = obj.optString("url", "");
        if (url.startsWith("http://") || url.startsWith("https://")) {
            Intent view = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
            PendingIntent join = PendingIntent.getActivity(this, 2, view,
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            b.addAction(new Notification.Action.Builder(
                    Icon.createWithResource(this, R.drawable.ic_stat_next), "一键入会", join).build());
        }
        String code = obj.optString("code", "");
        if (!code.isEmpty()) {
            Intent copy = new Intent(this, NextActionReceiver.class)
                    .setAction(NextActionReceiver.ACTION_COPY).putExtra("code", code);
            PendingIntent cp = PendingIntent.getBroadcast(this, 3, copy,
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            b.addAction(new Notification.Action.Builder(
                    Icon.createWithResource(this, R.drawable.ic_stat_next), "复制会议号", cp).build());
        }
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (nm != null) nm.notify(NEXT_NOTIFICATION_ID, b.build());
        if (started) {
            if (nextRefresh != null) nextHandler.removeCallbacks(nextRefresh);
            nextRefresh = () -> {
                if (nextState == obj) applyNext(obj.toString());
            };
            nextHandler.postDelayed(nextRefresh, 60000L);
        }
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == NEXT_PERMISSION && nextState != null) renderNextNotification();
    }

    private void showToast(String message) {
        Toast.makeText(this, message, Toast.LENGTH_SHORT).show();
    }

    @Override
    public void onBackPressed() {
        if (backPending || isFinishing()) return;
        if (web == null) {
            super.onBackPressed();
            return;
        }
        backPending = true;
        web.evaluateJavascript("(function(){try{return typeof window.caiyuHandleBack === 'function'"
                + " ? window.caiyuHandleBack() : false;}catch(error){return null;}})()", result -> {
            backPending = false;
            if (web != null && !isFinishing() && "false".equals(result)) super.onBackPressed();
        });
    }

    @Override
    protected void onDestroy() {
        exportText = null;
        exportBytes = null;
        if (nextRefresh != null) nextHandler.removeCallbacks(nextRefresh);
        finishFileChooser(null);
        if (web != null) {
            root.removeView(web);
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }
}
