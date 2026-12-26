package com.fajrulmubarok.muslimcompanion

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.os.SystemClock
import android.util.TypedValue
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

            val theme = schedule?.widgetTheme ?: "dark"
            val highContrast = schedule?.widgetHighContrast ?: false
            val rootBg = when {
                highContrast -> R.drawable.widget_bg_high_contrast
                theme == "dark" -> R.drawable.widget_bg_horizon
                else -> PrayerStorage.widgetThemeDrawableRes(theme, R.drawable.widget_bg_horizon, false)
            }
            val opacity = (schedule?.widgetOpacity ?: 1.0f).coerceIn(0.68f, 1.0f)
            val fontScale = PrayerStorage.widgetFontScaleMultiplier(schedule?.widgetFontScale ?: "normal")

            views.setInt(R.id.horizon_widget_root, "setBackgroundResource", rootBg)
            views.setFloat(R.id.horizon_widget_root, "setAlpha", opacity)
            views.setTextViewText(R.id.horizon_hijri, calDates.hijriLabel)
            views.setTextViewTextSize(R.id.horizon_next_time, TypedValue.COMPLEX_UNIT_SP, 28f * fontScale)
            views.setTextViewTextSize(R.id.horizon_next_label, TypedValue.COMPLEX_UNIT_SP, 14f * fontScale)

            if (schedule != null) {
                views.setTextViewText(
                    R.id.horizon_location_tz,
                    schedule.timezoneLabel.ifBlank { "WIB" }
                )
                val progress = PrayerStorage.computePrayerProgressPercent(schedule)
                views.setProgressBar(R.id.horizon_prayer_progress, 100, progress, false)

                val activeIqamah = PrayerStorage.computeActiveIqamah(schedule)
                val next = PrayerStorage.computeNextWajib(schedule)
                if (activeIqamah != null) {
                    views.setTextViewText(R.id.horizon_next_label, "Iqamah ${activeIqamah.label}")
                    views.setTextViewText(R.id.horizon_next_time, activeIqamah.iqamahTimeStr)
                    val remaining = activeIqamah.endAtMillis - System.currentTimeMillis()
                    if (remaining > 1_000L) {
                        views.setChronometerCountDown(R.id.horizon_countdown, true)
                        views.setChronometer(
                            R.id.horizon_countdown,
                            SystemClock.elapsedRealtime() + remaining,
                            null,
                            true
                        )
                    } else {
                        views.setChronometer(R.id.horizon_countdown, SystemClock.elapsedRealtime(), "Iqamah", false)
                    }
                } else if (next != null) {
                    views.setTextViewText(R.id.horizon_next_label, next.label)
                    views.setTextViewText(R.id.horizon_next_time, next.timeStr)
                    val remaining = next.triggerAtMillis - System.currentTimeMillis()
                    if (remaining > 1_000L) {
                        views.setChronometerCountDown(R.id.horizon_countdown, true)
                        views.setChronometer(
                            R.id.horizon_countdown,
                            SystemClock.elapsedRealtime() + remaining,
                            null,
                            true
                        )
                    } else {
                        views.setChronometer(R.id.horizon_countdown, SystemClock.elapsedRealtime(), "Saatnya", false)
                    }
                } else {
                    views.setTextViewText(R.id.horizon_next_label, schedule.locationName)
                    views.setTextViewText(R.id.horizon_next_time, "--:--")
                    views.setChronometer(R.id.horizon_countdown, SystemClock.elapsedRealtime(), null, false)
                }
            } else {
                views.setProgressBar(R.id.horizon_prayer_progress, 100, 0, false)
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
