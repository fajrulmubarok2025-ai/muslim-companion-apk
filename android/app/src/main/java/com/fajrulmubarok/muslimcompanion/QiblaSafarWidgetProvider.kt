package com.fajrulmubarok.muslimcompanion

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.util.TypedValue
import android.widget.RemoteViews
import java.text.NumberFormat
import java.util.Locale
import kotlin.math.roundToInt

class QiblaSafarWidgetProvider : AppWidgetProvider() {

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
        private fun cardinalLabel(bearingDeg: Double): String {
            val normalized = ((bearingDeg % 360.0) + 360.0) % 360.0
            return when {
                normalized >= 337.5 || normalized < 22.5 -> "Utara (N)"
                normalized < 67.5 -> "Timur Laut (NE)"
                normalized < 112.5 -> "Timur (E)"
                normalized < 157.5 -> "Tenggara (SE)"
                normalized < 202.5 -> "Selatan (S)"
                normalized < 247.5 -> "Barat Daya (SW)"
                normalized < 292.5 -> "Barat (W)"
                else -> "Barat Laut (NW)"
            }
        }

        fun updateAllWidgets(context: Context) {
            val manager = AppWidgetManager.getInstance(context)
            val component = ComponentName(context, QiblaSafarWidgetProvider::class.java)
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
            val views = RemoteViews(context.packageName, R.layout.widget_qibla_safar)
            val schedule = PrayerStorage.load(context)

            val theme = schedule?.widgetTheme ?: "dark"
            val highContrast = schedule?.widgetHighContrast ?: false
            val rootBg = when {
                highContrast -> PrayerStorage.widgetThemeDrawableRes(theme, R.drawable.widget_bg_qibla, true)
                theme == "emerald" || theme == "glass" || theme == "dynamic" ->
                    PrayerStorage.widgetThemeDrawableRes(theme, R.drawable.widget_bg_qibla, false)
                else -> R.drawable.widget_bg_qibla
            }
            val opacity = (schedule?.widgetOpacity ?: 1.0f).coerceIn(0.68f, 1.0f)
            val fontScale = PrayerStorage.widgetFontScaleMultiplier(schedule?.widgetFontScale ?: "normal")

            views.setInt(R.id.qibla_widget_root, "setBackgroundResource", rootBg)
            views.setFloat(R.id.qibla_widget_root, "setAlpha", opacity)

            val bearing = schedule?.qiblaBearing ?: 295.0
            val distKm = schedule?.qiblaDistanceKm ?: 0
            val isSafar = schedule?.isSafar ?: false
            val nf = NumberFormat.getIntegerInstance(Locale("id", "ID"))

            views.setTextViewText(R.id.qibla_widget_bearing, "${bearing.roundToInt()}°")
            views.setTextViewTextSize(R.id.qibla_widget_bearing, TypedValue.COMPLEX_UNIT_SP, 30f * fontScale)
            views.setTextViewText(R.id.qibla_widget_cardinal, cardinalLabel(bearing))
            views.setTextViewText(
                R.id.qibla_widget_safar_badge,
                if (isSafar) "Safar · Qashar/Jamak" else "Mukim"
            )
            views.setTextColor(
                R.id.qibla_widget_safar_badge,
                if (isSafar) 0xFFFDE68A.toInt() else 0xFFA7F3D0.toInt()
            )
            val distBase = if (distKm > 0) "${nf.format(distKm)} km ke Ka'bah" else "Ketuk untuk kalibrasi"
            val distText = if (isSafar) "Qashar 2 rakaat · $distBase" else distBase
            views.setTextViewText(R.id.qibla_widget_distance, distText)

            val launchIntent = Intent(context, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP
                putExtra("openTab", "kiblat")
            }
            val launchPending = PendingIntent.getActivity(
                context,
                6700 + appWidgetId,
                launchIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            views.setOnClickPendingIntent(R.id.qibla_widget_root, launchPending)

            manager.updateAppWidget(appWidgetId, views)
        }
    }
}
