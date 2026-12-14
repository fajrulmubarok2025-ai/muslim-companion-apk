package com.fajrulmubarok.muslimcompanion

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

class PrayerAlarmReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val category = intent.getStringExtra("category") ?: "adzan"
        val title = intent.getStringExtra("title") ?: ""
        val body = intent.getStringExtra("body") ?: ""
        val notifId = intent.getIntExtra("notifId", 5100)
        val isSubuh = intent.getBooleanExtra("isSubuh", false)

        if (category == "adzan" && title.isNotBlank()) {
            val mode = PrayerStorage.load(context)?.webSoundMode ?: "adzan_file"
            if (mode == "adzan_file") {
                AdzanPlayerService.startAdzan(context, title, body, isSubuh)
            } else {
                NotificationHelper.showNotification(context, title, body, category, notifId)
            }
        } else if (category != "refresh_only" && title.isNotBlank()) {
            NotificationHelper.showNotification(context, title, body, category, notifId)
        }

        context.sendBroadcast(
            Intent(context, PrayerHomeWidgetProvider::class.java).apply {
                action = PrayerHomeWidgetProvider.ACTION_REFRESH_WIDGET
            }
        )
        NotificationHelper.scheduleAllPrayerAlarms(context)
        NotificationHelper.syncLockscreenWisdom(context)
    }
}
