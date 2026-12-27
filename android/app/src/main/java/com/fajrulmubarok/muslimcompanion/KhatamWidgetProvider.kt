package com.fajrulmubarok.muslimcompanion

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.util.TypedValue
import android.widget.RemoteViews

class KhatamWidgetProvider : AppWidgetProvider() {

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
        const val ACTION_KHATAM_CHANGED = "com.fajrulmubarok.muslimcompanion.ACTION_KHATAM_CHANGED"

        fun updateAllWidgets(context: Context) {
            val manager = AppWidgetManager.getInstance(context)
            val component = ComponentName(context, KhatamWidgetProvider::class.java)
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
            val views = RemoteViews(context.packageName, R.layout.widget_khatam)
            val schedule = PrayerStorage.load(context)
            val theme = schedule?.widgetTheme ?: "emerald"
            val highContrast = schedule?.widgetHighContrast ?: false
            val rootBg = PrayerStorage.widgetThemeDrawableRes(theme, R.drawable.widget_bg, highContrast)
            val opacity = (schedule?.widgetOpacity ?: 1.0f).coerceIn(0.25f, 1.0f)
            val fontScale = PrayerStorage.widgetFontScaleMultiplier(schedule?.widgetFontScale ?: "normal")

            views.setInt(R.id.khatam_widget_root, "setBackgroundResource", rootBg)
            views.setFloat(R.id.khatam_widget_root, "setAlpha", opacity)

            val (pagesToday, dailyTarget, lastSurahName) = PrayerStorage.getKhatamWidgetStats(context)
            val lastSurahNum = schedule?.lastSurahNum ?: 1
            val pct = ((pagesToday.toFloat() / dailyTarget.coerceAtLeast(1).toFloat()) * 100f)
                .toInt()
                .coerceIn(0, 100)

            views.setTextViewText(R.id.khatam_surah, lastSurahName)
            views.setTextViewText(R.id.khatam_progress_text, "$pagesToday/$dailyTarget hal")
            views.setProgressBar(R.id.khatam_progress_bar, 100, pct, false)

            views.setTextViewTextSize(R.id.khatam_surah, TypedValue.COMPLEX_UNIT_SP, 14f * fontScale)
            views.setTextViewTextSize(R.id.khatam_progress_text, TypedValue.COMPLEX_UNIT_SP, 13f * fontScale)
            views.setTextViewTextSize(R.id.khatam_kicker, TypedValue.COMPLEX_UNIT_SP, 10f * fontScale)

            val addPageIntent = Intent(context, LockscreenWisdomReceiver::class.java).apply {
                action = LockscreenWisdomReceiver.ACTION_KHATAM_ADD_PAGE
            }
            val addPagePi = PendingIntent.getBroadcast(
                context,
                7100 + appWidgetId,
                addPageIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            views.setOnClickPendingIntent(R.id.khatam_btn_add_page, addPagePi)

            val openIntent = Intent(context, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP
                putExtra("openTab", "quran")
                putExtra("openSurahNum", lastSurahNum)
                putExtra("openAyatNum", 1)
            }
            val openPi = PendingIntent.getActivity(
                context,
                7150 + appWidgetId,
                openIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            views.setOnClickPendingIntent(R.id.khatam_btn_open_quran, openPi)
            views.setOnClickPendingIntent(R.id.khatam_widget_root, openPi)

            manager.updateAppWidget(appWidgetId, views)
        }
    }
}
