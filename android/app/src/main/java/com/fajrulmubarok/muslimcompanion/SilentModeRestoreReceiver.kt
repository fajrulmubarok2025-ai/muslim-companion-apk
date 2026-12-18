package com.fajrulmubarok.muslimcompanion

import android.app.NotificationManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.media.AudioManager
import android.os.Build

class SilentModeRestoreReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent?) {
        val action = intent?.action ?: return
        val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager
        val hasPolicy = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            nm?.isNotificationPolicyAccessGranted == true
        } else {
            true
        }
        if (!hasPolicy) return

        val am = context.getSystemService(Context.AUDIO_SERVICE) as? AudioManager ?: return

        when (action) {
            ACTION_APPLY_SILENT -> {
                val schedule = PrayerStorage.load(context)
                if (schedule?.autoSilentPrayer != true) return
                val durationMinutes = intent.getIntExtra(
                    EXTRA_DURATION_MINUTES,
                    schedule.autoSilentMinutes
                ).coerceIn(5, 60)
                try {
                    PrayerStorage.savePreviousRingerModeIfUnset(context, am.ringerMode)
                    am.ringerMode = AudioManager.RINGER_MODE_VIBRATE
                    val restoreAt = System.currentTimeMillis() + durationMinutes * 60_000L
                    NotificationHelper.scheduleSilentModeAction(
                        context = context,
                        action = ACTION_RESTORE_RINGER,
                        triggerAt = restoreAt,
                        requestCode = NotificationHelper.REQ_SILENT_RESTORE,
                        durationMinutes = durationMinutes
                    )
                } catch (_: Exception) {
                    // ignore OEM DND enforcement edge cases
                }
            }
            ACTION_RESTORE_RINGER -> {
                try {
                    val prev = PrayerStorage.consumePreviousRingerMode(context)
                    am.ringerMode = if (prev >= 0) prev else AudioManager.RINGER_MODE_NORMAL
                } catch (_: Exception) {
                    // ignore
                }
            }
        }
    }

    companion object {
        const val ACTION_APPLY_SILENT = "com.fajrulmubarok.muslimcompanion.ACTION_APPLY_SILENT"
        const val ACTION_RESTORE_RINGER = "com.fajrulmubarok.muslimcompanion.ACTION_RESTORE_RINGER"
        const val EXTRA_DURATION_MINUTES = "extra_duration_minutes"
    }
}
