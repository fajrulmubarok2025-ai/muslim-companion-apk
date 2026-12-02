package com.fajrulmubarok.muslimcompanion

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.view.View
import android.widget.RemoteViews

class PrayerHomeWidgetProvider : AppWidgetProvider() {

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
        if (intent.action == ACTION_REFRESH_WIDGET) {
            updateAllWidgets(context)
        }
    }

    companion object {
        const val ACTION_REFRESH_WIDGET = "com.fajrulmubarok.muslimcompanion.ACTION_REFRESH_WIDGET"

        fun updateAllWidgets(context: Context) {
            val manager = AppWidgetManager.getInstance(context)
            val component = ComponentName(context, PrayerHomeWidgetProvider::class.java)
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
            val views = RemoteViews(context.packageName, R.layout.widget_prayer_home)
            val schedule = PrayerStorage.load(context)

            if (schedule != null) {
                val locText = if (schedule.timezoneLabel.isNotBlank()) {
                    "${schedule.locationName} · ${schedule.timezoneLabel}"
                } else {
                    schedule.locationName
                }
                views.setTextViewText(R.id.widget_location, locText)
                views.setTextViewText(
                    R.id.widget_hijri,
                    schedule.hijriText.ifBlank { "Muslim Companion" }
                )
                if (schedule.weatherText.isNotBlank()) {
                    views.setTextViewText(R.id.widget_weather, schedule.weatherText)
                    views.setViewVisibility(R.id.widget_weather, View.VISIBLE)
                } else {
                    views.setViewVisibility(R.id.widget_weather, View.GONE)
                }

                views.setTextViewText(R.id.widget_subuh_time, schedule.subuh)
                views.setTextViewText(R.id.widget_dzuhur_time, schedule.dzuhur)
                views.setTextViewText(R.id.widget_ashar_time, schedule.ashar)
                views.setTextViewText(R.id.widget_maghrib_time, schedule.maghrib)
                views.setTextViewText(R.id.widget_isya_time, schedule.isya)

                val next = PrayerStorage.computeNextWajib(schedule)
                if (next != null) {
                    views.setTextViewText(R.id.widget_next_title, "Berikutnya: ${next.label}")
                    views.setTextViewText(R.id.widget_next_time, next.timeStr)
                } else {
                    views.setTextViewText(R.id.widget_next_title, "Jadwal Sholat Hari Ini")
                    views.setTextViewText(R.id.widget_next_time, "--:--")
                }

                val cellMap = mapOf(
                    "Fajr" to R.id.widget_cell_subuh,
                    "Dhuhr" to R.id.widget_cell_dzuhur,
                    "Asr" to R.id.widget_cell_ashar,
                    "Maghrib" to R.id.widget_cell_maghrib,
                    "Isha" to R.id.widget_cell_isya
                )
                for ((key, cellId) in cellMap) {
                    val bg = if (next?.key == key) R.drawable.widget_cell_active else R.drawable.widget_cell_bg
                    views.setInt(cellId, "setBackgroundResource", bg)
                }
            }

            // Tap root -> open MainActivity
            val launchIntent = Intent(context, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
            }
            val launchPending = PendingIntent.getActivity(
                context,
                appWidgetId,
                launchIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            views.setOnClickPendingIntent(R.id.widget_root, launchPending)

            // Tap Segarkan -> refresh widget immediately
            val refreshIntent = Intent(context, PrayerHomeWidgetProvider::class.java).apply {
                action = ACTION_REFRESH_WIDGET
            }
            val refreshPending = PendingIntent.getBroadcast(
                context,
                9000 + appWidgetId,
                refreshIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            views.setOnClickPendingIntent(R.id.widget_refresh_btn, refreshPending)

            manager.updateAppWidget(appWidgetId, views)
        }
    }
}
