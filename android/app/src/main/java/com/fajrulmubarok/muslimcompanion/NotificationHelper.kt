package com.fajrulmubarok.muslimcompanion

import android.Manifest
import android.app.AlarmManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.media.AudioAttributes
import android.media.RingtoneManager
import android.os.Build
import android.os.PowerManager
import androidx.core.app.NotificationCompat
import androidx.core.content.ContextCompat
import java.util.Calendar

object NotificationHelper {
    const val CHANNEL_ADZAN = "adzan_alert_channel"
    const val CHANNEL_ADZAN_PLAYBACK = "adzan_playback_channel"
    const val CHANNEL_MUROTTAL_PLAYBACK = "murottal_playback_channel"
    const val CHANNEL_REMINDER = "reminder_channel"
    const val CHANNEL_LOCKSCREEN_WISDOM = "lockscreen_wisdom_channel"
    const val NOTIF_ID_LOCKSCREEN_WISDOM = 7701
    private const val REQ_WISDOM_ROTATE = 140
    private const val REQ_WISDOM_NEXT = 141

    fun ensureChannels(context: Context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
        val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        val alarmSound = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION)

        val adzanChannel = NotificationChannel(
            CHANNEL_ADZAN,
            "Pengingat Waktu Sholat & Adzan",
            NotificationManager.IMPORTANCE_HIGH
        ).apply {
            description = "Notifikasi prioritas tinggi saat waktu sholat wajib tiba"
            enableVibration(true)
            vibrationPattern = longArrayOf(0, 300, 150, 300)
            setSound(
                alarmSound,
                AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_NOTIFICATION)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                    .build()
            )
        }

        val playbackChannel = NotificationChannel(
            CHANNEL_ADZAN_PLAYBACK,
            "Pemutar Suara Adzan",
            NotificationManager.IMPORTANCE_HIGH
        ).apply {
            description = "Notifikasi saat Adzan sedang berkumandang dengan tombol hentikan"
            setSound(null, null)
            enableVibration(true)
            vibrationPattern = longArrayOf(0, 250, 120, 250)
        }

        val reminderChannel = NotificationChannel(
            CHANNEL_REMINDER,
            "Pra-Adzan, Puasa & Kajian",
            NotificationManager.IMPORTANCE_DEFAULT
        ).apply {
            description = "Pengingat menjelang waktu sholat, puasa sunnah, dan kajian live"
            enableVibration(true)
        }

        val murottalChannel = NotificationChannel(
            CHANNEL_MUROTTAL_PLAYBACK,
            "Pemutar Murottal Latar",
            NotificationManager.IMPORTANCE_LOW
        ).apply {
            description = "Kontrol pemutaran murottal Al-Qur'an dan Juz di latar belakang"
            setSound(null, null)
            enableVibration(false)
        }

        val lockscreenWisdomChannel = NotificationChannel(
            CHANNEL_LOCKSCREEN_WISDOM,
            "Ayat & Hadits Layar Terkunci",
            NotificationManager.IMPORTANCE_LOW
        ).apply {
            description = "Menampilkan ayat pilihan & hadits shahih berganti otomatis di layar terkunci tanpa suara"
            setSound(null, null)
            enableVibration(false)
            setShowBadge(false)
            lockscreenVisibility = Notification.VISIBILITY_PUBLIC
        }

        nm.createNotificationChannel(adzanChannel)
        nm.createNotificationChannel(playbackChannel)
        nm.createNotificationChannel(murottalChannel)
        nm.createNotificationChannel(reminderChannel)
        nm.createNotificationChannel(lockscreenWisdomChannel)
    }

    fun hasPermission(context: Context): Boolean {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) return true
        return ContextCompat.checkSelfPermission(
            context,
            Manifest.permission.POST_NOTIFICATIONS
        ) == PackageManager.PERMISSION_GRANTED
    }

    fun canScheduleExactAlarms(context: Context): Boolean {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) return true
        val am = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        return am.canScheduleExactAlarms()
    }

    fun isIgnoringBatteryOptimizations(context: Context): Boolean {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M) return true
        val pm = context.getSystemService(Context.POWER_SERVICE) as PowerManager
        return pm.isIgnoringBatteryOptimizations(context.packageName)
    }

    fun showNotification(
        context: Context,
        title: String,
        body: String,
        category: String = "adzan",
        notifId: Int = (System.currentTimeMillis() and 0x7FFFFFFF).toInt()
    ) {
        ensureChannels(context)
        if (!hasPermission(context)) return

        val channelId = if (category == "adzan" || category == "pre-adzan") CHANNEL_ADZAN else CHANNEL_REMINDER
        val tapIntent = Intent(context, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
        }
        val tapPending = PendingIntent.getActivity(
            context,
            notifId,
            tapIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val notification = NotificationCompat.Builder(context, channelId)
            .setSmallIcon(R.mipmap.ic_launcher)
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(NotificationCompat.BigTextStyle().bigText(body))
            .setPriority(
                if (channelId == CHANNEL_ADZAN) NotificationCompat.PRIORITY_HIGH
                else NotificationCompat.PRIORITY_DEFAULT
            )
            .setCategory(NotificationCompat.CATEGORY_REMINDER)
            .setAutoCancel(true)
            .setContentIntent(tapPending)
            .build()

        val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        nm.notify(notifId, notification)
    }

    fun syncLockscreenWisdom(context: Context) {
        ensureChannels(context)
        val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        val am = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        val cfg = PrayerStorage.loadWisdomConfig(context)

        val rotateIntent = Intent(context, LockscreenWisdomReceiver::class.java).apply {
            action = LockscreenWisdomReceiver.ACTION_ROTATE_WISDOM
        }

        if (!cfg.enabled) {
            nm.cancel(NOTIF_ID_LOCKSCREEN_WISDOM)
            val existingPi = PendingIntent.getBroadcast(
                context,
                REQ_WISDOM_ROTATE,
                rotateIntent,
                PendingIntent.FLAG_NO_CREATE or PendingIntent.FLAG_IMMUTABLE
            )
            if (existingPi != null) {
                am.cancel(existingPi)
                existingPi.cancel()
            }
            return
        }

        if (!hasPermission(context)) return

        val nowMs = System.currentTimeMillis()
        val (entry, nextRotateAtMs) = DailyWisdomCatalog.selectCurrent(context, nowMs)
        val kindLabel = if (entry.kind == "ayat") "Ayat Pilihan" else "Hadits Pilihan"
        val title = "$kindLabel · ${entry.source}"
        val expandedText = "${entry.arabic}\n\n\"${entry.translation}\"\n— ${entry.source}"

        val openAppIntent = Intent(context, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
        }
        val openPending = PendingIntent.getActivity(
            context,
            NOTIF_ID_LOCKSCREEN_WISDOM,
            openAppIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val nextWisdomIntent = Intent(context, LockscreenWisdomReceiver::class.java).apply {
            action = LockscreenWisdomReceiver.ACTION_NEXT_WISDOM
        }
        val nextWisdomPending = PendingIntent.getBroadcast(
            context,
            REQ_WISDOM_NEXT,
            nextWisdomIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val notification = NotificationCompat.Builder(context, CHANNEL_LOCKSCREEN_WISDOM)
            .setSmallIcon(R.mipmap.ic_launcher)
            .setContentTitle(title)
            .setContentText(entry.translation)
            .setSubText("Berganti tiap ${if (cfg.intervalHours >= 24) "24 jam" else "${cfg.intervalHours} jam"}")
            .setStyle(NotificationCompat.BigTextStyle().setBigContentTitle(title).bigText(expandedText))
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setCategory(NotificationCompat.CATEGORY_STATUS)
            .setOngoing(true)
            .setSilent(true)
            .setOnlyAlertOnce(true)
            .setShowWhen(false)
            .setContentIntent(openPending)
            .addAction(0, "Ganti Kutipan", nextWisdomPending)
            .build()

        nm.notify(NOTIF_ID_LOCKSCREEN_WISDOM, notification)

        // Schedule next automatic rotation right after current time-bucket boundary
        val rotatePi = PendingIntent.getBroadcast(
            context,
            REQ_WISDOM_ROTATE,
            rotateIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        val triggerAt = (nextRotateAtMs + 2_000L).coerceAtLeast(nowMs + 60_000L)
        try {
            if (canScheduleExactAlarms(context)) {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                    am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, rotatePi)
                } else {
                    am.setExact(AlarmManager.RTC_WAKEUP, triggerAt, rotatePi)
                }
            } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, rotatePi)
            } else {
                am.set(AlarmManager.RTC_WAKEUP, triggerAt, rotatePi)
            }
        } catch (_: Exception) {
            // ignore scheduling restriction
        }
    }

    fun scheduleAllPrayerAlarms(context: Context) {
        val schedule = PrayerStorage.load(context) ?: return
        val am = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager

        // Cancel existing request codes 100..135 cleanly
        for (reqCode in 100..135) {
            val intent = Intent(context, PrayerAlarmReceiver::class.java)
            val pi = PendingIntent.getBroadcast(
                context,
                reqCode,
                intent,
                PendingIntent.FLAG_NO_CREATE or PendingIntent.FLAG_IMMUTABLE
            )
            if (pi != null) {
                am.cancel(pi)
                pi.cancel()
            }
        }

        if (!schedule.alarmsEnabled) return

        val now = System.currentTimeMillis()
        val entries = listOf(
            Triple("Fajr", "Subuh", schedule.subuh),
            Triple("Dhuhr", "Dzuhur", schedule.dzuhur),
            Triple("Asr", "Ashar", schedule.ashar),
            Triple("Maghrib", "Maghrib", schedule.maghrib),
            Triple("Isha", "Isya", schedule.isya)
        )

        var code = 100
        for ((key, label, timeStr) in entries) {
            val todayMillis = PrayerStorage.parseTimeToday(timeStr, 0)
            val targetMillis = if (todayMillis != null && todayMillis > now + 5_000L) {
                todayMillis
            } else {
                PrayerStorage.parseTimeToday(timeStr, 1)
            }

            if (targetMillis != null) {
                scheduleSingleAlarm(
                    context = context,
                    am = am,
                    requestCode = code++,
                    triggerAt = targetMillis,
                    title = "Waktu $label Telah Tiba",
                    body = "Sekarang pukul $timeStr (${schedule.locationName}).",
                    category = "adzan",
                    isSubuh = key == "Fajr"
                )

                if (schedule.preAdzanMinutes > 0) {
                    val preMillis = targetMillis - schedule.preAdzanMinutes * 60_000L
                    if (preMillis > now + 5_000L) {
                        scheduleSingleAlarm(
                            context = context,
                            am = am,
                            requestCode = code++,
                            triggerAt = preMillis,
                            title = "${schedule.preAdzanMinutes} Menit Menuju $label",
                            body = "Bersiap menunaikan sholat $label pukul $timeStr.",
                            category = "pre-adzan",
                            isSubuh = false
                        )
                    }
                }
            }
        }

        // Extra Imsak reminder
        val imsakToday = PrayerStorage.parseTimeToday(schedule.imsak, 0)
        val imsakTarget = if (imsakToday != null && imsakToday > now + 5_000L) imsakToday
        else PrayerStorage.parseTimeToday(schedule.imsak, 1)
        if (imsakTarget != null) {
            scheduleSingleAlarm(
                context = context,
                am = am,
                requestCode = 128,
                triggerAt = imsakTarget,
                title = "Pengingat Imsak",
                body = "Masuk waktu Imsak pukul ${schedule.imsak} (${schedule.locationName}).",
                category = "reminder",
                isSubuh = false
            )
        }

        // Midnight rollover refresh (00:05 next day) so widget dates & cached month timings update cleanly
        val cal = Calendar.getInstance().apply {
            add(Calendar.DAY_OF_YEAR, 1)
            set(Calendar.HOUR_OF_DAY, 0)
            set(Calendar.MINUTE, 5)
            set(Calendar.SECOND, 0)
            set(Calendar.MILLISECOND, 0)
        }
        scheduleSingleAlarm(
            context = context,
            am = am,
            requestCode = 130,
            triggerAt = cal.timeInMillis,
            title = "",
            body = "",
            category = "refresh_only",
            isSubuh = false
        )

        schedulePeriodicWidgetSync(context, am)
    }

    fun schedulePeriodicWidgetSync(context: Context, alarmMgr: AlarmManager? = null) {
        val am = alarmMgr ?: (context.getSystemService(Context.ALARM_SERVICE) as AlarmManager)
        val syncIntent = Intent(context, WidgetSyncReceiver::class.java)
        val syncPi = PendingIntent.getBroadcast(
            context,
            132,
            syncIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        try {
            am.setInexactRepeating(
                AlarmManager.RTC,
                System.currentTimeMillis() + AlarmManager.INTERVAL_HOUR * 2,
                AlarmManager.INTERVAL_HOUR * 2,
                syncPi
            )
        } catch (_: Exception) {
            // ignore
        }
    }

    private fun scheduleSingleAlarm(
        context: Context,
        am: AlarmManager,
        requestCode: Int,
        triggerAt: Long,
        title: String,
        body: String,
        category: String,
        isSubuh: Boolean
    ) {
        val intent = Intent(context, PrayerAlarmReceiver::class.java).apply {
            putExtra("title", title)
            putExtra("body", body)
            putExtra("category", category)
            putExtra("notifId", 5000 + requestCode)
            putExtra("isSubuh", isSubuh)
        }
        val pi = PendingIntent.getBroadcast(
            context,
            requestCode,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val canExact = canScheduleExactAlarms(context)

        try {
            if (category == "adzan" && canExact) {
                val showIntent = PendingIntent.getActivity(
                    context,
                    requestCode + 2000,
                    Intent(context, MainActivity::class.java),
                    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
                )
                am.setAlarmClock(AlarmManager.AlarmClockInfo(triggerAt, showIntent), pi)
            } else if (canExact) {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                    am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, pi)
                } else {
                    am.setExact(AlarmManager.RTC_WAKEUP, triggerAt, pi)
                }
            } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, pi)
            } else {
                am.set(AlarmManager.RTC_WAKEUP, triggerAt, pi)
            }
        } catch (_: SecurityException) {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, pi)
            } else {
                am.set(AlarmManager.RTC_WAKEUP, triggerAt, pi)
            }
        }
    }
}
