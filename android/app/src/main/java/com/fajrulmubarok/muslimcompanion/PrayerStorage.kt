package com.fajrulmubarok.muslimcompanion

import android.content.Context
import org.json.JSONObject
import java.io.File
import java.util.Calendar

data class StoredPrayerSchedule(
    val locationName: String,
    val timezoneLabel: String,
    val hijriText: String,
    val weatherText: String,
    val alarmsEnabled: Boolean,
    val preAdzanMinutes: Int,
    val webSoundMode: String,
    val imsak: String,
    val subuh: String,
    val terbit: String,
    val dhuha: String,
    val dzuhur: String,
    val ashar: String,
    val maghrib: String,
    val isya: String
)

data class NextPrayerEntry(
    val key: String,
    val label: String,
    val timeStr: String,
    val triggerAtMillis: Long
)

object PrayerStorage {
    private const val PREF_NAME = "MuslimCompanionPrefs"
    private const val KEY_JSON = "prayer_schedule_json"
    private const val KEY_ADZAN_NAME = "custom_adzan_file_name"
    private const val FILE_CUSTOM_ADZAN = "custom_adzan_audio"

    fun getCustomAdzanFile(context: Context): File = File(context.filesDir, FILE_CUSTOM_ADZAN)

    fun getCustomAdzanName(context: Context): String {
        val f = getCustomAdzanFile(context)
        if (!f.exists() || f.length() <= 0L) return ""
        return context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)
            .getString(KEY_ADZAN_NAME, "Adzan Pilihan.mp3") ?: "Adzan Pilihan.mp3"
    }

    fun setCustomAdzanName(context: Context, name: String) {
        context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)
            .edit()
            .putString(KEY_ADZAN_NAME, name)
            .apply()
    }

    fun clearCustomAdzan(context: Context) {
        try {
            val f = getCustomAdzanFile(context)
            if (f.exists()) f.delete()
        } catch (_: Exception) {
            // ignore
        }
        context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)
            .edit()
            .remove(KEY_ADZAN_NAME)
            .apply()
    }

    fun saveFromJson(context: Context, jsonStr: String) {
        context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)
            .edit()
            .putString(KEY_JSON, jsonStr)
            .apply()
    }

    fun load(context: Context): StoredPrayerSchedule? {
        val raw = context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)
            .getString(KEY_JSON, null) ?: return null
        return try {
            val obj = JSONObject(raw)
            val timings = obj.optJSONObject("timings") ?: JSONObject()
            StoredPrayerSchedule(
                locationName = obj.optString("locationName", "Muslim Companion"),
                timezoneLabel = obj.optString("timezoneLabel", ""),
                hijriText = obj.optString("hijriText", ""),
                weatherText = obj.optString("weatherText", ""),
                alarmsEnabled = obj.optBoolean("alarmsEnabled", true),
                preAdzanMinutes = obj.optInt("preAdzanMinutes", 10),
                webSoundMode = obj.optString("webSoundMode", "adzan_file"),
                imsak = timings.optString("Imsak", "--:--"),
                subuh = timings.optString("Fajr", "--:--"),
                terbit = timings.optString("Sunrise", "--:--"),
                dhuha = timings.optString("Dhuha", "--:--"),
                dzuhur = timings.optString("Dhuhr", "--:--"),
                ashar = timings.optString("Asr", "--:--"),
                maghrib = timings.optString("Maghrib", "--:--"),
                isya = timings.optString("Isha", "--:--")
            )
        } catch (_: Exception) {
            null
        }
    }

    fun parseTimeToday(hhmm: String, addDays: Int = 0): Long? {
        val parts = hhmm.trim().split(":")
        if (parts.size != 2) return null
        val h = parts[0].toIntOrNull() ?: return null
        val m = parts[1].toIntOrNull() ?: return null
        if (h !in 0..23 || m !in 0..59) return null
        val cal = Calendar.getInstance().apply {
            if (addDays != 0) add(Calendar.DAY_OF_YEAR, addDays)
            set(Calendar.HOUR_OF_DAY, h)
            set(Calendar.MINUTE, m)
            set(Calendar.SECOND, 0)
            set(Calendar.MILLISECOND, 0)
        }
        return cal.timeInMillis
    }

    fun computeNextWajib(schedule: StoredPrayerSchedule, nowMillis: Long = System.currentTimeMillis()): NextPrayerEntry? {
        val wajib = listOf(
            Triple("Fajr", "Subuh", schedule.subuh),
            Triple("Dhuhr", "Dzuhur", schedule.dzuhur),
            Triple("Asr", "Ashar", schedule.ashar),
            Triple("Maghrib", "Maghrib", schedule.maghrib),
            Triple("Isha", "Isya", schedule.isya)
        )
        for ((key, label, timeStr) in wajib) {
            val t = parseTimeToday(timeStr, 0) ?: continue
            if (t > nowMillis) {
                return NextPrayerEntry(key, label, timeStr, t)
            }
        }
        val tmr = parseTimeToday(schedule.subuh, 1) ?: return null
        return NextPrayerEntry("Fajr", "Subuh", schedule.subuh, tmr)
    }
}
