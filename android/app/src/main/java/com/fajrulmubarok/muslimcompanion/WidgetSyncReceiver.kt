package com.fajrulmubarok.muslimcompanion

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

class WidgetSyncReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val refreshIntent = Intent(context, PrayerHomeWidgetProvider::class.java).apply {
            action = PrayerHomeWidgetProvider.ACTION_REFRESH_WIDGET
            putExtra("skipLocationCheck", true)
        }
        context.sendBroadcast(refreshIntent)
        WisdomHomeWidgetProvider.updateAllWidgets(context)
        NotificationHelper.syncLockscreenWisdom(context)
        LockscreenWallpaperHelper.syncIfEnabled(context)
        LocationSyncReceiver.checkNowInBackground(context, forceFreshFix = true, source = "widget_sync")
    }
}
