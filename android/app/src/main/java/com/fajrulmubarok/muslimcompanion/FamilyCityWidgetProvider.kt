package com.fajrulmubarok.muslimcompanion

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.util.TypedValue
import android.view.View
import android.widget.RemoteViews
import java.util.Calendar
import java.util.TimeZone

class FamilyCityWidgetProvider : AppWidgetProvider() {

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
            val component = ComponentName(context, FamilyCityWidgetProvider::class.java)
            val ids = manager.getAppWidgetIds(component)
            for (id in ids) {
                updateSingleWidget(context, manager, id)
            }
        }

        private fun computeRemoteNextPrayer(
            lat: Double,
            lon: Double,
            tzLabel: String
        ): Triple<String, String, String> {
            val nowMs = System.currentTimeMillis()
            val timings = PrayerStorage.calculateOfflineKemenagTimings(lat, lon, nowMs)
            val tzId = when {
                tzLabel.equals("AST", ignoreCase = true) || (lat in 18.0..28.0 && lon in 36.0..45.0) -> "Asia/Riyadh"
                tzLabel.equals("WIT", ignoreCase = true) || lon >= 125.6 -> "Asia/Jayapura"
                tzLabel.equals("WITA", ignoreCase = true) || lon >= 114.45 -> "Asia/Makassar"
                else -> "Asia/Jakarta"
            }
            val displayTz = tzLabel.ifBlank {
                when (tzId) {
                    "Asia/Riyadh" -> "AST"
                    "Asia/Jayapura" -> "WIT"
                    "Asia/Makassar" -> "WITA"
                    else -> "WIB"
                }
            }
            val cal = Calendar.getInstance(TimeZone.getTimeZone(tzId)).apply { timeInMillis = nowMs }
            val curMin = cal.get(Calendar.HOUR_OF_DAY) * 60 + cal.get(Calendar.MINUTE)
            val slots = listOf(
                "Subuh" to timings.optString("Fajr", "04:30"),
                "Dzuhur" to timings.optString("Dhuhr", "12:00"),
                "Ashar" to timings.optString("Asr", "15:15"),
                "Maghrib" to timings.optString("Maghrib", "18:00"),
                "Isya" to timings.optString("Isha", "19:15")
            )
            for ((label, hhmm) in slots) {
                val parts = hhmm.split(":")
                if (parts.size == 2) {
                    val m = (parts[0].toIntOrNull() ?: 0) * 60 + (parts[1].toIntOrNull() ?: 0)
                    if (m > curMin) {
                        return Triple(label, hhmm, displayTz)
                    }
                }
            }
            return Triple(slots[0].first, slots[0].second, displayTz)
        }

        private fun updateSingleWidget(
            context: Context,
            manager: AppWidgetManager,
            appWidgetId: Int
        ) {
            val views = RemoteViews(context.packageName, R.layout.widget_family_city)
            val schedule = PrayerStorage.load(context)
            val theme = schedule?.widgetTheme ?: "dark"
            val highContrast = schedule?.widgetHighContrast ?: false
            val rootBg = PrayerStorage.widgetThemeDrawableRes(theme, R.drawable.widget_bg_dark, highContrast)
            val opacity = (schedule?.widgetOpacity ?: 1.0f).coerceIn(0.68f, 1.0f)
            val fontScale = PrayerStorage.widgetFontScaleMultiplier(schedule?.widgetFontScale ?: "normal")

            views.setInt(R.id.family_widget_root, "setBackgroundResource", rootBg)
            views.setFloat(R.id.family_widget_root, "setAlpha", opacity)
            views.setTextViewTextSize(R.id.family_local_time, TypedValue.COMPLEX_UNIT_SP, 19f * fontScale)
            views.setTextViewTextSize(R.id.family_remote_time, TypedValue.COMPLEX_UNIT_SP, 19f * fontScale)

            if (schedule != null) {
                views.setTextViewText(R.id.family_local_name, schedule.locationName.ifBlank { "Lokasi Anda" })
                val localNext = PrayerStorage.computeNextWajib(schedule)
                if (localNext != null) {
                    views.setTextViewText(R.id.family_local_next, localNext.label)
                    views.setTextViewText(R.id.family_local_time, localNext.timeStr)
                } else {
                    views.setTextViewText(R.id.family_local_next, "Subuh")
                    views.setTextViewText(R.id.family_local_time, "--:--")
                }

                val resolvedCities = when {
                    schedule.familyCities.isNotEmpty() -> schedule.familyCities.take(3)
                    schedule.familyCityName.isNotBlank() && schedule.familyCityLat != null && schedule.familyCityLon != null -> {
                        listOf(
                            FamilyCityData(
                                name = schedule.familyCityName,
                                lat = schedule.familyCityLat,
                                lon = schedule.familyCityLon,
                                timezoneLabel = schedule.familyCityTz
                            )
                        )
                    }
                    else -> listOf(
                        FamilyCityData(
                            name = "Makkah",
                            lat = 21.4225,
                            lon = 39.8262,
                            timezoneLabel = "AST"
                        )
                    )
                }

                val city1 = resolvedCities[0]
                val famTz1 = city1.timezoneLabel.ifBlank {
                    if (city1.name.contains("Makkah", true) || city1.name.contains("Madinah", true)) "AST" else ""
                }
                val (rLabel, rTime, rTz) = computeRemoteNextPrayer(city1.lat, city1.lon, famTz1)
                views.setTextViewText(R.id.family_remote_name, city1.name)
                views.setTextViewText(R.id.family_remote_next, rLabel)
                views.setTextViewText(R.id.family_remote_time, rTime)
                views.setTextViewText(R.id.family_remote_tz, rTz)

                if (resolvedCities.size >= 2) {
                    views.setViewVisibility(R.id.family_extra_row, View.VISIBLE)
                    val city2 = resolvedCities[1]
                    val (l2, t2, tz2) = computeRemoteNextPrayer(city2.lat, city2.lon, city2.timezoneLabel)
                    val short2 = city2.name.substringBefore(",").trim()
                    views.setTextViewText(R.id.family_extra_city2, "$short2 · $l2 $t2 $tz2")

                    if (resolvedCities.size >= 3) {
                        val city3 = resolvedCities[2]
                        val (l3, t3, tz3) = computeRemoteNextPrayer(city3.lat, city3.lon, city3.timezoneLabel)
                        val short3 = city3.name.substringBefore(",").trim()
                        views.setViewVisibility(R.id.family_extra_city3, View.VISIBLE)
                        views.setTextViewText(R.id.family_extra_city3, "$short3 · $l3 $t3 $tz3")
                    } else {
                        views.setViewVisibility(R.id.family_extra_city3, View.GONE)
                        views.setTextViewText(R.id.family_extra_city3, "")
                    }
                } else {
                    views.setViewVisibility(R.id.family_extra_row, View.GONE)
                }
            } else {
                val (rLabel, rTime, rTz) = computeRemoteNextPrayer(21.4225, 39.8262, "AST")
                views.setTextViewText(R.id.family_local_name, "Lokasi Anda")
                views.setTextViewText(R.id.family_local_next, "Jadwal Sholat")
                views.setTextViewText(R.id.family_local_time, "--:--")
                views.setTextViewText(R.id.family_remote_name, "Makkah")
                views.setTextViewText(R.id.family_remote_next, rLabel)
                views.setTextViewText(R.id.family_remote_time, rTime)
                views.setTextViewText(R.id.family_remote_tz, rTz)
                views.setViewVisibility(R.id.family_extra_row, View.GONE)
            }

            val launchIntent = Intent(context, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
            }
            val launchPending = PendingIntent.getActivity(
                context,
                6900 + appWidgetId,
                launchIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            views.setOnClickPendingIntent(R.id.family_widget_root, launchPending)

            manager.updateAppWidget(appWidgetId, views)
        }
    }
}
