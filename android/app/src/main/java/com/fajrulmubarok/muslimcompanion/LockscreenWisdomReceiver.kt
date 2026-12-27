package com.fajrulmubarok.muslimcompanion

import android.app.AlarmManager
import android.app.NotificationManager
import android.app.PendingIntent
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
        const val ACTION_MARK_PRAYER_DONE = "com.fajrulmubarok.muslimcompanion.ACTION_MARK_PRAYER_DONE"
        const val ACTION_TOGGLE_PRAYER_CELL = "com.fajrulmubarok.muslimcompanion.ACTION_TOGGLE_PRAYER_CELL"
        const val ACTION_PRAYER_DONE_CHANGED = "com.fajrulmubarok.muslimcompanion.ACTION_PRAYER_DONE_CHANGED"
        const val ACTION_TAP_TASBIH_NOTIF = "com.fajrulmubarok.muslimcompanion.ACTION_TAP_TASBIH_NOTIF"
        const val ACTION_TOGGLE_MUTE_ADZAN = "com.fajrulmubarok.muslimcompanion.ACTION_TOGGLE_MUTE_ADZAN"
        const val ACTION_SNOOZE_PRAYER_NOTIF = "com.fajrulmubarok.muslimcompanion.ACTION_SNOOZE_PRAYER_NOTIF"
        const val ACTION_KHATAM_ADD_PAGE = "com.fajrulmubarok.muslimcompanion.ACTION_KHATAM_ADD_PAGE"
    }

    private fun resolveCurrentWajibKey(schedule: StoredPrayerSchedule): String {
        val now = System.currentTimeMillis()
        val slots = listOf(
            "Fajr" to schedule.subuh,
            "Dhuhr" to schedule.dzuhur,
            "Asr" to schedule.ashar,
            "Maghrib" to schedule.maghrib,
            "Isha" to schedule.isya
        )
        var current = "Fajr"
        for ((key, hhmm) in slots) {
            val ms = PrayerStorage.parseTimeToday(hhmm, 0) ?: continue
            if (ms <= now) current = key
        }
        return current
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
                    theme = cfg.theme,
                    quietHoursEnabled = cfg.quietHoursEnabled,
                    quietStartHour = cfg.quietStartHour,
                    quietEndHour = cfg.quietEndHour,
                    interactiveActions = cfg.interactiveActions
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
            ACTION_MARK_PRAYER_DONE -> {
                val schedule = PrayerStorage.load(context)
                if (schedule != null) {
                    val key = resolveCurrentWajibKey(schedule)
                    PrayerStorage.recordWidgetPrayerDone(context, key)
                    Toast.makeText(context, "Alhamdulillah, sholat ditandai selesai", Toast.LENGTH_SHORT).show()
                    context.sendBroadcast(
                        Intent(ACTION_PRAYER_DONE_CHANGED).apply {
                            setPackage(context.packageName)
                            putExtra("prayerKey", key)
                        }
                    )
                    PrayerHomeWidgetProvider.updateAllWidgets(context)
                }
            }
            ACTION_TOGGLE_PRAYER_CELL -> {
                val key = intent.getStringExtra("prayerKey").orEmpty()
                if (key in listOf("Fajr", "Dhuhr", "Asr", "Maghrib", "Isha")) {
                    val nowDone = PrayerStorage.toggleWidgetPrayerDoneToday(context, key)
                    val label = when (key) {
                        "Fajr" -> "Subuh"
                        "Dhuhr" -> "Dzuhur"
                        "Asr" -> "Ashar"
                        "Maghrib" -> "Maghrib"
                        else -> "Isya"
                    }
                    Toast.makeText(
                        context,
                        if (nowDone) "✓ $label ditandai selesai" else "$label belum selesai",
                        Toast.LENGTH_SHORT
                    ).show()
                    if (nowDone) {
                        context.sendBroadcast(
                            Intent(ACTION_PRAYER_DONE_CHANGED).apply {
                                setPackage(context.packageName)
                                putExtra("prayerKey", key)
                            }
                        )
                    }
                    PrayerHomeWidgetProvider.updateAllWidgets(context)
                }
            }
            ACTION_TAP_TASBIH_NOTIF -> {
                val delta = PrayerStorage.incrementWidgetTasbihDelta(context)
                IbadahStreakWidgetProvider.updateAllWidgets(context)
                QuickActionsWidgetProvider.updateAllWidgets(context)
                context.sendBroadcast(
                    Intent(IbadahStreakWidgetProvider.ACTION_TASBIH_DELTA_CHANGED).apply {
                        setPackage(context.packageName)
                        putExtra("delta", delta)
                    }
                )
                NotificationHelper.syncLockscreenWisdom(context)
            }
            ACTION_ROTATE_WISDOM -> {
                NotificationHelper.syncLockscreenWisdom(context)
                WisdomHomeWidgetProvider.updateAllWidgets(context)
                LockscreenWallpaperHelper.syncIfEnabled(context)
            }
            ACTION_TOGGLE_MUTE_ADZAN -> {
                val untilMs = PrayerStorage.toggleAdzanQuickMute(context, minutes = 60)
                if (untilMs > System.currentTimeMillis()) {
                    Toast.makeText(context, "Suara adzan dibisukan 1 jam", Toast.LENGTH_SHORT).show()
                } else {
                    Toast.makeText(context, "Suara adzan aktif kembali", Toast.LENGTH_SHORT).show()
                }
                QuickActionsWidgetProvider.updateAllWidgets(context)
            }
            ACTION_SNOOZE_PRAYER_NOTIF -> {
                val notifId = intent.getIntExtra("notifId", 5100)
                val title = intent.getStringExtra("title").orEmpty().ifBlank { "Pengingat Sholat" }
                val body = intent.getStringExtra("body").orEmpty().ifBlank { "Sudah 10 menit berlalu. Yuk sempatkan menunaikan sholat." }
                try {
                    val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
                    nm.cancel(notifId)
                } catch (_: Exception) {
                    // ignore
                }
                val snoozeIntent = Intent(context, PrayerAlarmReceiver::class.java).apply {
                    putExtra("category", "reminder")
                    putExtra("title", title)
                    putExtra("body", body)
                    putExtra("notifId", notifId + 50)
                    putExtra("isSubuh", false)
                }
                val pi = PendingIntent.getBroadcast(
                    context,
                    7250,
                    snoozeIntent,
                    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
                )
                val triggerAt = System.currentTimeMillis() + 10 * 60_000L
                val am = context.getSystemService(Context.ALARM_SERVICE) as? AlarmManager
                try {
                    if (am != null) {
                        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, pi)
                        } else {
                            am.set(AlarmManager.RTC_WAKEUP, triggerAt, pi)
                        }
                    }
                } catch (_: Exception) {
                    // ignore
                }
                Toast.makeText(context, "Pengingat ditunda 10 menit", Toast.LENGTH_SHORT).show()
            }
            ACTION_KHATAM_ADD_PAGE -> {
                val pages = PrayerStorage.incrementKhatamPageToday(context)
                KhatamWidgetProvider.updateAllWidgets(context)
                Toast.makeText(context, "Progres Khatam hari ini: $pages halaman", Toast.LENGTH_SHORT).show()
                context.sendBroadcast(
                    Intent(KhatamWidgetProvider.ACTION_KHATAM_CHANGED).apply {
                        setPackage(context.packageName)
                        putExtra("pagesToday", pages)
                    }
                )
            }
        }
    }
}
