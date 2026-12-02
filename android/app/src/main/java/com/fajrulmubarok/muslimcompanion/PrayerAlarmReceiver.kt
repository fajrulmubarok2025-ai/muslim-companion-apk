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

        if (category != "refresh_only" && title.isNotBlank()) {
            NotificationHelper.showNotification(context, title, body, category, notifId)
        }

        PrayerHomeWidgetProvider.updateAllWidgets(context)
        NotificationHelper.scheduleAllPrayerAlarms(context)
    }
}
