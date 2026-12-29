package com.fajrulmubarok.muslimcompanion

import android.app.KeyguardManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.RectF
import android.graphics.Typeface
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.service.wallpaper.WallpaperService
import android.view.SurfaceHolder
import androidx.core.content.ContextCompat
import java.util.Calendar
import java.util.Locale

/**
 * Optional Live Wallpaper that renders the lockscreen prayer schedule, village location,
 * weather, and wisdom TOGETHER with a real ticking HH:MM .SS clock (bold white HH:MM
 * + smaller bold coral-red .SS). Pauses cleanly when hidden/screen-off to save battery.
 */
class PrayerLiveWallpaperService : WallpaperService() {

    override fun onCreateEngine(): Engine = PrayerEngine()

    inner class PrayerEngine : Engine() {

        private val handler = Handler(Looper.getMainLooper())
        private var visible = false
        private var surfaceWidth = 0
        private var surfaceHeight = 0
        private var wakeReceiverRegistered = false

        private var cachedBmp: Bitmap? = null
        private var cachedKey: String = ""
        private var cachedShowOverlay = false
        private var cachedWidth = 0
        private var cachedHeight = 0

        private val timePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.WHITE
            typeface = Typeface.create(Typeface.SANS_SERIF, Typeface.BOLD)
            setShadowLayer(12f, 0f, 3f, Color.argb(180, 0, 0, 0))
        }

        private val secPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.parseColor("#F87171")
            typeface = Typeface.create(Typeface.SANS_SERIF, Typeface.BOLD)
            setShadowLayer(9f, 0f, 2f, Color.argb(175, 0, 0, 0))
        }

        private val pillBgPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.argb(128, 7, 14, 28)
        }

        private val pillStrokePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.argb(68, 255, 255, 255)
            style = Paint.Style.STROKE
        }

        private val wakeReceiver = object : BroadcastReceiver() {
            override fun onReceive(context: Context?, intent: Intent?) {
                val act = intent?.action ?: return
                if (act == Intent.ACTION_SCREEN_ON || act == Intent.ACTION_USER_PRESENT) {
                    triggerStaleLocationCheck(forceFresh = true, source = "screen_wake")
                    if (visible) {
                        handler.removeCallbacks(tickRunnable)
                        handler.post(tickRunnable)
                    }
                }
            }
        }

        private val tickRunnable = object : Runnable {
            override fun run() {
                if (!visible) return
                drawFrame()
                val now = System.currentTimeMillis()
                val delay = (1000L - (now % 1000L)).coerceIn(80L, 1000L)
                handler.postDelayed(this, delay)
            }
        }

        override fun onCreate(surfaceHolder: SurfaceHolder) {
            super.onCreate(surfaceHolder)
            registerWakeReceiver()
        }

        override fun onVisibilityChanged(visible: Boolean) {
            this.visible = visible
            handler.removeCallbacks(tickRunnable)
            if (visible) {
                triggerStaleLocationCheck(forceFresh = true, source = "live_wallpaper")
                handler.post(tickRunnable)
            }
        }

        override fun onSurfaceCreated(holder: SurfaceHolder) {
            super.onSurfaceCreated(holder)
            val frame = holder.surfaceFrame
            if (frame != null && frame.width() > 0 && frame.height() > 0) {
                surfaceWidth = frame.width()
                surfaceHeight = frame.height()
            }
            if (visible) {
                handler.removeCallbacks(tickRunnable)
                handler.post(tickRunnable)
            }
        }

        override fun onSurfaceChanged(holder: SurfaceHolder, format: Int, width: Int, height: Int) {
            super.onSurfaceChanged(holder, format, width, height)
            surfaceWidth = width
            surfaceHeight = height
            if (visible) {
                handler.removeCallbacks(tickRunnable)
                handler.post(tickRunnable)
            }
        }

        override fun onSurfaceDestroyed(holder: SurfaceHolder) {
            super.onSurfaceDestroyed(holder)
            visible = false
            handler.removeCallbacks(tickRunnable)
            recycleCache()
        }

        override fun onDestroy() {
            super.onDestroy()
            visible = false
            handler.removeCallbacks(tickRunnable)
            unregisterWakeReceiver()
            recycleCache()
        }

        private fun registerWakeReceiver() {
            if (wakeReceiverRegistered) return
            try {
                val filter = IntentFilter().apply {
                    addAction(Intent.ACTION_SCREEN_ON)
                    addAction(Intent.ACTION_USER_PRESENT)
                }
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                    ContextCompat.registerReceiver(
                        applicationContext,
                        wakeReceiver,
                        filter,
                        ContextCompat.RECEIVER_NOT_EXPORTED
                    )
                } else {
                    applicationContext.registerReceiver(wakeReceiver, filter)
                }
                wakeReceiverRegistered = true
            } catch (_: Throwable) {
                // ignore
            }
        }

        private fun unregisterWakeReceiver() {
            if (!wakeReceiverRegistered) return
            try {
                applicationContext.unregisterReceiver(wakeReceiver)
            } catch (_: Throwable) {
                // ignore
            }
            wakeReceiverRegistered = false
        }

        private fun triggerStaleLocationCheck(forceFresh: Boolean, source: String) {
            val lastSync = PrayerStorage.getLastBgLocationSyncAt(applicationContext)
            if (System.currentTimeMillis() - lastSync > 10 * 60_000L) {
                LocationSyncReceiver.checkNowInBackground(
                    applicationContext,
                    forceFreshFix = forceFresh,
                    source = source
                )
            }
        }

        private fun recycleCache() {
            val prev = cachedBmp
            cachedBmp = null
            if (prev != null && !prev.isRecycled) {
                prev.recycle()
            }
            cachedKey = ""
        }

        private fun shouldShowLockOverlay(): Boolean {
            // Always show clock + seconds + prayer overlay in the Android live wallpaper preview picker
            if (isPreview) return true
            val cfg = PrayerStorage.loadWallpaperConfig(applicationContext)
            if (cfg.applyTarget == "both") return true
            val km = getSystemService(Context.KEYGUARD_SERVICE) as? KeyguardManager
            return try {
                km?.isKeyguardLocked ?: true
            } catch (_: Throwable) {
                true
            }
        }

        private fun ensureBaseBitmap(w: Int, h: Int, showOverlay: Boolean): Bitmap? {
            val key = LockscreenWallpaperHelper.liveWallpaperContentKey(applicationContext)
            val current = cachedBmp
            if (
                current != null &&
                !current.isRecycled &&
                cachedKey == key &&
                cachedShowOverlay == showOverlay &&
                cachedWidth == w &&
                cachedHeight == h
            ) {
                return current
            }
            val next = try {
                LockscreenWallpaperHelper.renderBitmapForLiveWallpaper(
                    applicationContext,
                    w,
                    h,
                    showOverlay
                )
            } catch (_: Throwable) {
                return current
            }
            recycleCache()
            cachedBmp = next
            cachedKey = key
            cachedShowOverlay = showOverlay
            cachedWidth = w
            cachedHeight = h
            return next
        }

        private fun drawFrame() {
            val holder = surfaceHolder ?: return
            var w = surfaceWidth
            var h = surfaceHeight
            if (w <= 0 || h <= 0) {
                val frame = holder.surfaceFrame
                if (frame != null && frame.width() > 0 && frame.height() > 0) {
                    w = frame.width()
                    h = frame.height()
                    surfaceWidth = w
                    surfaceHeight = h
                } else {
                    return
                }
            }

            val showOverlay = shouldShowLockOverlay()
            val baseBmp = ensureBaseBitmap(w, h, showOverlay) ?: return

            var canvas: Canvas? = null
            try {
                canvas = holder.lockCanvas()
                if (canvas == null) return
                canvas.drawBitmap(baseBmp, 0f, 0f, null)

                if (showOverlay) {
                    drawLiveSecondsClock(canvas, w.toFloat(), h.toFloat())
                }
            } catch (_: Throwable) {
                // ignore transient surface loss
            } finally {
                if (canvas != null) {
                    try {
                        holder.unlockCanvasAndPost(canvas)
                    } catch (_: Throwable) {
                        // ignore
                    }
                }
            }
        }

        private fun drawLiveSecondsClock(canvas: Canvas, wf: Float, hf: Float) {
            val cal = Calendar.getInstance()
            val hh = String.format(Locale.US, "%02d", cal.get(Calendar.HOUR_OF_DAY))
            val mm = String.format(Locale.US, "%02d", cal.get(Calendar.MINUTE))
            val ss = String.format(Locale.US, "%02d", cal.get(Calendar.SECOND))

            val hmText = "$hh:$mm"
            val secText = ".$ss"

            timePaint.textSize = wf * 0.095f
            secPaint.textSize = wf * 0.044f
            pillStrokePaint.strokeWidth = maxOf(1.5f, wf * 0.002f)

            val hmW = timePaint.measureText(hmText)
            val secW = secPaint.measureText(secText)
            val gap = wf * 0.008f
            val totalW = hmW + gap + secW

            val padX = wf * 0.044f
            val padY = wf * 0.018f
            val fm = timePaint.fontMetrics
            val textH = fm.descent - fm.ascent

            val centerY = hf * 0.305f
            val pillW = totalW + padX * 2f
            val pillH = textH + padY * 1.4f
            val pillLeft = (wf - pillW) / 2f
            val pillTop = centerY - pillH / 2f
            val rect = RectF(pillLeft, pillTop, pillLeft + pillW, pillTop + pillH)

            canvas.drawRoundRect(rect, pillH / 2f, pillH / 2f, pillBgPaint)
            canvas.drawRoundRect(rect, pillH / 2f, pillH / 2f, pillStrokePaint)

            val baseline = rect.centerY() - (fm.ascent + fm.descent) / 2f
            val startX = (wf - totalW) / 2f
            canvas.drawText(hmText, startX, baseline, timePaint)
            canvas.drawText(secText, startX + hmW + gap, baseline - wf * 0.004f, secPaint)
        }
    }
}
