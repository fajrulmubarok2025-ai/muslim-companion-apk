package com.fajrulmubarok.muslimcompanion

import android.content.Context
import org.json.JSONObject
import java.io.File
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale
import java.util.TimeZone
import kotlin.math.floor

data class StoredPrayerSchedule(
    val locationName: String,
    val timezoneLabel: String,
    val hijriText: String,
    val hijriOffset: Int,
    val weatherText: String,
    val lat: Double?,
    val lon: Double?,
    val alarmsEnabled: Boolean,
    val preAdzanMinutes: Int,
    val webSoundMode: String,
    val adzanVolume: Float,
    val widgetTheme: String,
    val imsak: String,
    val subuh: String,
    val terbit: String,
    val dhuha: String,
    val dzuhur: String,
    val ashar: String,
    val maghrib: String,
    val isya: String,
    val sunriseWarning: Boolean = false,
    val dhuhaReminder: Boolean = false,
    val tahajudReminder: Boolean = false,
    val dzikirPagiPetang: Boolean = false,
    val fastingH1Reminder: Boolean = false,
    val prayerSoundOverrides: Map<String, String> = emptyMap()
) {
    fun resolvedSoundModeFor(prayerKey: String): String {
        val override = prayerSoundOverrides[prayerKey]
        if (override != null && override != "default" && override.isNotBlank()) {
            return override
        }
        return webSoundMode
    }
}

data class NextPrayerEntry(
    val key: String,
    val label: String,
    val timeStr: String,
    val triggerAtMillis: Long
)

data class IndonesianHijriSummary(
    val kicker: String,
    val hijriLabel: String,
    val pasaranLabel: String,
    val gregorianLabel: String
)

data class LockscreenWisdomPrefs(
    val enabled: Boolean,
    val filter: String,
    val intervalHours: Int,
    val offset: Int,
    val theme: String
)

object PrayerStorage {
    private const val PREF_NAME = "MuslimCompanionPrefs"
    private const val KEY_JSON = "prayer_schedule_json"
    private const val KEY_WEATHER_OVERRIDE = "widget_weather_override"
    private const val KEY_ADZAN_NAME = "custom_adzan_file_name"
    private const val KEY_SUBUH_NAME = "custom_adzan_subuh_file_name"
    private const val FILE_CUSTOM_ADZAN = "custom_adzan_audio"
    private const val FILE_SUBUH_ADZAN = "custom_adzan_subuh_audio"
    private const val KEY_WISDOM_ENABLED = "lockscreen_wisdom_enabled"
    private const val KEY_WISDOM_FILTER = "lockscreen_wisdom_filter"
    private const val KEY_WISDOM_INTERVAL = "lockscreen_wisdom_interval_hours"
    private const val KEY_WISDOM_OFFSET = "lockscreen_wisdom_offset"
    private const val KEY_WISDOM_THEME = "lockscreen_wisdom_theme"

    private val DAYS_ID = arrayOf("Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu")
    private val MONTHS_ID = arrayOf(
        "Januari", "Februari", "Maret", "April", "Mei", "Juni",
        "Juli", "Agustus", "September", "Oktober", "November", "Desember"
    )
    private val HIJRI_MONTHS = arrayOf(
        "Muharram", "Safar", "Rabiul Awal", "Rabiul Akhir",
        "Jumadil Awal", "Jumadil Akhir", "Rajab", "Sya'ban",
        "Ramadhan", "Syawal", "Dzulqa'dah", "Dzulhijjah"
    )
    private val PASARAN_CYCLE = arrayOf("Wage", "Kliwon", "Legi", "Pahing", "Pon")

    fun getCustomAdzanFile(context: Context): File = File(context.filesDir, FILE_CUSTOM_ADZAN)
    fun getSubuhAdzanFile(context: Context): File = File(context.filesDir, FILE_SUBUH_ADZAN)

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

    fun getSubuhAdzanName(context: Context): String {
        val f = getSubuhAdzanFile(context)
        if (!f.exists() || f.length() <= 0L) return ""
        return context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)
            .getString(KEY_SUBUH_NAME, "Adzan Subuh.mp3") ?: "Adzan Subuh.mp3"
    }

    fun setSubuhAdzanName(context: Context, name: String) {
        context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)
            .edit()
            .putString(KEY_SUBUH_NAME, name)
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

    fun clearSubuhAdzan(context: Context) {
        try {
            val f = getSubuhAdzanFile(context)
            if (f.exists()) f.delete()
        } catch (_: Exception) {
            // ignore
        }
        context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)
            .edit()
            .remove(KEY_SUBUH_NAME)
            .apply()
    }

    fun saveFromJson(context: Context, jsonStr: String) {
        context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)
            .edit()
            .putString(KEY_JSON, jsonStr)
            .remove(KEY_WEATHER_OVERRIDE)
            .apply()
    }

    fun updateWeatherOverride(context: Context, weatherText: String) {
        context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)
            .edit()
            .putString(KEY_WEATHER_OVERRIDE, weatherText)
            .apply()
    }

    fun saveWisdomConfig(
        context: Context,
        enabled: Boolean,
        filter: String,
        intervalHours: Int,
        offset: Int,
        theme: String = "emerald"
    ) {
        val safeFilter = when (filter) {
            "ayat", "hadits" -> filter
            else -> "all"
        }
        val safeHours = when (intervalHours) {
            1, 3, 6, 24 -> intervalHours
            else -> 3
        }
        val safeTheme = when (theme) {
            "dark", "light" -> theme
            else -> "emerald"
        }
        context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)
            .edit()
            .putBoolean(KEY_WISDOM_ENABLED, enabled)
            .putString(KEY_WISDOM_FILTER, safeFilter)
            .putInt(KEY_WISDOM_INTERVAL, safeHours)
            .putInt(KEY_WISDOM_OFFSET, offset.coerceAtLeast(0))
            .putString(KEY_WISDOM_THEME, safeTheme)
            .apply()
    }

    fun loadWisdomConfig(context: Context): LockscreenWisdomPrefs {
        val prefs = context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)
        val enabled = prefs.getBoolean(KEY_WISDOM_ENABLED, true)
        val rawFilter = prefs.getString(KEY_WISDOM_FILTER, "all") ?: "all"
        val filter = when (rawFilter) {
            "ayat", "hadits" -> rawFilter
            else -> "all"
        }
        val rawHours = prefs.getInt(KEY_WISDOM_INTERVAL, 3)
        val hours = when (rawHours) {
            1, 3, 6, 24 -> rawHours
            else -> 3
        }
        val offset = prefs.getInt(KEY_WISDOM_OFFSET, 0).coerceAtLeast(0)
        val rawTheme = prefs.getString(KEY_WISDOM_THEME, "emerald") ?: "emerald"
        val theme = when (rawTheme) {
            "dark", "light" -> rawTheme
            else -> "emerald"
        }
        return LockscreenWisdomPrefs(enabled, filter, hours, offset, theme)
    }

    fun todayDateKey(nowMillis: Long = System.currentTimeMillis()): String {
        val sdf = SimpleDateFormat("yyyy-MM-dd", Locale.US)
        return sdf.format(Date(nowMillis))
    }

    fun load(context: Context): StoredPrayerSchedule? {
        val prefs = context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)
        val raw = prefs.getString(KEY_JSON, null) ?: return null
        return try {
            val obj = JSONObject(raw)
            val dateKey = todayDateKey()
            val monthly = obj.optJSONObject("monthlyDays")
            val dayTimings = monthly?.optJSONObject(dateKey)
            val timings = dayTimings ?: obj.optJSONObject("timings") ?: JSONObject()

            val weatherOverride = prefs.getString(KEY_WEATHER_OVERRIDE, null)
            val weatherText = if (!weatherOverride.isNullOrBlank()) {
                weatherOverride
            } else {
                obj.optString("weatherText", "")
            }

            val lat = if (obj.has("lat") && !obj.isNull("lat")) obj.optDouble("lat") else null
            val lon = if (obj.has("lon") && !obj.isNull("lon")) obj.optDouble("lon") else null

            val extraObj = obj.optJSONObject("extraReminders")
            val overridesObj = obj.optJSONObject("prayerSoundOverrides")
            val overridesMap = mutableMapOf<String, String>()
            if (overridesObj != null) {
                for (k in listOf("Fajr", "Dhuhr", "Asr", "Maghrib", "Isha")) {
                    val v = overridesObj.optString(k, "")
                    if (v.isNotBlank()) overridesMap[k] = v
                }
            }

            StoredPrayerSchedule(
                locationName = obj.optString("locationName", "Muslim Companion"),
                timezoneLabel = obj.optString("timezoneLabel", ""),
                hijriText = obj.optString("hijriText", ""),
                hijriOffset = obj.optInt("hijriOffset", 0),
                weatherText = weatherText,
                lat = lat?.takeIf { !it.isNaN() },
                lon = lon?.takeIf { !it.isNaN() },
                alarmsEnabled = obj.optBoolean("alarmsEnabled", true),
                preAdzanMinutes = obj.optInt("preAdzanMinutes", 10),
                webSoundMode = obj.optString("webSoundMode", "adzan_file"),
                adzanVolume = obj.optDouble("adzanVolume", 1.0).toFloat().coerceIn(0.1f, 1.0f),
                widgetTheme = obj.optString("widgetTheme", "emerald"),
                imsak = timings.optString("Imsak", "--:--"),
                subuh = timings.optString("Fajr", "--:--"),
                terbit = timings.optString("Sunrise", "--:--"),
                dhuha = timings.optString("Dhuha", "--:--"),
                dzuhur = timings.optString("Dhuhr", "--:--"),
                ashar = timings.optString("Asr", "--:--"),
                maghrib = timings.optString("Maghrib", "--:--"),
                isya = timings.optString("Isha", "--:--"),
                sunriseWarning = extraObj?.optBoolean("sunriseWarning", false) ?: false,
                dhuhaReminder = extraObj?.optBoolean("dhuhaReminder", false) ?: false,
                tahajudReminder = extraObj?.optBoolean("tahajudReminder", false) ?: false,
                dzikirPagiPetang = extraObj?.optBoolean("dzikirPagiPetang", false) ?: false,
                fastingH1Reminder = extraObj?.optBoolean("fastingH1Reminder", false) ?: false,
                prayerSoundOverrides = overridesMap
            )
        } catch (_: Exception) {
            null
        }
    }

    fun buildTomorrowFastingLabel(hijriOffset: Int, nowMillis: Long = System.currentTimeMillis()): String? {
        val tmrGreg = Calendar.getInstance().apply {
            timeInMillis = nowMillis
            add(Calendar.DAY_OF_YEAR, 1)
        }
        val tmrHijri = Calendar.getInstance().apply {
            timeInMillis = nowMillis
            add(Calendar.DAY_OF_YEAR, 1 + hijriOffset)
        }
        val (_, hm, hd) = gregorianToHijriTabular(
            tmrHijri.get(Calendar.YEAR),
            tmrHijri.get(Calendar.MONTH) + 1,
            tmrHijri.get(Calendar.DAY_OF_MONTH)
        )
        // Hari haram berpuasa & bulan Ramadhan wajib
        if ((hm == 10 && hd == 1) || (hm == 12 && hd in 10..13) || hm == 9) {
            return null
        }
        val labels = mutableListOf<String>()
        if (hm == 1 && hd == 9) labels.add("Puasa Tasu'a")
        if (hm == 1 && hd == 10) labels.add("Puasa Asyura")
        if (hm == 10 && hd in 2..7) labels.add("Puasa Syawal")
        if (hm == 12 && hd in 1..7) labels.add("Puasa Awal Dzulhijjah")
        if (hm == 12 && hd == 8) labels.add("Puasa Tarwiyah")
        if (hm == 12 && hd == 9) labels.add("Puasa Arafah")
        if (hd in 13..15) labels.add("Puasa Ayyamul Bidh")
        val dow = tmrGreg.get(Calendar.DAY_OF_WEEK)
        if (dow == Calendar.MONDAY) labels.add("Puasa Senin")
        if (dow == Calendar.THURSDAY) labels.add("Puasa Kamis")
        return if (labels.isEmpty()) null else labels.joinToString(" & ")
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

    fun buildIndonesianDates(
        schedule: StoredPrayerSchedule?,
        nowMillis: Long = System.currentTimeMillis()
    ): IndonesianHijriSummary {
        val nowCal = Calendar.getInstance().apply { timeInMillis = nowMillis }
        val dowName = DAYS_ID[nowCal.get(Calendar.DAY_OF_WEEK) - 1]
        val monthName = MONTHS_ID[nowCal.get(Calendar.MONTH)]
        val gregorianLabel = "$dowName, ${nowCal.get(Calendar.DAY_OF_MONTH)} $monthName ${nowCal.get(Calendar.YEAR)}"

        var afterMaghrib = false
        if (schedule != null) {
            val maghribMs = parseTimeToday(schedule.maghrib, 0)
            if (maghribMs != null && nowMillis >= maghribMs) {
                afterMaghrib = true
            }
        }

        val offset = schedule?.hijriOffset ?: 0
        val extraDays = if (afterMaghrib) 1 else 0

        val hijriCal = Calendar.getInstance().apply {
            timeInMillis = nowMillis
            add(Calendar.DAY_OF_YEAR, offset + extraDays)
        }
        val (hy, hm, hd) = gregorianToHijriTabular(
            hijriCal.get(Calendar.YEAR),
            hijriCal.get(Calendar.MONTH) + 1,
            hijriCal.get(Calendar.DAY_OF_MONTH)
        )
        val hijriMonthName = HIJRI_MONTHS[(hm - 1).coerceIn(0, 11)]
        val hijriLabel = "$hd $hijriMonthName $hy H"

        val pasCal = Calendar.getInstance().apply {
            timeInMillis = nowMillis
            if (afterMaghrib) add(Calendar.DAY_OF_YEAR, 1)
        }
        val pasDayName = DAYS_ID[pasCal.get(Calendar.DAY_OF_WEEK) - 1]
        val utcCal = Calendar.getInstance(TimeZone.getTimeZone("UTC")).apply {
            clear()
            set(pasCal.get(Calendar.YEAR), pasCal.get(Calendar.MONTH), pasCal.get(Calendar.DAY_OF_MONTH))
        }
        val epochDays = utcCal.timeInMillis / 86_400_000L
        val pasIdx = (((epochDays % 5L).toInt() + 5) % 5)
        val pasaranLabel = "$pasDayName ${PASARAN_CYCLE[pasIdx]}"

        return IndonesianHijriSummary(
            kicker = if (afterMaghrib) "Malam Hijriah" else "Kalender Hijriah",
            hijriLabel = hijriLabel,
            pasaranLabel = pasaranLabel,
            gregorianLabel = gregorianLabel
        )
    }

    private fun gregorianToHijriTabular(gy: Int, gm: Int, gd: Int): Triple<Int, Int, Int> {
        var day = gd
        var month = gm
        var year = gy
        if (month < 3) {
            year -= 1
            month += 12
        }
        val a = year / 100
        val b = 2 - a + (a / 4)
        val jd = floor(365.25 * (year + 4716)) + floor(30.6001 * (month + 1)) + day + b - 1524
        val iy0 = 10631.0 / 30.0
        var z = jd - 1948084.0
        val cyc = floor(z / 10631.0)
        z -= 10631.0 * cyc
        val j = floor((z - 8.01 / 60.0) / iy0)
        val iy = (30.0 * cyc + j).toInt()
        z -= floor(j * iy0 + 8.01 / 60.0)
        var im = floor((z + 28.5001) / 29.5).toInt()
        if (im == 13) im = 12
        val id = (z - floor(29.5001 * im - 29.0)).toInt().coerceIn(1, 30)
        return Triple(iy, im.coerceIn(1, 12), id)
    }
}
