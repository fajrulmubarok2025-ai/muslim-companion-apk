package com.fajrulmubarok.muslimcompanion

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.widget.RemoteViews

class WisdomHomeWidgetProvider : AppWidgetProvider() {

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
            ACTION_NEXT_WISDOM_WIDGET -> {
                val cfg = PrayerStorage.loadWisdomConfig(context)
                val nextOffset = cfg.offset + 1
                PrayerStorage.saveWisdomConfig(
                    context = context,
                    enabled = cfg.enabled,
                    filter = cfg.filter,
                    intervalHours = cfg.intervalHours,
                    offset = nextOffset,
                    theme = cfg.theme
                )
                updateAllWidgets(context)
                NotificationHelper.syncLockscreenWisdom(context)
                context.sendBroadcast(
                    Intent(LockscreenWisdomReceiver.ACTION_WISDOM_OFFSET_CHANGED).apply {
                        setPackage(context.packageName)
                        putExtra("offset", nextOffset)
                    }
                )
            }
            PrayerHomeWidgetProvider.ACTION_REFRESH_WIDGET -> {
                updateAllWidgets(context)
            }
        }
    }

    companion object {
        const val ACTION_NEXT_WISDOM_WIDGET = "com.fajrulmubarok.muslimcompanion.ACTION_NEXT_WISDOM_WIDGET"

        fun updateAllWidgets(context: Context) {
            val manager = AppWidgetManager.getInstance(context)
            val component = ComponentName(context, WisdomHomeWidgetProvider::class.java)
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
            val cfg = PrayerStorage.loadWisdomConfig(context)
            val (entry, _) = DailyWisdomCatalog.selectCurrent(context)
            val kindLabel = if (entry.kind == "ayat") "Ayat Pilihan" else "Hadits Pilihan"
            val title = "$kindLabel · ${entry.source}"

            val bgRes = when (cfg.theme) {
                "dark" -> R.drawable.lockscreen_wisdom_bg_dark
                "light" -> R.drawable.lockscreen_wisdom_bg_light
                else -> R.drawable.lockscreen_wisdom_bg_emerald
            }
            val headerColor = when (cfg.theme) {
                "dark" -> 0xFF6EE7B7.toInt()
                "light" -> 0xFF047857.toInt()
                else -> 0xFFA7F3D0.toInt()
            }
            val arabicColor = when (cfg.theme) {
                "light" -> 0xFF0F172A.toInt()
                else -> 0xFFFFFFFF.toInt()
            }
            val translationColor = when (cfg.theme) {
                "dark" -> 0xFFE2E8F0.toInt()
                "light" -> 0xFF334155.toInt()
                else -> 0xFFECFDF5.toInt()
            }
            val dividerColor = when (cfg.theme) {
                "light" -> 0x26059669.toInt()
                else -> 0x26FFFFFF.toInt()
            }
            val footerColor = when (cfg.theme) {
                "dark" -> 0xFF94A3B8.toInt()
                "light" -> 0xFF059669.toInt()
                else -> 0xFFA7F3D0.toInt()
            }
            val btnTextColor = when (cfg.theme) {
                "light" -> 0xFF065F46.toInt()
                else -> 0xFFECFDF5.toInt()
            }

            val views = RemoteViews(context.packageName, R.layout.widget_wisdom_home).apply {
                setInt(R.id.wisdom_widget_root, "setBackgroundResource", bgRes)
                setInt(R.id.wisdom_widget_icon, "setColorFilter", headerColor)
                setTextViewText(R.id.wisdom_widget_header, title)
                setTextColor(R.id.wisdom_widget_header, headerColor)
                setTextColor(R.id.wisdom_widget_next_btn, btnTextColor)
                setTextViewText(R.id.wisdom_widget_arabic, entry.arabic)
                setTextColor(R.id.wisdom_widget_arabic, arabicColor)
                setTextViewText(R.id.wisdom_widget_translation, "\"${entry.translation}\"")
                setTextColor(R.id.wisdom_widget_translation, translationColor)
                setInt(R.id.wisdom_widget_divider, "setBackgroundColor", dividerColor)
                setTextViewText(
                    R.id.wisdom_widget_footer,
                    if (entry.surahNum > 0) "Muslim Companion · Ketuk untuk buka surah"
                    else "Muslim Companion · Ketuk untuk buka aplikasi"
                )
                setTextColor(R.id.wisdom_widget_footer, footerColor)
            }

            val launchIntent = Intent(context, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP
                if (entry.surahNum > 0) {
                    putExtra("openSurahNum", entry.surahNum)
                    putExtra("openAyatNum", entry.ayatNum.coerceAtLeast(1))
                }
            }
            val launchPending = PendingIntent.getActivity(
                context,
                6100 + appWidgetId,
                launchIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            views.setOnClickPendingIntent(R.id.wisdom_widget_root, launchPending)

            val nextIntent = Intent(context, WisdomHomeWidgetProvider::class.java).apply {
                action = ACTION_NEXT_WISDOM_WIDGET
            }
            val nextPending = PendingIntent.getBroadcast(
                context,
                9700 + appWidgetId,
                nextIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            views.setOnClickPendingIntent(R.id.wisdom_widget_next_btn, nextPending)

            manager.updateAppWidget(appWidgetId, views)
        }
    }
}
