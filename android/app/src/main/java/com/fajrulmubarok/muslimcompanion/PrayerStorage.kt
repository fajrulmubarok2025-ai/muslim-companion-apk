package com.fajrulmubarok.muslimcompanion

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale
import java.util.TimeZone
import kotlin.math.asin
import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.floor
import kotlin.math.roundToInt
import kotlin.math.sin
import kotlin.math.sqrt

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
    val mustajabReminder: Boolean = false,
    val quranDailyReminder: Boolean = false,
    val autoSilentPrayer: Boolean = false,
    val autoSilentMinutes: Int = 15,
    val prayerSoundOverrides: Map<String, String> = emptyMap(),
    val streakDays: Int = 0,
    val weeklyDaysDone: List<Triple<String, Int, Boolean>> = emptyList(),
    val dzikirToday: Int = 0,
    val tasbihCount: Int = 0,
    val tasbihTarget: Int = 33,
    val tasbihPhrase: String = "Subhanallah",
    val widgetOpacity: Float = 1.0f,
    val widgetFontScale: String = "normal",
    val widgetShowWeather: Boolean = true,
    val widgetShowPasaran: Boolean = true,
    val qiblaBearing: Double = 295.0,
    val qiblaDistanceKm: Int = 0,
    val isSafar: Boolean = false,
    val lastSurahNum: Int = 1,
    val lastSurahName: String = "Al-Fatihah",
    val adzanFadeIn: Boolean = true,
    val endingWarningMinutes: Int = 0,
    val fridaySpecialReminder: Boolean = true,
    val widgetHighContrast: Boolean = false,
    val regionalLanguage: String = "id",
    val familyCityName: String = "",
    val familyCityLat: Double? = null,
    val familyCityLon: Double? = null,
    val familyCityTz: String = "",
    val familyCities: List<FamilyCityData> = emptyList(),
    val iqamahOffsets: Map<String, Int> = emptyMap(),
    val weeklyReviewReminder: Boolean = true
) {
    fun resolvedSoundModeFor(prayerKey: String): String {
        val override = prayerSoundOverrides[prayerKey]
        if (override != null && override != "default" && override.isNotBlank()) {
            return override
        }
        return webSoundMode
    }
}

data class FamilyCityData(
    val name: String,
    val lat: Double,
    val lon: Double,
    val timezoneLabel: String
)

data class ActiveIqamahEntry(
    val key: String,
    val label: String,
    val iqamahTimeStr: String,
    val endAtMillis: Long
)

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
    val theme: String,
    val quietHoursEnabled: Boolean = false,
    val quietStartHour: Int = 22,
    val quietEndHour: Int = 4,
    val interactiveActions: Boolean = true
)

data class LockscreenWallpaperPrefs(
    val enabled: Boolean,
    val scene: String,
    val showWisdom: Boolean,
    val showSchedule: Boolean,
    val showSunnahStrip: Boolean,
    val overlayDim: Float,
    val showLocationBadge: Boolean = true,
    val showRamadhanBadge: Boolean = true,
    val layoutStyle: String = "centered",
    val applyTarget: String = "lock",
    val autoRestore: Boolean = true,
    val safeZonePreset: String = "default",
    val showTomorrowAfterIsha: Boolean = true,
    val weatherAdaptive: Boolean = true,
    val personalNote: String = "",
    val slideshowEnabled: Boolean = false,
    val lowBatteryGuard: Boolean = true,
    val nightDimEnabled: Boolean = false,
    val seasonalThemeEnabled: Boolean = true
)

data class FastingCountdownInfo(
    val isRamadhan: Boolean,
    val title: String,
    val subtitle: String,
    val targetLabel: String,
    val targetTimeStr: String,
    val targetMillis: Long,
    val mustajabText: String
)

object PrayerStorage {
    private const val PREF_NAME = "MuslimCompanionPrefs"
    private const val KEY_JSON = "prayer_schedule_json"
    private const val KEY_WEATHER_OVERRIDE = "widget_weather_override"
    private const val KEY_ADZAN_NAME = "custom_adzan_file_name"
    private const val KEY_SUBUH_NAME = "custom_adzan_subuh_file_name"
    private const val FILE_CUSTOM_ADZAN = "custom_adzan_audio"
    private const val FILE_SUBUH_ADZAN = "custom_adzan_subuh_audio"
    private const val FILE_CUSTOM_WALLPAPER = "custom_lockscreen_wallpaper.jpg"
    private const val FILE_RENDERED_WALLPAPER = "rendered_lockscreen_wallpaper.png"
    private const val KEY_WISDOM_ENABLED = "lockscreen_wisdom_enabled"
    private const val KEY_WISDOM_FILTER = "lockscreen_wisdom_filter"
    private const val KEY_WISDOM_INTERVAL = "lockscreen_wisdom_interval_hours"
    private const val KEY_WISDOM_OFFSET = "lockscreen_wisdom_offset"
    private const val KEY_WISDOM_THEME = "lockscreen_wisdom_theme"
    private const val KEY_WISDOM_QUIET_ENABLED = "lockscreen_wisdom_quiet_enabled"
    private const val KEY_WISDOM_QUIET_START = "lockscreen_wisdom_quiet_start"
    private const val KEY_WISDOM_QUIET_END = "lockscreen_wisdom_quiet_end"
    private const val KEY_WISDOM_INTERACTIVE = "lockscreen_wisdom_interactive"
    private const val KEY_WALLPAPER_CONFIG = "lockscreen_wallpaper_config_json"
    private const val KEY_WALLPAPER_LAST_LOCK_ID = "lockscreen_wallpaper_last_lock_id"
    private const val KEY_WALLPAPER_LAST_SYS_ID = "lockscreen_wallpaper_last_sys_id"
    private const val KEY_WALLPAPER_LAST_SIG = "lockscreen_wallpaper_last_sig"
    private const val KEY_WALLPAPER_LAST_APPLIED_AT = "lockscreen_wallpaper_last_applied_at"
    private const val KEY_WALLPAPER_LAST_STATUS = "lockscreen_wallpaper_last_status"
    private const val KEY_WALLPAPER_LAST_ERROR = "lockscreen_wallpaper_last_error"
    private const val KEY_WALLPAPER_RESTORE_COUNT = "lockscreen_wallpaper_restore_count"
    private const val KEY_WALLPAPER_TEST_AT = "lockscreen_wallpaper_test_at"
    private const val KEY_WALLPAPER_TEST_OK = "lockscreen_wallpaper_test_ok"
    private const val KEY_WALLPAPER_TEST_DETAIL = "lockscreen_wallpaper_test_detail"
    private const val KEY_ADZAN_MUTED_UNTIL_MS = "adzan_muted_until_ms"
    private const val KEY_KHATAM_TODAY_DATE = "khatam_today_date"
    private const val KEY_KHATAM_PAGES_TODAY = "khatam_pages_today"
    private const val KEY_KHATAM_DAILY_TARGET = "khatam_daily_target"
    private const val KEY_ASMAUL_OFFSET = "asmaul_widget_offset"
    private const val KEY_WIDGET_TASBIH_DELTA = "widget_tasbih_delta"
    private const val KEY_WIDGET_PRAYER_DONE_QUEUE = "widget_prayer_done_queue"
    private const val KEY_WIDGET_PRAYER_DONE_DATE = "widget_prayer_done_date"
    private const val KEY_WIDGET_PRAYER_DONE_SET = "widget_prayer_done_set"
    private const val KEY_SMARTWATCH_COMPACT = "smartwatch_compact_mode"
    private const val KEY_AUTO_GPS_ENABLED = "auto_gps_enabled"
    private const val KEY_LAST_BG_LOC_SYNC_AT = "last_bg_loc_sync_at"
    private const val KEY_LAST_BG_LOC_STATUS = "last_bg_loc_status"
    private const val KEY_LAST_BG_LOC_DETAIL = "last_bg_loc_detail"
    private const val KEY_LAST_BG_LOC_SOURCE = "last_bg_loc_source"
    private const val KEY_PREV_RINGER_MODE = "auto_silent_prev_ringer_mode"
    private const val DIR_MUROTTAL_OFFLINE = "murottal_offline"
    private const val DIR_WALLPAPER_SLIDESHOW = "lockscreen_slideshow"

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

    fun getOfflineMurottalDir(context: Context): File = File(context.filesDir, DIR_MUROTTAL_OFFLINE)

    fun getOfflineMurottalFile(context: Context, qariCode: String, surahNum: Int, ayatNum: Int): File {
        val safeQari = qariCode.replace(Regex("[^a-zA-Z0-9_-]"), "").ifBlank { "05" }
        val dir = getOfflineMurottalDir(context)
        if (!dir.exists()) dir.mkdirs()
        return File(dir, "${safeQari}_${surahNum}_${ayatNum}.mp3")
    }

    fun hasOfflineMurottalAudio(context: Context, qariCode: String, surahNum: Int, ayatNum: Int): Boolean {
        val f = getOfflineMurottalFile(context, qariCode, surahNum, ayatNum)
        return f.exists() && f.length() > 0L
    }

    fun saveOfflineMurottalAudio(
        context: Context,
        qariCode: String,
        surahNum: Int,
        ayatNum: Int,
        base64Data: String
    ): Boolean {
        return try {
            val clean = base64Data.substringAfter("base64,", base64Data)
            val bytes = android.util.Base64.decode(clean, android.util.Base64.DEFAULT)
            if (bytes.isEmpty()) return false
            val target = getOfflineMurottalFile(context, qariCode, surahNum, ayatNum)
            target.writeBytes(bytes)
            true
        } catch (_: Exception) {
            false
        }
    }

    fun savePreviousRingerModeIfUnset(context: Context, mode: Int) {
        val prefs = context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)
        if (prefs.getInt(KEY_PREV_RINGER_MODE, -1) < 0) {
            prefs.edit().putInt(KEY_PREV_RINGER_MODE, mode).apply()
        }
    }

    fun consumePreviousRingerMode(context: Context): Int {
        val prefs = context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)
        val mode = prefs.getInt(KEY_PREV_RINGER_MODE, -1)
        if (mode >= 0) {
            prefs.edit().remove(KEY_PREV_RINGER_MODE).apply()
        }
        return mode
    }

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
            .putInt(KEY_WIDGET_TASBIH_DELTA, 0)
            .remove(KEY_WEATHER_OVERRIDE)
            .apply()
    }

    fun isAutoGpsEnabled(context: Context): Boolean =
        context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)
            .getBoolean(KEY_AUTO_GPS_ENABLED, true)

    fun setAutoGpsEnabled(context: Context, enabled: Boolean) {
        context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)
            .edit()
            .putBoolean(KEY_AUTO_GPS_ENABLED, enabled)
            .apply()
    }

    fun getLastBgLocationSyncAt(context: Context): Long =
        context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)
            .getLong(KEY_LAST_BG_LOC_SYNC_AT, 0L)

    fun setLastBgLocationSyncAt(context: Context, timestampMs: Long) {
        context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)
            .edit()
            .putLong(KEY_LAST_BG_LOC_SYNC_AT, timestampMs)
            .apply()
    }

    fun recordBgLocationStatus(
        context: Context,
        status: String,
        detail: String,
        source: String,
        updateSyncTimestamp: Boolean = false
    ) {
        val editor = context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)
            .edit()
            .putString(KEY_LAST_BG_LOC_STATUS, status)
            .putString(KEY_LAST_BG_LOC_DETAIL, detail)
            .putString(KEY_LAST_BG_LOC_SOURCE, source)
        if (updateSyncTimestamp) {
            editor.putLong(KEY_LAST_BG_LOC_SYNC_AT, System.currentTimeMillis())
        }
        editor.apply()
    }

    fun getBgLocationStatusJson(context: Context): JSONObject {
        val prefs = context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)
        val stored = load(context)
        return JSONObject().apply {
            put("status", prefs.getString(KEY_LAST_BG_LOC_STATUS, "idle") ?: "idle")
            put("detail", prefs.getString(KEY_LAST_BG_LOC_DETAIL, "") ?: "")
            put("source", prefs.getString(KEY_LAST_BG_LOC_SOURCE, "") ?: "")
            put("lastSyncAt", prefs.getLong(KEY_LAST_BG_LOC_SYNC_AT, 0L))
            put("storedLocation", stored?.locationName ?: "")
            put("storedLat", stored?.lat ?: JSONObject.NULL)
            put("storedLon", stored?.lon ?: JSONObject.NULL)
        }
    }

    fun calculateOfflineKemenagTimings(
        latDeg: Double,
        lonDeg: Double,
        nowMillis: Long = System.currentTimeMillis()
    ): JSONObject {
        val cal = Calendar.getInstance().apply { timeInMillis = nowMillis }
        val inIndonesia = latDeg in -11.5..6.5 && lonDeg in 94.5..141.5
        val tzOffsetHours = if (inIndonesia) {
            when {
                lonDeg >= 125.6 -> 9.0
                lonDeg >= 114.45 -> 8.0
                else -> 7.0
            }
        } else {
            cal.timeZone.getOffset(nowMillis) / 3_600_000.0
        }

        val dayOfYear = cal.get(Calendar.DAY_OF_YEAR)
        val rad = Math.PI / 180.0
        val deg = 180.0 / Math.PI
        val gamma = ((2.0 * Math.PI) / 365.0) * (dayOfYear - 1)
        val eqTime = 229.18 * (
            0.000075 +
                0.001868 * Math.cos(gamma) -
                0.032077 * Math.sin(gamma) -
                0.014615 * Math.cos(2.0 * gamma) -
                0.040849 * Math.sin(2.0 * gamma)
            )
        val decl = 0.006918 -
            0.399912 * Math.cos(gamma) +
            0.070257 * Math.sin(gamma) -
            0.006758 * Math.cos(2.0 * gamma) +
            0.000907 * Math.sin(2.0 * gamma) -
            0.002697 * Math.cos(3.0 * gamma) +
            0.00148 * Math.sin(3.0 * gamma)

        val latRad = latDeg * rad
        val noonMin = 720.0 - 4.0 * lonDeg - eqTime + tzOffsetHours * 60.0

        fun hourAngleMinutes(altDeg: Double): Double {
            val cosH = (Math.sin(altDeg * rad) - Math.sin(latRad) * Math.sin(decl)) /
                (Math.cos(latRad) * Math.cos(decl))
            val clamped = cosH.coerceIn(-1.0, 1.0)
            return Math.acos(clamped) * deg * 4.0
        }

        fun formatMinutes(totalMin: Double): String {
            val wrapped = ((Math.round(totalMin).toInt() % 1440) + 1440) % 1440
            return String.format(Locale.US, "%02d:%02d", wrapped / 60, wrapped % 60)
        }

        val asrAltDeg = Math.atan(1.0 / (1.0 + Math.tan(Math.abs(latRad - decl)))) * deg
        val fajrHa = hourAngleMinutes(-20.0)
        val sunsetHa = hourAngleMinutes(-0.833)
        val asrHa = hourAngleMinutes(asrAltDeg)
        val ishaHa = hourAngleMinutes(-18.0)

        val ihtiyat = if (inIndonesia) 2.0 else 0.0
        val fajrMin = noonMin - fajrHa + ihtiyat
        val imsakMin = fajrMin - 10.0
        val sunriseMin = noonMin - sunsetHa - ihtiyat
        val dhuhaMin = sunriseMin + 23.0
        val dhuhrMin = noonMin + ihtiyat
        val asrMin = noonMin + asrHa + ihtiyat
        val maghribMin = noonMin + sunsetHa + ihtiyat
        val ishaMin = noonMin + ishaHa + ihtiyat

        return JSONObject().apply {
            put("Imsak", formatMinutes(imsakMin))
            put("Fajr", formatMinutes(fajrMin))
            put("Sunrise", formatMinutes(sunriseMin))
            put("Dhuha", formatMinutes(dhuhaMin))
            put("Dhuhr", formatMinutes(dhuhrMin))
            put("Asr", formatMinutes(asrMin))
            put("Maghrib", formatMinutes(maghribMin))
            put("Isha", formatMinutes(ishaMin))
        }
    }

    fun updateSyncedLocationTimings(
        context: Context,
        locationName: String,
        lat: Double,
        lon: Double,
        timingsObj: JSONObject,
        timezoneLabel: String? = null,
        weatherText: String? = null
    ): Boolean {
        val prefs = context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)
        val raw = prefs.getString(KEY_JSON, null) ?: return false
        return try {
            val obj = JSONObject(raw)
            obj.put("locationName", locationName)
            obj.put("lat", lat)
            obj.put("lon", lon)
            if (!timezoneLabel.isNullOrBlank()) {
                obj.put("timezoneLabel", timezoneLabel)
            }
            if (!weatherText.isNullOrBlank()) {
                obj.put("weatherText", weatherText)
            }
            obj.put("timings", timingsObj)
            val dateKey = todayDateKey()
            val monthly = JSONObject()
            monthly.put(dateKey, timingsObj)
            obj.put("monthlyDays", monthly)
            val editor = prefs.edit()
                .putString(KEY_JSON, obj.toString())
                .putLong(KEY_LAST_BG_LOC_SYNC_AT, System.currentTimeMillis())
            if (!weatherText.isNullOrBlank()) {
                editor.putString(KEY_WEATHER_OVERRIDE, weatherText)
            } else {
                editor.remove(KEY_WEATHER_OVERRIDE)
            }
            editor.apply()
            true
        } catch (_: Exception) {
            false
        }
    }

    fun getAdzanMutedUntilMs(context: Context): Long =
        context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)
            .getLong(KEY_ADZAN_MUTED_UNTIL_MS, 0L)

    fun isAdzanCurrentlyMuted(context: Context): Boolean =
        getAdzanMutedUntilMs(context) > System.currentTimeMillis()

    fun toggleAdzanQuickMute(context: Context, minutes: Int = 60): Long {
        val prefs = context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)
        val currentlyMuted = prefs.getLong(KEY_ADZAN_MUTED_UNTIL_MS, 0L) > System.currentTimeMillis()
        val nextUntil = if (currentlyMuted) 0L else System.currentTimeMillis() + minutes * 60_000L
        prefs.edit().putLong(KEY_ADZAN_MUTED_UNTIL_MS, nextUntil).apply()
        return nextUntil
    }

    fun getKhatamWidgetStats(context: Context): Triple<Int, Int, String> {
        val prefs = context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)
        val today = todayDateKey()
        val savedDate = prefs.getString(KEY_KHATAM_TODAY_DATE, "") ?: ""
        val pages = if (savedDate == today) prefs.getInt(KEY_KHATAM_PAGES_TODAY, 0) else 0
        val target = prefs.getInt(KEY_KHATAM_DAILY_TARGET, 4).coerceIn(1, 50)
        val lastSurah = load(context)?.lastSurahName ?: "Al-Fatihah"
        return Triple(pages, target, lastSurah)
    }

    fun incrementKhatamPageToday(context: Context): Int {
        val prefs = context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)
        val today = todayDateKey()
        val savedDate = prefs.getString(KEY_KHATAM_TODAY_DATE, "") ?: ""
        val prev = if (savedDate == today) prefs.getInt(KEY_KHATAM_PAGES_TODAY, 0) else 0
        val next = (prev + 1).coerceAtMost(200)
        prefs.edit()
            .putString(KEY_KHATAM_TODAY_DATE, today)
            .putInt(KEY_KHATAM_PAGES_TODAY, next)
            .apply()
        return next
    }

    fun recordWallpaperRestoreTest(context: Context, ok: Boolean, detail: String) {
        context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)
            .edit()
            .putLong(KEY_WALLPAPER_TEST_AT, System.currentTimeMillis())
            .putBoolean(KEY_WALLPAPER_TEST_OK, ok)
            .putString(KEY_WALLPAPER_TEST_DETAIL, detail.take(160))
            .apply()
    }

    fun getCustomWallpaperFile(context: Context): File = File(context.filesDir, FILE_CUSTOM_WALLPAPER)

    fun getRenderedWallpaperFile(context: Context): File = File(context.filesDir, FILE_RENDERED_WALLPAPER)

    fun saveWallpaperConfig(context: Context, configJson: String, customPhotoBase64: String) {
        val prefs = context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)
        val prevConfig = prefs.getString(KEY_WALLPAPER_CONFIG, "")
        val editor = prefs.edit().putString(KEY_WALLPAPER_CONFIG, configJson)
        if (prevConfig != configJson || customPhotoBase64.isNotBlank()) {
            editor.remove(KEY_WALLPAPER_LAST_SIG)
        }
        editor.apply()
        if (customPhotoBase64.isNotBlank()) {
            try {
                val clean = customPhotoBase64.substringAfter("base64,", customPhotoBase64)
                val bytes = android.util.Base64.decode(clean, android.util.Base64.DEFAULT)
                if (bytes.isNotEmpty()) {
                    val target = getCustomWallpaperFile(context)
                    val tmp = File(context.filesDir, "${FILE_CUSTOM_WALLPAPER}.tmp")
                    tmp.writeBytes(bytes)
                    if (!tmp.renameTo(target)) {
                        target.writeBytes(bytes)
                        tmp.delete()
                    }
                }
            } catch (_: Throwable) {
                // ignore bad image payload
            }
        }
    }

    fun clearCustomWallpaper(context: Context) {
        try {
            val f = getCustomWallpaperFile(context)
            if (f.exists()) f.delete()
        } catch (_: Exception) {
            // ignore
        }
        context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)
            .edit()
            .remove(KEY_WALLPAPER_LAST_SIG)
            .apply()
    }

    fun recordWallpaperStatus(
        context: Context,
        status: String,
        error: String = "",
        lockId: Int? = null,
        sysId: Int? = null,
        signature: String? = null,
        incrementRestore: Boolean = false
    ) {
        val prefs = context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)
        val editor = prefs.edit()
            .putString(KEY_WALLPAPER_LAST_STATUS, status)
            .putString(KEY_WALLPAPER_LAST_ERROR, error)
        if (status == "applied" || status == "restored") {
            editor.putLong(KEY_WALLPAPER_LAST_APPLIED_AT, System.currentTimeMillis())
        }
        if (lockId != null && lockId > 0) {
            editor.putInt(KEY_WALLPAPER_LAST_LOCK_ID, lockId)
        }
        if (sysId != null && sysId > 0) {
            editor.putInt(KEY_WALLPAPER_LAST_SYS_ID, sysId)
        }
        if (!signature.isNullOrBlank()) {
            editor.putString(KEY_WALLPAPER_LAST_SIG, signature)
        }
        if (incrementRestore) {
            editor.putInt(
                KEY_WALLPAPER_RESTORE_COUNT,
                prefs.getInt(KEY_WALLPAPER_RESTORE_COUNT, 0) + 1
            )
        }
        editor.apply()
    }

    fun getLastWallpaperLockId(context: Context): Int =
        context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)
            .getInt(KEY_WALLPAPER_LAST_LOCK_ID, -1)

    fun getLastWallpaperSysId(context: Context): Int =
        context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)
            .getInt(KEY_WALLPAPER_LAST_SYS_ID, -1)

    fun getLastWallpaperSignature(context: Context): String =
        context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)
            .getString(KEY_WALLPAPER_LAST_SIG, "") ?: ""

    fun getWallpaperStatusJson(context: Context): String {
        val prefs = context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)
        val cfg = loadWallpaperConfig(context)
        return JSONObject().apply {
            put("enabled", cfg.enabled)
            put("applyTarget", cfg.applyTarget)
            put("autoRestore", cfg.autoRestore)
            put("status", prefs.getString(KEY_WALLPAPER_LAST_STATUS, "idle") ?: "idle")
            put("error", prefs.getString(KEY_WALLPAPER_LAST_ERROR, "") ?: "")
            put("appliedAt", prefs.getLong(KEY_WALLPAPER_LAST_APPLIED_AT, 0L))
            put("restoreCount", prefs.getInt(KEY_WALLPAPER_RESTORE_COUNT, 0))
            put("lastLockId", prefs.getInt(KEY_WALLPAPER_LAST_LOCK_ID, -1))
            put("hasRenderedBackup", getRenderedWallpaperFile(context).let { it.exists() && it.length() > 0L })
            put("lastRestoreTestAt", prefs.getLong(KEY_WALLPAPER_TEST_AT, 0L))
            put("lastRestoreTestOk", prefs.getBoolean(KEY_WALLPAPER_TEST_OK, false))
            put("lastRestoreTestDetail", prefs.getString(KEY_WALLPAPER_TEST_DETAIL, "") ?: "")
        }.toString()
    }

    fun loadWallpaperConfig(context: Context): LockscreenWallpaperPrefs {
        val raw = context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)
            .getString(KEY_WALLPAPER_CONFIG, null)
        if (raw.isNullOrBlank()) {
            return LockscreenWallpaperPrefs(false, "auto", true, true, true, 0.45f)
        }
        return try {
            val o = JSONObject(raw)
            val safeZone = o.optString("safeZonePreset", "default").takeIf {
                it in listOf("default", "samsung", "xiaomi", "pixel")
            } ?: "default"
            LockscreenWallpaperPrefs(
                enabled = o.optBoolean("enabled", false),
                scene = o.optString("scene", "auto").takeIf {
                    it in listOf("auto", "sunset", "night", "dawn", "emerald", "ramadhan", "oled")
                } ?: "auto",
                showWisdom = o.optBoolean("showWisdom", true),
                showSchedule = o.optBoolean("showSchedule", true),
                showSunnahStrip = o.optBoolean("showSunnahStrip", true),
                overlayDim = o.optDouble("overlayDim", 0.45).toFloat().coerceIn(0.15f, 0.7f),
                showLocationBadge = o.optBoolean("showLocationBadge", true),
                showRamadhanBadge = o.optBoolean("showRamadhanBadge", true),
                layoutStyle = if (o.optString("layoutStyle", "centered") == "left") "left" else "centered",
                applyTarget = if (o.optString("applyTarget", "lock") == "both") "both" else "lock",
                autoRestore = o.optBoolean("autoRestore", true),
                safeZonePreset = safeZone,
                showTomorrowAfterIsha = o.optBoolean("showTomorrowAfterIsha", true),
                weatherAdaptive = o.optBoolean("weatherAdaptive", true),
                personalNote = o.optString("personalNote", "").take(80),
                slideshowEnabled = o.optBoolean("slideshowEnabled", false),
                lowBatteryGuard = o.optBoolean("lowBatteryGuard", true),
                nightDimEnabled = o.optBoolean("nightDimEnabled", false),
                seasonalThemeEnabled = o.optBoolean("seasonalThemeEnabled", true)
            )
        } catch (_: Exception) {
            LockscreenWallpaperPrefs(false, "auto", true, true, true, 0.45f)
        }
    }

    fun getAsmaulWidgetOffset(context: Context): Int =
        context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE).getInt(KEY_ASMAUL_OFFSET, 0)

    fun bumpAsmaulWidgetOffset(context: Context): Int {
        val prefs = context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)
        val next = (prefs.getInt(KEY_ASMAUL_OFFSET, 0) + 1) % 99
        prefs.edit().putInt(KEY_ASMAUL_OFFSET, next).apply()
        return next
    }

    fun getWidgetTasbihDelta(context: Context): Int =
        context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE).getInt(KEY_WIDGET_TASBIH_DELTA, 0)

    fun incrementWidgetTasbihDelta(context: Context): Int {
        val prefs = context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)
        val next = prefs.getInt(KEY_WIDGET_TASBIH_DELTA, 0) + 1
        prefs.edit().putInt(KEY_WIDGET_TASBIH_DELTA, next).apply()
        return next
    }

    fun consumeWidgetTasbihDelta(context: Context): Int {
        val prefs = context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)
        val delta = prefs.getInt(KEY_WIDGET_TASBIH_DELTA, 0)
        if (delta > 0) {
            prefs.edit().putInt(KEY_WIDGET_TASBIH_DELTA, 0).apply()
        }
        return delta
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
        theme: String = "emerald",
        quietHoursEnabled: Boolean? = null,
        quietStartHour: Int? = null,
        quietEndHour: Int? = null,
        interactiveActions: Boolean? = null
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
        val editor = context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)
            .edit()
            .putBoolean(KEY_WISDOM_ENABLED, enabled)
            .putString(KEY_WISDOM_FILTER, safeFilter)
            .putInt(KEY_WISDOM_INTERVAL, safeHours)
            .putInt(KEY_WISDOM_OFFSET, offset.coerceAtLeast(0))
            .putString(KEY_WISDOM_THEME, safeTheme)
        if (quietHoursEnabled != null) editor.putBoolean(KEY_WISDOM_QUIET_ENABLED, quietHoursEnabled)
        if (quietStartHour != null) editor.putInt(KEY_WISDOM_QUIET_START, quietStartHour.coerceIn(0, 23))
        if (quietEndHour != null) editor.putInt(KEY_WISDOM_QUIET_END, quietEndHour.coerceIn(0, 23))
        if (interactiveActions != null) editor.putBoolean(KEY_WISDOM_INTERACTIVE, interactiveActions)
        editor.apply()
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
        val quietEnabled = prefs.getBoolean(KEY_WISDOM_QUIET_ENABLED, false)
        val quietStart = prefs.getInt(KEY_WISDOM_QUIET_START, 22).coerceIn(0, 23)
        val quietEnd = prefs.getInt(KEY_WISDOM_QUIET_END, 4).coerceIn(0, 23)
        val interactive = prefs.getBoolean(KEY_WISDOM_INTERACTIVE, true)
        return LockscreenWisdomPrefs(enabled, filter, hours, offset, theme, quietEnabled, quietStart, quietEnd, interactive)
    }

    fun setSmartwatchCompactMode(context: Context, enabled: Boolean) {
        context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)
            .edit()
            .putBoolean(KEY_SMARTWATCH_COMPACT, enabled)
            .apply()
    }

    fun isSmartwatchCompactMode(context: Context): Boolean =
        context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)
            .getBoolean(KEY_SMARTWATCH_COMPACT, false)

    fun setAutoSilentPrayerEnabled(context: Context, enabled: Boolean) {
        val prefs = context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)
        val raw = prefs.getString(KEY_JSON, null) ?: return
        try {
            val obj = JSONObject(raw)
            val extra = obj.optJSONObject("extraReminders") ?: JSONObject()
            extra.put("autoSilentPrayer", enabled)
            obj.put("extraReminders", extra)
            prefs.edit().putString(KEY_JSON, obj.toString()).apply()
        } catch (_: Exception) {
            // ignore
        }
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

            val weeklyArr = obj.optJSONArray("weeklyDaysDone")
            val weeklyList = mutableListOf<Triple<String, Int, Boolean>>()
            if (weeklyArr != null) {
                for (i in 0 until weeklyArr.length()) {
                    val item = weeklyArr.optJSONObject(i) ?: continue
                    weeklyList.add(
                        Triple(
                            item.optString("label", ""),
                            item.optInt("count", 0),
                            item.optBoolean("isToday", false)
                        )
                    )
                }
            }

            val delta = getWidgetTasbihDelta(context)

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
                mustajabReminder = extraObj?.optBoolean("mustajabReminder", false) ?: false,
                quranDailyReminder = extraObj?.optBoolean("quranDailyReminder", false) ?: false,
                autoSilentPrayer = extraObj?.optBoolean("autoSilentPrayer", false) ?: false,
                autoSilentMinutes = (extraObj?.optInt("autoSilentMinutes", 15) ?: 15).let { if (it >= 20) 20 else 15 },
                prayerSoundOverrides = overridesMap,
                streakDays = obj.optInt("streakDays", 0),
                weeklyDaysDone = weeklyList,
                dzikirToday = obj.optInt("dzikirToday", 0) + delta,
                tasbihCount = obj.optInt("tasbihCount", 0) + delta,
                tasbihTarget = obj.optInt("tasbihTarget", 33).coerceAtLeast(1),
                tasbihPhrase = obj.optString("tasbihPhrase", "Subhanallah"),
                widgetOpacity = obj.optDouble("widgetOpacity", 1.0).toFloat().coerceIn(0.25f, 1.0f),
                widgetFontScale = obj.optString("widgetFontScale", "normal").let {
                    if (it == "large" || it == "xlarge") it else "normal"
                },
                widgetShowWeather = obj.optBoolean("widgetShowWeather", true),
                widgetShowPasaran = obj.optBoolean("widgetShowPasaran", true),
                qiblaBearing = obj.optDouble("qiblaBearing", Double.NaN).let { saved ->
                    if (!saved.isNaN()) saved
                    else if (lat != null && lon != null && !lat.isNaN() && !lon.isNaN()) calculateQiblaFromCoords(lat, lon).first
                    else 295.0
                },
                qiblaDistanceKm = obj.optInt("qiblaDistanceKm", -1).let { saved ->
                    if (saved >= 0) saved
                    else if (lat != null && lon != null && !lat.isNaN() && !lon.isNaN()) calculateQiblaFromCoords(lat, lon).second
                    else 0
                },
                isSafar = obj.optBoolean("isSafar", false),
                lastSurahNum = obj.optInt("lastSurahNum", 1).coerceIn(1, 114),
                lastSurahName = obj.optString("lastSurahName", "Al-Fatihah").ifBlank { "Al-Fatihah" },
                adzanFadeIn = extraObj?.optBoolean("adzanFadeIn", true) ?: true,
                endingWarningMinutes = (extraObj?.optInt("endingWarningMinutes", 0) ?: 0).let {
                    if (it == 15 || it == 20) it else 0
                },
                fridaySpecialReminder = extraObj?.optBoolean("fridaySpecialReminder", true) ?: true,
                widgetHighContrast = obj.optBoolean("widgetHighContrast", false),
                regionalLanguage = obj.optString("regionalLanguage", "id").let {
                    if (it == "jw" || it == "su") it else "id"
                },
                familyCityName = obj.optJSONObject("familyCity")?.optString("name", "") ?: "",
                familyCityLat = obj.optJSONObject("familyCity")?.let { fc ->
                    if (fc.has("lat") && !fc.isNull("lat")) fc.optDouble("lat").takeIf { !it.isNaN() } else null
                },
                familyCityLon = obj.optJSONObject("familyCity")?.let { fc ->
                    if (fc.has("lon") && !fc.isNull("lon")) fc.optDouble("lon").takeIf { !it.isNaN() } else null
                },
                familyCityTz = obj.optJSONObject("familyCity")?.optString("timezoneLabel", "") ?: "",
                familyCities = run {
                    val out = mutableListOf<FamilyCityData>()
                    val arr = obj.optJSONArray("familyCities")
                    if (arr != null) {
                        for (i in 0 until minOf(arr.length(), 3)) {
                            val fc = arr.optJSONObject(i) ?: continue
                            val nm = fc.optString("name", "").trim()
                            val fla = fc.optDouble("lat", Double.NaN)
                            val flo = fc.optDouble("lon", Double.NaN)
                            if (nm.isNotBlank() && !fla.isNaN() && !flo.isNaN()) {
                                out.add(FamilyCityData(nm, fla, flo, fc.optString("timezoneLabel", "")))
                            }
                        }
                    }
                    if (out.isEmpty()) {
                        val fc = obj.optJSONObject("familyCity")
                        if (fc != null) {
                            val nm = fc.optString("name", "").trim()
                            val fla = fc.optDouble("lat", Double.NaN)
                            val flo = fc.optDouble("lon", Double.NaN)
                            if (nm.isNotBlank() && !fla.isNaN() && !flo.isNaN()) {
                                out.add(FamilyCityData(nm, fla, flo, fc.optString("timezoneLabel", "")))
                            }
                        }
                    }
                    out
                },
                iqamahOffsets = run {
                    val map = mutableMapOf<String, Int>()
                    val iq = obj.optJSONObject("iqamahOffsets")
                    val defaults = mapOf("Fajr" to 12, "Dhuhr" to 10, "Asr" to 10, "Maghrib" to 7, "Isha" to 10)
                    for ((k, defVal) in defaults) {
                        val v = iq?.optInt(k, defVal) ?: defVal
                        map[k] = v.coerceIn(0, 30)
                    }
                    map
                },
                weeklyReviewReminder = extraObj?.optBoolean("weeklyReviewReminder", true) ?: true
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

    fun addMinutesToHHMM(hhmm: String, minutesDelta: Int): String? {
        val parts = hhmm.trim().split(":")
        if (parts.size != 2) return null
        val h = parts[0].toIntOrNull() ?: return null
        val m = parts[1].toIntOrNull() ?: return null
        if (h !in 0..23 || m !in 0..59) return null
        val total = ((h * 60 + m + minutesDelta) % 1440 + 1440) % 1440
        return String.format(Locale.US, "%02d:%02d", total / 60, total % 60)
    }

    fun buildSunnahWindowsSummary(schedule: StoredPrayerSchedule): String? {
        val ishraqEnd = addMinutesToHHMM(schedule.terbit, 45) ?: return null
        val istiwaStart = addMinutesToHHMM(schedule.dzuhur, -10) ?: return null
        val isfirarStart = addMinutesToHHMM(schedule.maghrib, -45) ?: return null
        return "Ishraq ${schedule.terbit}–$ishraqEnd · Istiwa $istiwaStart–${schedule.dzuhur} · Isfirar $isfirarStart–${schedule.maghrib}"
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

    fun buildRamadhanBadgeText(
        schedule: StoredPrayerSchedule?,
        nowMillis: Long = System.currentTimeMillis()
    ): String {
        val offset = schedule?.hijriOffset ?: 0
        val cal = Calendar.getInstance().apply {
            timeInMillis = nowMillis
            add(Calendar.DAY_OF_YEAR, offset)
        }
        val (_, hm, hd) = gregorianToHijriTabular(
            cal.get(Calendar.YEAR),
            cal.get(Calendar.MONTH) + 1,
            cal.get(Calendar.DAY_OF_MONTH)
        )
        if (hm == 9) return "Ramadhan · Hari ke-$hd"
        for (d in 1..365) {
            val probe = Calendar.getInstance().apply {
                timeInMillis = nowMillis
                add(Calendar.DAY_OF_YEAR, offset + d)
            }
            val (_, pm, pd) = gregorianToHijriTabular(
                probe.get(Calendar.YEAR),
                probe.get(Calendar.MONTH) + 1,
                probe.get(Calendar.DAY_OF_MONTH)
            )
            if (pm == 9 && pd == 1) return "$d hari menuju Ramadhan"
        }
        return "Menuju Ramadhan"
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

    fun calculateQiblaFromCoords(latDeg: Double, lonDeg: Double): Pair<Double, Int> {
        val kaabaLat = Math.toRadians(21.422487)
        val kaabaLon = Math.toRadians(39.826206)
        val uLat = Math.toRadians(latDeg)
        val uLon = Math.toRadians(lonDeg)
        val dLon = kaabaLon - uLon
        val y = sin(dLon) * cos(kaabaLat)
        val x = cos(uLat) * sin(kaabaLat) - sin(uLat) * cos(kaabaLat) * cos(dLon)
        val bearing = (Math.toDegrees(atan2(y, x)) + 360.0) % 360.0
        val dLat = kaabaLat - uLat
        val a = sin(dLat / 2.0) * sin(dLat / 2.0) +
            cos(uLat) * cos(kaabaLat) * sin(dLon / 2.0) * sin(dLon / 2.0)
        val c = 2.0 * atan2(sqrt(a), sqrt((1.0 - a).coerceAtLeast(0.0)))
        val distKm = (6371.0 * c).roundToInt()
        return Pair(bearing, distKm)
    }

    fun computePrayerProgressPercent(
        schedule: StoredPrayerSchedule,
        nowMillis: Long = System.currentTimeMillis()
    ): Int {
        val slots = listOf(
            schedule.subuh,
            schedule.dzuhur,
            schedule.ashar,
            schedule.maghrib,
            schedule.isya
        )
        val timesToday = slots.map { parseTimeToday(it, 0) }
        var prevMs: Long? = null
        var nextMs: Long? = null
        for (t in timesToday) {
            if (t == null) continue
            if (t <= nowMillis) {
                prevMs = t
            } else {
                nextMs = t
                break
            }
        }
        val startMs: Long
        val endMs: Long
        if (prevMs != null && nextMs != null) {
            startMs = prevMs
            endMs = nextMs
        } else if (prevMs == null && nextMs != null) {
            val yestIsha = parseTimeToday(schedule.isya, -1) ?: return 0
            startMs = yestIsha
            endMs = nextMs
        } else if (prevMs != null) {
            val tmrSubuh = parseTimeToday(schedule.subuh, 1) ?: return 0
            startMs = prevMs
            endMs = tmrSubuh
        } else {
            return 0
        }
        val span = (endMs - startMs).coerceAtLeast(1L)
        return (((nowMillis - startMs).toDouble() / span.toDouble()) * 100.0).roundToInt().coerceIn(0, 100)
    }

    fun isAfterIsya(
        schedule: StoredPrayerSchedule?,
        nowMillis: Long = System.currentTimeMillis()
    ): Boolean {
        if (schedule == null) return false
        val ishaMs = parseTimeToday(schedule.isya, 0) ?: return false
        return nowMillis >= ishaMs
    }

    fun computeFastingCountdownInfo(
        schedule: StoredPrayerSchedule?,
        nowMillis: Long = System.currentTimeMillis()
    ): FastingCountdownInfo {
        val offset = schedule?.hijriOffset ?: 0
        val cal = Calendar.getInstance().apply {
            timeInMillis = nowMillis
            add(Calendar.DAY_OF_YEAR, offset)
        }
        val (_, hm, hd) = gregorianToHijriTabular(
            cal.get(Calendar.YEAR),
            cal.get(Calendar.MONTH) + 1,
            cal.get(Calendar.DAY_OF_MONTH)
        )
        val isRamadhan = hm == 9
        val todayFastLabel = buildTodayFastingLabel(offset, nowMillis)
        val tmrFastLabel = buildTomorrowFastingLabel(offset, nowMillis)

        val imsakToday = if (schedule != null) parseTimeToday(schedule.imsak, 0) else null
        val maghribToday = if (schedule != null) parseTimeToday(schedule.maghrib, 0) else null
        val imsakTomorrow = if (schedule != null) parseTimeToday(schedule.imsak, 1) else null

        val targetLabel: String
        val targetTimeStr: String
        val targetMillis: Long
        if (schedule != null && imsakToday != null && nowMillis < imsakToday) {
            targetLabel = "Menuju Imsak"
            targetTimeStr = schedule.imsak
            targetMillis = imsakToday
        } else if (schedule != null && maghribToday != null && nowMillis < maghribToday) {
            targetLabel = if (isRamadhan || todayFastLabel != null) "Menuju Berbuka" else "Menuju Maghrib"
            targetTimeStr = schedule.maghrib
            targetMillis = maghribToday
        } else {
            targetLabel = "Imsak Besok"
            targetTimeStr = schedule?.imsak ?: "--:--"
            targetMillis = imsakTomorrow ?: (nowMillis + 3600_000L * 8L)
        }

        val title = when {
            isRamadhan -> "Ramadhan · Hari ke-$hd"
            todayFastLabel != null -> todayFastLabel
            tmrFastLabel != null -> "Besok: $tmrFastLabel"
            else -> buildRamadhanBadgeText(schedule, nowMillis)
        }
        val subtitle = when {
            isRamadhan -> "Jadwal Imsakiyah & Berbuka"
            todayFastLabel != null -> "Sunnah hari ini · Tetap istiqomah"
            tmrFastLabel != null -> "Siapkan niat & sahur malam ini"
            else -> "Pantau puasa sunnah & mustajab"
        }
        val mustajabText = if (schedule != null) {
            val beforeMaghrib = addMinutesToHHMM(schedule.maghrib, -45) ?: schedule.maghrib
            "Mustajab: $beforeMaghrib–${schedule.maghrib}"
        } else {
            "Waktu Mustajab menjelang Maghrib"
        }
        return FastingCountdownInfo(isRamadhan, title, subtitle, targetLabel, targetTimeStr, targetMillis, mustajabText)
    }

    fun buildTodayFastingLabel(hijriOffset: Int, nowMillis: Long = System.currentTimeMillis()): String? {
        val greg = Calendar.getInstance().apply { timeInMillis = nowMillis }
        val hij = Calendar.getInstance().apply {
            timeInMillis = nowMillis
            add(Calendar.DAY_OF_YEAR, hijriOffset)
        }
        val (_, hm, hd) = gregorianToHijriTabular(
            hij.get(Calendar.YEAR),
            hij.get(Calendar.MONTH) + 1,
            hij.get(Calendar.DAY_OF_MONTH)
        )
        if ((hm == 10 && hd == 1) || (hm == 12 && hd in 10..13) || hm == 9) return null
        val labels = mutableListOf<String>()
        if (hm == 1 && hd == 9) labels.add("Puasa Tasu'a")
        if (hm == 1 && hd == 10) labels.add("Puasa Asyura")
        if (hm == 10 && hd in 2..7) labels.add("Puasa Syawal")
        if (hm == 12 && hd in 1..7) labels.add("Awal Dzulhijjah")
        if (hm == 12 && hd == 8) labels.add("Puasa Tarwiyah")
        if (hm == 12 && hd == 9) labels.add("Puasa Arafah")
        if (hd in 13..15) labels.add("Ayyamul Bidh")
        val dow = greg.get(Calendar.DAY_OF_WEEK)
        if (dow == Calendar.MONDAY) labels.add("Puasa Senin")
        if (dow == Calendar.THURSDAY) labels.add("Puasa Kamis")
        return if (labels.isEmpty()) null else labels.joinToString(" & ")
    }

    fun getLastSyncTimeLabel(context: Context): String {
        val ts = getLastBgLocationSyncAt(context)
        if (ts <= 0L) return "Belum sinkron"
        val sdf = SimpleDateFormat("HH:mm", Locale.US)
        return "Sinkron ${sdf.format(Date(ts))}"
    }

    fun recordWidgetPrayerDone(context: Context, prayerKey: String) {
        if (prayerKey !in listOf("Fajr", "Dhuhr", "Asr", "Maghrib", "Isha")) return
        val prefs = context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)
        val raw = prefs.getString(KEY_WIDGET_PRAYER_DONE_QUEUE, "[]") ?: "[]"
        val arr = try { JSONArray(raw) } catch (_: Exception) { JSONArray() }
        var exists = false
        for (i in 0 until arr.length()) {
            if (arr.optString(i) == prayerKey) {
                exists = true
                break
            }
        }
        val today = todayDateKey()
        val storedDate = prefs.getString(KEY_WIDGET_PRAYER_DONE_DATE, "")
        val currentSet = if (storedDate == today) {
            (prefs.getStringSet(KEY_WIDGET_PRAYER_DONE_SET, emptySet()) ?: emptySet()).toMutableSet()
        } else {
            mutableSetOf()
        }
        currentSet.add(prayerKey)
        val editor = prefs.edit()
            .putString(KEY_WIDGET_PRAYER_DONE_DATE, today)
            .putStringSet(KEY_WIDGET_PRAYER_DONE_SET, currentSet)
        if (!exists) {
            arr.put(prayerKey)
            editor.putString(KEY_WIDGET_PRAYER_DONE_QUEUE, arr.toString())
        }
        editor.apply()
    }

    fun toggleWidgetPrayerDoneToday(context: Context, prayerKey: String): Boolean {
        if (prayerKey !in listOf("Fajr", "Dhuhr", "Asr", "Maghrib", "Isha")) return false
        val prefs = context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)
        val today = todayDateKey()
        val current = getWidgetPrayersDoneToday(context).toMutableSet()
        val nowDone = if (current.contains(prayerKey)) {
            current.remove(prayerKey)
            false
        } else {
            current.add(prayerKey)
            true
        }
        prefs.edit()
            .putString(KEY_WIDGET_PRAYER_DONE_DATE, today)
            .putStringSet(KEY_WIDGET_PRAYER_DONE_SET, current)
            .apply()
        if (nowDone) {
            val raw = prefs.getString(KEY_WIDGET_PRAYER_DONE_QUEUE, "[]") ?: "[]"
            val arr = try { JSONArray(raw) } catch (_: Exception) { JSONArray() }
            var exists = false
            for (i in 0 until arr.length()) {
                if (arr.optString(i) == prayerKey) {
                    exists = true
                    break
                }
            }
            if (!exists) {
                arr.put(prayerKey)
                prefs.edit().putString(KEY_WIDGET_PRAYER_DONE_QUEUE, arr.toString()).apply()
            }
        }
        return nowDone
    }

    fun getWidgetPrayersDoneToday(context: Context): Set<String> {
        val prefs = context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)
        val today = todayDateKey()
        val merged = mutableSetOf<String>()
        if (prefs.getString(KEY_WIDGET_PRAYER_DONE_DATE, "") == today) {
            merged.addAll(prefs.getStringSet(KEY_WIDGET_PRAYER_DONE_SET, emptySet()) ?: emptySet())
        }
        // Also merge from latest web-synced prayersDoneToday if present
        val raw = prefs.getString(KEY_JSON, null)
        if (raw != null) {
            try {
                val obj = JSONObject(raw)
                val doneObj = obj.optJSONObject("prayersDoneToday")
                if (doneObj != null) {
                    for (k in listOf("Fajr", "Dhuhr", "Asr", "Maghrib", "Isha")) {
                        if (doneObj.optBoolean(k, false)) merged.add(k)
                    }
                }
            } catch (_: Exception) {
                // ignore
            }
        }
        return merged
    }

    fun computeActiveIqamah(schedule: StoredPrayerSchedule, nowMillis: Long = System.currentTimeMillis()): ActiveIqamahEntry? {
        val slots = listOf(
            Triple("Fajr", "Subuh", schedule.subuh),
            Triple("Dhuhr", "Dzuhur", schedule.dzuhur),
            Triple("Asr", "Ashar", schedule.ashar),
            Triple("Maghrib", "Maghrib", schedule.maghrib),
            Triple("Isha", "Isya", schedule.isya)
        )
        for ((key, label, hhmm) in slots) {
            val mins = (schedule.iqamahOffsets[key] ?: 10).coerceIn(0, 30)
            if (mins <= 0) continue
            val start = parseTimeToday(hhmm, 0) ?: continue
            val end = start + mins * 60_000L
            if (nowMillis in start until end) {
                val iqTime = addMinutesToHHMM(hhmm, mins) ?: hhmm
                return ActiveIqamahEntry(key, label, iqTime, end)
            }
        }
        return null
    }

    fun consumeWidgetPrayerDoneKeys(context: Context): String {
        val prefs = context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)
        val raw = prefs.getString(KEY_WIDGET_PRAYER_DONE_QUEUE, "[]") ?: "[]"
        if (raw != "[]") {
            prefs.edit().putString(KEY_WIDGET_PRAYER_DONE_QUEUE, "[]").apply()
        }
        return raw
    }

    fun isQuietHoursNow(cfg: LockscreenWisdomPrefs, nowMillis: Long = System.currentTimeMillis()): Boolean {
        if (!cfg.quietHoursEnabled) return false
        val hour = Calendar.getInstance().apply { timeInMillis = nowMillis }.get(Calendar.HOUR_OF_DAY)
        val start = cfg.quietStartHour.coerceIn(0, 23)
        val end = cfg.quietEndHour.coerceIn(0, 23)
        return if (start == end) {
            false
        } else if (start < end) {
            hour in start until end
        } else {
            hour >= start || hour < end
        }
    }

    fun getSlideshowDir(context: Context): File = File(context.filesDir, DIR_WALLPAPER_SLIDESHOW)

    fun saveSlideshowPhotosJson(context: Context, jsonStr: String): Boolean {
        return try {
            val dir = getSlideshowDir(context)
            if (dir.exists()) {
                dir.listFiles()?.forEach { it.delete() }
            } else {
                dir.mkdirs()
            }
            val arr = JSONArray(jsonStr)
            val count = arr.length().coerceAtMost(5)
            for (i in 0 until count) {
                val dataUrl = arr.optString(i, "")
                if (dataUrl.isBlank()) continue
                val clean = dataUrl.substringAfter("base64,", dataUrl)
                val bytes = android.util.Base64.decode(clean, android.util.Base64.DEFAULT)
                if (bytes.isNotEmpty()) {
                    File(dir, "slide_$i.jpg").writeBytes(bytes)
                }
            }
            context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)
                .edit()
                .remove(KEY_WALLPAPER_LAST_SIG)
                .apply()
            true
        } catch (_: Throwable) {
            false
        }
    }

    fun getSlideshowFiles(context: Context): List<File> {
        val dir = getSlideshowDir(context)
        if (!dir.exists()) return emptyList()
        return dir.listFiles()
            ?.filter { it.isFile && it.length() > 0L }
            ?.sortedBy { it.name }
            .orEmpty()
    }

    fun clearSlideshowPhotos(context: Context) {
        try {
            val dir = getSlideshowDir(context)
            if (dir.exists()) {
                dir.listFiles()?.forEach { it.delete() }
            }
        } catch (_: Exception) {
            // ignore
        }
        context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)
            .edit()
            .remove(KEY_WALLPAPER_LAST_SIG)
            .apply()
    }

    fun widgetThemeDrawableRes(
        theme: String,
        defaultFallback: Int = R.drawable.widget_bg,
        highContrast: Boolean = false
    ): Int {
        if (highContrast) return R.drawable.widget_bg_high_contrast
        return when (theme) {
            "dark" -> R.drawable.widget_bg_dark
            "glass" -> R.drawable.widget_bg_glass
            "dynamic" -> R.drawable.widget_bg_dynamic
            "emerald" -> R.drawable.widget_bg
            else -> defaultFallback
        }
    }

    fun widgetFontScaleMultiplier(scale: String): Float {
        return when (scale) {
            "large" -> 1.10f
            "xlarge" -> 1.20f
            else -> 1.0f
        }
    }

    fun widgetAlphaInt(opacity: Float): Int {
        return (opacity.coerceIn(0.25f, 1.0f) * 255f).roundToInt().coerceIn(64, 255)
    }
}
