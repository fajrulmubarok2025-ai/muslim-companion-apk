package com.fajrulmubarok.muslimcompanion

import android.content.BroadcastReceiver
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.os.Build
import android.widget.Toast

class LockscreenWisdomReceiver : BroadcastReceiver() {
    companion object {
        const val ACTION_ROTATE_WISDOM = "com.fajrulmubarok.muslimcompanion.ACTION_ROTATE_WISDOM"
        const val ACTION_NEXT_WISDOM = "com.fajrulmubarok.muslimcompanion.ACTION_NEXT_WISDOM"
        const val ACTION_COPY_WISDOM = "com.fajrulmubarok.muslimcompanion.ACTION_COPY_WISDOM"
        const val ACTION_WISDOM_OFFSET_CHANGED = "com.fajrulmubarok.muslimcompanion.ACTION_WISDOM_OFFSET_CHANGED"
    }

    override fun onReceive(context: Context, intent: Intent?) {
        when (intent?.action) {
            ACTION_NEXT_WISDOM -> {
                val cfg = PrayerStorage.loadWisdomConfig(context)
                val nextOffset = cfg.offset + 1
                PrayerStorage.saveWisdomConfig(
                    context = context,
                    enabled = true,
                    filter = cfg.filter,
                    intervalHours = cfg.intervalHours,
                    offset = nextOffset,
                    theme = cfg.theme
                )
                NotificationHelper.syncLockscreenWisdom(context)
                WisdomHomeWidgetProvider.updateAllWidgets(context)
                LockscreenWallpaperHelper.syncIfEnabled(context)
                context.sendBroadcast(
                    Intent(ACTION_WISDOM_OFFSET_CHANGED).apply {
                        setPackage(context.packageName)
                        putExtra("offset", nextOffset)
                    }
                )
            }
            ACTION_COPY_WISDOM -> {
                val (entry, _) = DailyWisdomCatalog.selectCurrent(context)
                val formatted = "${entry.arabic}\n\n\"${entry.translation}\"\n— ${entry.source}"
                try {
                    val cm = context.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
                    cm.setPrimaryClip(ClipData.newPlainText("Ayat & Hadits Pilihan", formatted))
                    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) {
                        Toast.makeText(context, "Kutipan disalin ke papan klip", Toast.LENGTH_SHORT).show()
                    }
                } catch (_: Exception) {
                    // ignore clipboard restrictions on background OEMs
                }
            }
            ACTION_ROTATE_WISDOM -> {
                NotificationHelper.syncLockscreenWisdom(context)
                WisdomHomeWidgetProvider.updateAllWidgets(context)
                LockscreenWallpaperHelper.syncIfEnabled(context)
            }
        }
    }
}
