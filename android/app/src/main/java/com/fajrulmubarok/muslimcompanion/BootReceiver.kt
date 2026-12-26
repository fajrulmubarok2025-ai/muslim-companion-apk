package com.fajrulmubarok.muslimcompanion

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

class BootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        when (intent.action) {
            Intent.ACTION_BOOT_COMPLETED,
            Intent.ACTION_TIME_CHANGED,
            Intent.ACTION_TIMEZONE_CHANGED,
            Intent.ACTION_DATE_CHANGED -> {
                NotificationHelper.scheduleAllPrayerAlarms(context)
                NotificationHelper.schedulePeriodicWidgetSync(context)
                NotificationHelper.schedulePeriodicLocationSync(context)
                LocationSyncReceiver.checkNowInBackground(context, forceFreshFix = true, source = "boot")
                NotificationHelper.syncLockscreenWisdom(context)
                LockscreenWallpaperHelper.syncIfEnabled(context)
                context.sendBroadcast(
                    Intent(context, PrayerHomeWidgetProvider::class.java).apply {
                        action = PrayerHomeWidgetProvider.ACTION_REFRESH_WIDGET
                        putExtra("skipLocationCheck", true)
                    }
                )
            }
        }
    }
}
