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

class PrayerTimelineWidgetProvider : AppWidgetProvider() {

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
            val component = ComponentName(context, PrayerTimelineWidgetProvider::class.java)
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
            val views = RemoteViews(context.packageName, R.layout.widget_prayer_timeline)
            val schedule = PrayerStorage.load(context)
            val calDates = PrayerStorage.buildIndonesianDates(schedule)

            val theme = schedule?.widgetTheme ?: "dark"
            val highContrast = schedule?.widgetHighContrast ?: false
            val rootBg = when {
                highContrast -> R.drawable.widget_bg_high_contrast
                theme == "dark" -> R.drawable.widget_bg_timeline
                else -> PrayerStorage.widgetThemeDrawableRes(theme, R.drawable.widget_bg_timeline, false)
            }
            val opacity = (schedule?.widgetOpacity ?: 1.0f).coerceIn(0.68f, 1.0f)
            val fontScale = PrayerStorage.widgetFontScaleMultiplier(schedule?.widgetFontScale ?: "normal")

            views.setInt(R.id.timeline_widget_root, "setBackgroundResource", rootBg)
            views.setFloat(R.id.timeline_widget_root, "setAlpha", opacity)
            views.setTextViewTextSize(R.id.timeline_next_name, TypedValue.COMPLEX_UNIT_SP, 16f * fontScale)
            views.setTextViewTextSize(R.id.timeline_next_time, TypedValue.COMPLEX_UNIT_SP, 15f * fontScale)
            views.setTextViewTextSize(R.id.tl_time_subuh, TypedValue.COMPLEX_UNIT_SP, 12f * fontScale)
            views.setTextViewTextSize(R.id.tl_time_dzuhur, TypedValue.COMPLEX_UNIT_SP, 12f * fontScale)
            views.setTextViewTextSize(R.id.tl_time_ashar, TypedValue.COMPLEX_UNIT_SP, 12f * fontScale)
            views.setTextViewTextSize(R.id.tl_time_maghrib, TypedValue.COMPLEX_UNIT_SP, 12f * fontScale)
            views.setTextViewTextSize(R.id.tl_time_isya, TypedValue.COMPLEX_UNIT_SP, 12f * fontScale)

            if (schedule != null) {
                val doneToday = PrayerStorage.getWidgetPrayersDoneToday(context)
                val timeDisplayMap = listOf(
                    Triple("Fajr", R.id.tl_time_subuh, schedule.subuh),
                    Triple("Dhuhr", R.id.tl_time_dzuhur, schedule.dzuhur),
                    Triple("Asr", R.id.tl_time_ashar, schedule.ashar),
                    Triple("Maghrib", R.id.tl_time_maghrib, schedule.maghrib),
                    Triple("Isha", R.id.tl_time_isya, schedule.isya)
                )
                for ((k, tvId, tStr) in timeDisplayMap) {
                    val isDone = doneToday.contains(k)
                    views.setTextViewText(tvId, if (isDone) "✓ $tStr" else tStr)
                }

                val progress = PrayerStorage.computePrayerProgressPercent(schedule)
                views.setProgressBar(R.id.timeline_prayer_progress, 100, progress, false)

                val city = schedule.locationName.substringBefore(",").trim().ifBlank { "Muslim Companion" }
                views.setTextViewText(R.id.timeline_subtitle, "$city · ${calDates.hijriLabel}")

                val activeIqamah = PrayerStorage.computeActiveIqamah(schedule)
                val next = PrayerStorage.computeNextWajib(schedule)
                val nextKey = next?.key
                if (activeIqamah != null) {
                    views.setTextViewText(R.id.timeline_next_name, "Iqamah ${activeIqamah.label}")
                    views.setTextViewText(R.id.timeline_next_time, activeIqamah.iqamahTimeStr)
                    val remaining = activeIqamah.endAtMillis - System.currentTimeMillis()
                    if (remaining > 1_000L) {
                        views.setChronometerCountDown(R.id.timeline_countdown, true)
                        views.setChronometer(
                            R.id.timeline_countdown,
                            SystemClock.elapsedRealtime() + remaining,
                            null,
                            true
                        )
                    } else {
                        views.setChronometer(R.id.timeline_countdown, SystemClock.elapsedRealtime(), "Iqamah", false)
                    }
                } else if (next != null) {
                    views.setTextViewText(R.id.timeline_next_name, next.label)
                    views.setTextViewText(R.id.timeline_next_time, next.timeStr)
                    val remaining = next.triggerAtMillis - System.currentTimeMillis()
                    if (remaining > 1_000L) {
                        views.setChronometerCountDown(R.id.timeline_countdown, true)
                        views.setChronometer(
                            R.id.timeline_countdown,
                            SystemClock.elapsedRealtime() + remaining,
                            null,
                            true
                        )
                    } else {
                        views.setChronometer(R.id.timeline_countdown, SystemClock.elapsedRealtime(), "Saatnya", false)
                    }
                } else {
                    views.setTextViewText(R.id.timeline_next_name, "Jadwal Sholat")
                    views.setTextViewText(R.id.timeline_next_time, "--:--")
                    views.setChronometer(R.id.timeline_countdown, SystemClock.elapsedRealtime(), null, false)
                }

                val cellMap = listOf(
                    "Fajr" to R.id.tl_cell_subuh,
                    "Dhuhr" to R.id.tl_cell_dzuhur,
                    "Asr" to R.id.tl_cell_ashar,
                    "Maghrib" to R.id.tl_cell_maghrib,
                    "Isha" to R.id.tl_cell_isya
                )
                for ((idx, pair) in cellMap.withIndex()) {
                    val (key, cellId) = pair
                    val bg = when {
                        doneToday.contains(key) -> R.drawable.widget_cell_done
                        key == nextKey -> R.drawable.widget_cell_active
                        else -> R.drawable.widget_cell_bg_dark
                    }
                    views.setInt(cellId, "setBackgroundResource", bg)
                    val toggleIntent = Intent(context, LockscreenWisdomReceiver::class.java).apply {
                        action = LockscreenWisdomReceiver.ACTION_TOGGLE_PRAYER_CELL
                        putExtra("prayerKey", key)
                    }
                    val togglePending = PendingIntent.getBroadcast(
                        context,
                        9400 + appWidgetId * 10 + idx,
                        toggleIntent,
                        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
                    )
                    views.setOnClickPendingIntent(cellId, togglePending)
                }
            } else {
                views.setProgressBar(R.id.timeline_prayer_progress, 100, 0, false)
                views.setTextViewText(R.id.timeline_subtitle, calDates.hijriLabel)
                views.setChronometer(R.id.timeline_countdown, SystemClock.elapsedRealtime(), null, false)
            }

            val launchIntent = Intent(context, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
            }
            val launchPending = PendingIntent.getActivity(
                context,
                6300 + appWidgetId,
                launchIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            views.setOnClickPendingIntent(R.id.timeline_widget_root, launchPending)

            manager.updateAppWidget(appWidgetId, views)
        }
    }
}
