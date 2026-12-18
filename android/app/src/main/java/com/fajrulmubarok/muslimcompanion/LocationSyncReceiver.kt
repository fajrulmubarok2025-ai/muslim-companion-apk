package com.fajrulmubarok.muslimcompanion

import android.Manifest
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.location.Geocoder
import android.location.Location
import android.location.LocationManager
import android.os.Build
import androidx.core.content.ContextCompat
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.util.Locale

class LocationSyncReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (!PrayerStorage.isAutoGpsEnabled(context)) return

        val fine = ContextCompat.checkSelfPermission(
            context,
            Manifest.permission.ACCESS_FINE_LOCATION
        ) == PackageManager.PERMISSION_GRANTED
        val coarse = ContextCompat.checkSelfPermission(
            context,
            Manifest.permission.ACCESS_COARSE_LOCATION
        ) == PackageManager.PERMISSION_GRANTED
        if (!fine && !coarse) return

        val pendingResult = goAsync()
        Thread {
            try {
                val lm = context.getSystemService(Context.LOCATION_SERVICE) as? LocationManager
                    ?: return@Thread
                val providers = mutableListOf<String>()
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                    providers.add(LocationManager.FUSED_PROVIDER)
                }
                if (fine) providers.add(LocationManager.GPS_PROVIDER)
                providers.add(LocationManager.NETWORK_PROVIDER)
                providers.add(LocationManager.PASSIVE_PROVIDER)

                var best: Location? = null
                for (p in providers) {
                    try {
                        if (!lm.isProviderEnabled(p)) continue
                        @Suppress("MissingPermission")
                        val loc = lm.getLastKnownLocation(p) ?: continue
                        if (best == null || loc.time > best.time + 120_000L ||
                            (kotlin.math.abs(loc.time - best.time) <= 120_000L && loc.accuracy < best.accuracy)
                        ) {
                            best = loc
                        }
                    } catch (_: Exception) {
                        // ignore provider failure
                    }
                }
                if (best == null) return@Thread

                val stored = PrayerStorage.load(context)
                if (stored?.lat != null && stored.lon != null) {
                    val results = FloatArray(1)
                    Location.distanceBetween(
                        stored.lat,
                        stored.lon,
                        best.latitude,
                        best.longitude,
                        results
                    )
                    // Skip network fetch when device has moved less than 2.5 km
                    if (results[0] < 2500f) return@Thread
                }

                val placeName = resolvePlaceName(context, best.latitude, best.longitude)
                val timings = fetchAladhanTimings(best.latitude, best.longitude) ?: return@Thread

                if (PrayerStorage.updateSyncedLocationTimings(
                        context = context,
                        locationName = placeName,
                        lat = best.latitude,
                        lon = best.longitude,
                        timingsObj = timings
                    )
                ) {
                    NotificationHelper.scheduleAllPrayerAlarms(context)
                    PrayerHomeWidgetProvider.updateAllWidgets(context)
                    WisdomHomeWidgetProvider.updateAllWidgets(context)
                    LockscreenWallpaperHelper.syncIfEnabled(context)
                }
            } catch (_: Exception) {
                // ignore background sync failures cleanly
            } finally {
                pendingResult.finish()
            }
        }.start()
    }

    private fun resolvePlaceName(context: Context, lat: Double, lon: Double): String {
        return try {
            @Suppress("DEPRECATION")
            val list = Geocoder(context, Locale("id", "ID")).getFromLocation(lat, lon, 1)
            val addr = list?.firstOrNull()
            val parts = listOfNotNull(
                addr?.subLocality?.takeIf { it.isNotBlank() },
                addr?.locality?.takeIf { it.isNotBlank() },
                addr?.subAdminArea?.takeIf { it.isNotBlank() },
                addr?.adminArea?.takeIf { it.isNotBlank() }
            ).distinct()
            when {
                parts.isNotEmpty() -> parts.take(2).joinToString(", ")
                else -> "Lokasi GPS Terkini"
            }
        } catch (_: Exception) {
            "Lokasi GPS Terkini"
        }
    }

    private fun fetchAladhanTimings(lat: Double, lon: Double): JSONObject? {
        var conn: HttpURLConnection? = null
        return try {
            val url = URL("https://api.aladhan.com/v1/timings?latitude=$lat&longitude=$lon&method=20")
            conn = (url.openConnection() as HttpURLConnection).apply {
                connectTimeout = 7000
                readTimeout = 7000
                requestMethod = "GET"
            }
            if (conn.responseCode !in 200..299) return null
            val body = conn.inputStream.bufferedReader().use { it.readText() }
            val root = JSONObject(body)
            val rawTimings = root.optJSONObject("data")?.optJSONObject("timings") ?: return null
            val sunrise = cleanHHMM(rawTimings.optString("Sunrise", "--:--"))
            val dhuha = PrayerStorage.addMinutesToHHMM(sunrise, 23) ?: "--:--"
            JSONObject().apply {
                put("Imsak", cleanHHMM(rawTimings.optString("Imsak", "--:--")))
                put("Fajr", cleanHHMM(rawTimings.optString("Fajr", "--:--")))
                put("Sunrise", sunrise)
                put("Dhuha", dhuha)
                put("Dhuhr", cleanHHMM(rawTimings.optString("Dhuhr", "--:--")))
                put("Asr", cleanHHMM(rawTimings.optString("Asr", "--:--")))
                put("Maghrib", cleanHHMM(rawTimings.optString("Maghrib", "--:--")))
                put("Isha", cleanHHMM(rawTimings.optString("Isha", "--:--")))
            }
        } catch (_: Exception) {
            null
        } finally {
            conn?.disconnect()
        }
    }

    private fun cleanHHMM(raw: String): String {
        val m = Regex("(\\d{2}:\\d{2})").find(raw) ?: return "--:--"
        return m.groupValues[1]
    }
}
