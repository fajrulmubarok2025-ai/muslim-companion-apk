package com.fajrulmubarok.muslimcompanion

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.os.SystemClock
import android.util.TypedValue
import android.widget.RemoteViews

class RamadhanFastingWidgetProvider : AppWidgetProvider() {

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
        if (intent.action == PrayerHomeWidgetProvider.ACTION_REFRESH_WIDGET) {
            updateAllWidgets(context)
        }
    }

    companion object {
        fun updateAllWidgets(context: Context) {
            val manager = AppWidgetManager.getInstance(context)
            val component = ComponentName(context, RamadhanFastingWidgetProvider::class.java)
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
            val views = RemoteViews(context.packageName, R.layout.widget_ramadhan_fasting)
            val schedule = PrayerStorage.load(context)
            val info = PrayerStorage.computeFastingCountdownInfo(schedule)

            val theme = schedule?.widgetTheme ?: "dark"
            val rootBg = when (theme) {
                "emerald", "glass", "dynamic" -> PrayerStorage.widgetThemeDrawableRes(theme, R.drawable.widget_bg_ramadhan)
                else -> R.drawable.widget_bg_ramadhan
            }
            val opacity = (schedule?.widgetOpacity ?: 1.0f).coerceIn(0.68f, 1.0f)
            val fontScale = PrayerStorage.widgetFontScaleMultiplier(schedule?.widgetFontScale ?: "normal")

            views.setInt(R.id.ramadhan_widget_root, "setBackgroundResource", rootBg)
            views.setFloat(R.id.ramadhan_widget_root, "setAlpha", opacity)
            views.setTextViewText(R.id.ramadhan_widget_title, info.title)
            views.setTextViewText(R.id.ramadhan_widget_target_label, info.targetLabel)
            views.setTextViewText(R.id.ramadhan_widget_subtitle, info.subtitle)
            views.setTextViewText(R.id.ramadhan_widget_target_time, info.targetTimeStr)
            views.setTextViewText(R.id.ramadhan_widget_mustajab, info.mustajabText)
            views.setTextViewTextSize(R.id.ramadhan_widget_countdown, TypedValue.COMPLEX_UNIT_SP, 24f * fontScale)
            views.setTextViewTextSize(R.id.ramadhan_widget_target_time, TypedValue.COMPLEX_UNIT_SP, 13f * fontScale)

            val remaining = info.targetMillis - System.currentTimeMillis()
            if (remaining > 1_000L) {
                views.setChronometerCountDown(R.id.ramadhan_widget_countdown, true)
                views.setChronometer(
                    R.id.ramadhan_widget_countdown,
                    SystemClock.elapsedRealtime() + remaining,
                    null,
                    true
                )
            } else {
                views.setChronometer(
                    R.id.ramadhan_widget_countdown,
                    SystemClock.elapsedRealtime(),
                    "Waktunya",
                    false
                )
            }

            val launchIntent = Intent(context, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP
                putExtra("openTab", "kalender")
            }
            val launchPending = PendingIntent.getActivity(
                context,
                6600 + appWidgetId,
                launchIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            views.setOnClickPendingIntent(R.id.ramadhan_widget_root, launchPending)

            manager.updateAppWidget(appWidgetId, views)
        }
    }
}
