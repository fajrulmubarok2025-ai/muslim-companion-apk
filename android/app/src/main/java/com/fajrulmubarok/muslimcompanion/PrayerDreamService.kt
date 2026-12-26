package com.fajrulmubarok.muslimcompanion

import android.os.Handler
import android.os.Looper
import android.service.dreams.DreamService
import android.view.View
import android.widget.TextView
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

class PrayerDreamService : DreamService() {

    private val handler = Handler(Looper.getMainLooper())
    private var tickCount = 0

    private val shiftOffsets = arrayOf(
        Pair(0f, 0f),
        Pair(14f, -18f),
        Pair(-16f, 12f),
        Pair(12f, 20f),
        Pair(-14f, -14f),
        Pair(0f, 18f)
    )

    private val clockFormat = SimpleDateFormat("HH:mm", Locale.getDefault())

    private val tickRunnable = object : Runnable {
        override fun run() {
            updateClockUi()
            tickCount++
            if (tickCount % 2 == 0) {
                applyAntiBurnInShift()
            }
            handler.postDelayed(this, 15_000L)
        }
    }

    override fun onAttachedToWindow() {
        super.onAttachedToWindow()
        isInteractive = false
        isFullscreen = true
        isScreenBright = false
        setContentView(R.layout.dream_prayer_clock)
        updateClockUi()
        handler.postDelayed(tickRunnable, 15_000L)
    }

    override fun onDetachedFromWindow() {
        handler.removeCallbacks(tickRunnable)
        super.onDetachedFromWindow()
    }

    private fun updateClockUi() {
        val clockView = findViewById<TextView>(R.id.dream_clock) ?: return
        val dateView = findViewById<TextView>(R.id.dream_date)
        val nextLabelView = findViewById<TextView>(R.id.dream_next_label)
        val nextTimeView = findViewById<TextView>(R.id.dream_next_time)
        val wisdomArabView = findViewById<TextView>(R.id.dream_wisdom_arab)
        val wisdomTransView = findViewById<TextView>(R.id.dream_wisdom_trans)

        clockView.text = clockFormat.format(Date())

        val schedule = PrayerStorage.load(this)
        val dates = PrayerStorage.buildIndonesianDates(schedule)
        dateView?.text = "${dates.hijriLabel} • ${dates.gregorianLabel}"

        val next = schedule?.let { PrayerStorage.computeNextWajib(it) }
        if (next != null) {
            nextLabelView?.text = next.label
            nextTimeView?.text = next.timeStr
        } else {
            nextLabelView?.text = getString(R.string.app_name)
            nextTimeView?.text = "--:--"
        }

        val (entry, _) = DailyWisdomCatalog.selectCurrent(this)
        wisdomArabView?.text = entry.arabic
        wisdomTransView?.text = "${entry.translation} (${entry.source})"
    }

    private fun applyAntiBurnInShift() {
        val content = findViewById<View>(R.id.dream_content) ?: return
        val density = resources.displayMetrics.density
        val step = shiftOffsets[(tickCount / 2) % shiftOffsets.size]
        content.animate()
            .translationX(step.first * density)
            .translationY(step.second * density)
            .setDuration(1200L)
            .start()
    }
}
