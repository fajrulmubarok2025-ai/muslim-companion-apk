package com.fajrulmubarok.muslimcompanion

import android.Manifest
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.location.Geocoder
import android.location.Location
import android.location.LocationListener
import android.location.LocationManager
import android.os.Build
import android.os.Bundle
import android.os.CancellationSignal
import android.os.Looper
import androidx.core.content.ContextCompat
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder
import java.util.Locale
import java.util.concurrent.CountDownLatch
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicBoolean
import java.util.concurrent.atomic.AtomicReference
import kotlin.math.roundToInt

class LocationSyncReceiver : BroadcastReceiver() {

    companion object {
        const val ACTION_PERIODIC_LOCATION_SYNC =
            "com.fajrulmubarok.muslimcompanion.ACTION_PERIODIC_LOCATION_SYNC"
        const val ACTION_PASSIVE_LOCATION_CHANGED =
            "com.fajrulmubarok.muslimcompanion.ACTION_PASSIVE_LOCATION_CHANGED"
        const val ACTION_WIDGET_FORCE_LOCATION_SYNC =
            "com.fajrulmubarok.muslimcompanion.ACTION_WIDGET_FORCE_LOCATION_SYNC"

        private const val REQ_PASSIVE_LOC = 134
        private const val REQ_NETWORK_LOC = 135
        private const val MIN_DISTANCE_METERS = 250f
        private const val MAX_CACHE_AGE_MS = 3 * 60_000L
        private const val WEATHER_REFRESH_INTERVAL_MS = 20 * 60_000L

        private val syncExecutor = Executors.newSingleThreadExecutor()
        private val callbackExecutor = Executors.newSingleThreadExecutor()
        private val running = AtomicBoolean(false)

        fun hasForegroundLocationPermission(context: Context): Boolean {
            val fine = ContextCompat.checkSelfPermission(
                context,
                Manifest.permission.ACCESS_FINE_LOCATION
            ) == PackageManager.PERMISSION_GRANTED
            val coarse = ContextCompat.checkSelfPermission(
                context,
                Manifest.permission.ACCESS_COARSE_LOCATION
            ) == PackageManager.PERMISSION_GRANTED
            return fine || coarse
        }

        fun hasBackgroundLocationPermission(context: Context): Boolean {
            if (!hasForegroundLocationPermission(context)) return false
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) return true
            return ContextCompat.checkSelfPermission(
                context,
                Manifest.permission.ACCESS_BACKGROUND_LOCATION
            ) == PackageManager.PERMISSION_GRANTED
        }

        fun isDeviceLocationEnabled(context: Context): Boolean {
            val lm = context.getSystemService(Context.LOCATION_SERVICE) as? LocationManager
                ?: return false
            return try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                    lm.isLocationEnabled
                } else {
                    lm.isProviderEnabled(LocationManager.GPS_PROVIDER) ||
                        lm.isProviderEnabled(LocationManager.NETWORK_PROVIDER)
                }
            } catch (_: Throwable) {
                false
            }
        }

        private fun buildLocationPendingIntent(context: Context, requestCode: Int): PendingIntent {
            val intent = Intent(context, LocationSyncReceiver::class.java).apply {
                action = ACTION_PASSIVE_LOCATION_CHANGED
            }
            val mutabilityFlag = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                PendingIntent.FLAG_MUTABLE
            } else {
                0
            }
            return PendingIntent.getBroadcast(
                context,
                requestCode,
                intent,
                PendingIntent.FLAG_UPDATE_CURRENT or mutabilityFlag
            )
        }

        fun registerBackgroundLocationUpdates(context: Context) {
            val appCtx = context.applicationContext
            if (!PrayerStorage.isAutoGpsEnabled(appCtx) || !hasForegroundLocationPermission(appCtx)) {
                unregisterBackgroundLocationUpdates(appCtx)
                return
            }
            val lm = appCtx.getSystemService(Context.LOCATION_SERVICE) as? LocationManager ?: return

            // 1. PASSIVE_PROVIDER: zero extra battery — fires whenever ANY app gets a location fix
            try {
                if (lm.isProviderEnabled(LocationManager.PASSIVE_PROVIDER)) {
                    val passivePi = buildLocationPendingIntent(appCtx, REQ_PASSIVE_LOC)
                    lm.removeUpdates(passivePi)
                    @Suppress("MissingPermission")
                    lm.requestLocationUpdates(
                        LocationManager.PASSIVE_PROVIDER,
                        2 * 60_000L,
                        MIN_DISTANCE_METERS,
                        passivePi
                    )
                }
            } catch (_: Throwable) {
                // ignore OEM restrictions
            }

            // 2. NETWORK_PROVIDER (low-power cell/Wi-Fi): active background movement detection when granted
            if (hasBackgroundLocationPermission(appCtx)) {
                try {
                    if (lm.isProviderEnabled(LocationManager.NETWORK_PROVIDER)) {
                        val netPi = buildLocationPendingIntent(appCtx, REQ_NETWORK_LOC)
                        lm.removeUpdates(netPi)
                        @Suppress("MissingPermission")
                        lm.requestLocationUpdates(
                            LocationManager.NETWORK_PROVIDER,
                            10 * 60_000L,
                            MIN_DISTANCE_METERS,
                            netPi
                        )
                    }
                } catch (_: Throwable) {
                    // ignore OEM restrictions
                }
            }
        }

        fun unregisterBackgroundLocationUpdates(context: Context) {
            val appCtx = context.applicationContext
            val lm = appCtx.getSystemService(Context.LOCATION_SERVICE) as? LocationManager ?: return
            for (req in intArrayOf(REQ_PASSIVE_LOC, REQ_NETWORK_LOC)) {
                try {
                    val pi = buildLocationPendingIntent(appCtx, req)
                    lm.removeUpdates(pi)
                } catch (_: Throwable) {
                    // ignore
                }
            }
        }

        fun checkNowInBackground(
            context: Context,
            forceFreshFix: Boolean = false,
            source: String = "bg"
        ) {
            val appCtx = context.applicationContext
            if (!PrayerStorage.isAutoGpsEnabled(appCtx)) return
            if (!hasForegroundLocationPermission(appCtx)) {
                PrayerStorage.recordBgLocationStatus(
                    appCtx,
                    status = "no_fg_perm",
                    detail = "Izin lokasi belum diberikan",
                    source = source
                )
                return
            }
            // Prefer JobScheduler so Android gives a full execution window and doesn't kill the sync
            val scheduled = LocationSyncJobService.enqueueImmediate(
                context = appCtx,
                forceFreshFix = forceFreshFix,
                source = source
            )
            if (!scheduled) {
                if (!running.compareAndSet(false, true)) return
                syncExecutor.execute {
                    try {
                        runSyncInternal(
                            appCtx,
                            deliveredLocation = null,
                            forceFreshFix = forceFreshFix,
                            source = source,
                            forceIgnoreDistance = false
                        )
                    } catch (_: Throwable) {
                        // ignore
                    } finally {
                        running.set(false)
                    }
                }
            }
        }

        fun runSyncBlocking(
            context: Context,
            deliveredLocation: Location?,
            forceFreshFix: Boolean,
            source: String,
            forceIgnoreDistance: Boolean = false
        ) {
            val appCtx = context.applicationContext
            if (!running.compareAndSet(false, true)) return
            try {
                runSyncInternal(
                    appCtx,
                    deliveredLocation = deliveredLocation,
                    forceFreshFix = forceFreshFix,
                    source = source,
                    forceIgnoreDistance = forceIgnoreDistance
                )
            } catch (t: Throwable) {
                PrayerStorage.recordBgLocationStatus(
                    appCtx,
                    status = "error",
                    detail = t.message?.take(80) ?: "Gagal memperbarui lokasi latar",
                    source = source
                )
            } finally {
                running.set(false)
            }
        }

        private fun extractDeliveredLocation(intent: Intent?): Location? {
            if (intent == null) return null
            return try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                    intent.getParcelableExtra(LocationManager.KEY_LOCATION_CHANGED, Location::class.java)
                } else {
                    @Suppress("DEPRECATION")
                    intent.getParcelableExtra(LocationManager.KEY_LOCATION_CHANGED) as? Location
                }
            } catch (_: Throwable) {
                null
            }
        }

        private fun fetchSingleProviderLocation(
            lm: LocationManager,
            provider: String,
            timeoutMs: Long
        ): Location? {
            val enabled = try {
                lm.isProviderEnabled(provider)
            } catch (_: Throwable) {
                false
            }
            if (!enabled) return null

            val ref = AtomicReference<Location?>(null)
            val latch = CountDownLatch(1)

            return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                val signal = CancellationSignal()
                try {
                    @Suppress("MissingPermission")
                    lm.getCurrentLocation(provider, signal, callbackExecutor) { loc ->
                        ref.set(loc)
                        latch.countDown()
                    }
                    latch.await(timeoutMs, TimeUnit.MILLISECONDS)
                } catch (_: Throwable) {
                    // ignore provider failure
                } finally {
                    try {
                        signal.cancel()
                    } catch (_: Throwable) {
                        // ignore
                    }
                }
                ref.get()
            } else {
                var listenerRef: LocationListener? = null
                try {
                    val listener = object : LocationListener {
                        override fun onLocationChanged(location: Location) {
                            ref.set(location)
                            latch.countDown()
                        }

                        @Deprecated("Deprecated in Java")
                        override fun onStatusChanged(provider: String?, status: Int, extras: Bundle?) {}
                        override fun onProviderEnabled(provider: String) {}
                        override fun onProviderDisabled(provider: String) {}
                    }
                    listenerRef = listener
                    @Suppress("DEPRECATION", "MissingPermission")
                    lm.requestSingleUpdate(provider, listener, Looper.getMainLooper())
                    latch.await(timeoutMs, TimeUnit.MILLISECONDS)
                } catch (_: Throwable) {
                    // ignore provider failure
                } finally {
                    val toRemove = listenerRef
                    if (toRemove != null) {
                        try {
                            lm.removeUpdates(toRemove)
                        } catch (_: Throwable) {
                            // ignore
                        }
                    }
                }
                ref.get()
            }
        }

        private fun fetchFreshLocationOnce(lm: LocationManager, fine: Boolean): Location? {
            val candidates = mutableListOf<Pair<String, Long>>()
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                candidates.add(Pair(LocationManager.FUSED_PROVIDER, 4000L))
            }
            candidates.add(Pair(LocationManager.NETWORK_PROVIDER, 4500L))
            if (fine) {
                candidates.add(Pair(LocationManager.GPS_PROVIDER, 5500L))
            }

            // Try each enabled provider sequentially instead of stopping if FUSED_PROVIDER returns null
            for ((provider, timeoutMs) in candidates) {
                val loc = fetchSingleProviderLocation(lm, provider, timeoutMs)
                if (loc != null) return loc
            }
            return null
        }

        private fun resolveBestLocation(
            context: Context,
            lm: LocationManager,
            fine: Boolean,
            deliveredLocation: Location?,
            forceFreshFix: Boolean
        ): Location? {
            if (deliveredLocation != null) return deliveredLocation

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
                    val prev = best
                    if (prev == null || loc.time > prev.time + 120_000L ||
                        (kotlin.math.abs(loc.time - prev.time) <= 120_000L && loc.accuracy < prev.accuracy)
                    ) {
                        best = loc
                    }
                } catch (_: Throwable) {
                    // ignore provider failure
                }
            }

            val cached = best
            val nowMs = System.currentTimeMillis()
            val cacheIsStale = cached == null || (nowMs - cached.time) > MAX_CACHE_AGE_MS
            val canRequestActive = hasBackgroundLocationPermission(context) || forceFreshFix

            if ((forceFreshFix || cacheIsStale) && canRequestActive) {
                val fresh = fetchFreshLocationOnce(lm, fine)
                if (fresh != null) return fresh
            }
            return cached
        }

        private fun resolveIndonesianTimezoneLabel(lat: Double, lon: Double): String? {
            val inIndonesia = lat in -11.5..6.5 && lon in 94.5..141.5
            if (!inIndonesia) return null
            return when {
                lon >= 125.6 -> "WIT"
                lon >= 114.45 -> "WITA"
                else -> "WIB"
            }
        }

        private fun runSyncInternal(
            context: Context,
            deliveredLocation: Location?,
            forceFreshFix: Boolean,
            source: String,
            forceIgnoreDistance: Boolean
        ) {
            if (!PrayerStorage.isAutoGpsEnabled(context) && !forceIgnoreDistance) return
            val fine = ContextCompat.checkSelfPermission(
                context,
                Manifest.permission.ACCESS_FINE_LOCATION
            ) == PackageManager.PERMISSION_GRANTED
            val coarse = ContextCompat.checkSelfPermission(
                context,
                Manifest.permission.ACCESS_COARSE_LOCATION
            ) == PackageManager.PERMISSION_GRANTED
            if (!fine && !coarse) {
                PrayerStorage.recordBgLocationStatus(
                    context,
                    status = "no_fg_perm",
                    detail = "Izin lokasi belum diberikan",
                    source = source
                )
                return
            }

            if (!isDeviceLocationEnabled(context)) {
                PrayerStorage.recordBgLocationStatus(
                    context,
                    status = "gps_off",
                    detail = "GPS/Lokasi sistem HP sedang mati",
                    source = source
                )
                return
            }

            val lm = context.getSystemService(Context.LOCATION_SERVICE) as? LocationManager ?: return
            val bestLoc = resolveBestLocation(context, lm, fine, deliveredLocation, forceFreshFix)
            if (bestLoc == null) {
                val hasBg = hasBackgroundLocationPermission(context)
                PrayerStorage.recordBgLocationStatus(
                    context,
                    status = if (!hasBg) "no_bg_perm" else "no_fix",
                    detail = if (!hasBg) {
                        "Izin lokasi latar belum \"Sepanjang waktu\""
                    } else {
                        "Belum mendapat sinyal lokasi di latar belakang"
                    },
                    source = source
                )
                return
            }

            val stored = PrayerStorage.load(context)
            val weatherAgeMs = System.currentTimeMillis() - PrayerStorage.getLastBgLocationSyncAt(context)
            val weatherStale = weatherAgeMs > WEATHER_REFRESH_INTERVAL_MS || stored?.weatherText.isNullOrBlank()
            val isCoarseStored = stored?.locationName?.let {
                val lower = it.lowercase(Locale.US)
                val hasVillage = lower.contains("desa ") || lower.contains("kel.") || lower.contains("kelurahan ")
                val hasKec = lower.contains("kec.")
                !hasVillage && (!hasKec || weatherStale)
            } ?: true
            var movedMeters = -1f
            val storedLat = stored?.lat
            val storedLon = stored?.lon
            if (!forceIgnoreDistance && !isCoarseStored && storedLat != null && storedLon != null) {
                val results = FloatArray(1)
                Location.distanceBetween(
                    storedLat,
                    storedLon,
                    bestLoc.latitude,
                    bestLoc.longitude,
                    results
                )
                movedMeters = results[0]
                if (movedMeters < MIN_DISTANCE_METERS) {
                    if (weatherStale) {
                        val refreshedWeather = fetchOpenMeteoWeatherText(bestLoc.latitude, bestLoc.longitude)
                        if (!refreshedWeather.isNullOrBlank()) {
                            PrayerStorage.updateWeatherOverride(context, refreshedWeather)
                            PrayerStorage.setLastBgLocationSyncAt(context, System.currentTimeMillis())
                            PrayerHomeWidgetProvider.updateAllWidgets(context)
                            PrayerCompactWidgetProvider.updateAllWidgets(context)
                            LockscreenWallpaperHelper.syncNowBlockingIfEnabled(context, force = true)
                            PrayerStorage.recordBgLocationStatus(
                                context,
                                status = "weather_refreshed",
                                detail = "Cuaca diperbarui (${movedMeters.roundToInt()} m dari titik tersimpan)",
                                source = source,
                                updateSyncTimestamp = true
                            )
                            return
                        }
                    }
                    PrayerStorage.recordBgLocationStatus(
                        context,
                        status = "unchanged",
                        detail = "Lokasi tetap (${movedMeters.roundToInt()} m dari titik tersimpan)",
                        source = source
                    )
                    return
                }
            }

            val placeName = resolvePlaceNameFast(context, bestLoc.latitude, bestLoc.longitude)
            val onlineTimings = fetchAladhanTimings(bestLoc.latitude, bestLoc.longitude)
            val timings = onlineTimings ?: PrayerStorage.calculateOfflineKemenagTimings(
                bestLoc.latitude,
                bestLoc.longitude
            )
            val freshWeatherText = fetchOpenMeteoWeatherText(bestLoc.latitude, bestLoc.longitude)
            val tzLabel = resolveIndonesianTimezoneLabel(bestLoc.latitude, bestLoc.longitude)
            val usedOffline = onlineTimings == null

            if (PrayerStorage.updateSyncedLocationTimings(
                    context = context,
                    locationName = placeName,
                    lat = bestLoc.latitude,
                    lon = bestLoc.longitude,
                    timingsObj = timings,
                    timezoneLabel = tzLabel,
                    weatherText = freshWeatherText
                )
            ) {
                val modeNote = if (usedOffline) " (offline Kemenag)" else ""
                val distNote = if (movedMeters >= 0f) {
                    " · pindah ${String.format(Locale.US, "%.1f", movedMeters / 1000f)} km"
                } else {
                    ""
                }
                PrayerStorage.recordBgLocationStatus(
                    context,
                    status = "synced",
                    detail = "$placeName$distNote$modeNote",
                    source = source,
                    updateSyncTimestamp = true
                )
                NotificationHelper.scheduleAllPrayerAlarms(context)
                PrayerHomeWidgetProvider.updateAllWidgets(context)
                PrayerCompactWidgetProvider.updateAllWidgets(context)
                PrayerTimelineWidgetProvider.updateAllWidgets(context)
                PrayerHorizonWidgetProvider.updateAllWidgets(context)
                WisdomHomeWidgetProvider.updateAllWidgets(context)
                QiblaSafarWidgetProvider.updateAllWidgets(context)
                QuickActionsWidgetProvider.updateAllWidgets(context)
                LockscreenWallpaperHelper.syncNowBlockingIfEnabled(context, force = true)
            }
        }

        private fun fetchOpenMeteoWeatherText(lat: Double, lon: Double): String? {
            var conn: HttpURLConnection? = null
            return try {
                val url = URL("https://api.open-meteo.com/v1/forecast?latitude=$lat&longitude=$lon&current=temperature_2m,relative_humidity_2m,weather_code&timezone=auto")
                val httpConn = (url.openConnection() as HttpURLConnection).apply {
                    connectTimeout = 3500
                    readTimeout = 3500
                    requestMethod = "GET"
                }
                conn = httpConn
                if (httpConn.responseCode !in 200..299) return null
                val body = httpConn.inputStream.bufferedReader().use { it.readText() }
                val cur = JSONObject(body).optJSONObject("current") ?: return null
                val temp = cur.optDouble("temperature_2m", Double.NaN)
                if (temp.isNaN()) return null
                val hum = cur.optInt("relative_humidity_2m", -1)
                val code = cur.optInt("weather_code", -1)
                val desc = when (code) {
                    0 -> "Cerah"
                    1 -> "Cerah berawan"
                    2 -> "Berawan sebagian"
                    3 -> "Mendung"
                    45, 48 -> "Berkabut"
                    51, 53, 55 -> "Gerimis"
                    61, 63, 65 -> "Hujan"
                    66, 67 -> "Hujan dingin"
                    80, 81, 82 -> "Hujan lokal"
                    95, 96, 99 -> "Badai petir"
                    else -> "Berawan"
                }
                val base = "Cuaca: ${temp.roundToInt()}°C $desc"
                if (hum in 0..100) "$base · Lembap $hum%" else base
            } catch (_: Throwable) {
                null
            } finally {
                conn?.disconnect()
            }
        }

        private fun resolvePlaceNameFast(context: Context, lat: Double, lon: Double): String {
            // 1. Fast single-call Nominatim (3s timeout) for clean Indonesian Kecamatan/Kab/Kota naming
            val nomResult = resolvePlaceViaNominatim(lat, lon)
            if (!nomResult.isNullOrBlank()) return nomResult

            // 2. Built-in Android Geocoder fallback (often works even from cache)
            val geoResult = try {
                @Suppress("DEPRECATION")
                val list = Geocoder(context, Locale("id", "ID")).getFromLocation(lat, lon, 1)
                val addr = list?.firstOrNull()
                val subLoc = addr?.subLocality?.takeIf { it.isNotBlank() }?.let { cleanDistrict(it) }
                val locality = addr?.locality?.takeIf { it.isNotBlank() }?.let { cleanDistrict(it) }
                val regency = addr?.subAdminArea?.takeIf { it.isNotBlank() }?.let { formatRegency(it) }
                val state = addr?.adminArea?.takeIf { it.isNotBlank() }
                val local = subLoc ?: locality
                when {
                    !local.isNullOrBlank() && !regency.isNullOrBlank() &&
                        !regency.contains(local, ignoreCase = true) -> "$local, $regency (GPS)"
                    !regency.isNullOrBlank() -> "$regency (GPS)"
                    !state.isNullOrBlank() -> "$state (GPS)"
                    else -> null
                }
            } catch (_: Throwable) {
                null
            }
            if (!geoResult.isNullOrBlank()) return geoResult

            // 3. Offline coordinate fallback so widget visibly reflects the moved location immediately
            return String.format(Locale.US, "%.2f, %.2f (GPS)", lat, lon)
        }

        private fun resolvePlaceViaNominatim(lat: Double, lon: Double): String? {
            var conn: HttpURLConnection? = null
            return try {
                val url = URL("https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=$lat&lon=$lon&accept-language=id&zoom=16")
                val httpConn = (url.openConnection() as HttpURLConnection).apply {
                    connectTimeout = 3200
                    readTimeout = 3200
                    requestMethod = "GET"
                    setRequestProperty("User-Agent", "MuslimCompanionAndroid/1.0")
                }
                conn = httpConn
                if (httpConn.responseCode !in 200..299) return null
                val body = httpConn.inputStream.bufferedReader().use { it.readText() }
                val addr = JSONObject(body).optJSONObject("address") ?: return null
                val regencyRaw = addr.optString("county", "")
                    .ifBlank { addr.optString("city", "") }
                    .ifBlank { addr.optString("state_district", "") }
                val regency = if (regencyRaw.isNotBlank()) formatRegency(regencyRaw) else ""
                val explicitKec = cleanDistrict(
                    addr.optString("city_district", "")
                        .ifBlank { addr.optString("district", "") }
                        .ifBlank { addr.optString("municipality", "") }
                )
                val village = cleanDistrict(
                    addr.optString("village", "")
                        .ifBlank { addr.optString("hamlet", "") }
                        .ifBlank { addr.optString("suburb", "") }
                        .ifBlank { addr.optString("neighbourhood", "") }
                        .ifBlank { addr.optString("town", "") }
                )
                val hasDistinctVillage = village.isNotBlank() &&
                    !village.equals(explicitKec, ignoreCase = true) &&
                    !regency.contains(village, ignoreCase = true)
                when {
                    hasDistinctVillage && explicitKec.isNotBlank() && regency.isNotBlank() ->
                        "Desa ${toTitleCase(village)}, Kec. ${toTitleCase(explicitKec)}, $regency (GPS)"
                    hasDistinctVillage && regency.isNotBlank() ->
                        "Desa ${toTitleCase(village)}, $regency (GPS)"
                    explicitKec.isNotBlank() && regency.isNotBlank() &&
                        !regency.contains(explicitKec, ignoreCase = true) ->
                        "Kec. ${toTitleCase(explicitKec)}, $regency (GPS)"
                    regency.isNotBlank() -> "$regency (GPS)"
                    else -> null
                }
            } catch (_: Throwable) {
                null
            } finally {
                conn?.disconnect()
            }
        }

        private fun cleanDistrict(raw: String): String {
            return raw.replace(
                Regex("^(Kecamatan|Kec\\.?|Distrik|Persiapan|Desa|Kelurahan|Kel\\.?)\\s+", RegexOption.IGNORE_CASE),
                ""
            ).trim()
        }

        private fun formatRegency(raw: String): String {
            val isKota = Regex("^KOTA\\b", RegexOption.IGNORE_CASE).containsMatchIn(raw.trim())
            val core = raw.replace(
                Regex("^(KABUPATEN|KAB\\.?|KOTA ADMINISTRASI|KOTA ADM\\.?|KOTA)\\s+", RegexOption.IGNORE_CASE),
                ""
            ).trim()
            if (core.isBlank()) return toTitleCase(raw)
            return "${if (isKota) "Kota" else "Kab."} ${toTitleCase(core)}"
        }

        private fun toTitleCase(raw: String): String {
            return raw.lowercase(Locale.US).split(" ").filter { it.isNotBlank() }
                .joinToString(" ") { w ->
                    w.replaceFirstChar { if (it.isLowerCase()) it.titlecase(Locale.US) else it.toString() }
                }
        }

        private fun fetchAladhanTimings(lat: Double, lon: Double): JSONObject? {
            var conn: HttpURLConnection? = null
            val inIndonesia = lat in -11.5..6.5 && lon in 94.5..141.5
            val tzParam = if (inIndonesia) {
                val tz = when {
                    lon >= 125.6 -> "Asia/Jayapura"
                    lon >= 114.45 -> "Asia/Makassar"
                    else -> "Asia/Jakarta"
                }
                "&timezonestring=${URLEncoder.encode(tz, "UTF-8")}"
            } else {
                ""
            }
            return try {
                val url = URL("https://api.aladhan.com/v1/timings?latitude=$lat&longitude=$lon&method=20$tzParam")
                val httpConn = (url.openConnection() as HttpURLConnection).apply {
                    connectTimeout = 4000
                    readTimeout = 4000
                    requestMethod = "GET"
                }
                conn = httpConn
                if (httpConn.responseCode !in 200..299) return null
                val body = httpConn.inputStream.bufferedReader().use { it.readText() }
                val root = JSONObject(body)
                val rawTimings = root.optJSONObject("data")?.optJSONObject("timings") ?: return null
                val rawSunrise = cleanHHMM(rawTimings.optString("Sunrise", "--:--"))
                val sunrise = if (inIndonesia) PrayerStorage.addMinutesToHHMM(rawSunrise, -2) ?: rawSunrise else rawSunrise
                val dhuha = PrayerStorage.addMinutesToHHMM(sunrise, 23) ?: "--:--"
                val adj: (String) -> String = { key ->
                    val base = cleanHHMM(rawTimings.optString(key, "--:--"))
                    if (inIndonesia) PrayerStorage.addMinutesToHHMM(base, 2) ?: base else base
                }
                JSONObject().apply {
                    put("Imsak", adj("Imsak"))
                    put("Fajr", adj("Fajr"))
                    put("Sunrise", sunrise)
                    put("Dhuha", dhuha)
                    put("Dhuhr", adj("Dhuhr"))
                    put("Asr", adj("Asr"))
                    put("Maghrib", adj("Maghrib"))
                    put("Isha", adj("Isha"))
                }
            } catch (_: Throwable) {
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

    override fun onReceive(context: Context, intent: Intent) {
        if (!PrayerStorage.isAutoGpsEnabled(context)) {
            unregisterBackgroundLocationUpdates(context)
            LocationSyncJobService.cancelAll(context)
            return
        }

        val action = intent.action ?: ""
        // Keep periodic JobScheduler & AlarmManager alive without churning passive listeners
        NotificationHelper.schedulePeriodicLocationSync(
            context,
            registerListeners = action != ACTION_PASSIVE_LOCATION_CHANGED
        )

        if (!hasForegroundLocationPermission(context)) {
            PrayerStorage.recordBgLocationStatus(
                context,
                status = "no_fg_perm",
                detail = "Izin lokasi belum diberikan",
                source = action.substringAfterLast('.')
            )
            return
        }

        val delivered = extractDeliveredLocation(intent)
        val forceFresh = action == ACTION_WIDGET_FORCE_LOCATION_SYNC || action == ACTION_PERIODIC_LOCATION_SYNC
        val source = when (action) {
            ACTION_PASSIVE_LOCATION_CHANGED -> "passive_net"
            ACTION_PERIODIC_LOCATION_SYNC -> "alarm"
            ACTION_WIDGET_FORCE_LOCATION_SYNC -> "widget_force"
            else -> "receiver"
        }

        // Always prefer JobScheduler when possible so multi-step network + wallpaper rendering
        // cannot be killed by the 10s BroadcastReceiver limit.
        if (delivered != null) {
            val enqueued = LocationSyncJobService.enqueueImmediate(
                context = context,
                forceFreshFix = false,
                source = source,
                deliveredLocation = delivered
            )
            if (enqueued) return
            if (!running.compareAndSet(false, true)) return
            val appCtx = context.applicationContext
            val pendingResult = goAsync()
            syncExecutor.execute {
                try {
                    runSyncInternal(
                        appCtx,
                        deliveredLocation = delivered,
                        forceFreshFix = false,
                        source = source,
                        forceIgnoreDistance = false
                    )
                    appCtx.sendBroadcast(
                        Intent(LocationSyncJobService.ACTION_BG_LOCATION_DIAGNOSTICS).apply {
                            setPackage(appCtx.packageName)
                        }
                    )
                } catch (_: Throwable) {
                    // ignore
                } finally {
                    running.set(false)
                    pendingResult.finish()
                }
            }
        } else {
            checkNowInBackground(context, forceFreshFix = forceFresh, source = source)
        }
    }
}
