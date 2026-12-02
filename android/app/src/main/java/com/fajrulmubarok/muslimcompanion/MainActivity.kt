package com.fajrulmubarok.muslimcompanion

import android.Manifest
import android.annotation.SuppressLint
import android.content.BroadcastReceiver
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.OpenableColumns
import android.util.Base64
import android.view.KeyEvent
import android.view.View
import android.view.ViewGroup
import android.webkit.GeolocationPermissions
import android.webkit.JavascriptInterface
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

class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView
    @Volatile
    private var volumeInterceptEnabled = false
    private var pendingGeoOrigin: String? = null
    private var pendingGeoCallback: GeolocationPermissions.Callback? = null
    private var pendingFileCallback: ValueCallback<Array<Uri>>? = null
    private var pendingAudioCopy = false
    private var customView: View? = null
    private var customViewCallback: WebChromeClient.CustomViewCallback? = null
    private var chromeClient: WebChromeClient? = null
    private lateinit var fullscreenContainer: FrameLayout

    private val adzanStoppedReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context?, intent: Intent?) {
            if (::webView.isInitialized) {
                webView.post {
                    webView.evaluateJavascript("window.dispatchEvent(new Event('nativeAdzanEnded'));", null)
                }
            }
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
            pendingFileCallback = null
            pendingAudioCopy = false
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
                            val targetFile = PrayerStorage.getCustomAdzanFile(this@MainActivity)
                            contentResolver.openInputStream(uri)?.use { input ->
                                targetFile.outputStream().use { output ->
                                    input.copyTo(output)
                                }
                            }
                            if (targetFile.exists() && targetFile.length() > 0L) {
                                PrayerStorage.setCustomAdzanName(this@MainActivity, fileName)
                                val quoted = JSONObject.quote(fileName)
                                webView.post {
                                    webView.evaluateJavascript(
                                        "window.dispatchEvent(new CustomEvent('nativeAdzanSaved',{detail:$quoted}));",
                                        null
                                    )
                                }
                            }
                        } catch (_: Exception) {
                            // ignore; WebView file input still handles fallback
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
            pendingGeoCallback?.invoke(pendingGeoOrigin, granted, false)
            pendingGeoOrigin = null
            pendingGeoCallback = null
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
            }
        }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        NotificationHelper.ensureChannels(this)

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
                    callback.invoke(origin, true, false)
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
                    fileChooserLauncher.launch(Intent.createChooser(openDocIntent, "Pilih File Audio Adzan"))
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

        val prefs = getSharedPreferences("MuslimCompanionPrefs", Context.MODE_PRIVATE)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
            !NotificationHelper.hasPermission(this) &&
            !prefs.getBoolean("asked_notif_once", false)
        ) {
            prefs.edit().putBoolean("asked_notif_once", true).apply()
            requestNotificationPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
        }
    }

    override fun onDestroy() {
        try {
            unregisterReceiver(adzanStoppedReceiver)
        } catch (_: Exception) {
            // ignore
        }
        super.onDestroy()
    }

    override fun onResume() {
        super.onResume()
        PrayerHomeWidgetProvider.updateAllWidgets(this)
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
            PrayerHomeWidgetProvider.updateAllWidgets(this@MainActivity)
        }

        @JavascriptInterface
        fun refreshWidget() {
            PrayerHomeWidgetProvider.updateAllWidgets(this@MainActivity)
        }

        @JavascriptInterface
        fun setVolumeKeyIntercept(enabled: Boolean) {
            volumeInterceptEnabled = enabled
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
        fun playNativeAdzan(label: String): Boolean {
            return AdzanPlayerService.startAdzan(
                this@MainActivity,
                "Adzan $label",
                "Mengumandangkan Adzan $label"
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
    }
}
