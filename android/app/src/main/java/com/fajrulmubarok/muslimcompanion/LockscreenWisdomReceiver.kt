package com.fajrulmubarok.muslimcompanion

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

class LockscreenWisdomReceiver : BroadcastReceiver() {
    companion object {
        const val ACTION_ROTATE_WISDOM = "com.fajrulmubarok.muslimcompanion.ACTION_ROTATE_WISDOM"
        const val ACTION_NEXT_WISDOM = "com.fajrulmubarok.muslimcompanion.ACTION_NEXT_WISDOM"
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
                    offset = nextOffset
                )
                NotificationHelper.syncLockscreenWisdom(context)
                context.sendBroadcast(
                    Intent(ACTION_WISDOM_OFFSET_CHANGED).apply {
                        setPackage(context.packageName)
                        putExtra("offset", nextOffset)
                    }
                )
            }
            ACTION_ROTATE_WISDOM -> {
                NotificationHelper.syncLockscreenWisdom(context)
            }
        }
    }
}
