package com.fajrulmubarok.muslimcompanion

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.util.TypedValue
import android.widget.RemoteViews

class QuickActionsWidgetProvider : AppWidgetProvider() {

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
            val component = ComponentName(context, QuickActionsWidgetProvider::class.java)
            val ids = manager.getAppWidgetIds(component)
            for (id in ids) {
                updateSingleWidget(context, manager, id)
            }
        }

        private fun buildLaunchPending(
            context: Context,
            requestCode: Int,
            tab: String,
            quickAction: String? = null,
            surahNum: Int = 0
        ): PendingIntent {
            val intent = Intent(context, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP
                putExtra("openTab", tab)
                if (!quickAction.isNullOrBlank()) {
                    putExtra("openQuickAction", quickAction)
                }
                if (surahNum in 1..114) {
                    putExtra("openSurahNum", surahNum)
                    putExtra("openAyatNum", 1)
                }
            }
            return PendingIntent.getActivity(
                context,
                requestCode,
                intent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
        }

        private fun updateSingleWidget(
            context: Context,
            manager: AppWidgetManager,
            appWidgetId: Int
        ) {
            val views = RemoteViews(context.packageName, R.layout.widget_quick_actions)
            val schedule = PrayerStorage.load(context)

            val theme = schedule?.widgetTheme ?: "dark"
            val rootBg = when (theme) {
                "emerald", "glass", "dynamic" -> PrayerStorage.widgetThemeDrawableRes(theme, R.drawable.widget_bg_quick)
                else -> R.drawable.widget_bg_quick
            }
            val opacity = (schedule?.widgetOpacity ?: 1.0f).coerceIn(0.25f, 1.0f)
            val fontScale = PrayerStorage.widgetFontScaleMultiplier(schedule?.widgetFontScale ?: "normal")

            views.setInt(R.id.quick_widget_root, "setBackgroundResource", rootBg)
            views.setFloat(R.id.quick_widget_root, "setAlpha", opacity)
            views.setTextViewTextSize(R.id.quick_widget_header, TypedValue.COMPLEX_UNIT_SP, 10f * fontScale)

            val lastSurahName = schedule?.lastSurahName ?: "Al-Fatihah"
            val lastSurahNum = schedule?.lastSurahNum ?: 1
            val tasbihCount = schedule?.tasbihCount ?: PrayerStorage.getWidgetTasbihDelta(context)

            views.setTextViewText(R.id.quick_quran_sub, lastSurahName)
            views.setTextViewText(R.id.quick_tasbih_sub, "$tasbihCount ketuk")

            views.setOnClickPendingIntent(
                R.id.quick_btn_quran,
                buildLaunchPending(context, 6800 + appWidgetId, "quran", null, lastSurahNum)
            )
            views.setOnClickPendingIntent(
                R.id.quick_btn_dzikir,
                buildLaunchPending(context, 6820 + appWidgetId, "panduan", "dzikir")
            )
            views.setOnClickPendingIntent(
                R.id.quick_btn_tasbih,
                buildLaunchPending(context, 6840 + appWidgetId, "panduan", "tasbih")
            )
            val muted = PrayerStorage.isAdzanCurrentlyMuted(context)
            views.setTextViewText(R.id.quick_btn_mute, if (muted) "Adzan Hening" else "Bisukan 1j")
            val muteIntent = Intent(context, LockscreenWisdomReceiver::class.java).apply {
                action = LockscreenWisdomReceiver.ACTION_TOGGLE_MUTE_ADZAN
            }
            val mutePending = PendingIntent.getBroadcast(
                context,
                6880 + appWidgetId,
                muteIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            views.setOnClickPendingIntent(R.id.quick_btn_mute, mutePending)

            views.setOnClickPendingIntent(
                R.id.quick_btn_masjid,
                buildLaunchPending(context, 6860 + appWidgetId, "kiblat", "masjid")
            )

            manager.updateAppWidget(appWidgetId, views)
        }
    }
}
