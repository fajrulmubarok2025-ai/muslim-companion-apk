package com.fajrulmubarok.muslimcompanion

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.os.SystemClock
import android.util.TypedValue
import android.view.View
import android.widget.RemoteViews

class PrayerCompactWidgetProvider : AppWidgetProvider() {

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
            val refreshHome = Intent(context, PrayerHomeWidgetProvider::class.java).apply {
                action = PrayerHomeWidgetProvider.ACTION_REFRESH_WIDGET
            }
            context.sendBroadcast(refreshHome)
        }
    }

    companion object {
        fun updateAllWidgets(context: Context) {
            val manager = AppWidgetManager.getInstance(context)
            val component = ComponentName(context, PrayerCompactWidgetProvider::class.java)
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
            val views = RemoteViews(context.packageName, R.layout.widget_prayer_compact)
            val schedule = PrayerStorage.load(context)
            val calDates = PrayerStorage.buildIndonesianDates(schedule)

            val theme = schedule?.widgetTheme ?: "emerald"
            val highContrast = schedule?.widgetHighContrast ?: false
            val rootBg = PrayerStorage.widgetThemeDrawableRes(theme, R.drawable.widget_bg, highContrast)
            val opacity = (schedule?.widgetOpacity ?: 1.0f).coerceIn(0.25f, 1.0f)
            val fontScale = PrayerStorage.widgetFontScaleMultiplier(schedule?.widgetFontScale ?: "normal")
            val showWeather = schedule?.widgetShowWeather ?: true
            val showPasaran = schedule?.widgetShowPasaran ?: true

            views.setInt(R.id.widget_compact_root, "setBackgroundResource", rootBg)
            views.setFloat(R.id.widget_compact_root, "setAlpha", opacity)

            val datesLabel = if (showPasaran) {
                "${calDates.hijriLabel} · ${calDates.pasaranLabel}"
            } else {
                calDates.hijriLabel
            }
            views.setTextViewText(R.id.widget_compact_dates, datesLabel)
            views.setTextViewTextSize(R.id.widget_compact_clock, TypedValue.COMPLEX_UNIT_SP, 22f * fontScale)
            views.setTextViewTextSize(R.id.widget_compact_clock_seconds, TypedValue.COMPLEX_UNIT_SP, 11f * fontScale)
            views.setTextViewTextSize(R.id.widget_compact_next, TypedValue.COMPLEX_UNIT_SP, 12f * fontScale)
            views.setViewVisibility(R.id.widget_compact_weather_chip, if (showWeather) View.VISIBLE else View.GONE)

            if (schedule != null) {
                views.setTextViewText(
                    R.id.widget_compact_tz,
                    schedule.timezoneLabel.ifBlank { "WIB" }
                )
                val shortWeather = schedule.weatherText
                    .removePrefix("Cuaca: ")
                    .substringBefore(" · Lembap")
                    .ifBlank { "Segarkan cuaca" }
                views.setTextViewText(R.id.widget_compact_weather, shortWeather)

                val progress = PrayerStorage.computePrayerProgressPercent(schedule)
                views.setProgressBar(R.id.widget_compact_progress, 100, progress, false)

                val next = PrayerStorage.computeNextWajib(schedule)
                val nextText = if (next != null) {
                    "${next.label} ${next.timeStr}"
                } else {
                    schedule.locationName
                }
                views.setTextViewText(R.id.widget_compact_next, nextText)

                if (next != null) {
                    val remaining = next.triggerAtMillis - System.currentTimeMillis()
                    if (remaining > 1_000L) {
                        views.setChronometerCountDown(R.id.widget_compact_countdown, true)
                        views.setChronometer(
                            R.id.widget_compact_countdown,
                            SystemClock.elapsedRealtime() + remaining,
                            null,
                            true
                        )
                    } else {
                        views.setChronometer(
                            R.id.widget_compact_countdown,
                            SystemClock.elapsedRealtime(),
                            "Saatnya",
                            false
                        )
                    }
                } else {
                    views.setChronometer(R.id.widget_compact_countdown, SystemClock.elapsedRealtime(), null, false)
                }
            } else {
                views.setProgressBar(R.id.widget_compact_progress, 100, 0, false)
                views.setChronometer(R.id.widget_compact_countdown, SystemClock.elapsedRealtime(), null, false)
            }

            val launchIntent = Intent(context, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
            }
            val launchPending = PendingIntent.getActivity(
                context,
                5000 + appWidgetId,
                launchIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            views.setOnClickPendingIntent(R.id.widget_compact_root, launchPending)

            val refreshIntent = Intent(context, PrayerHomeWidgetProvider::class.java).apply {
                action = PrayerHomeWidgetProvider.ACTION_REFRESH_WIDGET
            }
            val refreshPending = PendingIntent.getBroadcast(
                context,
                9500 + appWidgetId,
                refreshIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            views.setOnClickPendingIntent(R.id.widget_compact_weather_chip, refreshPending)
            views.setOnClickPendingIntent(R.id.widget_compact_refresh, refreshPending)

            manager.updateAppWidget(appWidgetId, views)
        }
    }
}
