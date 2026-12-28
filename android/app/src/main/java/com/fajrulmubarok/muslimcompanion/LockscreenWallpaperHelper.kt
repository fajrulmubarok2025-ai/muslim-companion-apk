package com.fajrulmubarok.muslimcompanion

import android.app.WallpaperManager
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.Path
import android.graphics.PorterDuff
import android.graphics.PorterDuffXfermode
import android.graphics.RadialGradient
import android.graphics.RectF
import android.graphics.Shader
import android.graphics.Typeface
import android.os.BatteryManager
import android.os.Build
import android.text.Layout
import android.text.StaticLayout
import android.text.TextPaint
import java.io.File
import java.io.FileInputStream
import java.io.FileOutputStream
import java.util.Calendar
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit
import java.util.concurrent.locks.ReentrantLock

object LockscreenWallpaperHelper {

    const val ACTION_WALLPAPER_STATUS = "com.fajrulmubarok.muslimcompanion.ACTION_WALLPAPER_STATUS"

    private val executor = Executors.newSingleThreadExecutor()
    private val applyLock = ReentrantLock()

    fun syncIfEnabled(context: Context, force: Boolean = false) {
        val cfg = PrayerStorage.loadWallpaperConfig(context)
        if (!cfg.enabled) return
        val appCtx = context.applicationContext
        executor.execute {
            try {
                syncNowInternal(appCtx, force = force)
            } catch (t: Throwable) {
                reportStatus(
                    appCtx,
                    status = "error",
                    error = t.message?.take(120) ?: "Gagal memperbarui wallpaper layar kunci"
                )
            }
        }
    }

    fun syncNowBlockingIfEnabled(context: Context, force: Boolean = true) {
        val cfg = PrayerStorage.loadWallpaperConfig(context)
        if (!cfg.enabled) return
        val appCtx = context.applicationContext
        try {
            syncNowInternal(appCtx, force = force, waitForLock = true)
        } catch (t: Throwable) {
            reportStatus(
                appCtx,
                status = "error",
                error = t.message?.take(120) ?: "Gagal memperbarui wallpaper layar kunci"
            )
        }
    }

    fun applyAsync(context: Context, force: Boolean = true): Boolean {
        val appCtx = context.applicationContext
        executor.execute {
            try {
                syncNowInternal(appCtx, force = force)
            } catch (t: Throwable) {
                reportStatus(
                    appCtx,
                    status = "error",
                    error = t.message?.take(120) ?: "Gagal memasang wallpaper layar kunci"
                )
            }
        }
        return true
    }

    fun getStatusJson(context: Context): String = PrayerStorage.getWallpaperStatusJson(context)

    fun testRestoreNow(context: Context): String {
        val appCtx = context.applicationContext
        val wm = WallpaperManager.getInstance(appCtx)
        val blocked = checkWallpaperAllowed(wm)
        if (blocked != null) {
            PrayerStorage.recordWallpaperRestoreTest(appCtx, false, blocked)
            return PrayerStorage.getWallpaperStatusJson(appCtx)
        }
        return try {
            val renderedFile = PrayerStorage.getRenderedWallpaperFile(appCtx)
            if (!renderedFile.exists() || renderedFile.length() == 0L) {
                syncNowInternal(appCtx, force = true)
            } else {
                val cfg = PrayerStorage.loadWallpaperConfig(appCtx)
                val applyBoth = cfg.applyTarget == "both"
                val (newLockId, newSysId) = applyBitmapOrFileToSystem(wm, renderedFile, null, applyBoth)
                reportStatus(
                    appCtx,
                    status = "restored",
                    lockId = newLockId,
                    sysId = newSysId,
                    incrementRestore = true
                )
            }
            PrayerStorage.recordWallpaperRestoreTest(appCtx, true, "Pemulihan otomatis berhasil dijalankan")
            PrayerStorage.getWallpaperStatusJson(appCtx)
        } catch (t: Throwable) {
            val msg = t.message?.take(120) ?: "Gagal memulihkan wallpaper"
            PrayerStorage.recordWallpaperRestoreTest(appCtx, false, msg)
            PrayerStorage.getWallpaperStatusJson(appCtx)
        }
    }

    private fun isNightDimActive(cfg: LockscreenWallpaperPrefs): Boolean {
        if (!cfg.nightDimEnabled) return false
        val hour = Calendar.getInstance().get(Calendar.HOUR_OF_DAY)
        return hour >= 23 || hour < 4
    }

    private fun resolveSeasonalNote(cfg: LockscreenWallpaperPrefs, schedule: StoredPrayerSchedule?): String {
        if (!cfg.seasonalThemeEnabled) return ""
        val cal = Calendar.getInstance()
        val dow = cal.get(Calendar.DAY_OF_WEEK)
        val hijriText = PrayerStorage.buildIndonesianDates(schedule).hijriLabel
        val lowerHijri = hijriText.lowercase()
        val dayNum = Regex("^(\\d{1,2})\\b").find(hijriText.trim())?.groupValues?.getOrNull(1)?.toIntOrNull() ?: 0
        return when {
            lowerHijri.contains("ramadhan") && dayNum == 17 -> "Malam Nuzulul Qur'an · Perbanyak tilawah"
            lowerHijri.contains("ramadhan") && dayNum in listOf(21, 23, 25, 27, 29) -> "Malam Ganjil Ramadhan · Perbanyak doa & qiyam"
            lowerHijri.contains("dzulhijjah") && dayNum in 1..10 -> "Hari Mulia Dzulhijjah · Perbanyak dzikir & amal"
            dow == Calendar.FRIDAY -> "Hari Jumat · Baca Al-Kahfi & perbanyak shalawat"
            else -> ""
        }
    }

    private fun reportStatus(
        context: Context,
        status: String,
        error: String = "",
        lockId: Int? = null,
        sysId: Int? = null,
        signature: String? = null,
        incrementRestore: Boolean = false
    ) {
        PrayerStorage.recordWallpaperStatus(
            context = context,
            status = status,
            error = error,
            lockId = lockId,
            sysId = sysId,
            signature = signature,
            incrementRestore = incrementRestore
        )
        try {
            val json = PrayerStorage.getWallpaperStatusJson(context)
            context.sendBroadcast(
                Intent(ACTION_WALLPAPER_STATUS).apply {
                    setPackage(context.packageName)
                    putExtra("statusJson", json)
                }
            )
        } catch (_: Exception) {
            // ignore broadcast failures in restricted background contexts
        }
    }

    private fun resolveEffectiveScene(scene: String): String {
        if (scene != "auto") return scene
        val hour = Calendar.getInstance().get(Calendar.HOUR_OF_DAY)
        return when (hour) {
            in 4..6 -> "dawn"
            in 7..15 -> "emerald"
            in 16..18 -> "sunset"
            else -> "night"
        }
    }

    private fun isLowBatteryUnplugged(context: Context): Boolean {
        return try {
            val statusIntent = context.registerReceiver(null, IntentFilter(Intent.ACTION_BATTERY_CHANGED))
                ?: return false
            val level = statusIntent.getIntExtra(BatteryManager.EXTRA_LEVEL, -1)
            val scale = statusIntent.getIntExtra(BatteryManager.EXTRA_SCALE, -1)
            val plugged = statusIntent.getIntExtra(BatteryManager.EXTRA_PLUGGED, 0)
            if (level < 0 || scale <= 0) return false
            val pct = (level * 100) / scale
            pct < 15 && plugged == 0
        } catch (_: Exception) {
            false
        }
    }

    private fun safeGetWallpaperId(wm: WallpaperManager, flag: Int): Int {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.N) return -1
        return try {
            wm.getWallpaperId(flag)
        } catch (_: Throwable) {
            -1
        }
    }

    private fun checkWallpaperAllowed(wm: WallpaperManager): String? {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && !wm.isWallpaperSupported) {
                return "Perangkat tidak mendukung penggantian wallpaper dari aplikasi"
            }
        } catch (_: Throwable) {
            // ignore OEM check quirks
        }
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N && !wm.isSetWallpaperAllowed) {
                return "Sistem atau kebijakan OEM membatasi penggantian wallpaper"
            }
        } catch (_: Throwable) {
            // ignore OEM check quirks
        }
        return null
    }

    private fun resolveWeatherMood(weatherText: String): String {
        val lower = weatherText.lowercase()
        return when {
            lower.contains("hujan") || lower.contains("gerimis") || lower.contains("petir") || lower.contains("badai") -> "rain"
            lower.contains("berawan") || lower.contains("kabut") || lower.contains("mendung") -> "cloudy"
            lower.contains("cerah") -> "clear"
            else -> "neutral"
        }
    }

    private fun pickBackgroundPhotoFile(context: Context, cfg: LockscreenWallpaperPrefs): File? {
        if (cfg.slideshowEnabled) {
            val slides = PrayerStorage.getSlideshowFiles(context)
            if (slides.isNotEmpty()) {
                val dayIdx = Calendar.getInstance().get(Calendar.DAY_OF_YEAR) % slides.size
                return slides[dayIdx]
            }
        }
        val custom = PrayerStorage.getCustomWallpaperFile(context)
        return if (custom.exists() && custom.length() > 0L) custom else null
    }

    private fun buildContentSignature(
        context: Context,
        cfg: LockscreenWallpaperPrefs,
        schedule: StoredPrayerSchedule?,
        effectiveScene: String
    ): String {
        val dateKey = PrayerStorage.todayDateKey()
        val nextKey = if (schedule != null) PrayerStorage.computeNextWajib(schedule)?.key ?: "none" else "none"
        val afterIsya = if (cfg.showTomorrowAfterIsha) PrayerStorage.isAfterIsya(schedule) else false
        val weatherMood = if (cfg.weatherAdaptive) resolveWeatherMood(schedule?.weatherText.orEmpty()) else "off"
        val wisdomKey = if (cfg.showWisdom) {
            val (entry, _) = DailyWisdomCatalog.selectCurrent(context)
            "${entry.source}:${entry.arabic.hashCode()}"
        } else {
            "off"
        }
        val bgFile = pickBackgroundPhotoFile(context, cfg)
        val photoStamp = if (bgFile != null && bgFile.exists() && bgFile.length() > 0L) {
            "${bgFile.name}:${bgFile.length()}:${bgFile.lastModified()}"
        } else {
            "none"
        }
        val prayerStamp = if (schedule != null) {
            "${schedule.locationName}|${schedule.subuh}|${schedule.dzuhur}|${schedule.ashar}|${schedule.maghrib}|${schedule.isya}|${schedule.hijriOffset}"
        } else {
            "empty"
        }
        val nightDimActive = isNightDimActive(cfg)
        val seasonalNote = resolveSeasonalNote(cfg, schedule)
        return listOf(
            "v4",
            dateKey,
            effectiveScene,
            cfg.applyTarget,
            cfg.layoutStyle,
            cfg.safeZonePreset,
            cfg.showWisdom,
            cfg.showSchedule,
            cfg.showSunnahStrip,
            cfg.showLocationBadge,
            cfg.showRamadhanBadge,
            cfg.showTomorrowAfterIsha,
            afterIsya,
            cfg.weatherAdaptive,
            weatherMood,
            schedule?.weatherText.orEmpty().hashCode(),
            cfg.nightDimEnabled,
            nightDimActive,
            cfg.seasonalThemeEnabled,
            seasonalNote.hashCode(),
            cfg.personalNote.hashCode(),
            cfg.slideshowEnabled,
            "%.2f".format(cfg.overlayDim),
            nextKey,
            wisdomKey,
            photoStamp,
            prayerStamp
        ).joinToString("#")
    }

    private fun applyBitmapOrFileToSystem(
        wm: WallpaperManager,
        renderedFile: File,
        bmp: Bitmap?,
        applyBoth: Boolean
    ): Pair<Int, Int> {
        val targetFlag = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
            if (applyBoth) {
                WallpaperManager.FLAG_LOCK or WallpaperManager.FLAG_SYSTEM
            } else {
                WallpaperManager.FLAG_LOCK
            }
        } else {
            0
        }

        var applied = false
        var lastErr: Throwable? = null

        // Prefer setStream from persisted PNG file — noticeably more reliable on Samsung One UI, MIUI, ColorOS
        if (renderedFile.exists() && renderedFile.length() > 0L) {
            try {
                FileInputStream(renderedFile).use { stream ->
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                        wm.setStream(stream, null, false, targetFlag)
                    } else {
                        wm.setStream(stream)
                    }
                    applied = true
                }
            } catch (t: Throwable) {
                lastErr = t
            }
        }

        // Fallback to setBitmap if setStream failed or file wasn't available
        if (!applied && bmp != null && !bmp.isRecycled) {
            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                    wm.setBitmap(bmp, null, false, targetFlag)
                } else {
                    wm.setBitmap(bmp)
                }
                applied = true
            } catch (t: Throwable) {
                lastErr = t
            }
        }

        if (!applied) {
            throw lastErr ?: RuntimeException("WallpaperManager gagal menyimpan gambar")
        }

        val newLockId = safeGetWallpaperId(wm, WallpaperManager.FLAG_LOCK)
        val newSysId = safeGetWallpaperId(wm, WallpaperManager.FLAG_SYSTEM)
        return newLockId to newSysId
    }

    private fun decodeSampledCustomPhoto(file: File, targetW: Int, targetH: Int): Bitmap? {
        return try {
            val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
            BitmapFactory.decodeFile(file.absolutePath, bounds)
            if (bounds.outWidth <= 0 || bounds.outHeight <= 0) return null
            var sample = 1
            while ((bounds.outWidth / sample) > targetW * 2 && (bounds.outHeight / sample) > targetH * 2) {
                sample *= 2
            }
            val opts = BitmapFactory.Options().apply {
                inSampleSize = sample
                inPreferredConfig = Bitmap.Config.ARGB_8888
            }
            BitmapFactory.decodeFile(file.absolutePath, opts)
        } catch (_: Throwable) {
            null
        }
    }

    private fun saveRenderedBackup(context: Context, bmp: Bitmap): File {
        val target = PrayerStorage.getRenderedWallpaperFile(context)
        val tmp = File(context.filesDir, "${target.name}.tmp")
        FileOutputStream(tmp).use { out ->
            bmp.compress(Bitmap.CompressFormat.PNG, 95, out)
            out.flush()
        }
        if (!tmp.renameTo(target)) {
            target.writeBytes(tmp.readBytes())
            tmp.delete()
        }
        return target
    }

    private fun syncNowInternal(context: Context, force: Boolean, waitForLock: Boolean = false) {
        val locked = if (waitForLock) {
            try {
                applyLock.tryLock(6, TimeUnit.SECONDS)
            } catch (_: InterruptedException) {
                false
            }
        } else {
            applyLock.tryLock()
        }
        if (!locked) {
            // Another apply is running; queue nothing redundant
            return
        }
        try {
            val cfg = PrayerStorage.loadWallpaperConfig(context)
            if (!force && cfg.lowBatteryGuard && isLowBatteryUnplugged(context)) {
                return
            }
            val wm = WallpaperManager.getInstance(context)
            val blockedReason = checkWallpaperAllowed(wm)
            if (blockedReason != null) {
                reportStatus(context, status = "blocked", error = blockedReason)
                return
            }

            val schedule = PrayerStorage.load(context)
            val effectiveScene = resolveEffectiveScene(cfg.scene)
            val signature = buildContentSignature(context, cfg, schedule, effectiveScene)
            val lastSig = PrayerStorage.getLastWallpaperSignature(context)
            val savedLockId = PrayerStorage.getLastWallpaperLockId(context)
            val currentLockId = safeGetWallpaperId(wm, WallpaperManager.FLAG_LOCK)
            val applyBoth = cfg.applyTarget == "both"
            val renderedFile = PrayerStorage.getRenderedWallpaperFile(context)

            val drifted = cfg.autoRestore &&
                savedLockId > 0 &&
                currentLockId != savedLockId

            val sigMatches = signature == lastSig && renderedFile.exists() && renderedFile.length() > 0L

            if (!force && sigMatches && !drifted) {
                return
            }

            // Fast recovery: if content hasn't changed and OS silently cleared/changed the lockscreen wallpaper
            if (!force && sigMatches && drifted) {
                val (newLockId, newSysId) = applyBitmapOrFileToSystem(wm, renderedFile, null, applyBoth)
                reportStatus(
                    context = context,
                    status = "restored",
                    error = "",
                    lockId = newLockId,
                    sysId = newSysId,
                    signature = signature,
                    incrementRestore = true
                )
                return
            }

            // Full high-resolution render
            val dm = context.resources.displayMetrics
            val w = dm.widthPixels.coerceIn(720, 1440)
            val h = dm.heightPixels.coerceIn(1440, 3200)
            val bmp = renderWallpaperBitmap(context, cfg, schedule, effectiveScene, w, h)
            try {
                val savedFile = saveRenderedBackup(context, bmp)
                val (newLockId, newSysId) = applyBitmapOrFileToSystem(wm, savedFile, bmp, applyBoth)
                reportStatus(
                    context = context,
                    status = if (drifted) "restored" else "applied",
                    error = "",
                    lockId = newLockId,
                    sysId = newSysId,
                    signature = signature,
                    incrementRestore = drifted
                )
            } finally {
                if (!bmp.isRecycled) bmp.recycle()
            }
        } finally {
            applyLock.unlock()
        }
    }

    fun applyNowBlocking(context: Context) {
        syncNowInternal(context.applicationContext, force = true, waitForLock = true)
    }

    fun liveWallpaperContentKey(context: Context): String {
        val cfg = PrayerStorage.loadWallpaperConfig(context)
        val schedule = PrayerStorage.load(context)
        val effectiveScene = resolveEffectiveScene(cfg.scene)
        return buildContentSignature(context, cfg, schedule, effectiveScene)
    }

    fun renderBitmapForLiveWallpaper(
        context: Context,
        w: Int,
        h: Int,
        showOverlay: Boolean
    ): Bitmap {
        val cfg = PrayerStorage.loadWallpaperConfig(context)
        val schedule = PrayerStorage.load(context)
        val effectiveScene = resolveEffectiveScene(cfg.scene)
        if (!showOverlay) {
            val bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
            val canvas = Canvas(bmp)
            val wf = w.toFloat()
            val hf = h.toFloat()
            var drewCustom = false
            val bgPhotoFile = pickBackgroundPhotoFile(context, cfg)
            if (bgPhotoFile != null && bgPhotoFile.exists() && bgPhotoFile.length() > 0L) {
                val decoded = decodeSampledCustomPhoto(bgPhotoFile, w, h)
                if (decoded != null) {
                    try {
                        val scale = maxOf(wf / decoded.width, hf / decoded.height)
                        val dw = decoded.width * scale
                        val dh = decoded.height * scale
                        val left = (wf - dw) / 2f
                        val top = (hf - dh) / 2f
                        canvas.drawBitmap(
                            decoded,
                            null,
                            RectF(left, top, left + dw, top + dh),
                            Paint(Paint.FILTER_BITMAP_FLAG or Paint.DITHER_FLAG)
                        )
                        drewCustom = true
                    } finally {
                        if (!decoded.isRecycled) decoded.recycle()
                    }
                }
            }
            if (!drewCustom) {
                if (effectiveScene == "oled") {
                    canvas.drawColor(Color.BLACK)
                    drawOledGeometry(canvas, wf, hf)
                } else {
                    drawSkyAndMosque(canvas, wf, hf, effectiveScene)
                }
            }
            return bmp
        }
        return renderWallpaperBitmap(context, cfg, schedule, effectiveScene, w, h)
    }

    private fun renderWallpaperBitmap(
        context: Context,
        cfg: LockscreenWallpaperPrefs,
        schedule: StoredPrayerSchedule?,
        scene: String,
        w: Int,
        h: Int
    ): Bitmap {
        val bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
        val canvas = Canvas(bmp)
        val wf = w.toFloat()
        val hf = h.toFloat()
        val layoutLeft = cfg.layoutStyle == "left"

        var drewCustom = false
        val bgPhotoFile = pickBackgroundPhotoFile(context, cfg)
        if (bgPhotoFile != null && bgPhotoFile.exists() && bgPhotoFile.length() > 0L) {
            val decoded = decodeSampledCustomPhoto(bgPhotoFile, w, h)
            if (decoded != null) {
                try {
                    val scale = maxOf(wf / decoded.width, hf / decoded.height)
                    val dw = decoded.width * scale
                    val dh = decoded.height * scale
                    val left = (wf - dw) / 2f
                    val top = (hf - dh) / 2f
                    canvas.drawBitmap(
                        decoded,
                        null,
                        RectF(left, top, left + dw, top + dh),
                        Paint(Paint.FILTER_BITMAP_FLAG or Paint.DITHER_FLAG)
                    )
                    drewCustom = true
                } finally {
                    if (!decoded.isRecycled) decoded.recycle()
                }
            }
        }

        val weatherMood = if (cfg.weatherAdaptive) resolveWeatherMood(schedule?.weatherText.orEmpty()) else "neutral"

        if (!drewCustom) {
            if (scene == "oled") {
                canvas.drawColor(Color.BLACK)
                drawOledGeometry(canvas, wf, hf)
            } else {
                drawSkyAndMosque(canvas, wf, hf, scene)
            }
        }

        // Weather-adaptive atmospheric overlay (subtle, tasteful)
        if (cfg.weatherAdaptive && scene != "oled") {
            drawWeatherAtmosphere(canvas, wf, hf, weatherMood, drewCustom)
        }

        // Refined bottom contrast scrim (lighter on pure OLED unless custom photo)
        if (scene != "oled" || drewCustom) {
            val scrimAlpha = (cfg.overlayDim + 0.24f).coerceIn(0.24f, 0.86f)
            val scrimPaint = Paint().apply {
                shader = LinearGradient(
                    0f, hf * 0.44f, 0f, hf,
                    intArrayOf(
                        Color.argb(0, 4, 8, 18),
                        Color.argb((255 * scrimAlpha * 0.48f).toInt(), 4, 8, 18),
                        Color.argb((255 * scrimAlpha * 0.88f).toInt(), 4, 8, 18),
                        Color.argb((255 * (scrimAlpha + 0.2f).coerceAtMost(0.96f)).toInt(), 3, 6, 14)
                    ),
                    floatArrayOf(0f, 0.30f, 0.68f, 1f),
                    Shader.TileMode.CLAMP
                )
            }
            canvas.drawRect(0f, hf * 0.44f, wf, hf, scrimPaint)
        }

        // Device-specific safe-zone presets so OS clocks, fingerprint sensors & shortcuts stay clear
        val bottomSafeRatio = when (cfg.safeZonePreset) {
            "samsung" -> 0.875f
            "xiaomi" -> 0.892f
            "pixel" -> 0.912f
            else -> 0.905f
        }
        val widthRatio = when (cfg.safeZonePreset) {
            "samsung", "xiaomi" -> 0.82f
            else -> 0.84f
        }
        val wisdomTopRatio = when (cfg.safeZonePreset) {
            "samsung" -> 0.56f
            "xiaomi" -> 0.58f
            "pixel" -> 0.62f
            else -> 0.60f
        }
        val schedTopRatio = when (cfg.safeZonePreset) {
            "samsung" -> 0.70f
            "xiaomi" -> 0.72f
            "pixel" -> 0.75f
            else -> 0.74f
        }

        val bottomSafeY = hf * bottomSafeRatio
        val contentWidth = (wf * widthRatio).toInt()
        val contentLeft = (wf - contentWidth) / 2f
        val anchorX = if (layoutLeft) contentLeft else wf * 0.5f

        val cardW = wf * 0.88f
        val cardH = wf * 0.145f
        val fixedCardTop = bottomSafeY - cardH - wf * 0.058f
        val layoutAlign = if (layoutLeft) Layout.Alignment.ALIGN_NORMAL else Layout.Alignment.ALIGN_CENTER
        val seasonalNote = resolveSeasonalNote(cfg, schedule)
        val hasTopBadge = cfg.showRamadhanBadge || seasonalNote.isNotBlank()

        var preArabLayout: StaticLayout? = null
        var preTransLayout: StaticLayout? = null
        var preSrcPaint: Paint? = null
        var preWisdomEntry: WisdomEntry? = null
        if (cfg.showWisdom) {
            val (entry, _) = DailyWisdomCatalog.selectCurrent(context)
            preWisdomEntry = entry
            val arabPaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
                this.color = Color.WHITE
                this.textSize = wf * 0.050f
                this.typeface = Typeface.SERIF
                setShadowLayer(14f, 0f, 3f, Color.argb(195, 0, 0, 0))
            }
            preArabLayout = StaticLayout.Builder
                .obtain(entry.arabic, 0, entry.arabic.length, arabPaint, contentWidth)
                .setAlignment(layoutAlign)
                .setLineSpacing(0f, 1.16f)
                .setMaxLines(2)
                .build()
            val transPaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
                this.color = Color.argb(246, 248, 250, 252)
                this.textSize = wf * 0.0305f
                this.typeface = Typeface.create(Typeface.SANS_SERIF, Typeface.NORMAL)
                setShadowLayer(11f, 0f, 2f, Color.argb(185, 0, 0, 0))
            }
            preTransLayout = StaticLayout.Builder
                .obtain(entry.translation, 0, entry.translation.length, transPaint, contentWidth)
                .setAlignment(layoutAlign)
                .setLineSpacing(0f, 1.20f)
                .setMaxLines(3)
                .build()
            preSrcPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                this.color = Color.argb(232, 167, 243, 208)
                this.textSize = wf * 0.0245f
                this.textAlign = if (layoutLeft) Paint.Align.LEFT else Paint.Align.CENTER
                this.typeface = Typeface.create(Typeface.SANS_SERIF, Typeface.BOLD)
                setShadowLayer(9f, 0f, 1f, Color.argb(180, 0, 0, 0))
            }
        }

        val headerBlockH = (if (hasTopBadge) wf * 0.020f else 0f) +
            (if (cfg.showLocationBadge) wf * 0.088f else wf * 0.028f)
        val wisdomBlockH = if (preArabLayout != null && preTransLayout != null) {
            preArabLayout.height + wf * 0.018f + preTransLayout.height + wf * 0.024f + wf * 0.040f
        } else {
            0f
        }
        var cursorY = hf * (if (cfg.showWisdom) wisdomTopRatio else schedTopRatio)
        if (cfg.showWisdom && cfg.showSchedule && schedule != null) {
            val maxStart = fixedCardTop - headerBlockH - wisdomBlockH - wf * 0.020f
            cursorY = minOf(cursorY, maxOf(hf * 0.42f, maxStart))
        }

        // Optional Night Anti-Glare Veil (23:00 - 04:00)
        if (isNightDimActive(cfg)) {
            canvas.drawColor(Color.argb(122, 2, 5, 12))
        }

        // Optional Ramadhan / Seasonal Badge
        if (hasTopBadge) {
            val ramText = if (seasonalNote.isNotBlank()) seasonalNote else PrayerStorage.buildRamadhanBadgeText(schedule)
            val ramPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                this.color = Color.parseColor("#FDE68A")
                this.textSize = wf * 0.023f
                this.textAlign = Paint.Align.CENTER
                this.typeface = Typeface.create(Typeface.SANS_SERIF, Typeface.BOLD)
            }
            val tw = ramPaint.measureText(ramText)
            val padX = wf * 0.032f
            val pillW = (tw + padX * 2f).coerceAtMost(wf * 0.88f)
            val pillH = wf * 0.056f
            val pillX = if (layoutLeft) anchorX else (wf - pillW) / 2f
            val pillY = cursorY - pillH
            val rect = RectF(pillX, pillY, pillX + pillW, pillY + pillH)
            val bgPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                this.color = if (scene == "oled") Color.argb(38, 245, 158, 11) else Color.argb(66, 245, 158, 11)
            }
            val strokePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                this.color = Color.argb(145, 253, 224, 71)
                this.style = Paint.Style.STROKE
                this.strokeWidth = maxOf(1.5f, wf * 0.002f)
            }
            canvas.drawRoundRect(rect, pillH / 2f, pillH / 2f, bgPaint)
            canvas.drawRoundRect(rect, pillH / 2f, pillH / 2f, strokePaint)
            val fm = ramPaint.fontMetrics
            canvas.drawText(ramText, pillX + pillW / 2f, rect.centerY() - (fm.ascent + fm.descent) / 2f, ramPaint)
            cursorY += wf * 0.022f
        }

        // Optional Location (village-level) & Hijri Pill
        if (cfg.showLocationBadge) {
            val calDates = PrayerStorage.buildIndonesianDates(schedule)
            val rawLoc = schedule?.locationName.orEmpty().replace(" (GPS)", "").trim()
            val locParts = rawLoc.split(",").map { it.trim() }.filter { it.isNotBlank() }
            val placeCompact = when {
                locParts.size >= 2 && locParts[0].startsWith("Desa ", ignoreCase = true) ->
                    "${locParts[0]}, ${locParts[1]}"
                locParts.isNotEmpty() -> locParts[0]
                else -> ""
            }
            val weatherShort = schedule?.weatherText.orEmpty()
                .removePrefix("Cuaca: ")
                .substringBefore(" · ")
                .trim()
            val locLabel = listOf(placeCompact, weatherShort, calDates.hijriLabel)
                .filter { it.isNotBlank() }
                .joinToString(" · ")
            val locPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                this.color = Color.argb(242, 241, 245, 249)
                this.textSize = wf * 0.0225f
                this.textAlign = Paint.Align.CENTER
                this.typeface = Typeface.create(Typeface.SANS_SERIF, Typeface.BOLD)
            }
            val tw = locPaint.measureText(locLabel)
            val padX = wf * 0.028f
            val pillW = (tw + padX * 2f).coerceAtMost(wf * 0.84f)
            val pillH = wf * 0.050f
            val pillX = if (layoutLeft) anchorX else (wf - pillW) / 2f
            val pillY = cursorY
            val rect = RectF(pillX, pillY, pillX + pillW, pillY + pillH)
            val bgPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                this.color = Color.argb(150, 10, 18, 34)
            }
            val strokePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                this.color = Color.argb(64, 255, 255, 255)
                this.style = Paint.Style.STROKE
                this.strokeWidth = maxOf(1.2f, wf * 0.0018f)
            }
            canvas.drawRoundRect(rect, pillH / 2f, pillH / 2f, bgPaint)
            canvas.drawRoundRect(rect, pillH / 2f, pillH / 2f, strokePaint)
            val fm = locPaint.fontMetrics
            canvas.drawText(locLabel, pillX + pillW / 2f, rect.centerY() - (fm.ascent + fm.descent) / 2f, locPaint)
            cursorY += pillH + wf * 0.044f
        } else {
            cursorY += wf * 0.032f
        }

        // Wisdom block (Arabic + Translation + Source)
        if (cfg.showWisdom && preArabLayout != null && preTransLayout != null && preSrcPaint != null && preWisdomEntry != null) {
            canvas.save()
            canvas.translate(contentLeft, cursorY)
            preArabLayout.draw(canvas)
            canvas.restore()
            cursorY += preArabLayout.height + wf * 0.018f

            canvas.save()
            canvas.translate(contentLeft, cursorY)
            preTransLayout.draw(canvas)
            canvas.restore()
            cursorY += preTransLayout.height + wf * 0.024f

            canvas.drawText(preWisdomEntry.source, anchorX, cursorY, preSrcPaint)
            cursorY += wf * 0.038f
        } else {
            cursorY = maxOf(cursorY, hf * 0.76f)
        }

        // Frosted Glass Prayer Schedule Card (6 times)
        if (cfg.showSchedule && schedule != null) {
            val next = PrayerStorage.computeNextWajib(schedule)
            val cardLeft = (wf - cardW) / 2f
            val cardTop = if (cfg.showWisdom) maxOf(cursorY, fixedCardTop) else fixedCardTop
            val cardRect = RectF(cardLeft, cardTop, cardLeft + cardW, cardTop + cardH)

            val cardBg = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                this.color = if (scene == "oled") Color.argb(120, 10, 18, 16) else Color.argb(128, 7, 14, 28)
            }
            val cardStroke = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                this.color = if (scene == "oled") Color.argb(72, 52, 211, 153) else Color.argb(54, 255, 255, 255)
                this.style = Paint.Style.STROKE
                this.strokeWidth = maxOf(1.5f, wf * 0.002f)
            }
            val cornerR = wf * 0.032f
            canvas.drawRoundRect(cardRect, cornerR, cornerR, cardBg)
            canvas.drawRoundRect(cardRect, cornerR, cornerR, cardStroke)

            val items = listOf(
                Triple("Fajr", "Subuh", schedule.subuh),
                Triple("Sunrise", "Terbit", schedule.terbit),
                Triple("Dhuhr", "Dzuhur", schedule.dzuhur),
                Triple("Asr", "Ashar", schedule.ashar),
                Triple("Maghrib", "Maghrib", schedule.maghrib),
                Triple("Isha", "Isya", schedule.isya)
            )
            val colW = cardW / 3f
            val rowH = cardH / 2f

            items.forEachIndexed { idx, (key, label, timeStr) ->
                val isNext = next?.key == key
                val col = idx % 3
                val row = idx / 3
                val cellCx = cardLeft + colW * (col + 0.5f)
                val cellCy = cardTop + rowH * (row + 0.5f)

                if (isNext) {
                    val bw = colW * 0.88f
                    val bh = rowH * 0.78f
                    val pillRect = RectF(cellCx - bw / 2f, cellCy - bh / 2f, cellCx + bw / 2f, cellCy + bh / 2f)
                    val pillBg = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                        this.color = Color.argb(102, 16, 185, 129)
                    }
                    val pillStroke = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                        this.color = Color.argb(185, 110, 231, 183)
                        this.style = Paint.Style.STROKE
                        this.strokeWidth = maxOf(1.4f, wf * 0.002f)
                    }
                    canvas.drawRoundRect(pillRect, bh * 0.42f, bh * 0.42f, pillBg)
                    canvas.drawRoundRect(pillRect, bh * 0.42f, bh * 0.42f, pillStroke)
                }

                val lblPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                    this.textAlign = Paint.Align.CENTER
                    this.textSize = wf * 0.021f
                    this.color = if (isNext) Color.parseColor("#A7F3D0") else Color.argb(185, 203, 213, 225)
                    this.typeface = Typeface.create(Typeface.SANS_SERIF, if (isNext) Typeface.BOLD else Typeface.NORMAL)
                }
                val timePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                    this.textAlign = Paint.Align.CENTER
                    this.textSize = wf * 0.029f
                    this.color = if (isNext) Color.WHITE else Color.argb(235, 241, 245, 249)
                    this.typeface = Typeface.create(Typeface.SANS_SERIF, Typeface.BOLD)
                }
                canvas.drawText(label, cellCx, cellCy - wf * 0.006f, lblPaint)
                canvas.drawText(timeStr, cellCx, cellCy + wf * 0.022f, timePaint)
            }
            cursorY = cardTop + cardH + wf * 0.036f
        }

        // Sunnah windows strip & post-Isya tomorrow reminder
        val afterIsyaMode = cfg.showTomorrowAfterIsha && PrayerStorage.isAfterIsya(schedule)
        if (afterIsyaMode && schedule != null) {
            val tmrFast = PrayerStorage.buildTomorrowFastingLabel(schedule.hijriOffset)
            val tmrLine = if (!tmrFast.isNullOrBlank()) {
                "Subuh besok ${schedule.subuh} · Besok: $tmrFast"
            } else {
                "Malam hari · Subuh besok ${schedule.subuh} · Jangan lupa Tahajud"
            }
            val tmrPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                this.textAlign = Paint.Align.CENTER
                this.textSize = wf * 0.0235f
                this.color = Color.parseColor("#FDE68A")
                this.typeface = Typeface.create(Typeface.SANS_SERIF, Typeface.BOLD)
                setShadowLayer(6f, 0f, 1f, Color.argb(170, 0, 0, 0))
            }
            canvas.drawText(tmrLine, wf * 0.5f, minOf(cursorY, bottomSafeY - wf * 0.032f), tmrPaint)
            cursorY += wf * 0.032f
        } else if (cfg.showSunnahStrip && schedule != null) {
            val summary = PrayerStorage.buildSunnahWindowsSummary(schedule)
            if (!summary.isNullOrBlank()) {
                val sunPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                    this.textAlign = Paint.Align.CENTER
                    this.textSize = wf * 0.023f
                    this.color = Color.argb(215, 203, 213, 225)
                    setShadowLayer(6f, 0f, 1f, Color.argb(165, 0, 0, 0))
                }
                canvas.drawText(summary, wf * 0.5f, minOf(cursorY, bottomSafeY - wf * 0.028f), sunPaint)
                cursorY += wf * 0.030f
            }
        }

        // Optional personal daily note / target
        val note = cfg.personalNote.trim()
        if (note.isNotEmpty()) {
            val notePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                this.textAlign = Paint.Align.CENTER
                this.textSize = wf * 0.024f
                this.color = Color.argb(238, 167, 243, 208)
                this.typeface = Typeface.create(Typeface.SANS_SERIF, Typeface.ITALIC)
                setShadowLayer(8f, 0f, 2f, Color.argb(180, 0, 0, 0))
            }
            canvas.drawText("\"$note\"", wf * 0.5f, minOf(cursorY, bottomSafeY), notePaint)
        }

        return bmp
    }

    private fun drawWeatherAtmosphere(
        canvas: Canvas,
        w: Float,
        h: Float,
        mood: String,
        drewCustom: Boolean
    ) {
        when (mood) {
            "rain" -> {
                if (!drewCustom) {
                    canvas.drawColor(Color.argb(62, 12, 24, 48))
                }
                val rainPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                    this.color = Color.argb(68, 186, 230, 253)
                    this.strokeWidth = maxOf(1.4f, w * 0.0022f)
                    this.strokeCap = Paint.Cap.ROUND
                }
                for (i in 0 until 34) {
                    val rx = ((i * 73 + 17) % 100) / 100f * w
                    val ry = ((i * 41 + 9) % 72) / 100f * h
                    val len = w * (0.026f + (i % 4) * 0.01f)
                    canvas.drawLine(rx, ry, rx - len * 0.28f, ry + len, rainPaint)
                }
            }
            "cloudy" -> {
                val cloudPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                    this.color = Color.argb(if (drewCustom) 24 else 38, 226, 232, 240)
                }
                canvas.drawOval(RectF(w * 0.04f, h * 0.14f, w * 0.52f, h * 0.24f), cloudPaint)
                canvas.drawOval(RectF(w * 0.44f, h * 0.21f, w * 0.96f, h * 0.30f), cloudPaint)
                canvas.drawOval(RectF(-w * 0.08f, h * 0.28f, w * 0.38f, h * 0.36f), cloudPaint)
            }
            "clear" -> {
                val haze = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                    shader = RadialGradient(
                        w * 0.78f, h * 0.20f, w * 0.44f,
                        intArrayOf(
                            Color.argb(if (drewCustom) 26 else 48, 254, 243, 199),
                            Color.argb(0, 254, 243, 199)
                        ),
                        floatArrayOf(0f, 1f),
                        Shader.TileMode.CLAMP
                    )
                }
                canvas.drawCircle(w * 0.78f, h * 0.20f, w * 0.44f, haze)
            }
        }
    }

    private fun drawCleanCrescent(canvas: Canvas, cx: Float, cy: Float, radius: Float, color: Int) {
        // Soft ambient moon halo behind crescent
        val haloPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            shader = RadialGradient(
                cx, cy, radius * 3.4f,
                intArrayOf(
                    Color.argb(95, Color.red(color), Color.green(color), Color.blue(color)),
                    Color.argb(28, Color.red(color), Color.green(color), Color.blue(color)),
                    Color.argb(0, Color.red(color), Color.green(color), Color.blue(color))
                ),
                floatArrayOf(0f, 0.45f, 1f),
                Shader.TileMode.CLAMP
            )
        }
        canvas.drawCircle(cx, cy, radius * 3.4f, haloPaint)

        val size = (radius * 3f).toInt().coerceAtLeast(16)
        val off = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888)
        try {
            val oCanvas = Canvas(off)
            val mid = size / 2f
            val fillPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { this.color = color }
            oCanvas.drawCircle(mid, mid, radius, fillPaint)
            val clearPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                this.xfermode = PorterDuffXfermode(PorterDuff.Mode.CLEAR)
            }
            oCanvas.drawCircle(mid + radius * 0.44f, mid - radius * 0.24f, radius * 0.86f, clearPaint)
            canvas.drawBitmap(off, cx - mid, cy - mid, null)
        } finally {
            if (!off.isRecycled) off.recycle()
        }
    }

    private fun drawEightPointStar(canvas: Canvas, cx: Float, cy: Float, radius: Float, paint: Paint) {
        canvas.save()
        canvas.translate(cx, cy)
        canvas.drawRect(-radius, -radius, radius, radius, paint)
        canvas.rotate(45f)
        canvas.drawRect(-radius, -radius, radius, radius, paint)
        canvas.restore()
    }

    private fun drawLanterns(canvas: Canvas, w: Float, h: Float) {
        val specs = arrayOf(
            Triple(w * 0.13f, h * 0.13f, w * 0.023f),
            Triple(w * 0.24f, h * 0.085f, w * 0.017f),
            Triple(w * 0.84f, h * 0.145f, w * 0.025f)
        )
        val cordPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            this.color = Color.argb(148, 253, 230, 138)
            this.strokeWidth = maxOf(1.5f, w * 0.0022f)
        }
        val capPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { this.color = Color.argb(240, 245, 158, 11) }
        val bodyPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { this.color = Color.argb(228, 254, 240, 138) }
        val corePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { this.color = Color.argb(245, 255, 255, 255) }
        val basePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { this.color = Color.argb(200, 180, 83, 9) }

        for ((sx, len, sz) in specs) {
            canvas.drawLine(sx, 0f, sx, len, cordPaint)
            val glowPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                shader = RadialGradient(
                    sx, len + sz * 1.15f, sz * 4.8f,
                    intArrayOf(
                        Color.argb(105, 253, 224, 71),
                        Color.argb(38, 245, 158, 11),
                        Color.argb(0, 245, 158, 11)
                    ),
                    floatArrayOf(0f, 0.48f, 1f),
                    Shader.TileMode.CLAMP
                )
            }
            canvas.drawCircle(sx, len + sz * 1.15f, sz * 4.8f, glowPaint)
            canvas.drawRoundRect(
                RectF(sx - sz * 0.62f, len, sx + sz * 0.62f, len + sz * 0.36f),
                sz * 0.16f, sz * 0.16f, capPaint
            )
            val lp = Path().apply {
                moveTo(sx - sz * 0.72f, len + sz * 0.40f)
                lineTo(sx + sz * 0.72f, len + sz * 0.40f)
                lineTo(sx + sz * 0.50f, len + sz * 1.88f)
                lineTo(sx - sz * 0.50f, len + sz * 1.88f)
                close()
            }
            canvas.drawPath(lp, bodyPaint)
            canvas.drawCircle(sx, len + sz * 1.12f, sz * 0.28f, corePaint)
            canvas.drawRect(sx - sz * 0.60f, len + sz * 1.88f, sx + sz * 0.60f, len + sz * 2.10f, basePaint)
        }
    }

    private fun drawOledGeometry(canvas: Canvas, w: Float, h: Float) {
        // Delicate outer & inner pointed Islamic mihrab arches
        val archW = w * 0.80f
        val left = (w - archW) / 2f
        val right = left + archW
        val baseY = h * 0.94f
        val shoulderY = h * 0.40f
        val apexY = h * 0.27f

        val outerArch = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            this.color = Color.argb(46, 52, 211, 153)
            this.style = Paint.Style.STROKE
            this.strokeWidth = maxOf(1.6f, w * 0.0026f)
        }
        val innerArch = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            this.color = Color.argb(26, 253, 230, 138)
            this.style = Paint.Style.STROKE
            this.strokeWidth = maxOf(1.0f, w * 0.0016f)
        }
        val outerPath = Path().apply {
            moveTo(left, baseY)
            lineTo(left, shoulderY)
            quadTo(left, apexY + (shoulderY - apexY) * 0.2f, w / 2f, apexY)
            quadTo(right, apexY + (shoulderY - apexY) * 0.2f, right, shoulderY)
            lineTo(right, baseY)
        }
        canvas.drawPath(outerPath, outerArch)

        val inset = w * 0.03f
        val innerPath = Path().apply {
            moveTo(left + inset, baseY)
            lineTo(left + inset, shoulderY + inset * 0.6f)
            quadTo(left + inset, apexY + inset + (shoulderY - apexY) * 0.2f, w / 2f, apexY + inset)
            quadTo(right - inset, apexY + inset + (shoulderY - apexY) * 0.2f, right - inset, shoulderY + inset * 0.6f)
            lineTo(right - inset, baseY)
        }
        canvas.drawPath(innerPath, innerArch)

        // Subtle crest glow & 8-point star
        val sy = h * 0.34f
        val glow = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            shader = RadialGradient(
                w / 2f, sy, w * 0.16f,
                intArrayOf(Color.argb(38, 16, 185, 129), Color.argb(0, 16, 185, 129)),
                floatArrayOf(0f, 1f),
                Shader.TileMode.CLAMP
            )
        }
        canvas.drawCircle(w / 2f, sy, w * 0.16f, glow)
        val starPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            this.color = Color.argb(85, 253, 230, 138)
            this.style = Paint.Style.STROKE
            this.strokeWidth = maxOf(1.5f, w * 0.0024f)
        }
        drawEightPointStar(canvas, w / 2f, sy, w * 0.025f, starPaint)
    }

    private fun drawSkyAndMosque(canvas: Canvas, w: Float, h: Float, scene: String) {
        val (colors, stops) = when (scene) {
            "sunset" -> intArrayOf(
                Color.parseColor("#3E4F88"),
                Color.parseColor("#8A5B8D"),
                Color.parseColor("#E87A4E"),
                Color.parseColor("#F5BC73"),
                Color.parseColor("#1B2133"),
                Color.parseColor("#070B14")
            ) to floatArrayOf(0f, 0.26f, 0.46f, 0.60f, 0.74f, 1f)
            "dawn" -> intArrayOf(
                Color.parseColor("#0C1638"),
                Color.parseColor("#284378"),
                Color.parseColor("#BE6E82"),
                Color.parseColor("#F3C292"),
                Color.parseColor("#090F1E")
            ) to floatArrayOf(0f, 0.30f, 0.54f, 0.66f, 1f)
            "emerald" -> intArrayOf(
                Color.parseColor("#0B3E37"),
                Color.parseColor("#116F61"),
                Color.parseColor("#2BA58E"),
                Color.parseColor("#082923"),
                Color.parseColor("#031210")
            ) to floatArrayOf(0f, 0.36f, 0.58f, 0.76f, 1f)
            "ramadhan" -> intArrayOf(
                Color.parseColor("#0B0824"),
                Color.parseColor("#1E1A52"),
                Color.parseColor("#54219F"),
                Color.parseColor("#1D183B"),
                Color.parseColor("#060512")
            ) to floatArrayOf(0f, 0.34f, 0.56f, 0.72f, 1f)
            else -> intArrayOf(
                Color.parseColor("#040917"),
                Color.parseColor("#0C1B3E"),
                Color.parseColor("#1D396A"),
                Color.parseColor("#091226"),
                Color.parseColor("#030711")
            ) to floatArrayOf(0f, 0.36f, 0.58f, 0.76f, 1f)
        }

        val skyPaint = Paint().apply {
            shader = LinearGradient(0f, 0f, 0f, h, colors, stops, Shader.TileMode.CLAMP)
        }
        canvas.drawRect(0f, 0f, w, h, skyPaint)

        // Subtle Islamic star watermark near upper center sky
        val crestPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            this.color = Color.argb(18, 255, 255, 255)
            this.style = Paint.Style.STROKE
            this.strokeWidth = maxOf(1.2f, w * 0.002f)
        }
        drawEightPointStar(canvas, w * 0.5f, h * 0.34f, w * 0.14f, crestPaint)

        if (scene == "sunset" || scene == "dawn") {
            val sunGlow = Paint().apply {
                shader = RadialGradient(
                    w * 0.52f, h * 0.56f, w * 0.58f,
                    intArrayOf(
                        Color.argb(155, 255, 232, 168),
                        Color.argb(72, 249, 148, 86),
                        Color.argb(0, 249, 148, 86)
                    ),
                    floatArrayOf(0f, 0.44f, 1f),
                    Shader.TileMode.CLAMP
                )
            }
            canvas.drawRect(0f, h * 0.22f, w, h * 0.78f, sunGlow)
        } else if (scene == "emerald") {
            val aura = Paint().apply {
                shader = RadialGradient(
                    w * 0.5f, h * 0.52f, w * 0.56f,
                    intArrayOf(
                        Color.argb(85, 110, 231, 183),
                        Color.argb(28, 16, 185, 129),
                        Color.argb(0, 16, 185, 129)
                    ),
                    floatArrayOf(0f, 0.5f, 1f),
                    Shader.TileMode.CLAMP
                )
            }
            canvas.drawRect(0f, h * 0.22f, w, h * 0.78f, aura)
        }

        if (scene == "night" || scene == "ramadhan" || scene == "dawn") {
            val starSpecs = arrayOf(
                Triple(0.11f, 0.13f, 0.0032f), Triple(0.27f, 0.08f, 0.0024f),
                Triple(0.45f, 0.17f, 0.0036f), Triple(0.70f, 0.10f, 0.0028f),
                Triple(0.86f, 0.21f, 0.0034f), Triple(0.18f, 0.28f, 0.0026f),
                Triple(0.63f, 0.27f, 0.0022f), Triple(0.79f, 0.34f, 0.0030f),
                Triple(0.35f, 0.33f, 0.0025f), Triple(0.91f, 0.13f, 0.0024f),
                Triple(0.52f, 0.11f, 0.0029f), Triple(0.08f, 0.23f, 0.0023f),
                Triple(0.74f, 0.23f, 0.0022f), Triple(0.39f, 0.24f, 0.0020f),
                Triple(0.58f, 0.36f, 0.0026f), Triple(0.15f, 0.38f, 0.0020f)
            )
            val starCore = Paint(Paint.ANTI_ALIAS_FLAG).apply { this.color = Color.argb(225, 255, 255, 255) }
            val starHalo = Paint(Paint.ANTI_ALIAS_FLAG).apply { this.color = Color.argb(58, 255, 255, 255) }
            for ((sx, sy, sr) in starSpecs) {
                val px = w * sx
                val py = h * sy
                val pr = w * sr
                canvas.drawCircle(px, py, pr * 2.5f, starHalo)
                canvas.drawCircle(px, py, pr, starCore)
            }
            if (scene == "ramadhan") {
                drawLanterns(canvas, w, h)
                drawCleanCrescent(canvas, w * 0.72f, h * 0.23f, w * 0.044f, Color.argb(245, 253, 224, 71))
            } else if (scene == "night") {
                drawCleanCrescent(canvas, w * 0.78f, h * 0.21f, w * 0.036f, Color.argb(240, 253, 230, 138))
            }
        }

        val horizonY = h * 0.61f

        // Distant misty hill layer behind mosque
        val hillPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            this.color = when (scene) {
                "night" -> Color.argb(120, 12, 24, 52)
                "ramadhan" -> Color.argb(120, 28, 16, 62)
                "emerald" -> Color.argb(115, 6, 62, 52)
                "dawn" -> Color.argb(115, 36, 44, 74)
                else -> Color.argb(115, 42, 34, 56)
            }
        }
        val hillPath = Path().apply {
            moveTo(0f, h)
            lineTo(0f, horizonY + h * 0.01f)
            quadTo(w * 0.22f, horizonY - h * 0.06f, w * 0.48f, horizonY + h * 0.005f)
            quadTo(w * 0.78f, horizonY - h * 0.07f, w, horizonY + h * 0.015f)
            lineTo(w, h)
            close()
        }
        canvas.drawPath(hillPath, hillPaint)

        // Subtle atmospheric horizon mist band
        val mistPaint = Paint().apply {
            shader = LinearGradient(
                0f, horizonY - h * 0.05f, 0f, horizonY + h * 0.08f,
                intArrayOf(
                    Color.argb(0, 255, 255, 255),
                    Color.argb(34, 255, 248, 224),
                    Color.argb(0, 255, 255, 255)
                ),
                floatArrayOf(0f, 0.5f, 1f),
                Shader.TileMode.CLAMP
            )
        }
        canvas.drawRect(0f, horizonY - h * 0.05f, w, horizonY + h * 0.08f, mistPaint)

        val silhouetteColor = when (scene) {
            "night" -> Color.parseColor("#040A15")
            "ramadhan" -> Color.parseColor("#09061B")
            "emerald" -> Color.parseColor("#031C18")
            "dawn" -> Color.parseColor("#0B1427")
            else -> Color.parseColor("#0D121E")
        }
        val mPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { this.color = silhouetteColor }

        val roofPath = Path().apply {
            moveTo(0f, h)
            lineTo(0f, horizonY + h * 0.044f)
            lineTo(w * 0.09f, horizonY + h * 0.032f)
            lineTo(w * 0.16f, horizonY + h * 0.050f)
            lineTo(w * 0.24f, horizonY + h * 0.025f)
            lineTo(w * 0.34f, horizonY + h * 0.015f)
            lineTo(w * 0.66f, horizonY + h * 0.015f)
            lineTo(w * 0.78f, horizonY + h * 0.030f)
            lineTo(w * 0.89f, horizonY + h * 0.042f)
            lineTo(w, horizonY + h * 0.036f)
            lineTo(w, h)
            close()
        }
        canvas.drawPath(roofPath, mPaint)

        // Main Dome
        val cx = w * 0.45f
        val domeR = w * 0.168f
        val domePath = Path().apply {
            addArc(
                RectF(cx - domeR, horizonY + h * 0.015f - domeR, cx + domeR, horizonY + h * 0.015f + domeR),
                180f, 180f
            )
            moveTo(cx - domeR, horizonY + h * 0.015f)
            quadTo(cx - domeR * 0.65f, horizonY - domeR * 0.92f, cx, horizonY - domeR * 1.18f)
            quadTo(cx + domeR * 0.65f, horizonY - domeR * 0.92f, cx + domeR, horizonY + h * 0.015f)
            close()
        }
        canvas.drawPath(domePath, mPaint)

        // Golden finial on main dome
        val finialPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            this.color = Color.argb(210, 253, 224, 71)
        }
        canvas.drawRect(cx - 2f, horizonY - domeR * 1.30f, cx + 2f, horizonY - domeR * 1.14f, finialPaint)
        canvas.drawCircle(cx, horizonY - domeR * 1.32f, w * 0.0085f, finialPaint)

        // Secondary domes
        val lx = w * 0.25f
        val lR = w * 0.075f
        canvas.drawArc(
            RectF(lx - lR, horizonY + h * 0.020f - lR, lx + lR, horizonY + h * 0.020f + lR),
            180f, 180f, true, mPaint
        )

        // Primary slender minaret (right)
        val mx = w * 0.655f
        val mw = w * 0.032f
        val mTop = horizonY - h * 0.225f
        val minPath = Path().apply {
            moveTo(mx - mw * 0.75f, horizonY + h * 0.02f)
            lineTo(mx - mw * 0.5f, mTop + h * 0.045f)
            lineTo(mx, mTop)
            lineTo(mx + mw * 0.5f, mTop + h * 0.045f)
            lineTo(mx + mw * 0.75f, horizonY + h * 0.02f)
            close()
        }
        canvas.drawPath(minPath, mPaint)
        canvas.drawRect(mx - mw * 0.88f, mTop + h * 0.068f, mx + mw * 0.88f, mTop + h * 0.076f, mPaint)
        canvas.drawRect(mx - 2f, mTop - h * 0.018f, mx + 2f, mTop, finialPaint)

        // Secondary slender minaret (left)
        val mx2 = w * 0.165f
        val mw2 = w * 0.024f
        val mTop2 = horizonY - h * 0.16f
        val minPath2 = Path().apply {
            moveTo(mx2 - mw2 * 0.72f, horizonY + h * 0.045f)
            lineTo(mx2 - mw2 * 0.48f, mTop2 + h * 0.036f)
            lineTo(mx2, mTop2)
            lineTo(mx2 + mw2 * 0.48f, mTop2 + h * 0.036f)
            lineTo(mx2 + mw2 * 0.72f, horizonY + h * 0.045f)
            close()
        }
        canvas.drawPath(minPath2, mPaint)
        canvas.drawRect(mx2 - mw2 * 0.86f, mTop2 + h * 0.052f, mx2 + mw2 * 0.86f, mTop2 + h * 0.058f, mPaint)
        canvas.drawRect(mx2 - 1.5f, mTop2 - h * 0.014f, mx2 + 1.5f, mTop2, finialPaint)

        // Warm illuminated arched mosque windows
        val winPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            this.color = Color.argb(175, 253, 224, 125)
        }
        val winXs = floatArrayOf(0.36f, 0.405f, 0.45f, 0.495f, 0.54f)
        for (wxFrac in winXs) {
            val wx = w * wxFrac
            val wy = horizonY + h * 0.034f
            val ww = w * 0.015f
            val wh = h * 0.018f
            canvas.drawRoundRect(RectF(wx - ww / 2f, wy, wx + ww / 2f, wy + wh), ww / 2f, ww / 2f, winPaint)
        }
        // Minaret balcony warm light dot
        canvas.drawCircle(mx, mTop + h * 0.060f, w * 0.0045f, winPaint)
        canvas.drawCircle(mx2, mTop2 + h * 0.045f, w * 0.0038f, winPaint)

        // Soaring silhouette birds
        val birdPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            this.color = silhouetteColor
            this.style = Paint.Style.STROKE
            this.strokeWidth = maxOf(2f, w * 0.0028f)
            this.strokeCap = Paint.Cap.ROUND
        }
        val birds = arrayOf(
            Triple(w * 0.16f, h * 0.44f, w * 0.014f),
            Triple(w * 0.22f, h * 0.40f, w * 0.012f),
            Triple(w * 0.28f, h * 0.43f, w * 0.011f),
            Triple(w * 0.52f, h * 0.37f, w * 0.013f),
            Triple(w * 0.76f, h * 0.42f, w * 0.011f)
        )
        for ((bx, by, bs) in birds) {
            val bp = Path().apply {
                moveTo(bx - bs, by + bs * 0.25f)
                quadTo(bx - bs * 0.45f, by - bs * 0.35f, bx, by)
                quadTo(bx + bs * 0.45f, by - bs * 0.35f, bx + bs, by + bs * 0.25f)
            }
            canvas.drawPath(bp, birdPaint)
        }
    }
}
