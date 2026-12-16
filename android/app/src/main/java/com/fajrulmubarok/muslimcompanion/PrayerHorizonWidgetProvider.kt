package com.fajrulmubarok.muslimcompanion

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.os.SystemClock
import android.widget.RemoteViews

class PrayerHorizonWidgetProvider : AppWidgetProvider() {

    override fun onUpdate(
        context: Context,
        appWidgetManager: AppWidgetManager,
        appWidgetIds: IntArray
    ) {
        for (appWidgetId in appWidgetIds) {
            updateSingleWidget(context, appWidgetManager, appWidgetId)
        }
    }

    override fun onReceive(context: Context, intent: Intent) {
        super.onReceive(context, intent)
        if (intent.action == PrayerHomeWidgetProvider.ACTION_REFRESH_WIDGET) {
            updateAllWidgets(context)
        }
    }

    companion object {
        fun updateAllWidgets(context: Context) {
            val manager = AppWidgetManager.getInstance(context)
            val component = ComponentName(context, PrayerHorizonWidgetProvider::class.java)
            val ids = manager.getAppWidgetIds(component)
            for (id in ids) {
                updateSingleWidget(context, manager, id)
            }
        }

        private fun updateSingleWidget(
            context: Context,
            manager: AppWidgetManager,
            appWidgetId: Int
        ) {
            val views = RemoteViews(context.packageName, R.layout.widget_prayer_horizon)
            val schedule = PrayerStorage.load(context)
            val calDates = PrayerStorage.buildIndonesianDates(schedule)

            views.setTextViewText(R.id.horizon_hijri, calDates.hijriLabel)

            if (schedule != null) {
                views.setTextViewText(
                    R.id.horizon_location_tz,
                    schedule.timezoneLabel.ifBlank { "WIB" }
                )
                val next = PrayerStorage.computeNextWajib(schedule)
                if (next != null) {
                    views.setTextViewText(R.id.horizon_next_label, next.label)
                    views.setTextViewText(R.id.horizon_next_time, next.timeStr)
                    val remaining = (next.triggerAtMillis - System.currentTimeMillis()).coerceAtLeast(0L)
                    views.setChronometerCountDown(R.id.horizon_countdown, true)
                    views.setChronometer(
                        R.id.horizon_countdown,
                        SystemClock.elapsedRealtime() + remaining,
                        null,
                        true
                    )
                } else {
                    views.setTextViewText(R.id.horizon_next_label, schedule.locationName)
                    views.setTextViewText(R.id.horizon_next_time, "--:--")
                    views.setChronometer(R.id.horizon_countdown, SystemClock.elapsedRealtime(), null, false)
                }
            } else {
                views.setTextViewText(R.id.horizon_next_label, "Jadwal Sholat")
                views.setTextViewText(R.id.horizon_next_time, "--:--")
                views.setChronometer(R.id.horizon_countdown, SystemClock.elapsedRealtime(), null, false)
            }

            val launchIntent = Intent(context, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
            }
            val launchPending = PendingIntent.getActivity(
                context,
                6200 + appWidgetId,
                launchIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            views.setOnClickPendingIntent(R.id.horizon_widget_root, launchPending)

            manager.updateAppWidget(appWidgetId, views)
        }
    }
}
