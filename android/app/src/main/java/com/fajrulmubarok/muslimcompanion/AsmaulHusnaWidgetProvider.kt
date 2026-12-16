package com.fajrulmubarok.muslimcompanion

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.widget.RemoteViews

class AsmaulHusnaWidgetProvider : AppWidgetProvider() {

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
            ACTION_NEXT_ASMAUL -> {
                PrayerStorage.bumpAsmaulWidgetOffset(context)
                updateAllWidgets(context)
            }
            PrayerHomeWidgetProvider.ACTION_REFRESH_WIDGET -> {
                updateAllWidgets(context)
            }
        }
    }

    companion object {
        const val ACTION_NEXT_ASMAUL = "com.fajrulmubarok.muslimcompanion.ACTION_NEXT_ASMAUL"

        fun updateAllWidgets(context: Context) {
            val manager = AppWidgetManager.getInstance(context)
            val component = ComponentName(context, AsmaulHusnaWidgetProvider::class.java)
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
            val views = RemoteViews(context.packageName, R.layout.widget_asmaul_husna)
            val schedule = PrayerStorage.load(context)
            val theme = schedule?.widgetTheme ?: "emerald"
            val rootBg = when (theme) {
                "dark" -> R.drawable.widget_bg_dark
                "glass" -> R.drawable.widget_bg_glass
                else -> R.drawable.widget_bg
            }
            views.setInt(R.id.asmaul_widget_root, "setBackgroundResource", rootBg)

            val offset = PrayerStorage.getAsmaulWidgetOffset(context)
            val entry = AsmaulHusnaCatalog.selectCurrent(offset)
            views.setTextViewText(R.id.asmaul_widget_no, "Asmaul Husna #${entry.no}")
            views.setTextViewText(R.id.asmaul_widget_arabic, entry.arabic)
            views.setTextViewText(R.id.asmaul_widget_latin, entry.latin)
            views.setTextViewText(R.id.asmaul_widget_arti, entry.arti)

            val launchIntent = Intent(context, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
            }
            val launchPending = PendingIntent.getActivity(
                context,
                6400 + appWidgetId,
                launchIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            views.setOnClickPendingIntent(R.id.asmaul_widget_root, launchPending)

            val nextIntent = Intent(context, AsmaulHusnaWidgetProvider::class.java).apply {
                action = ACTION_NEXT_ASMAUL
            }
            val nextPending = PendingIntent.getBroadcast(
                context,
                9800 + appWidgetId,
                nextIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            views.setOnClickPendingIntent(R.id.asmaul_widget_next_btn, nextPending)

            manager.updateAppWidget(appWidgetId, views)
        }
    }
}
