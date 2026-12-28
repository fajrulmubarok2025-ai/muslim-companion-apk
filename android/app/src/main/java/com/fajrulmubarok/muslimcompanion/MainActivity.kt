package com.fajrulmubarok.muslimcompanion

import android.Manifest
import android.annotation.SuppressLint
import android.app.NotificationManager
import android.app.WallpaperManager
import android.appwidget.AppWidgetManager
import android.content.BroadcastReceiver
import android.content.ClipData
import android.content.ClipboardManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageManager
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.location.Location
import android.location.LocationListener
import android.location.LocationManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.CancellationSignal
import android.os.Looper
import android.provider.OpenableColumns
import android.provider.Settings
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import android.speech.tts.Voice
import android.util.Base64
import android.view.KeyEvent
import android.view.Surface
import android.view.View
import android.view.ViewGroup
import android.webkit.GeolocationPermissions
import android.webkit.JavascriptInterface
import android.webkit.PermissionRequest
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import androidx.webkit.WebViewAssetLoader
import org.json.JSONObject
import java.util.Locale

class MainActivity : AppCompatActivity(), SensorEventListener {

    private lateinit var webView: WebView
    @Volatile
    private var volumeInterceptEnabled = false
    @Volatile
    private var pendingAudioTarget = "regular"
    private var pendingGeoOrigin: String? = null
    private var pendingGeoCallback: GeolocationPermissions.Callback? = null
    private var pendingFileCallback: ValueCallback<Array<Uri>>? = null
    private var pendingAudioCopy = false
    private var audioCopyTarget = "regular"
    private var customView: View? = null
    private var customViewCallback: WebChromeClient.CustomViewCallback? = null
    private var chromeClient: WebChromeClient? = null
    private lateinit var fullscreenContainer: FrameLayout

    private var sensorManager: SensorManager? = null
    private var compassActive = false
    private var compassAccuracy = SensorManager.SENSOR_STATUS_ACCURACY_MEDIUM
    private var lastCompassPushMs = 0L
    private val accelValues = FloatArray(3)
    private val magValues = FloatArray(3)
    private var hasAccel = false
    private var hasMag = false
    private var pendingOpenSurahNum = 0
    private var pendingOpenAyatNum = 1
    private var pendingOpenTab: String? = null
    private var pendingOpenQuickAction: String? = null
    private var webPageLoaded = false
    private var pendingCameraPermissionRequest: PermissionRequest? = null
    private var tts: TextToSpeech? = null
    @Volatile
    private var ttsReady = false
    private var lastFreshLocRequestMs = 0L
    private var freshLocCancelSignal: CancellationSignal? = null

    private val adzanStoppedReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context?, intent: Intent?) {
            if (::webView.isInitialized) {
                webView.post {
                    webView.evaluateJavascript("window.dispatchEvent(new Event('nativeAdzanEnded'));", null)
                }
            }
        }
    }

    private val murottalStateReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context?, intent: Intent?) {
            if (!::webView.isInitialized || intent == null) return
            val payload = JSONObject().apply {
                put("status", intent.getStringExtra("status") ?: "stopped")
                put("surahNum", intent.getIntExtra("surahNum", 0))
                put("surahName", intent.getStringExtra("surahName") ?: "")
                put("ayatNum", intent.getIntExtra("ayatNum", 0))
                put("totalAyat", intent.getIntExtra("totalAyat", 0))
                put("juzNum", intent.getIntExtra("juzNum", 0))
                put("completedJuzNum", intent.getIntExtra("completedJuzNum", 0))
            }.toString()
            webView.post {
                webView.evaluateJavascript(
                    "window.dispatchEvent(new CustomEvent('nativeMurottalState',{detail:$payload}));",
                    null
                )
            }
        }
    }

    private val wisdomOffsetReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context?, intent: Intent?) {
            if (!::webView.isInitialized || intent == null) return
            val nextOffset = intent.getIntExtra("offset", 0)
            webView.post {
                webView.evaluateJavascript(
                    "window.dispatchEvent(new CustomEvent('nativeWisdomOffsetChanged',{detail:$nextOffset}));",
                    null
                )
            }
        }
    }

    private val tasbihDeltaReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context?, intent: Intent?) {
            if (!::webView.isInitialized) return
            webView.post {
                webView.evaluateJavascript(
                    "window.dispatchEvent(new Event('nativeWidgetTasbihDelta'));",
                    null
                )
            }
        }
    }

    private val prayerDoneReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context?, intent: Intent?) {
            if (!::webView.isInitialized) return
            val key = intent?.getStringExtra("prayerKey") ?: ""
            val quoted = JSONObject.quote(key)
            webView.post {
                webView.evaluateJavascript(
                    "window.dispatchEvent(new CustomEvent('nativeWidgetPrayerDone',{detail:{prayerKey:$quoted}}));",
                    null
                )
            }
        }
    }

    private val wallpaperStatusReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context?, intent: Intent?) {
            if (!::webView.isInitialized || intent == null) return
            val json = intent.getStringExtra("statusJson") ?: return
            webView.post {
                webView.evaluateJavascript(
                    "window.dispatchEvent(new CustomEvent('nativeWallpaperStatus',{detail:$json}));",
                    null
                )
            }
        }
    }

    private val bgLocationDiagnosticsReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context?, intent: Intent?) {
            if (!::webView.isInitialized) return
            val json = buildBgLocationDiagnosticsJson()
            webView.post {
                webView.evaluateJavascript(
                    "window.dispatchEvent(new CustomEvent('androidBgLocationDiagnostics',{detail:$json}));",
                    null
                )
            }
        }
    }

    private fun buildBgLocationDiagnosticsJson(): String {
        return try {
            val base = PrayerStorage.getBgLocationStatusJson(this@MainActivity)
            base.put("hasFg", LocationSyncReceiver.hasForegroundLocationPermission(this@MainActivity))
            base.put("hasBg", LocationSyncReceiver.hasBackgroundLocationPermission(this@MainActivity))
            base.put("deviceGpsOn", LocationSyncReceiver.isDeviceLocationEnabled(this@MainActivity))
            base.put("ignoringBattery", NotificationHelper.isIgnoringBatteryOptimizations(this@MainActivity))
            base.put("sdkInt", Build.VERSION.SDK_INT)
            base.toString()
        } catch (_: Throwable) {
            "{}"
        }
    }

    private fun resolveDisplayName(uri: Uri): String {
        try {
            contentResolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use { c ->
                if (c.moveToFirst()) {
                    val idx = c.getColumnIndex(OpenableColumns.DISPLAY_NAME)
                    if (idx >= 0) {
                        val name = c.getString(idx)
                        if (!name.isNullOrBlank()) return name
                    }
                }
            }
        } catch (_: Exception) {
            // ignore
        }
        return uri.lastPathSegment?.substringAfterLast('/')?.ifBlank { null } ?: "Adzan Pilihan.mp3"
    }

    private val fileChooserLauncher =
        registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
            val callback = pendingFileCallback
            val shouldCopyAudio = pendingAudioCopy
            val copyTarget = audioCopyTarget
            pendingFileCallback = null
            pendingAudioCopy = false
            audioCopyTarget = "regular"
            if (callback == null) return@registerForActivityResult

            if (result.resultCode == RESULT_OK) {
                val data = result.data
                val clipData = data?.clipData
                val uris: Array<Uri>? = when {
                    clipData != null && clipData.itemCount > 0 -> {
                        Array(clipData.itemCount) { idx -> clipData.getItemAt(idx).uri }
                    }
                    data?.data != null -> arrayOf(data.data!!)
                    else -> null
                }
                if (shouldCopyAudio && uris != null && uris.isNotEmpty()) {
                    val uri = uris[0]
                    Thread {
                        try {
                            val fileName = resolveDisplayName(uri)
                            val isSubuh = copyTarget == "subuh"
                            val targetFile = if (isSubuh) {
                                PrayerStorage.getSubuhAdzanFile(this@MainActivity)
                            } else {
                                PrayerStorage.getCustomAdzanFile(this@MainActivity)
                            }
                            contentResolver.openInputStream(uri)?.use { input ->
                                targetFile.outputStream().use { output ->
                                    input.copyTo(output)
                                }
                            }
                            if (targetFile.exists() && targetFile.length() > 0L) {
                                if (isSubuh) {
                                    PrayerStorage.setSubuhAdzanName(this@MainActivity, fileName)
                                } else {
                                    PrayerStorage.setCustomAdzanName(this@MainActivity, fileName)
                                }
                                val quoted = JSONObject.quote(fileName)
                                val evName = if (isSubuh) "nativeSubuhAdzanSaved" else "nativeAdzanSaved"
                                webView.post {
                                    webView.evaluateJavascript(
                                        "window.dispatchEvent(new CustomEvent('$evName',{detail:$quoted}));",
                                        null
                                    )
                                }
                            }
                        } catch (_: Exception) {
                            // ignore; WebView file input handles fallback
                        }
                    }.start()
                }
                callback.onReceiveValue(uris)
            } else {
                callback.onReceiveValue(null)
            }
        }

    private val requestLocationPermission =
        registerForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) { grants ->
            val granted = grants[Manifest.permission.ACCESS_FINE_LOCATION] == true ||
                grants[Manifest.permission.ACCESS_COARSE_LOCATION] == true
            pendingGeoCallback?.invoke(pendingGeoOrigin, granted, granted)
            pendingGeoOrigin = null
            pendingGeoCallback = null
            if (granted) {
                NotificationHelper.schedulePeriodicLocationSync(this@MainActivity)
            }
            if (granted && ::webView.isInitialized) {
                webView.post {
                    webView.evaluateJavascript(
                        "window.dispatchEvent(new Event('androidLocationGranted'));",
                        null
                    )
                }
            }
        }

    private val requestBackgroundLocationPermissionLauncher =
        registerForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
            if (granted) {
                NotificationHelper.schedulePeriodicLocationSync(this@MainActivity)
                LocationSyncReceiver.checkNowInBackground(
                    this@MainActivity,
                    forceFreshFix = true,
                    source = "perm_granted"
                )
            }
            if (::webView.isInitialized) {
                val json = buildBgLocationDiagnosticsJson()
                webView.post {
                    webView.evaluateJavascript(
                        "window.dispatchEvent(new Event('androidLocationGranted'));" +
                            "window.dispatchEvent(new CustomEvent('androidBgLocationDiagnostics',{detail:$json}));",
                        null
                    )
                }
            }
        }

    private val requestNotificationPermissionLauncher =
        registerForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
            val state = if (granted) "granted" else "denied"
            webView.post {
                webView.evaluateJavascript(
                    "window.dispatchEvent(new CustomEvent('androidPermissionResult',{detail:'$state'}));",
                    null
                )
            }
            if (granted) {
                NotificationHelper.scheduleAllPrayerAlarms(this)
                NotificationHelper.syncLockscreenWisdom(this)
            }
        }

    private val requestCameraPermissionLauncher =
        registerForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
            val req = pendingCameraPermissionRequest
            pendingCameraPermissionRequest = null
            if (req != null) {
                try {
                    if (granted) {
                        req.grant(req.resources)
                    } else {
                        req.deny()
                    }
                } catch (_: Exception) {
                    // ignore stale PermissionRequest
                }
            }
        }

    private fun captureSurahIntent(intent: Intent?) {
        if (intent == null) return
        val sNum = intent.getIntExtra("openSurahNum", 0)
        if (sNum in 1..114) {
            pendingOpenSurahNum = sNum
            pendingOpenAyatNum = intent.getIntExtra("openAyatNum", 1).coerceAtLeast(1)
        }
        val tab = intent.getStringExtra("openTab")?.trim()?.lowercase(Locale.ROOT)
        if (tab in setOf("sholat", "quran", "kalender", "panduan", "kiblat", "kajian")) {
            pendingOpenTab = tab
        }
        val quick = intent.getStringExtra("openQuickAction")?.trim()?.lowercase(Locale.ROOT)
        if (quick in setOf("tasbih", "dzikir", "masjid")) {
            pendingOpenQuickAction = quick
        }
    }

    private fun flushPendingSurahOpen() {
        val tab = pendingOpenTab
        if (webPageLoaded && tab != null && ::webView.isInitialized) {
            pendingOpenTab = null
            val tabJson = JSONObject.quote(tab)
            webView.post {
                webView.evaluateJavascript(
                    "window.dispatchEvent(new CustomEvent('nativeOpenTab',{detail:{tab:$tabJson}}));",
                    null
                )
            }
        }
        val quick = pendingOpenQuickAction
        if (webPageLoaded && quick != null && ::webView.isInitialized) {
            pendingOpenQuickAction = null
            val quickJson = JSONObject.quote(quick)
            webView.post {
                webView.evaluateJavascript(
                    "window.dispatchEvent(new CustomEvent('nativeQuickAction',{detail:{action:$quickJson}}));",
                    null
                )
            }
        }
        val sNum = pendingOpenSurahNum
        val aNum = pendingOpenAyatNum
        if (webPageLoaded && sNum in 1..114 && ::webView.isInitialized) {
            pendingOpenSurahNum = 0
            pendingOpenAyatNum = 1
            webView.post {
                webView.evaluateJavascript(
                    "window.dispatchEvent(new CustomEvent('nativeOpenQuranSurah',{detail:{nomor:$sNum,ayat:$aNum}}));",
                    null
                )
            }
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        NotificationHelper.ensureChannels(this)
        captureSurahIntent(intent)
        sensorManager = getSystemService(Context.SENSOR_SERVICE) as? SensorManager
        tts = TextToSpeech(this) { status ->
            ttsReady = (status == TextToSpeech.SUCCESS)
            if (ttsReady) {
                tts?.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
                    override fun onStart(utteranceId: String?) {}
                    override fun onDone(utteranceId: String?) {
                        val idJson = JSONObject.quote(utteranceId ?: "")
                        if (::webView.isInitialized) {
                            webView.post {
                                webView.evaluateJavascript(
                                    "window.dispatchEvent(new CustomEvent('nativeTtsFinished',{detail:{id:$idJson,status:'done'}}));",
                                    null
                                )
                            }
                        }
                    }
                    @Deprecated("Deprecated in Java")
                    override fun onError(utteranceId: String?) {
                        onError(utteranceId, -1)
                    }
                    override fun onError(utteranceId: String?, errorCode: Int) {
                        val idJson = JSONObject.quote(utteranceId ?: "")
                        if (::webView.isInitialized) {
                            webView.post {
                                webView.evaluateJavascript(
                                    "window.dispatchEvent(new CustomEvent('nativeTtsFinished',{detail:{id:$idJson,status:'error'}}));",
                                    null
                                )
                            }
                        }
                    }
                })
            }
        }

        val root = FrameLayout(this)
        webView = WebView(this)
        fullscreenContainer = FrameLayout(this).apply { visibility = View.GONE }

        root.addView(
            webView,
            FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            )
        )
        root.addView(
            fullscreenContainer,
            FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            )
        )
        setContentView(root)

        val assetLoader = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
            setGeolocationEnabled(true)
            mediaPlaybackRequiresUserGesture = false
            allowFileAccess = false
            allowContentAccess = true
            mixedContentMode = WebSettings.MIXED_CONTENT_ALWAYS_ALLOW
            cacheMode = WebSettings.LOAD_DEFAULT
        }

        webView.addJavascriptInterface(AndroidBridge(), "AndroidBridge")

        webView.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(
                view: WebView?,
                request: WebResourceRequest
            ): WebResourceResponse? {
                return assetLoader.shouldInterceptRequest(request.url)
            }

            override fun shouldOverrideUrlLoading(
                view: WebView?,
                request: WebResourceRequest
            ): Boolean {
                val url = request.url.toString()
                if (url.startsWith("https://appassets.androidplatform.net/")) {
                    return false
                }
                return try {
                    startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)))
                    true
                } catch (_: Exception) {
                    false
                }
            }

            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                webPageLoaded = true
                flushPendingSurahOpen()
            }
        }

        val customChromeClient = object : WebChromeClient() {
            override fun onGeolocationPermissionsShowPrompt(
                origin: String,
                callback: GeolocationPermissions.Callback
            ) {
                val fine = ContextCompat.checkSelfPermission(
                    this@MainActivity,
                    Manifest.permission.ACCESS_FINE_LOCATION
                ) == PackageManager.PERMISSION_GRANTED
                val coarse = ContextCompat.checkSelfPermission(
                    this@MainActivity,
                    Manifest.permission.ACCESS_COARSE_LOCATION
                ) == PackageManager.PERMISSION_GRANTED
                if (fine || coarse) {
                    callback.invoke(origin, true, true)
                } else {
                    pendingGeoOrigin = origin
                    pendingGeoCallback = callback
                    requestLocationPermission.launch(
                        arrayOf(
                            Manifest.permission.ACCESS_FINE_LOCATION,
                            Manifest.permission.ACCESS_COARSE_LOCATION
                        )
                    )
                }
            }

            override fun onPermissionRequest(request: PermissionRequest?) {
                if (request == null) return
                val resources = request.resources ?: emptyArray()
                if (resources.contains(PermissionRequest.RESOURCE_VIDEO_CAPTURE)) {
                    val hasCam = ContextCompat.checkSelfPermission(
                        this@MainActivity,
                        Manifest.permission.CAMERA
                    ) == PackageManager.PERMISSION_GRANTED
                    if (hasCam) {
                        request.grant(resources)
                    } else {
                        pendingCameraPermissionRequest?.deny()
                        pendingCameraPermissionRequest = request
                        requestCameraPermissionLauncher.launch(Manifest.permission.CAMERA)
                    }
                } else {
                    request.deny()
                }
            }

            override fun onShowFileChooser(
                webView: WebView?,
                filePathCallback: ValueCallback<Array<Uri>>?,
                fileChooserParams: FileChooserParams?
            ): Boolean {
                pendingFileCallback?.onReceiveValue(null)
                pendingFileCallback = filePathCallback

                val acceptTypes = fileChooserParams?.acceptTypes?.filter { it.isNotBlank() }.orEmpty()
                val wantsAudio = acceptTypes.any {
                    it.contains("audio", ignoreCase = true) || it.contains("mp3", ignoreCase = true)
                }
                pendingAudioCopy = wantsAudio
                audioCopyTarget = pendingAudioTarget
                pendingAudioTarget = "regular"

                val openDocIntent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
                    addCategory(Intent.CATEGORY_OPENABLE)
                    addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                    if (wantsAudio) {
                        type = "*/*"
                        putExtra(
                            Intent.EXTRA_MIME_TYPES,
                            arrayOf(
                                "audio/*",
                                "audio/mpeg",
                                "audio/mp3",
                                "audio/mp4",
                                "audio/x-m4a",
                                "audio/aac",
                                "audio/ogg",
                                "audio/wav",
                                "application/ogg"
                            )
                        )
                    } else {
                        type = acceptTypes.firstOrNull() ?: "*/*"
                    }
                    if (fileChooserParams?.mode == FileChooserParams.MODE_OPEN_MULTIPLE) {
                        putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true)
                    }
                }

                return try {
                    val title = if (wantsAudio) "Pilih File Audio Adzan" else "Pilih File Cadangan"
                    fileChooserLauncher.launch(Intent.createChooser(openDocIntent, title))
                    true
                } catch (_: Exception) {
                    try {
                        val fallbackIntent = Intent(Intent.ACTION_GET_CONTENT).apply {
                            addCategory(Intent.CATEGORY_OPENABLE)
                            type = if (wantsAudio) "audio/*" else (acceptTypes.firstOrNull() ?: "*/*")
                        }
                        fileChooserLauncher.launch(fallbackIntent)
                        true
                    } catch (_: Exception) {
                        pendingFileCallback?.onReceiveValue(null)
                        pendingFileCallback = null
                        false
                    }
                }
            }

            override fun onShowCustomView(view: View?, callback: CustomViewCallback?) {
                if (customView != null) {
                    callback?.onCustomViewHidden()
                    return
                }
                customView = view
                customViewCallback = callback
                fullscreenContainer.addView(view)
                fullscreenContainer.visibility = View.VISIBLE
                webView.visibility = View.GONE
            }

            override fun onHideCustomView() {
                fullscreenContainer.removeAllViews()
                fullscreenContainer.visibility = View.GONE
                webView.visibility = View.VISIBLE
                customView = null
                customViewCallback?.onCustomViewHidden()
                customViewCallback = null
            }
        }
        chromeClient = customChromeClient
        webView.webChromeClient = customChromeClient

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (customView != null) {
                    chromeClient?.onHideCustomView()
                } else if (webView.canGoBack()) {
                    webView.goBack()
                } else {
                    finish()
                }
            }
        })

        webView.loadUrl("https://appassets.androidplatform.net/assets/www/index.html")

        ContextCompat.registerReceiver(
            this,
            adzanStoppedReceiver,
            IntentFilter(AdzanPlayerService.ACTION_ADZAN_STOPPED),
            ContextCompat.RECEIVER_NOT_EXPORTED
        )

        ContextCompat.registerReceiver(
            this,
            murottalStateReceiver,
            IntentFilter(MurottalPlayerService.ACTION_STATE_CHANGED),
            ContextCompat.RECEIVER_NOT_EXPORTED
        )

        ContextCompat.registerReceiver(
            this,
            wisdomOffsetReceiver,
            IntentFilter(LockscreenWisdomReceiver.ACTION_WISDOM_OFFSET_CHANGED),
            ContextCompat.RECEIVER_NOT_EXPORTED
        )

        ContextCompat.registerReceiver(
            this,
            tasbihDeltaReceiver,
            IntentFilter(IbadahStreakWidgetProvider.ACTION_TASBIH_DELTA_CHANGED),
            ContextCompat.RECEIVER_NOT_EXPORTED
        )

        ContextCompat.registerReceiver(
            this,
            prayerDoneReceiver,
            IntentFilter(LockscreenWisdomReceiver.ACTION_PRAYER_DONE_CHANGED),
            ContextCompat.RECEIVER_NOT_EXPORTED
        )

        ContextCompat.registerReceiver(
            this,
            wallpaperStatusReceiver,
            IntentFilter(LockscreenWallpaperHelper.ACTION_WALLPAPER_STATUS),
            ContextCompat.RECEIVER_NOT_EXPORTED
        )

        ContextCompat.registerReceiver(
            this,
            bgLocationDiagnosticsReceiver,
            IntentFilter(LocationSyncJobService.ACTION_BG_LOCATION_DIAGNOSTICS),
            ContextCompat.RECEIVER_NOT_EXPORTED
        )

        NotificationHelper.schedulePeriodicLocationSync(this)
        NotificationHelper.syncLockscreenWisdom(this)

        val prefs = getSharedPreferences("MuslimCompanionPrefs", Context.MODE_PRIVATE)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
            !NotificationHelper.hasPermission(this) &&
            !prefs.getBoolean("asked_notif_once", false)
        ) {
            prefs.edit().putBoolean("asked_notif_once", true).apply()
            requestNotificationPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
        }
    }

    override fun onPause() {
        super.onPause()
        if (compassActive) {
            sensorManager?.unregisterListener(this)
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        captureSurahIntent(intent)
        flushPendingSurahOpen()
    }

    override fun onResume() {
        super.onResume()
        PrayerHomeWidgetProvider.updateAllWidgets(this)
        WisdomHomeWidgetProvider.updateAllWidgets(this)
        NotificationHelper.syncLockscreenWisdom(this)
        LockscreenWallpaperHelper.syncIfEnabled(this)
        NotificationHelper.schedulePeriodicLocationSync(this)
        if (compassActive) {
            registerCompassListeners()
        }
        if (::webView.isInitialized) {
            webView.post {
                webView.evaluateJavascript("window.dispatchEvent(new Event('androidAppResumed'));", null)
            }
            flushPendingSurahOpen()
            if (PrayerStorage.isAutoGpsEnabled(this)) {
                requestFreshAndroidLocationInternal(force = false)
            }
        }
    }

    private fun pushFreshLocationToWeb(loc: Location) {
        if (!::webView.isInitialized) return
        val lat = loc.latitude
        val lon = loc.longitude
        val acc = loc.accuracy.toDouble()
        val timeMs = loc.time.takeIf { it > 0L } ?: System.currentTimeMillis()
        webView.post {
            webView.evaluateJavascript(
                "window.dispatchEvent(new CustomEvent('androidFreshLocation',{detail:{lat:$lat,lon:$lon,accuracy:$acc,time:$timeMs}}));",
                null
            )
        }
    }

    private fun requestFreshAndroidLocationInternal(force: Boolean): Boolean {
        val now = System.currentTimeMillis()
        if (!force && now - lastFreshLocRequestMs < 8_000L) return false
        val fine = ContextCompat.checkSelfPermission(
            this,
            Manifest.permission.ACCESS_FINE_LOCATION
        ) == PackageManager.PERMISSION_GRANTED
        val coarse = ContextCompat.checkSelfPermission(
            this,
            Manifest.permission.ACCESS_COARSE_LOCATION
        ) == PackageManager.PERMISSION_GRANTED
        if (!fine && !coarse) return false

        val lm = getSystemService(Context.LOCATION_SERVICE) as? LocationManager ?: return false
        val candidateProviders = mutableListOf<String>()
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            candidateProviders.add(LocationManager.FUSED_PROVIDER)
        }
        if (fine) candidateProviders.add(LocationManager.GPS_PROVIDER)
        candidateProviders.add(LocationManager.NETWORK_PROVIDER)
        val enabledProvider = candidateProviders.firstOrNull { p ->
            try {
                lm.isProviderEnabled(p)
            } catch (_: Exception) {
                false
            }
        } ?: return false

        lastFreshLocRequestMs = now
        return try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                freshLocCancelSignal?.cancel()
                val signal = CancellationSignal()
                freshLocCancelSignal = signal
                @Suppress("MissingPermission")
                lm.getCurrentLocation(enabledProvider, signal, mainExecutor) { loc ->
                    if (loc != null) {
                        pushFreshLocationToWeb(loc)
                    } else if (enabledProvider != LocationManager.NETWORK_PROVIDER) {
                        try {
                            if (lm.isProviderEnabled(LocationManager.NETWORK_PROVIDER)) {
                                @Suppress("MissingPermission")
                                lm.getCurrentLocation(
                                    LocationManager.NETWORK_PROVIDER,
                                    null,
                                    mainExecutor
                                ) { netLoc ->
                                    if (netLoc != null) pushFreshLocationToWeb(netLoc)
                                }
                            }
                        } catch (_: Exception) {
                            // ignore fallback failure
                        }
                    }
                }
            } else {
                @Suppress("DEPRECATION", "MissingPermission")
                lm.requestSingleUpdate(
                    enabledProvider,
                    object : LocationListener {
                        override fun onLocationChanged(location: Location) {
                            pushFreshLocationToWeb(location)
                        }
                        @Deprecated("Deprecated in Java")
                        override fun onStatusChanged(provider: String?, status: Int, extras: Bundle?) {}
                        override fun onProviderEnabled(provider: String) {}
                        override fun onProviderDisabled(provider: String) {}
                    },
                    Looper.getMainLooper()
                )
            }
            true
        } catch (_: Exception) {
            false
        }
    }

    override fun onDestroy() {
        stopCompassInternal()
        try {
            tts?.stop()
            tts?.shutdown()
            tts = null
        } catch (_: Exception) {
            // ignore
        }
        try {
            unregisterReceiver(adzanStoppedReceiver)
        } catch (_: Exception) {
            // ignore
        }
        try {
            unregisterReceiver(murottalStateReceiver)
        } catch (_: Exception) {
            // ignore
        }
        try {
            unregisterReceiver(wisdomOffsetReceiver)
        } catch (_: Exception) {
            // ignore
        }
        try {
            unregisterReceiver(tasbihDeltaReceiver)
        } catch (_: Exception) {
            // ignore
        }
        try {
            unregisterReceiver(prayerDoneReceiver)
        } catch (_: Exception) {
            // ignore
        }
        try {
            unregisterReceiver(wallpaperStatusReceiver)
        } catch (_: Exception) {
            // ignore
        }
        try {
            unregisterReceiver(bgLocationDiagnosticsReceiver)
        } catch (_: Exception) {
            // ignore
        }
        super.onDestroy()
    }

    private fun registerCompassListeners(): Boolean {
        val sm = sensorManager ?: return false
        val rot = sm.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR)
        if (rot != null) {
            sm.registerListener(this, rot, SensorManager.SENSOR_DELAY_UI)
            return true
        }
        val accel = sm.getDefaultSensor(Sensor.TYPE_ACCELEROMETER)
        val mag = sm.getDefaultSensor(Sensor.TYPE_MAGNETIC_FIELD)
        if (accel != null && mag != null) {
            sm.registerListener(this, accel, SensorManager.SENSOR_DELAY_UI)
            sm.registerListener(this, mag, SensorManager.SENSOR_DELAY_UI)
            return true
        }
        return false
    }

    private fun stopCompassInternal() {
        compassActive = false
        hasAccel = false
        hasMag = false
        sensorManager?.unregisterListener(this)
    }

    override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) {
        if (sensor?.type == Sensor.TYPE_MAGNETIC_FIELD || sensor?.type == Sensor.TYPE_ROTATION_VECTOR) {
            compassAccuracy = accuracy
        }
    }

    override fun onSensorChanged(event: SensorEvent?) {
        if (!compassActive || event == null || !::webView.isInitialized) return
        val rMat = FloatArray(9)
        var ready = false
        when (event.sensor.type) {
            Sensor.TYPE_ROTATION_VECTOR -> {
                SensorManager.getRotationMatrixFromVector(rMat, event.values)
                ready = true
            }
            Sensor.TYPE_ACCELEROMETER -> {
                System.arraycopy(event.values, 0, accelValues, 0, 3)
                hasAccel = true
                if (hasMag) ready = SensorManager.getRotationMatrix(rMat, null, accelValues, magValues)
            }
            Sensor.TYPE_MAGNETIC_FIELD -> {
                System.arraycopy(event.values, 0, magValues, 0, 3)
                hasMag = true
                if (hasAccel) ready = SensorManager.getRotationMatrix(rMat, null, accelValues, magValues)
            }
        }
        if (!ready) return

        val nowMs = System.currentTimeMillis()
        if (nowMs - lastCompassPushMs < 55L) return
        lastCompassPushMs = nowMs

        val orient = FloatArray(3)
        SensorManager.getOrientation(rMat, orient)
        var deg = Math.toDegrees(orient[0].toDouble()).toFloat()

        @Suppress("DEPRECATION")
        val displayRot = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            display?.rotation ?: Surface.ROTATION_0
        } else {
            windowManager.defaultDisplay.rotation
        }
        val offsetDeg = when (displayRot) {
            Surface.ROTATION_90 -> 90f
            Surface.ROTATION_180 -> 180f
            Surface.ROTATION_270 -> 270f
            else -> 0f
        }
        deg = ((deg + offsetDeg) % 360f + 360f) % 360f

        val acc = compassAccuracy
        webView.post {
            webView.evaluateJavascript(
                "window.dispatchEvent(new CustomEvent('androidCompassHeading',{detail:{heading:$deg,accuracy:$acc}}));",
                null
            )
        }
    }

    override fun onKeyDown(keyCode: Int, event: KeyEvent?): Boolean {
        if (volumeInterceptEnabled &&
            (keyCode == KeyEvent.KEYCODE_VOLUME_UP || keyCode == KeyEvent.KEYCODE_VOLUME_DOWN)
        ) {
            val keyName = if (keyCode == KeyEvent.KEYCODE_VOLUME_UP) "AudioVolumeUp" else "AudioVolumeDown"
            webView.post {
                webView.evaluateJavascript(
                    "window.dispatchEvent(new KeyboardEvent('keydown',{key:'$keyName',bubbles:true}));",
                    null
                )
            }
            return true
        }
        return super.onKeyDown(keyCode, event)
    }

    inner class AndroidBridge {
        @JavascriptInterface
        fun isAndroidApk(): Boolean = true

        @JavascriptInterface
        fun hasNotificationPermission(): Boolean = NotificationHelper.hasPermission(this@MainActivity)

        @JavascriptInterface
        fun canScheduleExactAlarms(): Boolean = NotificationHelper.canScheduleExactAlarms(this@MainActivity)

        @JavascriptInterface
        fun isIgnoringBatteryOptimizations(): Boolean =
            NotificationHelper.isIgnoringBatteryOptimizations(this@MainActivity)

        @JavascriptInterface
        fun openExactAlarmSettings() {
            runOnUiThread {
                try {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                        val intent = Intent(
                            Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM,
                            Uri.parse("package:$packageName")
                        )
                        startActivity(intent)
                    } else {
                        openAppNotificationSettings()
                    }
                } catch (_: Exception) {
                    openAppNotificationSettings()
                }
            }
        }

        @JavascriptInterface
        fun openBatteryOptimizationSettings() {
            runOnUiThread {
                try {
                    startActivity(Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS))
                } catch (_: Exception) {
                    openAppNotificationSettings()
                }
            }
        }

        @JavascriptInterface
        fun openAppNotificationSettings() {
            runOnUiThread {
                try {
                    val intent = Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).apply {
                        putExtra(Settings.EXTRA_APP_PACKAGE, packageName)
                    }
                    startActivity(intent)
                } catch (_: Exception) {
                    try {
                        startActivity(
                            Intent(
                                Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
                                Uri.parse("package:$packageName")
                            )
                        )
                    } catch (_: Exception) {
                        // ignore
                    }
                }
            }
        }

        @JavascriptInterface
        fun requestNotificationPermission() {
            runOnUiThread {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
                    !NotificationHelper.hasPermission(this@MainActivity)
                ) {
                    requestNotificationPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
                } else {
                    webView.evaluateJavascript(
                        "window.dispatchEvent(new CustomEvent('androidPermissionResult',{detail:'granted'}));",
                        null
                    )
                }
            }
        }

        @JavascriptInterface
        fun showNotification(title: String, body: String, category: String, tag: String) {
            val id = if (tag.isNotBlank()) tag.hashCode() else (System.currentTimeMillis() and 0x7FFFFFFF).toInt()
            NotificationHelper.showNotification(this@MainActivity, title, body, category, id)
        }

        @JavascriptInterface
        fun syncPrayerData(jsonStr: String) {
            PrayerStorage.saveFromJson(this@MainActivity, jsonStr)
            NotificationHelper.scheduleAllPrayerAlarms(this@MainActivity)
            NotificationHelper.syncLockscreenWisdom(this@MainActivity)
            PrayerHomeWidgetProvider.updateAllWidgets(this@MainActivity)
            WisdomHomeWidgetProvider.updateAllWidgets(this@MainActivity)
            LockscreenWallpaperHelper.syncIfEnabled(this@MainActivity)
        }

        @JavascriptInterface
        fun syncLockscreenWisdom(
            enabled: Boolean,
            filter: String,
            intervalHours: Int,
            offset: Int,
            theme: String
        ) {
            PrayerStorage.saveWisdomConfig(this@MainActivity, enabled, filter, intervalHours, offset, theme)
            NotificationHelper.syncLockscreenWisdom(this@MainActivity)
            WisdomHomeWidgetProvider.updateAllWidgets(this@MainActivity)
            LockscreenWallpaperHelper.syncIfEnabled(this@MainActivity)
        }

        @JavascriptInterface
        fun syncLockscreenWisdomExtended(
            enabled: Boolean,
            filter: String,
            intervalHours: Int,
            offset: Int,
            theme: String,
            quietHoursEnabled: Boolean,
            quietStartHour: Int,
            quietEndHour: Int,
            interactiveActions: Boolean
        ) {
            PrayerStorage.saveWisdomConfig(
                context = this@MainActivity,
                enabled = enabled,
                filter = filter,
                intervalHours = intervalHours,
                offset = offset,
                theme = theme,
                quietHoursEnabled = quietHoursEnabled,
                quietStartHour = quietStartHour,
                quietEndHour = quietEndHour,
                interactiveActions = interactiveActions
            )
            NotificationHelper.syncLockscreenWisdom(this@MainActivity)
            WisdomHomeWidgetProvider.updateAllWidgets(this@MainActivity)
            LockscreenWallpaperHelper.syncIfEnabled(this@MainActivity)
        }

        @JavascriptInterface
        fun setSmartwatchCompactMode(enabled: Boolean) {
            PrayerStorage.setSmartwatchCompactMode(this@MainActivity, enabled)
            NotificationHelper.syncLockscreenWisdom(this@MainActivity)
        }

        @JavascriptInterface
        fun syncLockscreenWallpaper(configJson: String, customPhotoBase64: String): Boolean {
            return try {
                PrayerStorage.saveWallpaperConfig(this@MainActivity, configJson, customPhotoBase64)
                LockscreenWallpaperHelper.syncIfEnabled(this@MainActivity, force = false)
                true
            } catch (_: Exception) {
                false
            }
        }

        @JavascriptInterface
        fun syncLockscreenSlideshowPhotos(photosJson: String): Boolean {
            return try {
                val ok = PrayerStorage.saveSlideshowPhotosJson(this@MainActivity, photosJson)
                if (ok) LockscreenWallpaperHelper.syncIfEnabled(this@MainActivity, force = true)
                ok
            } catch (_: Exception) {
                false
            }
        }

        @JavascriptInterface
        fun clearLockscreenSlideshowPhotos() {
            PrayerStorage.clearSlideshowPhotos(this@MainActivity)
            LockscreenWallpaperHelper.syncIfEnabled(this@MainActivity, force = true)
        }

        @JavascriptInterface
        fun applyLockscreenWallpaperNow(): Boolean {
            return LockscreenWallpaperHelper.applyAsync(this@MainActivity, force = true)
        }

        @JavascriptInterface
        fun openLiveWallpaperPicker(): Boolean {
            return try {
                val intent = Intent(WallpaperManager.ACTION_CHANGE_LIVE_WALLPAPER).apply {
                    putExtra(
                        WallpaperManager.EXTRA_LIVE_WALLPAPER_COMPONENT,
                        ComponentName(this@MainActivity, PrayerLiveWallpaperService::class.java)
                    )
                }
                startActivity(intent)
                true
            } catch (_: Throwable) {
                try {
                    startActivity(Intent(WallpaperManager.ACTION_LIVE_WALLPAPER_CHOOSER))
                    true
                } catch (_: Throwable) {
                    false
                }
            }
        }

        @JavascriptInterface
        fun getLockscreenWallpaperStatus(): String {
            return LockscreenWallpaperHelper.getStatusJson(this@MainActivity)
        }

        @JavascriptInterface
        fun testLockscreenWallpaperRestore(): String {
            return LockscreenWallpaperHelper.testRestoreNow(this@MainActivity)
        }

        @JavascriptInterface
        fun clearCustomLockscreenWallpaperPhoto() {
            PrayerStorage.clearCustomWallpaper(this@MainActivity)
            LockscreenWallpaperHelper.syncIfEnabled(this@MainActivity, force = true)
        }

        @JavascriptInterface
        fun pinAppWidget(preset: String): Boolean {
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return false
            return try {
                val awm = AppWidgetManager.getInstance(this@MainActivity)
                if (!awm.isRequestPinAppWidgetSupported) return false
                val targetClass: Class<*> = when (preset) {
                    "4x1" -> PrayerCompactWidgetProvider::class.java
                    "timeline" -> PrayerTimelineWidgetProvider::class.java
                    "horizon" -> PrayerHorizonWidgetProvider::class.java
                    "asmaul" -> AsmaulHusnaWidgetProvider::class.java
                    "streak" -> IbadahStreakWidgetProvider::class.java
                    "wisdom" -> WisdomHomeWidgetProvider::class.java
                    "ramadhan" -> RamadhanFastingWidgetProvider::class.java
                    "qibla" -> QiblaSafarWidgetProvider::class.java
                    "quick" -> QuickActionsWidgetProvider::class.java
                    "family" -> FamilyCityWidgetProvider::class.java
                    "khatam" -> KhatamWidgetProvider::class.java
                    else -> PrayerHomeWidgetProvider::class.java
                }
                val provider = ComponentName(this@MainActivity, targetClass)
                awm.requestPinAppWidget(provider, null, null)
            } catch (_: Exception) {
                false
            }
        }

        @JavascriptInterface
        fun consumeWidgetTasbihDelta(): Int {
            return PrayerStorage.consumeWidgetTasbihDelta(this@MainActivity)
        }

        @JavascriptInterface
        fun consumeWidgetPrayerDoneKeys(): String {
            return PrayerStorage.consumeWidgetPrayerDoneKeys(this@MainActivity)
        }

        @JavascriptInterface
        fun refreshWidget() {
            PrayerHomeWidgetProvider.updateAllWidgets(this@MainActivity)
            WisdomHomeWidgetProvider.updateAllWidgets(this@MainActivity)
        }

        @JavascriptInterface
        fun setVolumeKeyIntercept(enabled: Boolean) {
            volumeInterceptEnabled = enabled
        }

        @JavascriptInterface
        fun setAdzanPickTarget(target: String) {
            pendingAudioTarget = if (target == "subuh") "subuh" else "regular"
        }

        @JavascriptInterface
        fun copyToClipboard(text: String): Boolean {
            return try {
                val cm = getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
                cm.setPrimaryClip(ClipData.newPlainText("Muslim Companion", text))
                true
            } catch (_: Exception) {
                false
            }
        }

        @JavascriptInterface
        fun hasNativeCustomAdzan(): Boolean {
            val f = PrayerStorage.getCustomAdzanFile(this@MainActivity)
            return f.exists() && f.length() > 0L
        }

        @JavascriptInterface
        fun getNativeCustomAdzanName(): String = PrayerStorage.getCustomAdzanName(this@MainActivity)

        @JavascriptInterface
        fun hasNativeSubuhAdzan(): Boolean {
            val f = PrayerStorage.getSubuhAdzanFile(this@MainActivity)
            return f.exists() && f.length() > 0L
        }

        @JavascriptInterface
        fun getNativeSubuhAdzanName(): String = PrayerStorage.getSubuhAdzanName(this@MainActivity)

        @JavascriptInterface
        fun playNativeAdzan(label: String): Boolean {
            val isSubuh = label.equals("Subuh", ignoreCase = true)
            return AdzanPlayerService.startAdzan(
                this@MainActivity,
                "Adzan $label",
                "Mengumandangkan Adzan $label",
                isSubuh
            )
        }

        @JavascriptInterface
        fun playNativeAdzanForKey(label: String, isSubuh: Boolean): Boolean {
            return AdzanPlayerService.startAdzan(
                this@MainActivity,
                "Adzan $label",
                "Mengumandangkan Adzan $label",
                isSubuh
            )
        }

        @JavascriptInterface
        fun stopNativeAdzan() {
            AdzanPlayerService.stopAdzan(this@MainActivity)
        }

        @JavascriptInterface
        fun clearNativeCustomAdzan() {
            AdzanPlayerService.stopAdzan(this@MainActivity)
            PrayerStorage.clearCustomAdzan(this@MainActivity)
        }

        @JavascriptInterface
        fun clearNativeSubuhAdzan() {
            AdzanPlayerService.stopAdzan(this@MainActivity)
            PrayerStorage.clearSubuhAdzan(this@MainActivity)
        }

        @JavascriptInterface
        fun saveCustomAdzanBase64(fileName: String, base64Data: String): Boolean {
            return try {
                val clean = base64Data.substringAfter("base64,", base64Data)
                val bytes = Base64.decode(clean, Base64.DEFAULT)
                if (bytes.isEmpty()) return false
                val targetFile = PrayerStorage.getCustomAdzanFile(this@MainActivity)
                targetFile.writeBytes(bytes)
                PrayerStorage.setCustomAdzanName(this@MainActivity, fileName)
                true
            } catch (_: Exception) {
                false
            }
        }

        @JavascriptInterface
        fun saveSubuhAdzanBase64(fileName: String, base64Data: String): Boolean {
            return try {
                val clean = base64Data.substringAfter("base64,", base64Data)
                val bytes = Base64.decode(clean, Base64.DEFAULT)
                if (bytes.isEmpty()) return false
                val targetFile = PrayerStorage.getSubuhAdzanFile(this@MainActivity)
                targetFile.writeBytes(bytes)
                PrayerStorage.setSubuhAdzanName(this@MainActivity, fileName)
                true
            } catch (_: Exception) {
                false
            }
        }

        @JavascriptInterface
        fun startCompassSensor(): Boolean {
            var ok = false
            runOnUiThread {
                compassActive = true
                ok = registerCompassListeners()
                if (!ok) compassActive = false
            }
            return true
        }

        @JavascriptInterface
        fun stopCompassSensor() {
            runOnUiThread {
                stopCompassInternal()
            }
        }

        @JavascriptInterface
        fun getLastKnownAndroidLocation(): String {
            val fine = ContextCompat.checkSelfPermission(
                this@MainActivity,
                Manifest.permission.ACCESS_FINE_LOCATION
            ) == PackageManager.PERMISSION_GRANTED
            val coarse = ContextCompat.checkSelfPermission(
                this@MainActivity,
                Manifest.permission.ACCESS_COARSE_LOCATION
            ) == PackageManager.PERMISSION_GRANTED
            if (!fine && !coarse) return ""

            return try {
                val lm = getSystemService(Context.LOCATION_SERVICE) as? LocationManager ?: return ""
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
                    } catch (_: Exception) {
                        // ignore single provider failure
                    }
                }
                val bestLoc = best ?: return ""
                JSONObject().apply {
                    put("lat", bestLoc.latitude)
                    put("lon", bestLoc.longitude)
                    put("accuracy", bestLoc.accuracy.toDouble())
                    put("time", bestLoc.time)
                }.toString()
            } catch (_: Exception) {
                ""
            }
        }

        @JavascriptInterface
        fun getAppVersionName(): String {
            return try {
                val pInfo = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                    packageManager.getPackageInfo(packageName, PackageManager.PackageInfoFlags.of(0))
                } else {
                    @Suppress("DEPRECATION")
                    packageManager.getPackageInfo(packageName, 0)
                }
                pInfo.versionName ?: "1.3.0"
            } catch (_: Exception) {
                "1.3.0"
            }
        }

        @JavascriptInterface
        fun getAppVersionCode(): Int {
            return try {
                val pInfo = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                    packageManager.getPackageInfo(packageName, PackageManager.PackageInfoFlags.of(0))
                } else {
                    @Suppress("DEPRECATION")
                    packageManager.getPackageInfo(packageName, 0)
                }
                androidx.core.content.pm.PackageInfoCompat.getLongVersionCode(pInfo).toInt()
            } catch (_: Exception) {
                4
            }
        }

        @JavascriptInterface
        fun playNativeMurottalQueue(
            queueJson: String,
            startIndex: Int,
            juzNum: Int,
            speed: Float,
            qariCode: String,
            repeatAyah: Boolean,
            autoAdvanceSurah: Boolean
        ): Boolean {
            return MurottalPlayerService.playQueue(
                this@MainActivity,
                queueJson,
                startIndex,
                juzNum,
                speed,
                qariCode,
                repeatAyah,
                autoAdvanceSurah
            )
        }

        @JavascriptInterface
        fun controlNativeMurottal(command: String) {
            MurottalPlayerService.sendCommand(this@MainActivity, command)
        }

        @JavascriptInterface
        fun updateNativeMurottalOptions(speed: Float, repeatAyah: Boolean, autoAdvanceSurah: Boolean) {
            MurottalPlayerService.updateOptions(this@MainActivity, speed, repeatAyah, autoAdvanceSurah)
        }

        @JavascriptInterface
        fun openExternalUrl(url: String): Boolean {
            return try {
                val intent = Intent(Intent.ACTION_VIEW, Uri.parse(url)).apply {
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
                startActivity(intent)
                true
            } catch (_: Exception) {
                false
            }
        }

        private fun selectIndonesianVoice(engine: TextToSpeech, preferMale: Boolean): Pair<Voice?, Boolean> {
            val voices = try {
                engine.voices?.toList().orEmpty()
            } catch (_: Exception) {
                emptyList()
            }
            val idVoices = voices.filter { v ->
                val lang = v.locale?.language?.lowercase(Locale.ROOT) ?: ""
                lang == "id" || lang == "in"
            }
            if (idVoices.isEmpty()) return Pair(null, false)

            val maleTokens = listOf(
                "male", "pria", "laki", "ardi", "ardhi", "andika", "budi",
                "smtm", "m00", "m01", "x-idd", "x-ide", "-idd-", "-ide-"
            )
            val femaleTokens = listOf(
                "female", "wanita", "perempuan", "gadis", "damayanti",
                "smtf", "f00", "f01", "x-idc", "x-idf", "-idc-", "-idf-"
            )

            fun isExplicitMale(v: Voice): Boolean {
                val n = v.name.lowercase(Locale.ROOT)
                return maleTokens.any { n.contains(it) } && !femaleTokens.any { n.contains(it) }
            }

            fun isExplicitFemale(v: Voice): Boolean {
                val n = v.name.lowercase(Locale.ROOT)
                return femaleTokens.any { n.contains(it) }
            }

            if (preferMale) {
                val exactMale = idVoices
                    .filter { isExplicitMale(it) }
                    .sortedWith(compareBy<Voice> { it.isNetworkConnectionRequired }.thenByDescending { it.quality })
                    .firstOrNull()
                if (exactMale != null) return Pair(exactMale, true)

                val neutral = idVoices
                    .filter { !isExplicitFemale(it) }
                    .sortedWith(compareBy<Voice> { it.isNetworkConnectionRequired }.thenByDescending { it.quality })
                    .firstOrNull()
                if (neutral != null) return Pair(neutral, false)
            }

            val fallback = idVoices
                .sortedWith(compareBy<Voice> { it.isNetworkConnectionRequired }.thenByDescending { it.quality })
                .firstOrNull()
            return Pair(fallback, fallback?.let { isExplicitMale(it) } ?: false)
        }

        @JavascriptInterface
        fun speakText(text: String, langTag: String): Boolean {
            return speakTextStyled(text, langTag, "mc_tts", 0.88f, 1.0f, true)
        }

        @JavascriptInterface
        fun speakTextWithId(text: String, langTag: String, utteranceId: String): Boolean {
            return speakTextStyled(text, langTag, utteranceId, 0.88f, 1.0f, true)
        }

        @JavascriptInterface
        fun speakTextStyled(
            text: String,
            langTag: String,
            utteranceId: String,
            rate: Float,
            pitch: Float,
            preferMale: Boolean
        ): Boolean {
            val engine = tts
            if (!ttsReady || engine == null || text.isBlank()) return false
            val targetLocale = try {
                if (langTag.isNotBlank()) Locale.forLanguageTag(langTag) else Locale("id", "ID")
            } catch (_: Exception) {
                Locale("id", "ID")
            }
            return try {
                val res = engine.setLanguage(targetLocale)
                if (res == TextToSpeech.LANG_MISSING_DATA || res == TextToSpeech.LANG_NOT_SUPPORTED) {
                    engine.setLanguage(Locale("id", "ID"))
                }
                val isIndo = targetLocale.language.lowercase(Locale.ROOT) in listOf("id", "in")
                var effectivePitch = pitch.coerceIn(0.70f, 1.25f)
                if (isIndo) {
                    val (chosenVoice, isExplicitMale) = selectIndonesianVoice(engine, preferMale)
                    if (chosenVoice != null) {
                        try {
                            engine.voice = chosenVoice
                        } catch (_: Exception) {
                            // fallback to default language voice
                        }
                    }
                    if (preferMale) {
                        effectivePitch = if (isExplicitMale) {
                            (effectivePitch * 0.95f).coerceIn(0.75f, 1.15f)
                        } else {
                            (effectivePitch * 0.81f).coerceIn(0.70f, 1.05f)
                        }
                    }
                }
                engine.setSpeechRate(rate.coerceIn(0.65f, 1.30f))
                engine.setPitch(effectivePitch)
                val safeId = if (utteranceId.isNotBlank()) utteranceId else "mc_tts"
                engine.speak(text, TextToSpeech.QUEUE_FLUSH, null, safeId) == TextToSpeech.SUCCESS
            } catch (_: Exception) {
                false
            }
        }

        @JavascriptInterface
        fun stopSpeech() {
            try {
                tts?.stop()
            } catch (_: Exception) {
                // ignore
            }
        }

        @JavascriptInterface
        fun syncAutoGpsPreference(enabled: Boolean) {
            PrayerStorage.setAutoGpsEnabled(this@MainActivity, enabled)
            NotificationHelper.schedulePeriodicLocationSync(this@MainActivity)
        }

        @JavascriptInterface
        fun hasBackgroundLocationPermission(): Boolean {
            return LocationSyncReceiver.hasBackgroundLocationPermission(this@MainActivity)
        }

        @JavascriptInterface
        fun requestBackgroundLocationPermission() {
            runOnUiThread {
                try {
                    if (!LocationSyncReceiver.hasForegroundLocationPermission(this@MainActivity)) {
                        requestLocationPermission.launch(
                            arrayOf(
                                Manifest.permission.ACCESS_FINE_LOCATION,
                                Manifest.permission.ACCESS_COARSE_LOCATION
                            )
                        )
                        return@runOnUiThread
                    }
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q &&
                        !LocationSyncReceiver.hasBackgroundLocationPermission(this@MainActivity)
                    ) {
                        requestBackgroundLocationPermissionLauncher.launch(
                            Manifest.permission.ACCESS_BACKGROUND_LOCATION
                        )
                    } else {
                        openAppLocationSettings()
                    }
                } catch (_: Exception) {
                    openAppLocationSettings()
                }
            }
        }

        @JavascriptInterface
        fun getBgLocationDiagnosticsJson(): String {
            return buildBgLocationDiagnosticsJson()
        }

        @JavascriptInterface
        fun triggerBackgroundLocationSyncNow(): Boolean {
            return LocationSyncJobService.enqueueImmediate(
                this@MainActivity,
                forceFreshFix = true,
                source = "manual_test",
                forceIgnoreDistance = true
            )
        }

        @JavascriptInterface
        fun openAppLocationSettings() {
            runOnUiThread {
                try {
                    startActivity(
                        Intent(
                            Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
                            Uri.parse("package:$packageName")
                        )
                    )
                } catch (_: Exception) {
                    // ignore
                }
            }
        }

        @JavascriptInterface
        fun saveNativeMurottalAudio(qari: String, surahNum: Int, ayatNum: Int, base64Data: String): Boolean {
            return PrayerStorage.saveOfflineMurottalAudio(
                this@MainActivity,
                qari,
                surahNum,
                ayatNum,
                base64Data
            )
        }

        @JavascriptInterface
        fun hasNativeMurottalAudio(qari: String, surahNum: Int, ayatNum: Int): Boolean {
            return PrayerStorage.hasOfflineMurottalAudio(this@MainActivity, qari, surahNum, ayatNum)
        }

        @JavascriptInterface
        fun hasNotificationPolicyAccess(): Boolean {
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M) return true
            val nm = getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager
            return nm?.isNotificationPolicyAccessGranted == true
        }

        @JavascriptInterface
        fun openNotificationPolicySettings() {
            runOnUiThread {
                try {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                        startActivity(Intent(Settings.ACTION_NOTIFICATION_POLICY_ACCESS_SETTINGS))
                    } else {
                        openAppNotificationSettings()
                    }
                } catch (_: Exception) {
                    openAppNotificationSettings()
                }
            }
        }

        @JavascriptInterface
        fun requestFreshAndroidLocation(): Boolean {
            runOnUiThread {
                requestFreshAndroidLocationInternal(force = true)
            }
            return true
        }
    }
}
