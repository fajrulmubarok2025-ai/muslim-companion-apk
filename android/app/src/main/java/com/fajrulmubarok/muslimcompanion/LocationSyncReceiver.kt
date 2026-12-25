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
import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.util.Locale
import java.util.concurrent.CountDownLatch
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicBoolean
import java.util.concurrent.atomic.AtomicReference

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
        private const val MIN_DISTANCE_METERS = 1500f
        private const val MAX_CACHE_AGE_MS = 12 * 60_000L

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

            // 1. PASSIVE_PROVIDER: zero extra battery — fires when ANY app updates location (>= 1.5 km)
            try {
                if (lm.isProviderEnabled(LocationManager.PASSIVE_PROVIDER)) {
                    val passivePi = buildLocationPendingIntent(appCtx, REQ_PASSIVE_LOC)
                    lm.removeUpdates(passivePi)
                    @Suppress("MissingPermission")
                    lm.requestLocationUpdates(
                        LocationManager.PASSIVE_PROVIDER,
                        10 * 60_000L,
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
                            20 * 60_000L,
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

        fun checkNowInBackground(context: Context, forceFreshFix: Boolean = false) {
            val appCtx = context.applicationContext
            if (!PrayerStorage.isAutoGpsEnabled(appCtx) || !hasForegroundLocationPermission(appCtx)) return
            if (!running.compareAndSet(false, true)) return
            syncExecutor.execute {
                try {
                    runSyncInternal(appCtx, deliveredLocation = null, forceFreshFix = forceFreshFix)
                } catch (_: Throwable) {
                    // ignore background sync failures cleanly
                } finally {
                    running.set(false)
                }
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

        private fun fetchFreshLocationOnce(context: Context, lm: LocationManager, fine: Boolean): Location? {
            val candidates = mutableListOf<String>()
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                candidates.add(LocationManager.FUSED_PROVIDER)
            }
            candidates.add(LocationManager.NETWORK_PROVIDER)
            if (fine) candidates.add(LocationManager.GPS_PROVIDER)

            val enabledProvider = candidates.firstOrNull { p ->
                try {
                    lm.isProviderEnabled(p)
                } catch (_: Throwable) {
                    false
                }
            } ?: return null

            val ref = AtomicReference<Location?>(null)
            val latch = CountDownLatch(1)

            return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                val signal = CancellationSignal()
                try {
                    @Suppress("MissingPermission")
                    lm.getCurrentLocation(enabledProvider, signal, callbackExecutor) { loc ->
                        ref.set(loc)
                        latch.countDown()
                    }
                    latch.await(4500L, TimeUnit.MILLISECONDS)
                } catch (_: Throwable) {
                    // ignore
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
                    lm.requestSingleUpdate(enabledProvider, listener, Looper.getMainLooper())
                    latch.await(4500L, TimeUnit.MILLISECONDS)
                } catch (_: Throwable) {
                    // ignore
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

            if (cacheIsStale && canRequestActive) {
                val fresh = fetchFreshLocationOnce(context, lm, fine)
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
            forceFreshFix: Boolean
        ) {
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

            val lm = context.getSystemService(Context.LOCATION_SERVICE) as? LocationManager ?: return
            val bestLoc = resolveBestLocation(context, lm, fine, deliveredLocation, forceFreshFix)
                ?: return

            val stored = PrayerStorage.load(context)
            val isCoarseStored = stored?.locationName?.let {
                it.contains("(GPS)") && !it.contains("Kec.", ignoreCase = true)
            } ?: false
            if (!isCoarseStored && stored?.lat != null && stored.lon != null) {
                val results = FloatArray(1)
                Location.distanceBetween(
                    stored.lat,
                    stored.lon,
                    bestLoc.latitude,
                    bestLoc.longitude,
                    results
                )
                // Trigger sync when device moves >= 1.5 km (adjacent kecamatan)
                if (results[0] < MIN_DISTANCE_METERS) return
            }

            val placeName = resolvePlaceName(context, bestLoc.latitude, bestLoc.longitude)
            val timings = fetchAladhanTimings(bestLoc.latitude, bestLoc.longitude) ?: return
            val tzLabel = resolveIndonesianTimezoneLabel(bestLoc.latitude, bestLoc.longitude)

            if (PrayerStorage.updateSyncedLocationTimings(
                    context = context,
                    locationName = placeName,
                    lat = bestLoc.latitude,
                    lon = bestLoc.longitude,
                    timingsObj = timings,
                    timezoneLabel = tzLabel
                )
            ) {
                NotificationHelper.scheduleAllPrayerAlarms(context)
                PrayerHomeWidgetProvider.updateAllWidgets(context)
                WisdomHomeWidgetProvider.updateAllWidgets(context)
                LockscreenWallpaperHelper.syncIfEnabled(context)
                // Also pull fresh weather for the newly entered city without re-triggering location sync
                context.sendBroadcast(
                    Intent(context, PrayerHomeWidgetProvider::class.java).apply {
                        action = PrayerHomeWidgetProvider.ACTION_REFRESH_WIDGET
                        putExtra("skipLocationCheck", true)
                    }
                )
            }
        }

        private fun resolvePlaceName(context: Context, lat: Double, lon: Double): String {
            val nomResult = resolvePlaceViaNominatim(lat, lon)
            if (!nomResult.isNullOrBlank()) return nomResult

            return try {
                @Suppress("DEPRECATION")
                val list = Geocoder(context, Locale("id", "ID")).getFromLocation(lat, lon, 1)
                val addr = list?.firstOrNull()
                val subLoc = addr?.subLocality?.takeIf { it.isNotBlank() }?.let { cleanDistrict(it) }
                val locality = addr?.locality?.takeIf { it.isNotBlank() }?.let { cleanDistrict(it) }
                val regency = addr?.subAdminArea?.takeIf { it.isNotBlank() }?.let { formatRegency(it) }
                val state = addr?.adminArea?.takeIf { it.isNotBlank() }
                if (!subLoc.isNullOrBlank() && !regency.isNullOrBlank() && !state.isNullOrBlank()) {
                    val kec = resolveKecamatanFromEmsifa(state, regency, listOfNotNull(subLoc, locality))
                    if (!kec.isNullOrBlank()) return "Kec. $kec, $regency (GPS)"
                }
                val local = subLoc ?: locality
                when {
                    !local.isNullOrBlank() && !regency.isNullOrBlank() &&
                        !regency.contains(local, ignoreCase = true) -> "$local, $regency (GPS)"
                    !regency.isNullOrBlank() -> "$regency (GPS)"
                    !state.isNullOrBlank() -> "$state (GPS)"
                    else -> "Lokasi GPS Terkini"
                }
            } catch (_: Exception) {
                "Lokasi GPS Terkini"
            }
        }

        private fun resolvePlaceViaNominatim(lat: Double, lon: Double): String? {
            var conn: HttpURLConnection? = null
            return try {
                val url = URL("https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=$lat&lon=$lon&accept-language=id&zoom=14")
                conn = (url.openConnection() as HttpURLConnection).apply {
                    connectTimeout = 4000
                    readTimeout = 4000
                    requestMethod = "GET"
                    setRequestProperty("User-Agent", "MuslimCompanionAndroid/1.0")
                }
                if (conn.responseCode !in 200..299) return null
                val body = conn.inputStream.bufferedReader().use { it.readText() }
                val addr = JSONObject(body).optJSONObject("address") ?: return null
                val state = addr.optString("state", "")
                val regencyRaw = addr.optString("county", "")
                    .ifBlank { addr.optString("city", "") }
                    .ifBlank { addr.optString("state_district", "") }
                val regency = if (regencyRaw.isNotBlank()) formatRegency(regencyRaw) else ""
                val explicitKec = cleanDistrict(
                    addr.optString("city_district", "").ifBlank { addr.optString("district", "") }
                        .ifBlank { addr.optString("municipality", "") }
                )
                val village = cleanDistrict(
                    addr.optString("village", "")
                        .ifBlank { addr.optString("town", "") }
                        .ifBlank { addr.optString("suburb", "") }
                )
                val kec = if (explicitKec.isNotBlank() && !regency.contains(explicitKec, ignoreCase = true)) {
                    toTitleCase(explicitKec)
                } else if (state.isNotBlank() && regencyRaw.isNotBlank() && village.isNotBlank()) {
                    resolveKecamatanFromEmsifa(state, regencyRaw, listOf(village))
                } else {
                    ""
                }
                when {
                    kec.isNotBlank() && regency.isNotBlank() -> "Kec. $kec, $regency (GPS)"
                    village.isNotBlank() && regency.isNotBlank() &&
                        !regency.contains(village, ignoreCase = true) -> "${toTitleCase(village)}, $regency (GPS)"
                    regency.isNotBlank() -> "$regency (GPS)"
                    else -> null
                }
            } catch (_: Exception) {
                null
            } finally {
                conn?.disconnect()
            }
        }

        private fun resolveKecamatanFromEmsifa(
            stateName: String,
            regencyName: String,
            candidates: List<String>
        ): String {
            return try {
                val provs = fetchJsonArray("https://www.emsifa.com/api-wilayah-indonesia/api/provinces.json") ?: return ""
                val provId = findMatchingId(provs, stateName) ?: return ""
                val regs = fetchJsonArray("https://www.emsifa.com/api-wilayah-indonesia/api/regencies/$provId.json") ?: return ""
                val regId = findMatchingId(regs, regencyName) ?: return ""
                val dists = fetchJsonArray("https://www.emsifa.com/api-wilayah-indonesia/api/districts/$regId.json") ?: return ""
                val normCandidates = candidates.map { normalizeAdmin(it) }.filter { it.length >= 3 }
                for (i in 0 until dists.length()) {
                    val dObj = dists.optJSONObject(i) ?: continue
                    val dName = dObj.optString("name", "")
                    val dNorm = normalizeAdmin(dName)
                    if (normCandidates.any { it == dNorm }) return toTitleCase(dName)
                }
                val limit = minOf(dists.length(), 18)
                for (i in 0 until limit) {
                    val dObj = dists.optJSONObject(i) ?: continue
                    val dId = dObj.optString("id", "")
                    val dName = dObj.optString("name", "")
                    val villages = fetchJsonArray("https://www.emsifa.com/api-wilayah-indonesia/api/villages/$dId.json") ?: continue
                    for (j in 0 until villages.length()) {
                        val vName = villages.optJSONObject(j)?.optString("name", "") ?: continue
                        val vNorm = normalizeAdmin(vName)
                        if (vNorm.isNotBlank() && normCandidates.any { it == vNorm || (it.length >= 5 && vNorm.contains(it)) }) {
                            return toTitleCase(dName)
                        }
                    }
                }
                ""
            } catch (_: Exception) {
                ""
            }
        }

        private fun fetchJsonArray(urlStr: String): JSONArray? {
            var conn: HttpURLConnection? = null
            return try {
                conn = (URL(urlStr).openConnection() as HttpURLConnection).apply {
                    connectTimeout = 3500
                    readTimeout = 3500
                    requestMethod = "GET"
                }
                if (conn.responseCode !in 200..299) null
                else JSONArray(conn.inputStream.bufferedReader().use { it.readText() })
            } catch (_: Exception) {
                null
            } finally {
                conn?.disconnect()
            }
        }

        private fun findMatchingId(arr: JSONArray, rawName: String): String? {
            val target = normalizeAdmin(rawName)
            if (target.length < 3) return null
            var fallback: String? = null
            for (i in 0 until arr.length()) {
                val o = arr.optJSONObject(i) ?: continue
                val norm = normalizeAdmin(o.optString("name", ""))
                if (norm == target) return o.optString("id", "").takeIf { it.isNotBlank() }
                if (fallback == null && norm.contains(target)) {
                    fallback = o.optString("id", "").takeIf { it.isNotBlank() }
                }
            }
            return fallback
        }

        private fun normalizeAdmin(raw: String): String {
            return raw.uppercase(Locale.US)
                .replace(Regex("\\b(PROVINSI|KABUPATEN|KAB\\.?|KOTA|KECAMATAN|KEC\\.?|DESA|KELURAHAN|KEL\\.?|PERSIAPAN|DISTRIK)\\b"), " ")
                .replace(Regex("[^A-Z0-9\\s]"), " ")
                .replace(Regex("\\s+"), " ")
                .trim()
        }

        private fun cleanDistrict(raw: String): String {
            return raw.replace(Regex("^(Kecamatan|Kec\\.?|Distrik|Persiapan|Desa|Kelurahan|Kel\\.?)\\s+", RegexOption.IGNORE_CASE), "").trim()
        }

        private fun formatRegency(raw: String): String {
            val isKota = Regex("^KOTA\\b", RegexOption.IGNORE_CASE).containsMatchIn(raw.trim())
            val core = raw.replace(Regex("^(KABUPATEN|KAB\\.?|KOTA ADMINISTRASI|KOTA ADM\\.?|KOTA)\\s+", RegexOption.IGNORE_CASE), "").trim()
            if (core.isBlank()) return toTitleCase(raw)
            return "${if (isKota) "Kota" else "Kab."} ${toTitleCase(core)}"
        }

        private fun toTitleCase(raw: String): String {
            return raw.lowercase(Locale.US).split(" ").filter { it.isNotBlank() }
                .joinToString(" ") { w -> w.replaceFirstChar { if (it.isLowerCase()) it.titlecase(Locale.US) else it.toString() } }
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
                "&timezonestring=${java.net.URLEncoder.encode(tz, "UTF-8")}"
            } else {
                ""
            }
            return try {
                val url = URL("https://api.aladhan.com/v1/timings?latitude=$lat&longitude=$lon&method=20$tzParam")
                conn = (url.openConnection() as HttpURLConnection).apply {
                    connectTimeout = 5000
                    readTimeout = 5000
                    requestMethod = "GET"
                }
                if (conn.responseCode !in 200..299) return null
                val body = conn.inputStream.bufferedReader().use { it.readText() }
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

    override fun onReceive(context: Context, intent: Intent) {
        if (!PrayerStorage.isAutoGpsEnabled(context)) {
            unregisterBackgroundLocationUpdates(context)
            return
        }

        // Keep periodic 30-min RTC_WAKEUP alarm alive across Doze mode without churning passive listeners
        NotificationHelper.schedulePeriodicLocationSync(
            context,
            registerListeners = intent.action != ACTION_PASSIVE_LOCATION_CHANGED
        )

        if (!hasForegroundLocationPermission(context)) return

        val delivered = extractDeliveredLocation(intent)
        val forceFresh = intent.action == ACTION_WIDGET_FORCE_LOCATION_SYNC
        if (!running.compareAndSet(false, true)) return

        val appCtx = context.applicationContext
        val pendingResult = goAsync()
        syncExecutor.execute {
            try {
                runSyncInternal(appCtx, deliveredLocation = delivered, forceFreshFix = forceFresh)
            } catch (_: Throwable) {
                // ignore background sync failures cleanly
            } finally {
                running.set(false)
                pendingResult.finish()
            }
        }
    }
}
