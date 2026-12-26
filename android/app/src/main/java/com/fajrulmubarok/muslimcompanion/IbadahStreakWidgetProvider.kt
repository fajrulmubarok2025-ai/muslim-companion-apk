package com.fajrulmubarok.muslimcompanion

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.widget.RemoteViews

class IbadahStreakWidgetProvider : AppWidgetProvider() {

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
        when (intent.action) {
            ACTION_TAP_TASBIH -> {
                val delta = PrayerStorage.incrementWidgetTasbihDelta(context)
                updateAllWidgets(context)
                context.sendBroadcast(
                    Intent(ACTION_TASBIH_DELTA_CHANGED).apply {
                        setPackage(context.packageName)
                        putExtra("delta", delta)
                    }
                )
            }
            PrayerHomeWidgetProvider.ACTION_REFRESH_WIDGET -> {
                updateAllWidgets(context)
            }
        }
    }

    companion object {
        const val ACTION_TAP_TASBIH = "com.fajrulmubarok.muslimcompanion.ACTION_TAP_TASBIH"
        const val ACTION_TASBIH_DELTA_CHANGED = "com.fajrulmubarok.muslimcompanion.ACTION_TASBIH_DELTA_CHANGED"

        private val DOT_IDS = intArrayOf(
            R.id.st_dot_0, R.id.st_dot_1, R.id.st_dot_2, R.id.st_dot_3,
            R.id.st_dot_4, R.id.st_dot_5, R.id.st_dot_6
        )
        private val LBL_IDS = intArrayOf(
            R.id.st_lbl_0, R.id.st_lbl_1, R.id.st_lbl_2, R.id.st_lbl_3,
            R.id.st_lbl_4, R.id.st_lbl_5, R.id.st_lbl_6
        )

        fun updateAllWidgets(context: Context) {
            val manager = AppWidgetManager.getInstance(context)
            val component = ComponentName(context, IbadahStreakWidgetProvider::class.java)
            val ids = manager.getAppWidgetIds(component)
            for (id in ids) {
                updateSingleWidget(context, manager, id)
            }
        }

        private fun updateSingleWidget(
            context: Context,
            manager: AppWidgetManager,
            appWidgetId: Int
        ) {
            val views = RemoteViews(context.packageName, R.layout.widget_ibadah_streak)
            val schedule = PrayerStorage.load(context)

            val theme = schedule?.widgetTheme ?: "dark"
            val rootBg = PrayerStorage.widgetThemeDrawableRes(theme, R.drawable.widget_bg_dark)
            val opacity = (schedule?.widgetOpacity ?: 1.0f).coerceIn(0.68f, 1.0f)
            views.setInt(R.id.streak_widget_root, "setBackgroundResource", rootBg)
            views.setFloat(R.id.streak_widget_root, "setAlpha", opacity)

            val streak = schedule?.streakDays ?: 0
            val dzikir = schedule?.dzikirToday ?: PrayerStorage.getWidgetTasbihDelta(context)
            views.setTextViewText(R.id.streak_widget_title, "Streak: $streak hari")
            views.setTextViewText(
                R.id.streak_widget_sub,
                if (streak > 0) "Konsisten menjaga sholat · Target harian 5/5"
                else "Mulai jaga sholat 5 waktu hari ini"
            )
            views.setTextViewText(R.id.streak_tasbih_label, "Dzikir: $dzikir (+1)")

            val days = schedule?.weeklyDaysDone.orEmpty()
            for (i in 0 until 7) {
                val entry = days.getOrNull(i)
                val label = when {
                    entry?.third == true -> "Hari Ini"
                    !entry?.first.isNullOrBlank() -> entry!!.first
                    else -> listOf("Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min")[i]
                }
                val count = (entry?.second ?: 0).coerceIn(0, 5)
                val isDone = count >= 5
                views.setTextViewText(LBL_IDS[i], label)
                views.setTextViewText(DOT_IDS[i], if (isDone) "✓" else "$count")
                views.setInt(
                    DOT_IDS[i],
                    "setBackgroundResource",
                    if (isDone) R.drawable.widget_circle_done else R.drawable.widget_circle_idle
                )
            }

            val launchIntent = Intent(context, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
            }
            val launchPending = PendingIntent.getActivity(
                context,
                6500 + appWidgetId,
                launchIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            views.setOnClickPendingIntent(R.id.streak_widget_root, launchPending)

            val tasbihIntent = Intent(context, IbadahStreakWidgetProvider::class.java).apply {
                action = ACTION_TAP_TASBIH
            }
            val tasbihPending = PendingIntent.getBroadcast(
                context,
                9900 + appWidgetId,
                tasbihIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            views.setOnClickPendingIntent(R.id.streak_tasbih_tap_btn, tasbihPending)

            manager.updateAppWidget(appWidgetId, views)
        }
    }
}
