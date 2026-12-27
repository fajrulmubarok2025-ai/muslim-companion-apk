package com.fajrulmubarok.muslimcompanion

import android.app.NotificationManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build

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
                val quickMuted = PrayerStorage.isAdzanCurrentlyMuted(context)
                val mode = if (quickMuted) {
                    "silent"
                } else {
                    intent.getStringExtra("soundMode")?.takeIf { it.isNotBlank() }
                        ?: schedule?.webSoundMode
                        ?: "adzan_file"
                }
                when (mode) {
                    "adzan_file" -> AdzanPlayerService.startAdzan(context, title, body, isSubuh)
                    "silent" -> NotificationHelper.showNotification(
                        context,
                        if (quickMuted) "$title (Dibisukan)" else title,
                        body,
                        category,
                        notifId,
                        silent = true
                    )
                    else -> NotificationHelper.showNotification(context, title, body, category, notifId, silent = false)
                }
                if (schedule?.autoSilentPrayer == true) {
                    val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager
                    val hasDndPolicy = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                        nm?.isNotificationPolicyAccessGranted == true
                    } else {
                        true
                    }
                    if (hasDndPolicy) {
                        NotificationHelper.scheduleSilentModeAction(
                            context = context,
                            action = SilentModeRestoreReceiver.ACTION_APPLY_SILENT,
                            triggerAt = System.currentTimeMillis() + 90_000L,
                            requestCode = NotificationHelper.REQ_SILENT_APPLY,
                            durationMinutes = schedule.autoSilentMinutes
                        )
                    }
                }
            }
            category == "quran_daily" -> {
                NotificationHelper.showNotification(
                    context,
                    title.ifBlank { "Waktunya Mengaji Al-Qur'an Malam Ini" },
                    body.ifBlank { "Luangkan 10 menit sebelum tidur untuk membaca Al-Qur'an & menyambung target harian Anda." },
                    "quran_daily",
                    notifId
                )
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
                putExtra("skipLocationCheck", true)
            }
        )
        WisdomHomeWidgetProvider.updateAllWidgets(context)
        NotificationHelper.scheduleAllPrayerAlarms(context)
        NotificationHelper.syncLockscreenWisdom(context)
        val forceWallpaper = category == "adzan" || category == "refresh_only"
        LockscreenWallpaperHelper.syncIfEnabled(context, force = forceWallpaper)
        LocationSyncReceiver.checkNowInBackground(context, forceFreshFix = true, source = "alarm")
    }
}
