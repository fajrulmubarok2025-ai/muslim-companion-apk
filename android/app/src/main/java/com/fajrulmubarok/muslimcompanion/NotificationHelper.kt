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
import android.view.View
import android.widget.RemoteViews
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
    private const val REQ_WISDOM_COPY = 142
    private const val REQ_WISDOM_SURAH = 143
    private const val REQ_WISDOM_DONE_PRAYER = 146
    private const val REQ_WISDOM_TASBIH = 147
    private const val REQ_WISDOM_DZIKIR = 148
    const val REQ_SILENT_APPLY = 161
    const val REQ_SILENT_RESTORE = 162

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
        notifId: Int = (System.currentTimeMillis() and 0x7FFFFFFF).toInt(),
        silent: Boolean = false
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

        val builder = NotificationCompat.Builder(context, channelId)
            .setSmallIcon(R.drawable.ic_notif_crescent)
            .setColor(0xFF059669.toInt())
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(NotificationCompat.BigTextStyle().bigText(body))
            .setPriority(
                if (channelId == CHANNEL_ADZAN) NotificationCompat.PRIORITY_HIGH
                else NotificationCompat.PRIORITY_DEFAULT
            )
            .setCategory(NotificationCompat.CATEGORY_REMINDER)
            .setSilent(silent)
            .setAutoCancel(true)
            .setContentIntent(tapPending)

        if (category == "adzan" || category == "pre-adzan") {
            val snoozeIntent = Intent(context, LockscreenWisdomReceiver::class.java).apply {
                action = LockscreenWisdomReceiver.ACTION_SNOOZE_PRAYER_NOTIF
                putExtra("notifId", notifId)
                putExtra("title", title)
                putExtra("body", body)
            }
            val snoozePi = PendingIntent.getBroadcast(
                context,
                notifId + 700,
                snoozeIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            builder.addAction(0, "Tunda 10 mnt", snoozePi)
        }

        if (PrayerStorage.isSmartwatchCompactMode(context)) {
            builder.extend(NotificationCompat.WearableExtender())
        }

        val notification = builder.build()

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

        // Quiet hours: hide ongoing notification during rest window, keep auto-rotate alarm alive
        if (PrayerStorage.isQuietHoursNow(cfg, nowMs)) {
            nm.cancel(NOTIF_ID_LOCKSCREEN_WISDOM)
            val rotatePiQuiet = PendingIntent.getBroadcast(
                context,
                REQ_WISDOM_ROTATE,
                rotateIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            val wakeAt = (nextRotateAtMs + 2_000L).coerceAtLeast(nowMs + 30 * 60_000L)
            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                    am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, wakeAt, rotatePiQuiet)
                } else {
                    am.set(AlarmManager.RTC_WAKEUP, wakeAt, rotatePiQuiet)
                }
            } catch (_: Exception) {
                // ignore
            }
            return
        }
        val kindLabel = if (entry.kind == "ayat") "Ayat Pilihan" else "Hadits Pilihan"
        val title = "$kindLabel · ${entry.source}"
        val intervalText = if (cfg.intervalHours >= 24) "Tiap 24 jam" else "Tiap ${cfg.intervalHours} jam"

        val bgRes = when (cfg.theme) {
            "dark" -> R.drawable.lockscreen_wisdom_bg_dark
            "light" -> R.drawable.lockscreen_wisdom_bg_light
            else -> R.drawable.lockscreen_wisdom_bg_emerald
        }
        val headerColor = when (cfg.theme) {
            "dark" -> 0xFF6EE7B7.toInt()
            "light" -> 0xFF047857.toInt()
            else -> 0xFFA7F3D0.toInt()
        }
        val intervalColor = when (cfg.theme) {
            "dark" -> 0xFFFCD34D.toInt()
            "light" -> 0xFFB45309.toInt()
            else -> 0xFFFDE68A.toInt()
        }
        val arabicColor = when (cfg.theme) {
            "light" -> 0xFF0F172A.toInt()
            else -> 0xFFFFFFFF.toInt()
        }
        val translationColor = when (cfg.theme) {
            "dark" -> 0xFFE2E8F0.toInt()
            "light" -> 0xFF334155.toInt()
            else -> 0xFFECFDF5.toInt()
        }
        val dividerColor = when (cfg.theme) {
            "light" -> 0x26059669.toInt()
            else -> 0x26FFFFFF.toInt()
        }
        val footerColor = when (cfg.theme) {
            "dark" -> 0xFF94A3B8.toInt()
            "light" -> 0xFF059669.toInt()
            else -> 0xFFA7F3D0.toInt()
        }

        val compactViews = RemoteViews(context.packageName, R.layout.notif_wisdom_compact).apply {
            setInt(R.id.wisdom_compact_root, "setBackgroundResource", bgRes)
            setInt(R.id.wisdom_compact_icon, "setColorFilter", headerColor)
            setTextViewText(R.id.wisdom_compact_meta, title)
            setTextColor(R.id.wisdom_compact_meta, headerColor)
            setTextViewText(R.id.wisdom_compact_interval, intervalText)
            setTextColor(R.id.wisdom_compact_interval, intervalColor)
            setTextViewText(R.id.wisdom_compact_translation, entry.translation)
            setTextColor(R.id.wisdom_compact_translation, arabicColor)
        }

        val expandedViews = RemoteViews(context.packageName, R.layout.notif_wisdom_expanded).apply {
            setInt(R.id.wisdom_expanded_root, "setBackgroundResource", bgRes)
            setInt(R.id.wisdom_icon, "setColorFilter", headerColor)
            setTextViewText(R.id.wisdom_header_label, title)
            setTextColor(R.id.wisdom_header_label, headerColor)
            setTextViewText(R.id.wisdom_interval_label, intervalText)
            setTextColor(R.id.wisdom_interval_label, intervalColor)
            setTextViewText(R.id.wisdom_arabic_text, entry.arabic)
            setTextColor(R.id.wisdom_arabic_text, arabicColor)
            setTextViewText(R.id.wisdom_translation_text, "\"${entry.translation}\"")
            setTextColor(R.id.wisdom_translation_text, translationColor)
            setInt(R.id.wisdom_divider, "setBackgroundColor", dividerColor)
            setTextViewText(
                R.id.wisdom_footer,
                if (entry.surahNum > 0) "Muslim Companion · Ketuk Buka Surah untuk baca lengkap"
                else "Muslim Companion · Berganti otomatis di layar terkunci"
            )
            setTextColor(R.id.wisdom_footer, footerColor)
            setViewVisibility(R.id.wisdom_actions_row, if (cfg.interactiveActions) View.VISIBLE else View.GONE)
        }

        if (cfg.interactiveActions) {
            val doneIntent = Intent(context, LockscreenWisdomReceiver::class.java).apply {
                action = LockscreenWisdomReceiver.ACTION_MARK_PRAYER_DONE
            }
            val donePending = PendingIntent.getBroadcast(
                context,
                REQ_WISDOM_DONE_PRAYER,
                doneIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            val tasbihIntent = Intent(context, LockscreenWisdomReceiver::class.java).apply {
                action = LockscreenWisdomReceiver.ACTION_TAP_TASBIH_NOTIF
            }
            val tasbihPending = PendingIntent.getBroadcast(
                context,
                REQ_WISDOM_TASBIH,
                tasbihIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            val dzikirIntent = Intent(context, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP
                putExtra("openTab", "panduan")
                putExtra("openQuickAction", "dzikir")
            }
            val dzikirPending = PendingIntent.getActivity(
                context,
                REQ_WISDOM_DZIKIR,
                dzikirIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            val tasbihTotal = PrayerStorage.load(context)?.tasbihCount ?: PrayerStorage.getWidgetTasbihDelta(context)
            expandedViews.setTextViewText(R.id.wisdom_btn_tasbih, "+1 Tasbih ($tasbihTotal)")
            expandedViews.setOnClickPendingIntent(R.id.wisdom_btn_done_prayer, donePending)
            expandedViews.setOnClickPendingIntent(R.id.wisdom_btn_tasbih, tasbihPending)
            expandedViews.setOnClickPendingIntent(R.id.wisdom_btn_dzikir, dzikirPending)
        }

        val openAppIntent = Intent(context, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP
            if (entry.surahNum > 0) {
                putExtra("openSurahNum", entry.surahNum)
                putExtra("openAyatNum", entry.ayatNum.coerceAtLeast(1))
            }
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

        val copyWisdomIntent = Intent(context, LockscreenWisdomReceiver::class.java).apply {
            action = LockscreenWisdomReceiver.ACTION_COPY_WISDOM
        }
        val copyWisdomPending = PendingIntent.getBroadcast(
            context,
            REQ_WISDOM_COPY,
            copyWisdomIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val builder = NotificationCompat.Builder(context, CHANNEL_LOCKSCREEN_WISDOM)
            .setSmallIcon(R.drawable.ic_notif_crescent)
            .setColor(0xFF059669.toInt())
            .setContentTitle(title)
            .setContentText(entry.translation)
            .setStyle(NotificationCompat.DecoratedCustomViewStyle())
            .setCustomContentView(compactViews)
            .setCustomBigContentView(expandedViews)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setCategory(NotificationCompat.CATEGORY_STATUS)
            .setOngoing(true)
            .setSilent(true)
            .setOnlyAlertOnce(true)
            .setShowWhen(false)
            .setContentIntent(openPending)
            .addAction(0, "Ganti", nextWisdomPending)
            .addAction(0, "Salin", copyWisdomPending)

        if (entry.surahNum > 0) {
            val surahIntent = Intent(context, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP
                putExtra("openSurahNum", entry.surahNum)
                putExtra("openAyatNum", entry.ayatNum.coerceAtLeast(1))
            }
            val surahPending = PendingIntent.getActivity(
                context,
                REQ_WISDOM_SURAH,
                surahIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            builder.addAction(0, "Buka Surah", surahPending)
        }

        if (PrayerStorage.isSmartwatchCompactMode(context)) {
            val wearExt = NotificationCompat.WearableExtender()
                .setHintAvoidBackgroundClipping(true)
            val watchDoneIntent = Intent(context, LockscreenWisdomReceiver::class.java).apply {
                action = LockscreenWisdomReceiver.ACTION_MARK_PRAYER_DONE
            }
            val watchDonePi = PendingIntent.getBroadcast(
                context,
                REQ_WISDOM_DONE_PRAYER,
                watchDoneIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            val watchTasbihIntent = Intent(context, LockscreenWisdomReceiver::class.java).apply {
                action = LockscreenWisdomReceiver.ACTION_TAP_TASBIH_NOTIF
            }
            val watchTasbihPi = PendingIntent.getBroadcast(
                context,
                REQ_WISDOM_TASBIH,
                watchTasbihIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            wearExt.addAction(NotificationCompat.Action.Builder(0, "Sudah Sholat", watchDonePi).build())
            wearExt.addAction(NotificationCompat.Action.Builder(0, "+1 Tasbih", watchTasbihPi).build())
            builder.extend(wearExt)
        }

        nm.notify(NOTIF_ID_LOCKSCREEN_WISDOM, builder.build())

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

    private fun nextDailyOffsetMillis(baseHhmm: String, offsetMinutes: Int, now: Long): Long? {
        val t0 = PrayerStorage.parseTimeToday(baseHhmm, 0)?.plus(offsetMinutes * 60_000L)
        if (t0 != null && t0 > now + 5_000L) return t0
        return PrayerStorage.parseTimeToday(baseHhmm, 1)?.plus(offsetMinutes * 60_000L)
    }

    private fun computeNextTahajudMillis(schedule: StoredPrayerSchedule, now: Long): Long? {
        val yestMaghrib = PrayerStorage.parseTimeToday(schedule.maghrib, -1)
        val todayFajr = PrayerStorage.parseTimeToday(schedule.subuh, 0)
        if (yestMaghrib != null && todayFajr != null && todayFajr > yestMaghrib) {
            val third0 = yestMaghrib + ((todayFajr - yestMaghrib) * 2L) / 3L
            if (third0 > now + 5_000L) return third0
        }
        val todayMaghrib = PrayerStorage.parseTimeToday(schedule.maghrib, 0) ?: return null
        val tmrFajr = PrayerStorage.parseTimeToday(schedule.subuh, 1) ?: return null
        if (tmrFajr <= todayMaghrib) return null
        return todayMaghrib + ((tmrFajr - todayMaghrib) * 2L) / 3L
    }

    fun scheduleAllPrayerAlarms(context: Context) {
        val schedule = PrayerStorage.load(context) ?: return
        val am = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager

        // Cancel existing request codes 100..159 cleanly
        for (reqCode in 100..159) {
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

        val now = System.currentTimeMillis()

        if (schedule.alarmsEnabled) {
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
                    val resolvedMode = schedule.resolvedSoundModeFor(key)
                    scheduleSingleAlarm(
                        context = context,
                        am = am,
                        requestCode = code++,
                        triggerAt = targetMillis,
                        title = "Waktu $label Telah Tiba",
                        body = "Sekarang pukul $timeStr (${schedule.locationName}).",
                        category = "adzan",
                        isSubuh = key == "Fajr",
                        soundMode = resolvedMode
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
                                isSubuh = false,
                                soundMode = "chime"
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

            // Extra Sunnah & Dzikir reminders
            if (schedule.sunriseWarning) {
                nextDailyOffsetMillis(schedule.terbit, -10, now)?.let { trig ->
                    scheduleSingleAlarm(
                        context = context,
                        am = am,
                        requestCode = 134,
                        triggerAt = trig,
                        title = "10 Menit Menuju Terbit (Syuruq)",
                        body = "Waktu Subuh akan berakhir pukul ${schedule.terbit} (${schedule.locationName}).",
                        category = "reminder",
                        isSubuh = false
                    )
                }
            }

            if (schedule.dhuhaReminder) {
                val dhuhaTarget = if (schedule.dhuha != "--:--" && schedule.dhuha.isNotBlank()) {
                    nextDailyOffsetMillis(schedule.dhuha, 0, now)
                } else {
                    nextDailyOffsetMillis(schedule.terbit, 23, now)
                }
                dhuhaTarget?.let { trig ->
                    scheduleSingleAlarm(
                        context = context,
                        am = am,
                        requestCode = 135,
                        triggerAt = trig,
                        title = "Waktu Sholat Dhuha Telah Masuk",
                        body = "Luangkan waktu untuk sholat Dhuha (${schedule.dhuha}) sebagai sedekah persendian.",
                        category = "reminder",
                        isSubuh = false
                    )
                }
            }

            if (schedule.tahajudReminder) {
                computeNextTahajudMillis(schedule, now)?.let { trig ->
                    scheduleSingleAlarm(
                        context = context,
                        am = am,
                        requestCode = 136,
                        triggerAt = trig,
                        title = "Sepertiga Malam Terakhir (Tahajud)",
                        body = "Waktu mustajab untuk Qiyamul Lail, istighfar, dan munajat sebelum Subuh (${schedule.subuh}).",
                        category = "reminder",
                        isSubuh = false
                    )
                }
            }

            if (schedule.dzikirPagiPetang) {
                nextDailyOffsetMillis(schedule.subuh, 15, now)?.let { trig ->
                    scheduleSingleAlarm(
                        context = context,
                        am = am,
                        requestCode = 137,
                        triggerAt = trig,
                        title = "Waktunya Dzikir Pagi",
                        body = "Luangkan 5 menit membaca Al-Ma'tsurat & doa pagi agar hari ini dilindungi Allah.",
                        category = "reminder",
                        isSubuh = false
                    )
                }
                nextDailyOffsetMillis(schedule.ashar, 15, now)?.let { trig ->
                    scheduleSingleAlarm(
                        context = context,
                        am = am,
                        requestCode = 138,
                        triggerAt = trig,
                        title = "Waktunya Dzikir Petang",
                        body = "Luangkan waktu membaca dzikir petang selepas sholat Ashar (${schedule.ashar}).",
                        category = "reminder",
                        isSubuh = false
                    )
                }
            }
        }

        // H-1 Puasa Sunnah reminder every evening at 20:00 (receiver validates whether tomorrow has a Sunnah fast)
        if (schedule.fastingH1Reminder) {
            val h1Cal = Calendar.getInstance().apply {
                set(Calendar.HOUR_OF_DAY, 20)
                set(Calendar.MINUTE, 0)
                set(Calendar.SECOND, 0)
                set(Calendar.MILLISECOND, 0)
                if (timeInMillis <= now + 5_000L) {
                    add(Calendar.DAY_OF_YEAR, 1)
                }
            }
            scheduleSingleAlarm(
                context = context,
                am = am,
                requestCode = 139,
                triggerAt = h1Cal.timeInMillis,
                title = "Pengingat Puasa Sunnah Besok",
                body = "",
                category = "fasting_h1",
                isSubuh = false
            )
        }

        // Friday Ba'da Ashar Mustajab Doa reminder (~1 hour before Maghrib)
        if (schedule.mustajabReminder) {
            PrayerStorage.addMinutesToHHMM(schedule.maghrib, -60)?.let { mh ->
                val calFri = Calendar.getInstance().apply {
                    set(Calendar.DAY_OF_WEEK, Calendar.FRIDAY)
                    val parts = mh.split(":")
                    set(Calendar.HOUR_OF_DAY, parts[0].toIntOrNull() ?: 16)
                    set(Calendar.MINUTE, parts[1].toIntOrNull() ?: 45)
                    set(Calendar.SECOND, 0)
                    set(Calendar.MILLISECOND, 0)
                    if (timeInMillis <= now + 5_000L) {
                        add(Calendar.WEEK_OF_YEAR, 1)
                    }
                }
                scheduleSingleAlarm(
                    context = context,
                    am = am,
                    requestCode = 144,
                    triggerAt = calFri.timeInMillis,
                    title = "Waktu Mustajab Doa (Ba'da Ashar Jumat)",
                    body = "1 jam menuju Maghrib (${schedule.maghrib}). Perbanyak doa terbaik di penghujung hari Jumat.",
                    category = "reminder",
                    isSubuh = false
                )
            }
        }

        // Daily Mengaji Al-Qur'an reminder every night at 20:30
        if (schedule.quranDailyReminder) {
            val quranCal = Calendar.getInstance().apply {
                set(Calendar.HOUR_OF_DAY, 20)
                set(Calendar.MINUTE, 30)
                set(Calendar.SECOND, 0)
                set(Calendar.MILLISECOND, 0)
                if (timeInMillis <= now + 5_000L) {
                    add(Calendar.DAY_OF_YEAR, 1)
                }
            }
            scheduleSingleAlarm(
                context = context,
                am = am,
                requestCode = 145,
                triggerAt = quranCal.timeInMillis,
                title = "Waktunya Mengaji Al-Qur'an Malam Ini",
                body = "Luangkan 10 menit sebelum tidur untuk membaca Al-Qur'an dan menyambung target harian Anda.",
                category = "quran_daily",
                isSubuh = false
            )
        }

        // Ending-time warning reminders (15 or 20 min before current prayer window closes)
        val warnMin = schedule.endingWarningMinutes
        if (warnMin == 15 || warnMin == 20) {
            val windows = listOf(
                Triple(149, "Subuh", schedule.terbit),
                Triple(150, "Dzuhur", schedule.ashar),
                Triple(151, "Ashar", schedule.maghrib),
                Triple(152, "Maghrib", schedule.isya)
            )
            for ((reqCode, prayerLabel, endTime) in windows) {
                nextDailyOffsetMillis(endTime, -warnMin, now)?.let { trig ->
                    scheduleSingleAlarm(
                        context = context,
                        am = am,
                        requestCode = reqCode,
                        triggerAt = trig,
                        title = "Sisa $warnMin Menit Waktu $prayerLabel",
                        body = "Waktu $prayerLabel berakhir pukul $endTime (${schedule.locationName}). Segera tunaikan bila belum.",
                        category = "reminder",
                        isSubuh = false
                    )
                }
            }
        }

        // Friday special reminder at 09:00 for Al-Kahfi & shalawat
        if (schedule.fridaySpecialReminder) {
            val friMorning = Calendar.getInstance().apply {
                set(Calendar.DAY_OF_WEEK, Calendar.FRIDAY)
                set(Calendar.HOUR_OF_DAY, 9)
                set(Calendar.MINUTE, 0)
                set(Calendar.SECOND, 0)
                set(Calendar.MILLISECOND, 0)
                if (timeInMillis <= now + 5_000L) {
                    add(Calendar.WEEK_OF_YEAR, 1)
                }
            }
            scheduleSingleAlarm(
                context = context,
                am = am,
                requestCode = 153,
                triggerAt = friMorning.timeInMillis,
                title = "Jumat Berkah · Al-Kahfi & Shalawat",
                body = "Jangan lupa membaca Surah Al-Kahfi, memperbanyak shalawat, dan bersiap sholat Jumat.",
                category = "reminder",
                isSubuh = false
            )
        }

        // Weekly ibadah review reminder every Sunday at 19:30
        if (schedule.weeklyReviewReminder) {
            val sunReview = Calendar.getInstance().apply {
                set(Calendar.DAY_OF_WEEK, Calendar.SUNDAY)
                set(Calendar.HOUR_OF_DAY, 19)
                set(Calendar.MINUTE, 30)
                set(Calendar.SECOND, 0)
                set(Calendar.MILLISECOND, 0)
                if (timeInMillis <= now + 5_000L) {
                    add(Calendar.WEEK_OF_YEAR, 1)
                }
            }
            val totalWeeklyPrayers = schedule.weeklyDaysDone.sumOf { it.second }
            val summaryBody = if (totalWeeklyPrayers > 0 || schedule.streakDays > 0) {
                "Capaian minggu ini: $totalWeeklyPrayers/35 sholat wajib · Streak ${schedule.streakDays} hari. Mari evaluasi & tingkatkan pekan depan."
            } else {
                "Saatnya meninjau konsistensi sholat, dzikir, dan tilawah sepekan ini agar pekan depan lebih istiqamah."
            }
            scheduleSingleAlarm(
                context = context,
                am = am,
                requestCode = 154,
                triggerAt = sunReview.timeInMillis,
                title = "Evaluasi Ibadah Mingguan",
                body = summaryBody,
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
        schedulePeriodicLocationSync(context, am)
    }

    fun schedulePeriodicLocationSync(
        context: Context,
        alarmMgr: AlarmManager? = null,
        registerListeners: Boolean = true
    ) {
        val am = alarmMgr ?: (context.getSystemService(Context.ALARM_SERVICE) as AlarmManager)
        val locIntent = Intent(context, LocationSyncReceiver::class.java).apply {
            action = LocationSyncReceiver.ACTION_PERIODIC_LOCATION_SYNC
        }
        val enabled = PrayerStorage.isAutoGpsEnabled(context)
        if (!enabled) {
            val existingPi = PendingIntent.getBroadcast(
                context,
                133,
                locIntent,
                PendingIntent.FLAG_NO_CREATE or PendingIntent.FLAG_IMMUTABLE
            )
            if (existingPi != null) {
                am.cancel(existingPi)
                existingPi.cancel()
            }
            LocationSyncReceiver.unregisterBackgroundLocationUpdates(context)
            LocationSyncJobService.cancelAll(context)
            return
        }

        // 1. System-managed persisted JobScheduler (15-min periodic, Doze-friendly, full execution window)
        LocationSyncJobService.schedulePeriodic(context)

        // 2. Register passive (zero-battery) & background network location listeners
        if (registerListeners) {
            LocationSyncReceiver.registerBackgroundLocationUpdates(context)
        }

        // 3. Backup RTC_WAKEUP alarm every 20 minutes
        val locPi = PendingIntent.getBroadcast(
            context,
            133,
            locIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        val nextAt = System.currentTimeMillis() + 20L * 60_000L
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, nextAt, locPi)
            } else {
                am.set(AlarmManager.RTC_WAKEUP, nextAt, locPi)
            }
        } catch (_: Exception) {
            // ignore
        }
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

    fun scheduleSilentModeAction(
        context: Context,
        action: String,
        triggerAt: Long,
        requestCode: Int,
        durationMinutes: Int
    ) {
        val am = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        val intent = Intent(context, SilentModeRestoreReceiver::class.java).apply {
            this.action = action
            putExtra(SilentModeRestoreReceiver.EXTRA_DURATION_MINUTES, durationMinutes)
        }
        val pi = PendingIntent.getBroadcast(
            context,
            requestCode,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        val canExact = canScheduleExactAlarms(context)
        try {
            if (canExact) {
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
        } catch (_: Exception) {
            // ignore scheduling restriction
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
        isSubuh: Boolean,
        soundMode: String = ""
    ) {
        val intent = Intent(context, PrayerAlarmReceiver::class.java).apply {
            putExtra("title", title)
            putExtra("body", body)
            putExtra("category", category)
            putExtra("notifId", 5000 + requestCode)
            putExtra("isSubuh", isSubuh)
            if (soundMode.isNotBlank()) putExtra("soundMode", soundMode)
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
