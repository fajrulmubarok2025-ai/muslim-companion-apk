package com.fajrulmubarok.muslimcompanion

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.widget.RemoteViews
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import kotlin.math.roundToInt

class PrayerHomeWidgetProvider : AppWidgetProvider() {

    override fun onUpdate(
        context: Context,
        appWidgetManager: AppWidgetManager,
        appWidgetIds: IntArray
    ) {
        for (appWidgetId in appWidgetIds) {
            updateSingleWidget(context, appWidgetManager, appWidgetId)
        }
        NotificationHelper.schedulePeriodicLocationSync(context)
        LocationSyncReceiver.checkNowInBackground(context, forceFreshFix = true, source = "widget_update")
    }

    override fun onReceive(context: Context, intent: Intent) {
        super.onReceive(context, intent)
        if (intent.action == ACTION_REFRESH_WIDGET) {
            updateAllWidgets(context)
            if (!intent.getBooleanExtra("skipLocationCheck", false)) {
                LocationSyncReceiver.checkNowInBackground(context, forceFreshFix = true, source = "widget_refresh")
            }
            val schedule = PrayerStorage.load(context)
            val lat = schedule?.lat
            val lon = schedule?.lon
            if (lat != null && lon != null) {
                val pending = goAsync()
                Thread {
                    try {
                        val weatherStr = fetchLiveWeatherBrief(lat, lon)
                        if (!weatherStr.isNullOrBlank()) {
                            PrayerStorage.updateWeatherOverride(context, weatherStr)
                        }
                        updateAllWidgets(context)
                    } catch (_: Exception) {
                        // ignore network failure
                    } finally {
                        pending.finish()
                    }
                }.start()
            }
        }
    }

    companion object {
        const val ACTION_REFRESH_WIDGET = "com.fajrulmubarok.muslimcompanion.ACTION_REFRESH_WIDGET"

        private fun mapWmoDescription(code: Int, isDay: Boolean): String {
            return when {
                code == 0 -> if (isDay) "Cerah" else "Cerah Malam"
                code == 1 || code == 2 -> "Cerah Berawan"
                code == 3 -> "Berawan"
                code == 45 || code == 48 -> "Berkabut"
                code in 51..57 -> "Gerimis"
                code in 61..65 || code in 80..81 -> "Hujan Ringan"
                code == 66 || code == 67 || code == 82 -> "Hujan Lebat"
                code in 71..86 -> "Hujan Dingin"
                code >= 95 -> "Hujan Petir"
                else -> "Berawan"
            }
        }

        private fun fetchLiveWeatherBrief(lat: Double, lon: Double): String? {
            val urlStr =
                "https://api.open-meteo.com/v1/forecast?latitude=$lat&longitude=$lon" +
                    "&current=temperature_2m,relative_humidity_2m,weather_code,is_day&timezone=auto"
            val conn = (URL(urlStr).openConnection() as HttpURLConnection).apply {
                connectTimeout = 5000
                readTimeout = 5000
                requestMethod = "GET"
            }
            return try {
                if (conn.responseCode != 200) return null
                val body = conn.inputStream.bufferedReader().use { it.readText() }
                val cur = JSONObject(body).optJSONObject("current") ?: return null
                val temp = cur.optDouble("temperature_2m", Double.NaN)
                if (temp.isNaN()) return null
                val hum = cur.optDouble("relative_humidity_2m", 70.0).roundToInt()
                val code = cur.optInt("weather_code", 3)
                val isDay = cur.optInt("is_day", 1) != 0
                val desc = mapWmoDescription(code, isDay)
                "Cuaca: ${temp.roundToInt()}°C · $desc · Lembap $hum%"
            } finally {
                conn.disconnect()
            }
        }

        fun updateAllWidgets(context: Context) {
            val manager = AppWidgetManager.getInstance(context)
            val component = ComponentName(context, PrayerHomeWidgetProvider::class.java)
            val ids = manager.getAppWidgetIds(component)
            for (id in ids) {
                updateSingleWidget(context, manager, id)
            }
            PrayerCompactWidgetProvider.updateAllWidgets(context)
            PrayerHorizonWidgetProvider.updateAllWidgets(context)
            PrayerTimelineWidgetProvider.updateAllWidgets(context)
            AsmaulHusnaWidgetProvider.updateAllWidgets(context)
            IbadahStreakWidgetProvider.updateAllWidgets(context)
            WisdomHomeWidgetProvider.updateAllWidgets(context)
        }

        private fun updateSingleWidget(
            context: Context,
            manager: AppWidgetManager,
            appWidgetId: Int
        ) {
            val views = RemoteViews(context.packageName, R.layout.widget_prayer_home)
            val schedule = PrayerStorage.load(context)
            val calDates = PrayerStorage.buildIndonesianDates(schedule)

            val theme = schedule?.widgetTheme ?: "emerald"
            val rootBg = when (theme) {
                "dark" -> R.drawable.widget_bg_dark
                "glass" -> R.drawable.widget_bg_glass
                else -> R.drawable.widget_bg
            }
            val normalCellBg = if (theme == "emerald") R.drawable.widget_cell_bg else R.drawable.widget_cell_bg_dark
            views.setInt(R.id.widget_root, "setBackgroundResource", rootBg)

            views.setTextViewText(R.id.widget_gregorian_date, calDates.gregorianLabel)
            views.setTextViewText(R.id.widget_hijri_kicker, calDates.kicker)
            views.setTextViewText(R.id.widget_hijri, calDates.hijriLabel)
            views.setTextViewText(R.id.widget_pasaran, calDates.pasaranLabel)

            if (schedule != null) {
                views.setTextViewText(
                    R.id.widget_tz,
                    schedule.timezoneLabel.ifBlank { "WIB" }
                )
                views.setTextViewText(R.id.widget_location, schedule.locationName)

                val shortWeather = schedule.weatherText
                    .removePrefix("Cuaca: ")
                    .substringBefore(" · Lembap")
                    .ifBlank { "Segarkan cuaca" }
                views.setTextViewText(R.id.widget_weather, shortWeather)

                views.setTextViewText(R.id.widget_subuh_time, schedule.subuh)
                views.setTextViewText(R.id.widget_dzuhur_time, schedule.dzuhur)
                views.setTextViewText(R.id.widget_ashar_time, schedule.ashar)
                views.setTextViewText(R.id.widget_maghrib_time, schedule.maghrib)
                views.setTextViewText(R.id.widget_isya_time, schedule.isya)

                val next = PrayerStorage.computeNextWajib(schedule)
                if (next != null) {
                    views.setTextViewText(R.id.widget_next_title, next.label)
                    views.setTextViewText(R.id.widget_next_time, next.timeStr)
                } else {
                    views.setTextViewText(R.id.widget_next_title, "Hari Ini")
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
                    val bg = if (next?.key == key) R.drawable.widget_cell_active else normalCellBg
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

            // Tap weather chip / refresh button -> sync live weather + date immediately
            val refreshIntent = Intent(context, PrayerHomeWidgetProvider::class.java).apply {
                action = ACTION_REFRESH_WIDGET
            }
            val refreshPending = PendingIntent.getBroadcast(
                context,
                9000 + appWidgetId,
                refreshIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            views.setOnClickPendingIntent(R.id.widget_weather_chip, refreshPending)
            views.setOnClickPendingIntent(R.id.widget_refresh_btn, refreshPending)

            manager.updateAppWidget(appWidgetId, views)
        }
    }
}
