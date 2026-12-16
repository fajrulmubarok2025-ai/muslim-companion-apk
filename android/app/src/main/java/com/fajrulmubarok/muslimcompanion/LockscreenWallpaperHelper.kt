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
import android.graphics.RadialGradient
import android.graphics.Rect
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
            drawSkyAndMosque(canvas, w.toFloat(), h.toFloat(), scene)
        }

        // Bottom contrast scrim gradient
        val scrimPaint = Paint().apply {
            val scrimAlpha = (cfg.overlayDim + 0.25f).coerceIn(0.25f, 0.85f)
            val c1 = Color.argb(0, 5, 9, 18)
            val c2 = Color.argb((255 * scrimAlpha * 0.55f).toInt(), 5, 9, 18)
            val c3 = Color.argb((255 * scrimAlpha * 0.92f).toInt(), 5, 9, 18)
            val c4 = Color.argb((255 * (scrimAlpha + 0.18f).coerceAtMost(0.95f)).toInt(), 4, 7, 15)
            shader = LinearGradient(
                0f, h * 0.48f, 0f, h.toFloat(),
                intArrayOf(c1, c2, c3, c4),
                floatArrayOf(0f, 0.28f, 0.65f, 1f),
                Shader.TileMode.CLAMP
            )
        }
        canvas.drawRect(0f, h * 0.48f, w.toFloat(), h.toFloat(), scrimPaint)

        var cursorY = h * 0.68f
        val contentWidth = (w * 0.84f).toInt()
        val contentLeft = (w - contentWidth) / 2f

        if (cfg.showWisdom) {
            val (entry, _) = DailyWisdomCatalog.selectCurrent(context)

            val arabPaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
                color = Color.WHITE
                textSize = w * 0.052f
                typeface = Typeface.SERIF
                setShadowLayer(12f, 0f, 2f, Color.argb(170, 0, 0, 0))
            }
            val arabLayout = StaticLayout.Builder
                .obtain(entry.arabic, 0, entry.arabic.length, arabPaint, contentWidth)
                .setAlignment(Layout.Alignment.ALIGN_CENTER)
                .setMaxLines(2)
                .build()
            canvas.save()
            canvas.translate(contentLeft, cursorY)
            arabLayout.draw(canvas)
            canvas.restore()
            cursorY += arabLayout.height + w * 0.024f

            val transPaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
                color = Color.argb(242, 248, 250, 252)
                textSize = w * 0.032f
                typeface = Typeface.create(Typeface.SANS_SERIF, Typeface.NORMAL)
                setShadowLayer(10f, 0f, 2f, Color.argb(170, 0, 0, 0))
            }
            val transLayout = StaticLayout.Builder
                .obtain(entry.translation, 0, entry.translation.length, transPaint, contentWidth)
                .setAlignment(Layout.Alignment.ALIGN_CENTER)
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
                textAlign = Paint.Align.CENTER
                setShadowLayer(8f, 0f, 1f, Color.argb(160, 0, 0, 0))
            }
            canvas.drawText(entry.source, w * 0.5f, cursorY, srcPaint)
            cursorY += w * 0.055f
        } else {
            cursorY = h * 0.80f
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
            val rows = floatArrayOf(cursorY, cursorY + w * 0.052f)

            items.forEachIndexed { idx, (key, label, timeStr) ->
                val isNext = next?.key == key
                val p = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                    textAlign = Paint.Align.CENTER
                    textSize = w * 0.031f
                    color = if (isNext) Color.WHITE else Color.argb(205, 226, 232, 240)
                    typeface = Typeface.create(Typeface.SANS_SERIF, if (isNext) Typeface.BOLD else Typeface.NORMAL)
                    setShadowLayer(8f, 0f, 1f, Color.argb(180, 0, 0, 0))
                }
                canvas.drawText("$label $timeStr", cols[idx % 3], rows[idx / 3], p)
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
        } else if (scene == "night") {
            val starPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.argb(185, 255, 255, 255) }
            val stars = arrayOf(
                0.12f to 0.14f, 0.28f to 0.08f, 0.46f to 0.19f, 0.71f to 0.11f, 0.85f to 0.22f,
                0.19f to 0.29f, 0.64f to 0.28f, 0.79f to 0.34f, 0.35f to 0.35f, 0.91f to 0.14f
            )
            for ((sx, sy) in stars) {
                canvas.drawCircle(w * sx, h * sy, w * 0.0028f, starPaint)
            }
            val moonPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.argb(230, 253, 230, 138) }
            canvas.drawCircle(w * 0.78f, h * 0.22f, w * 0.032f, moonPaint)
            val cutPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.parseColor("#0D1B3A") }
            canvas.drawCircle(w * 0.795f, h * 0.212f, w * 0.028f, cutPaint)
        }

        val silhouetteColor = when (scene) {
            "night" -> Color.parseColor("#050B16")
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

        // Central Dome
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

        // Secondary Left Dome
        val lx = w * 0.25f
        val lR = w * 0.075f
        canvas.drawArc(
            RectF(lx - lR, horizonY + h * 0.02f - lR, lx + lR, horizonY + h * 0.02f + lR),
            180f, 180f, true, mPaint
        )

        // Minaret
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

        // Birds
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
