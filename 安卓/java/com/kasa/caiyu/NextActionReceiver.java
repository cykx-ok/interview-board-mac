package com.kasa.caiyu;

import android.content.BroadcastReceiver;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.widget.Toast;

/** 处理「下一场」通知上的快捷操作。 */
public class NextActionReceiver extends BroadcastReceiver {
    public static final String ACTION_COPY = "com.kasa.caiyu.COPY_CODE";

    @Override
    public void onReceive(Context context, Intent intent) {
        if (context == null || intent == null || !ACTION_COPY.equals(intent.getAction())) return;
        String code = intent.getStringExtra("code");
        if (code == null || code.isEmpty()) return;
        ClipboardManager cm = (ClipboardManager) context.getSystemService(Context.CLIPBOARD_SERVICE);
        if (cm != null) cm.setPrimaryClip(ClipData.newPlainText("会议号", code));
        Toast.makeText(context.getApplicationContext(), "已复制会议号 " + code, Toast.LENGTH_SHORT).show();
    }
}
