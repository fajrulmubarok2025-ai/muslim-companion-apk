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
        val schedule = PrayerStorage.load(context)

        when {
            category == "adzan" && title.isNotBlank() -> {
                val mode = intent.getStringExtra("soundMode")?.takeIf { it.isNotBlank() }
                    ?: schedule?.webSoundMode
                    ?: "adzan_file"
                when (mode) {
                    "adzan_file" -> AdzanPlayerService.startAdzan(context, title, body, isSubuh)
                    "silent" -> NotificationHelper.showNotification(context, title, body, category, notifId, silent = true)
                    else -> NotificationHelper.showNotification(context, title, body, category, notifId, silent = false)
                }
            }
            category == "fasting_h1" -> {
                val fastingLabel = PrayerStorage.buildTomorrowFastingLabel(schedule?.hijriOffset ?: 0)
                if (!fastingLabel.isNullOrBlank()) {
                    NotificationHelper.showNotification(
                        context,
                        "Pengingat Puasa Sunnah Besok",
                        "Besok ada jadwal $fastingLabel. Niatkan sahur malam ini agar lebih berkah.",
                        "puasa",
                        notifId
                    )
                }
            }
            category != "refresh_only" && title.isNotBlank() -> {
                NotificationHelper.showNotification(context, title, body, category, notifId)
            }
        }

        context.sendBroadcast(
            Intent(context, PrayerHomeWidgetProvider::class.java).apply {
                action = PrayerHomeWidgetProvider.ACTION_REFRESH_WIDGET
            }
        )
        WisdomHomeWidgetProvider.updateAllWidgets(context)
        NotificationHelper.scheduleAllPrayerAlarms(context)
        NotificationHelper.syncLockscreenWisdom(context)
        LockscreenWallpaperHelper.syncIfEnabled(context)
    }
}
