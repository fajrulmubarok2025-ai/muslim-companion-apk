package com.fajrulmubarok.muslimcompanion

import android.app.WallpaperManager
import android.content.Context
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
import android.os.Build
import android.text.Layout
import android.text.StaticLayout
import android.text.TextPaint
import java.util.Calendar

object LockscreenWallpaperHelper {

    fun syncIfEnabled(context: Context) {
        val cfg = PrayerStorage.loadWallpaperConfig(context)
        if (!cfg.enabled) return
        applyAsync(context)
    }

    fun applyAsync(context: Context): Boolean {
        val appCtx = context.applicationContext
        Thread {
            try {
                applyNowBlocking(appCtx)
            } catch (_: Exception) {
                // ignore wallpaper update failures
            }
        }.start()
        return true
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

    fun applyNowBlocking(context: Context) {
        val cfg = PrayerStorage.loadWallpaperConfig(context)
        val schedule = PrayerStorage.load(context)
        val wm = WallpaperManager.getInstance(context)

        val dm = context.resources.displayMetrics
        val w = dm.widthPixels.coerceIn(720, 1440)
        val h = dm.heightPixels.coerceIn(1440, 3200)

        val bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
        val canvas = Canvas(bmp)

        val scene = resolveEffectiveScene(cfg.scene)
        val layoutLeft = cfg.layoutStyle == "left"
        var drewCustom = false
        val customFile = PrayerStorage.getCustomWallpaperFile(context)
        if (customFile.exists() && customFile.length() > 0L) {
            try {
                val decoded = BitmapFactory.decodeFile(customFile.absolutePath)
                if (decoded != null) {
                    val scale = maxOf(w.toFloat() / decoded.width, h.toFloat() / decoded.height)
                    val dw = decoded.width * scale
                    val dh = decoded.height * scale
                    val left = (w - dw) / 2f
                    val top = (h - dh) / 2f
                    canvas.drawBitmap(decoded, null, RectF(left, top, left + dw, top + dh), Paint(Paint.FILTER_BITMAP_FLAG))
                    decoded.recycle()
                    drewCustom = true
                }
            } catch (_: Exception) {
                drewCustom = false
            }
        }

        if (!drewCustom) {
            if (scene == "oled") {
                canvas.drawColor(Color.BLACK)
                drawOledGeometry(canvas, w.toFloat(), h.toFloat())
            } else {
                drawSkyAndMosque(canvas, w.toFloat(), h.toFloat(), scene)
            }
        }

        // Bottom contrast scrim gradient (skip on pure OLED unless photo is set)
        if (scene != "oled" || drewCustom) {
            val scrimPaint = Paint().apply {
                val scrimAlpha = (cfg.overlayDim + 0.25f).coerceIn(0.25f, 0.85f)
                val c1 = Color.argb(0, 5, 9, 18)
                val c2 = Color.argb((255 * scrimAlpha * 0.55f).toInt(), 5, 9, 18)
                val c3 = Color.argb((255 * scrimAlpha * 0.92f).toInt(), 5, 9, 18)
                val c4 = Color.argb((255 * (scrimAlpha + 0.18f).coerceAtMost(0.95f)).toInt(), 4, 7, 15)
                shader = LinearGradient(
                    0f, h * 0.46f, 0f, h.toFloat(),
                    intArrayOf(c1, c2, c3, c4),
                    floatArrayOf(0f, 0.28f, 0.65f, 1f),
                    Shader.TileMode.CLAMP
                )
            }
            canvas.drawRect(0f, h * 0.46f, w.toFloat(), h.toFloat(), scrimPaint)
        }

        var cursorY = h * (if (cfg.showWisdom) 0.64f else 0.76f)
        val contentWidth = (w * 0.84f).toInt()
        val contentLeft = (w - contentWidth) / 2f
        val anchorX = if (layoutLeft) w * 0.08f else w * 0.5f

        // Optional Ramadhan Pill
        if (cfg.showRamadhanBadge) {
            val ramText = PrayerStorage.buildRamadhanBadgeText(schedule)
            val txtPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                color = Color.parseColor("#FDE68A")
                textSize = w * 0.024f
                textAlign = Paint.Align.CENTER
                typeface = Typeface.create(Typeface.SANS_SERIF, Typeface.BOLD)
            }
            val tw = txtPaint.measureText(ramText)
            val padX = w * 0.03f
            val pillW = tw + padX * 2f
            val pillH = w * 0.056f
            val pillX = if (layoutLeft) anchorX else (w - pillW) / 2f
            val pillY = cursorY - pillH
            val bgPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                color = if (scene == "oled") Color.argb(36, 245, 158, 11) else Color.argb(62, 245, 158, 11)
            }
            val strokePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                color = Color.argb(128, 253, 224, 71)
                style = Paint.Style.STROKE
                strokeWidth = maxOf(1.5f, w * 0.002f)
            }
            val rect = RectF(pillX, pillY, pillX + pillW, pillY + pillH)
            canvas.drawRoundRect(rect, pillH / 2f, pillH / 2f, bgPaint)
            canvas.drawRoundRect(rect, pillH / 2f, pillH / 2f, strokePaint)
            val fm = txtPaint.fontMetrics
            canvas.drawText(ramText, pillX + pillW / 2f, rect.centerY() - (fm.ascent + fm.descent) / 2f, txtPaint)
            cursorY += w * 0.024f
        }

        // Optional Location & Hijri Pill
        if (cfg.showLocationBadge) {
            val calDates = PrayerStorage.buildIndonesianDates(schedule)
            val city = schedule?.locationName?.substringBefore(",")?.trim().orEmpty()
            val locLabel = if (city.isNotBlank()) "$city · ${calDates.hijriLabel}" else calDates.hijriLabel
            val txtPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                color = Color.argb(240, 226, 232, 240)
                textSize = w * 0.0235f
                textAlign = Paint.Align.CENTER
                typeface = Typeface.create(Typeface.SANS_SERIF, Typeface.BOLD)
            }
            val tw = txtPaint.measureText(locLabel)
            val padX = w * 0.026f
            val pillW = (tw + padX * 2f).coerceAtMost(w * 0.84f)
            val pillH = w * 0.05f
            val pillX = if (layoutLeft) anchorX else (w - pillW) / 2f
            val pillY = cursorY
            val bgPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.argb(148, 15, 23, 42) }
            val strokePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                color = Color.argb(52, 255, 255, 255)
                style = Paint.Style.STROKE
                strokeWidth = maxOf(1.2f, w * 0.0018f)
            }
            val rect = RectF(pillX, pillY, pillX + pillW, pillY + pillH)
            canvas.drawRoundRect(rect, pillH / 2f, pillH / 2f, bgPaint)
            canvas.drawRoundRect(rect, pillH / 2f, pillH / 2f, strokePaint)
            val fm = txtPaint.fontMetrics
            canvas.drawText(locLabel, pillX + pillW / 2f, rect.centerY() - (fm.ascent + fm.descent) / 2f, txtPaint)
            cursorY += pillH + w * 0.046f
        } else {
            cursorY += w * 0.036f
        }

        if (cfg.showWisdom) {
            val (entry, _) = DailyWisdomCatalog.selectCurrent(context)
            val layoutAlign = if (layoutLeft) Layout.Alignment.ALIGN_NORMAL else Layout.Alignment.ALIGN_CENTER

            val arabPaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
                color = Color.WHITE
                textSize = w * 0.052f
                typeface = Typeface.SERIF
                setShadowLayer(12f, 0f, 2f, Color.argb(170, 0, 0, 0))
            }
            val arabLayout = StaticLayout.Builder
                .obtain(entry.arabic, 0, entry.arabic.length, arabPaint, contentWidth)
                .setAlignment(layoutAlign)
                .setMaxLines(2)
                .build()
            canvas.save()
            canvas.translate(contentLeft, cursorY)
            arabLayout.draw(canvas)
            canvas.restore()
            cursorY += arabLayout.height + w * 0.022f

            val transPaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
                color = Color.argb(242, 248, 250, 252)
                textSize = w * 0.032f
                typeface = Typeface.create(Typeface.SANS_SERIF, Typeface.NORMAL)
                setShadowLayer(10f, 0f, 2f, Color.argb(170, 0, 0, 0))
            }
            val transLayout = StaticLayout.Builder
                .obtain(entry.translation, 0, entry.translation.length, transPaint, contentWidth)
                .setAlignment(layoutAlign)
                .setMaxLines(3)
                .build()
            canvas.save()
            canvas.translate(contentLeft, cursorY)
            transLayout.draw(canvas)
            canvas.restore()
            cursorY += transLayout.height + w * 0.026f

            val srcPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                color = Color.argb(215, 203, 213, 225)
                textSize = w * 0.026f
                this.textAlign = if (layoutLeft) Paint.Align.LEFT else Paint.Align.CENTER
                setShadowLayer(8f, 0f, 1f, Color.argb(160, 0, 0, 0))
            }
            canvas.drawText(entry.source, anchorX, cursorY, srcPaint)
            cursorY += w * 0.055f
        } else {
            cursorY = maxOf(cursorY, h * 0.80f)
        }

        if (cfg.showSchedule && schedule != null) {
            val next = PrayerStorage.computeNextWajib(schedule)
            val items = listOf(
                Triple("Fajr", "Subuh", schedule.subuh),
                Triple("Sunrise", "Terbit", schedule.terbit),
                Triple("Dhuhr", "Dzuhur", schedule.dzuhur),
                Triple("Asr", "Ashar", schedule.ashar),
                Triple("Maghrib", "Maghrib", schedule.maghrib),
                Triple("Isha", "Isya", schedule.isya)
            )
            val cols = floatArrayOf(w * 0.21f, w * 0.50f, w * 0.79f)
            val rows = floatArrayOf(cursorY, cursorY + w * 0.056f)

            items.forEachIndexed { idx, (key, label, timeStr) ->
                val isNext = next?.key == key
                val colX = cols[idx % 3]
                val rowY = rows[idx / 3]
                if (isNext) {
                    val bw = w * 0.26f
                    val bh = w * 0.044f
                    val rect = RectF(colX - bw / 2f, rowY - bh * 0.68f, colX + bw / 2f, rowY + bh * 0.32f)
                    val pillBg = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                        color = if (scene == "oled") Color.argb(56, 16, 185, 129) else Color.argb(86, 16, 185, 129)
                    }
                    val pillStroke = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                        color = Color.argb(140, 110, 231, 183)
                        style = Paint.Style.STROKE
                        strokeWidth = maxOf(1.2f, w * 0.0018f)
                    }
                    canvas.drawRoundRect(rect, bh * 0.45f, bh * 0.45f, pillBg)
                    canvas.drawRoundRect(rect, bh * 0.45f, bh * 0.45f, pillStroke)
                }
                val p = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                    textAlign = Paint.Align.CENTER
                    textSize = w * 0.03f
                    color = if (isNext) Color.WHITE else Color.argb(205, 226, 232, 240)
                    typeface = Typeface.create(Typeface.SANS_SERIF, if (isNext) Typeface.BOLD else Typeface.NORMAL)
                    setShadowLayer(if (isNext) 0f else 8f, 0f, 1f, Color.argb(180, 0, 0, 0))
                }
                canvas.drawText("$label $timeStr", colX, rowY, p)
            }
            cursorY = rows[1] + w * 0.048f
        }

        if (cfg.showSunnahStrip && schedule != null) {
            val summary = PrayerStorage.buildSunnahWindowsSummary(schedule)
            if (!summary.isNullOrBlank()) {
                val sunPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                    textAlign = Paint.Align.CENTER
                    textSize = w * 0.0245f
                    color = Color.argb(210, 203, 213, 225)
                    setShadowLayer(6f, 0f, 1f, Color.argb(160, 0, 0, 0))
                }
                canvas.drawText(summary, w * 0.5f, cursorY, sunPaint)
            }
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
            wm.setBitmap(bmp, null, true, WallpaperManager.FLAG_LOCK)
        } else {
            wm.setBitmap(bmp)
        }
        bmp.recycle()
    }

    private fun drawCleanCrescent(canvas: Canvas, cx: Float, cy: Float, radius: Float, color: Int) {
        val size = (radius * 3f).toInt().coerceAtLeast(16)
        val off = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888)
        val oCanvas = Canvas(off)
        val mid = size / 2f
        val fillPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { this.color = color }
        oCanvas.drawCircle(mid, mid, radius, fillPaint)
        val clearPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            xfermode = PorterDuffXfermode(PorterDuff.Mode.CLEAR)
        }
        oCanvas.drawCircle(mid + radius * 0.44f, mid - radius * 0.24f, radius * 0.86f, clearPaint)
        canvas.drawBitmap(off, cx - mid, cy - mid, null)
        off.recycle()
    }

    private fun drawLanterns(canvas: Canvas, w: Float, h: Float) {
        val specs = arrayOf(
            Triple(w * 0.14f, h * 0.13f, w * 0.022f),
            Triple(w * 0.25f, h * 0.08f, w * 0.017f),
            Triple(w * 0.83f, h * 0.15f, w * 0.024f)
        )
        val cordPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.argb(132, 253, 230, 138)
            strokeWidth = maxOf(1.5f, w * 0.0022f)
        }
        val capPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.argb(235, 251, 191, 36) }
        val bodyPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.argb(225, 254, 240, 138) }
        val basePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.argb(180, 180, 83, 9) }

        for ((sx, len, sz) in specs) {
            canvas.drawLine(sx, 0f, sx, len, cordPaint)
            val glowPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                shader = RadialGradient(
                    sx, len + sz * 1.15f, sz * 4.2f,
                    intArrayOf(
                        Color.argb(92, 253, 224, 71),
                        Color.argb(30, 245, 158, 11),
                        Color.argb(0, 245, 158, 11)
                    ),
                    floatArrayOf(0f, 0.5f, 1f),
                    Shader.TileMode.CLAMP
                )
            }
            canvas.drawCircle(sx, len + sz * 1.15f, sz * 4.2f, glowPaint)
            canvas.drawRoundRect(
                RectF(sx - sz * 0.62f, len, sx + sz * 0.62f, len + sz * 0.38f),
                sz * 0.15f, sz * 0.15f, capPaint
            )
            val lp = Path().apply {
                moveTo(sx - sz * 0.72f, len + sz * 0.42f)
                lineTo(sx + sz * 0.72f, len + sz * 0.42f)
                lineTo(sx + sz * 0.5f, len + sz * 1.9f)
                lineTo(sx - sz * 0.5f, len + sz * 1.9f)
                close()
            }
            canvas.drawPath(lp, bodyPaint)
            canvas.drawRect(sx - sz * 0.58f, len + sz * 1.9f, sx + sz * 0.58f, len + sz * 2.1f, basePaint)
        }
    }

    private fun drawOledGeometry(canvas: Canvas, w: Float, h: Float) {
        val archW = w * 0.78f
        val left = (w - archW) / 2f
        val right = left + archW
        val baseY = h * 0.94f
        val shoulderY = h * 0.42f
        val apexY = h * 0.30f

        val archPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.argb(32, 52, 211, 153)
            style = Paint.Style.STROKE
            strokeWidth = maxOf(1.5f, w * 0.0025f)
        }
        val archPath = Path().apply {
            moveTo(left, baseY)
            lineTo(left, shoulderY)
            quadTo(left, apexY + (shoulderY - apexY) * 0.2f, w / 2f, apexY)
            quadTo(right, apexY + (shoulderY - apexY) * 0.2f, right, shoulderY)
            lineTo(right, baseY)
        }
        canvas.drawPath(archPath, archPaint)

        val sy = h * 0.36f
        val sr = w * 0.022f
        val starPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.argb(56, 253, 230, 138)
            style = Paint.Style.STROKE
            strokeWidth = maxOf(1.5f, w * 0.0025f)
        }
        canvas.save()
        canvas.translate(w / 2f, sy)
        canvas.drawRect(-sr, -sr, sr, sr, starPaint)
        canvas.rotate(45f)
        canvas.drawRect(-sr, -sr, sr, sr, starPaint)
        canvas.restore()
    }

    private fun drawSkyAndMosque(canvas: Canvas, w: Float, h: Float, scene: String) {
        val (colors, stops) = when (scene) {
            "sunset" -> intArrayOf(
                Color.parseColor("#5A6FA8"),
                Color.parseColor("#9B7B9E"),
                Color.parseColor("#EF8D54"),
                Color.parseColor("#F4B56A"),
                Color.parseColor("#1E2432"),
                Color.parseColor("#090D16")
            ) to floatArrayOf(0f, 0.28f, 0.46f, 0.62f, 0.75f, 1f)
            "dawn" -> intArrayOf(
                Color.parseColor("#0F1C3F"),
                Color.parseColor("#2D4776"),
                Color.parseColor("#C97B84"),
                Color.parseColor("#F0B885"),
                Color.parseColor("#0B1120")
            ) to floatArrayOf(0f, 0.32f, 0.55f, 0.68f, 1f)
            "emerald" -> intArrayOf(
                Color.parseColor("#0F4C43"),
                Color.parseColor("#13796A"),
                Color.parseColor("#2EA48F"),
                Color.parseColor("#092E28"),
                Color.parseColor("#041412")
            ) to floatArrayOf(0f, 0.38f, 0.60f, 0.76f, 1f)
            "ramadhan" -> intArrayOf(
                Color.parseColor("#0F0C29"),
                Color.parseColor("#1E1B4B"),
                Color.parseColor("#4C1D95"),
                Color.parseColor("#1E1B3A"),
                Color.parseColor("#070614")
            ) to floatArrayOf(0f, 0.36f, 0.58f, 0.72f, 1f)
            else -> intArrayOf(
                Color.parseColor("#050B1A"),
                Color.parseColor("#0D1B3A"),
                Color.parseColor("#1C335E"),
                Color.parseColor("#0B1428"),
                Color.parseColor("#040812")
            ) to floatArrayOf(0f, 0.38f, 0.60f, 0.78f, 1f)
        }

        val skyPaint = Paint().apply {
            shader = LinearGradient(0f, 0f, 0f, h, colors, stops, Shader.TileMode.CLAMP)
        }
        canvas.drawRect(0f, 0f, w, h, skyPaint)

        if (scene == "sunset" || scene == "dawn") {
            val sunGlow = Paint().apply {
                shader = RadialGradient(
                    w * 0.56f, h * 0.56f, w * 0.52f,
                    intArrayOf(
                        Color.argb(140, 255, 226, 158),
                        Color.argb(65, 249, 148, 86),
                        Color.argb(0, 249, 148, 86)
                    ),
                    floatArrayOf(0f, 0.45f, 1f),
                    Shader.TileMode.CLAMP
                )
            }
            canvas.drawRect(0f, h * 0.25f, w, h * 0.78f, sunGlow)
        } else if (scene == "night" || scene == "ramadhan") {
            val starPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.argb(185, 255, 255, 255) }
            val stars = arrayOf(
                0.12f to 0.14f, 0.28f to 0.08f, 0.46f to 0.19f, 0.71f to 0.11f, 0.85f to 0.22f,
                0.19f to 0.29f, 0.64f to 0.28f, 0.79f to 0.34f, 0.35f to 0.35f, 0.91f to 0.14f,
                0.52f to 0.12f, 0.08f to 0.24f, 0.74f to 0.24f
            )
            for ((sx, sy) in stars) {
                canvas.drawCircle(w * sx, h * sy, w * 0.0028f, starPaint)
            }
            if (scene == "ramadhan") {
                drawLanterns(canvas, w, h)
                drawCleanCrescent(canvas, w * 0.72f, h * 0.24f, w * 0.044f, Color.argb(240, 253, 224, 71))
            } else {
                drawCleanCrescent(canvas, w * 0.78f, h * 0.22f, w * 0.036f, Color.argb(235, 253, 230, 138))
            }
        }

        val silhouetteColor = when (scene) {
            "night" -> Color.parseColor("#050B16")
            "ramadhan" -> Color.parseColor("#0A081C")
            "emerald" -> Color.parseColor("#03201B")
            "dawn" -> Color.parseColor("#0C162A")
            else -> Color.parseColor("#0E131F")
        }
        val mPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = silhouetteColor }
        val horizonY = h * 0.62f

        val roofPath = Path().apply {
            moveTo(0f, h)
            lineTo(0f, horizonY + h * 0.045f)
            lineTo(w * 0.09f, horizonY + h * 0.032f)
            lineTo(w * 0.16f, horizonY + h * 0.052f)
            lineTo(w * 0.24f, horizonY + h * 0.025f)
            lineTo(w * 0.34f, horizonY + h * 0.015f)
            lineTo(w * 0.66f, horizonY + h * 0.015f)
            lineTo(w * 0.78f, horizonY + h * 0.03f)
            lineTo(w * 0.89f, horizonY + h * 0.042f)
            lineTo(w, horizonY + h * 0.036f)
            lineTo(w, h)
            close()
        }
        canvas.drawPath(roofPath, mPaint)

        val cx = w * 0.44f
        val domeR = w * 0.165f
        val domePath = Path().apply {
            addArc(
                RectF(cx - domeR, horizonY + h * 0.015f - domeR, cx + domeR, horizonY + h * 0.015f + domeR),
                180f, 180f
            )
            moveTo(cx - domeR, horizonY + h * 0.015f)
            quadTo(cx - domeR * 0.65f, horizonY - domeR * 0.9f, cx, horizonY - domeR * 1.15f)
            quadTo(cx + domeR * 0.65f, horizonY - domeR * 0.9f, cx + domeR, horizonY + h * 0.015f)
            close()
        }
        canvas.drawPath(domePath, mPaint)

        val lx = w * 0.25f
        val lR = w * 0.075f
        canvas.drawArc(
            RectF(lx - lR, horizonY + h * 0.02f - lR, lx + lR, horizonY + h * 0.02f + lR),
            180f, 180f, true, mPaint
        )

        val mx = w * 0.635f
        val mw = w * 0.034f
        val mTop = horizonY - h * 0.22f
        val minPath = Path().apply {
            moveTo(mx - mw * 0.75f, horizonY + h * 0.02f)
            lineTo(mx - mw * 0.5f, mTop + h * 0.045f)
            lineTo(mx, mTop)
            lineTo(mx + mw * 0.5f, mTop + h * 0.045f)
            lineTo(mx + mw * 0.75f, horizonY + h * 0.02f)
            close()
        }
        canvas.drawPath(minPath, mPaint)
        canvas.drawRect(mx - mw * 0.85f, mTop + h * 0.068f, mx + mw * 0.85f, mTop + h * 0.076f, mPaint)
        canvas.drawRect(mx - 2f, mTop - h * 0.018f, mx + 2f, mTop, mPaint)
        canvas.drawCircle(cx, horizonY - domeR * 1.24f, w * 0.012f, mPaint)

        val birdPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = silhouetteColor
            style = Paint.Style.STROKE
            strokeWidth = maxOf(2f, w * 0.003f)
            strokeCap = Paint.Cap.ROUND
        }
        val birds = arrayOf(
            Triple(w * 0.16f, h * 0.44f, w * 0.014f),
            Triple(w * 0.22f, h * 0.40f, w * 0.012f),
            Triple(w * 0.28f, h * 0.43f, w * 0.011f),
            Triple(w * 0.51f, h * 0.37f, w * 0.013f),
            Triple(w * 0.74f, h * 0.42f, w * 0.011f)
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
