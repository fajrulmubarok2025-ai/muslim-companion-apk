package com.fajrulmubarok.muslimcompanion

import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.media.AudioAttributes
import android.media.AudioFocusRequest
import android.media.AudioManager
import android.media.MediaPlayer
import android.media.PlaybackParams
import android.os.Build
import android.os.IBinder
import android.os.PowerManager
import android.support.v4.media.MediaMetadataCompat
import android.support.v4.media.session.MediaSessionCompat
import android.support.v4.media.session.PlaybackStateCompat
import androidx.core.app.NotificationCompat
import androidx.core.app.ServiceCompat
import androidx.media.app.NotificationCompat as MediaNotificationCompat
import androidx.media.session.MediaButtonReceiver
import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.Executors

data class MurottalTrack(
    val url: String,
    val surahNum: Int,
    val surahName: String,
    val totalAyat: Int,
    val ayatNum: Int
)

class MurottalPlayerService : Service() {

    private var mediaPlayer: MediaPlayer? = null
    private var mediaSession: MediaSessionCompat? = null
    private var audioManager: AudioManager? = null
    private var focusRequest: AudioFocusRequest? = null
    private val ioExecutor = Executors.newSingleThreadExecutor()

    private var queue: MutableList<MurottalTrack> = mutableListOf()
    private var currentIndex: Int = -1
    private var juzNum: Int = 0
    private var playbackSpeed: Float = 1.0f
    private var qariCode: String = "05"
    private var repeatAyah: Boolean = false
    private var autoAdvanceSurah: Boolean = true
    private var isPausedState: Boolean = false
    @Volatile
    private var sessionToken: Int = 0

    private val focusChangeListener = AudioManager.OnAudioFocusChangeListener { focusChange ->
        when (focusChange) {
            AudioManager.AUDIOFOCUS_LOSS -> pausePlayback()
            AudioManager.AUDIOFOCUS_LOSS_TRANSIENT -> pausePlayback()
            AudioManager.AUDIOFOCUS_LOSS_TRANSIENT_CAN_DUCK -> {
                try {
                    mediaPlayer?.setVolume(0.3f, 0.3f)
                } catch (_: Exception) {
                    // ignore
                }
            }
            AudioManager.AUDIOFOCUS_GAIN -> {
                try {
                    mediaPlayer?.setVolume(1.0f, 1.0f)
                } catch (_: Exception) {
                    // ignore
                }
            }
        }
    }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        audioManager = getSystemService(Context.AUDIO_SERVICE) as? AudioManager
        mediaSession = MediaSessionCompat(this, "MuslimCompanionMurottal").apply {
            setCallback(object : MediaSessionCompat.Callback() {
                override fun onPlay() {
                    resumePlayback()
                }

                override fun onPause() {
                    pausePlayback()
                }

                override fun onSkipToNext() {
                    playNextTrack()
                }

                override fun onSkipToPrevious() {
                    playPrevTrack()
                }

                override fun onStop() {
                    stopPlaybackAndService(0)
                }
            })
            isActive = true
        }
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        NotificationHelper.ensureChannels(this)
        if (intent?.action == Intent.ACTION_MEDIA_BUTTON) {
            MediaButtonReceiver.handleIntent(mediaSession, intent)
            return START_NOT_STICKY
        }
        when (intent?.action) {
            ACTION_STOP -> {
                stopPlaybackAndService(0)
                return START_NOT_STICKY
            }
            ACTION_PAUSE -> {
                pausePlayback()
                return START_NOT_STICKY
            }
            ACTION_RESUME -> {
                resumePlayback()
                return START_NOT_STICKY
            }
            ACTION_TOGGLE -> {
                if (isPausedState) resumePlayback() else pausePlayback()
                return START_NOT_STICKY
            }
            ACTION_NEXT -> {
                playNextTrack()
                return START_NOT_STICKY
            }
            ACTION_PREV -> {
                playPrevTrack()
                return START_NOT_STICKY
            }
            ACTION_UPDATE_OPTS -> {
                val spd = intent.getFloatExtra(EXTRA_SPEED, playbackSpeed).coerceIn(0.75f, 1.5f)
                repeatAyah = intent.getBooleanExtra(EXTRA_REPEAT, repeatAyah)
                autoAdvanceSurah = intent.getBooleanExtra(EXTRA_AUTO_SURAH, autoAdvanceSurah)
                if (spd != playbackSpeed) {
                    playbackSpeed = spd
                    applySpeed(mediaPlayer)
                }
                return START_NOT_STICKY
            }
            ACTION_PLAY_QUEUE -> {
                val jsonStr = intent.getStringExtra(EXTRA_QUEUE_JSON) ?: "[]"
                val startIdx = intent.getIntExtra(EXTRA_START_INDEX, 0)
                juzNum = intent.getIntExtra(EXTRA_JUZ_NUM, 0)
                playbackSpeed = intent.getFloatExtra(EXTRA_SPEED, 1.0f).coerceIn(0.75f, 1.5f)
                qariCode = intent.getStringExtra(EXTRA_QARI) ?: "05"
                repeatAyah = intent.getBooleanExtra(EXTRA_REPEAT, false)
                autoAdvanceSurah = intent.getBooleanExtra(EXTRA_AUTO_SURAH, true)

                val parsed = parseQueueJson(jsonStr)
                if (parsed.isEmpty()) {
                    stopPlaybackAndService(0)
                    return START_NOT_STICKY
                }
                queue = parsed
                val safeIdx = startIdx.coerceIn(0, queue.size - 1)
                startForegroundWithTrack(queue[safeIdx], paused = false)
                playTrackAt(safeIdx)
                return START_NOT_STICKY
            }
        }
        return START_NOT_STICKY
    }

    private fun parseQueueJson(jsonStr: String): MutableList<MurottalTrack> {
        val list = mutableListOf<MurottalTrack>()
        try {
            val arr = JSONArray(jsonStr)
            for (i in 0 until arr.length()) {
                val obj = arr.optJSONObject(i) ?: continue
                val url = obj.optString("url", "")
                if (url.isBlank()) continue
                list.add(
                    MurottalTrack(
                        url = url,
                        surahNum = obj.optInt("surahNum", 1),
                        surahName = obj.optString("surahName", "Al-Qur'an"),
                        totalAyat = obj.optInt("totalAyat", 1),
                        ayatNum = obj.optInt("ayatNum", 1)
                    )
                )
            }
        } catch (_: Exception) {
            // ignore
        }
        return list
    }

    private fun requestAudioFocus() {
        val am = audioManager ?: return
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                val req = AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN)
                    .setAudioAttributes(
                        AudioAttributes.Builder()
                            .setUsage(AudioAttributes.USAGE_MEDIA)
                            .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                            .build()
                    )
                    .setOnAudioFocusChangeListener(focusChangeListener)
                    .build()
                focusRequest = req
                am.requestAudioFocus(req)
            } else {
                @Suppress("DEPRECATION")
                am.requestAudioFocus(focusChangeListener, AudioManager.STREAM_MUSIC, AudioManager.AUDIOFOCUS_GAIN)
            }
        } catch (_: Exception) {
            // ignore
        }
    }

    private fun abandonAudioFocus() {
        val am = audioManager ?: return
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                focusRequest?.let { am.abandonAudioFocusRequest(it) }
            } else {
                @Suppress("DEPRECATION")
                am.abandonAudioFocus(focusChangeListener)
            }
        } catch (_: Exception) {
            // ignore
        }
    }

    private fun applySpeed(mp: MediaPlayer?) {
        if (mp == null || Build.VERSION.SDK_INT < Build.VERSION_CODES.M) return
        try {
            val wasPlaying = mp.isPlaying
            val params = PlaybackParams().setSpeed(playbackSpeed)
            mp.playbackParams = params
            if (!wasPlaying && isPausedState && mp.isPlaying) {
                mp.pause()
            }
        } catch (_: Exception) {
            // ignore on unsupported codecs
        }
    }

    private fun playTrackAt(index: Int) {
        if (index < 0 || index >= queue.size) {
            stopPlaybackAndService(0)
            return
        }
        val track = queue[index]
        if (juzNum in 1..30 && isPastJuzEnd(juzNum, track.surahNum, track.ayatNum)) {
            stopPlaybackAndService(juzNum)
            return
        }

        val token = ++sessionToken
        currentIndex = index
        isPausedState = false
        releasePlayer()
        requestAudioFocus()
        updateMediaSession(track, PlaybackStateCompat.STATE_BUFFERING)
        startForegroundWithTrack(track, paused = false)
        broadcastState("loading", track, 0)

        val mp = MediaPlayer()
        try {
            mp.setAudioAttributes(
                AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_MEDIA)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                    .build()
            )
            mp.setWakeMode(applicationContext, PowerManager.PARTIAL_WAKE_LOCK)
            val offlineFile = PrayerStorage.getOfflineMurottalFile(
                applicationContext,
                qariCode,
                track.surahNum,
                track.ayatNum
            )
            if (offlineFile.exists() && offlineFile.length() > 0L) {
                mp.setDataSource(offlineFile.absolutePath)
            } else {
                mp.setDataSource(track.url)
            }
            mp.setOnPreparedListener { preparedMp ->
                if (token != sessionToken) {
                    try {
                        preparedMp.release()
                    } catch (_: Exception) {
                        // ignore
                    }
                    return@setOnPreparedListener
                }
                mediaPlayer = preparedMp
                applySpeed(preparedMp)
                preparedMp.start()
                isPausedState = false
                updateMediaSession(track, PlaybackStateCompat.STATE_PLAYING)
                startForegroundWithTrack(track, paused = false)
                broadcastState("playing", track, 0)
            }
            mp.setOnCompletionListener {
                if (token != sessionToken) return@setOnCompletionListener
                if (repeatAyah) {
                    playTrackAt(currentIndex)
                } else {
                    playNextTrack()
                }
            }
            mp.setOnErrorListener { _, _, _ ->
                if (token == sessionToken) {
                    broadcastState("error", track, 0)
                    stopPlaybackAndService(0)
                }
                true
            }
            mediaPlayer = mp
            mp.prepareAsync()
        } catch (_: Exception) {
            try {
                mp.release()
            } catch (_: Exception) {
                // ignore
            }
            broadcastState("error", track, 0)
            stopPlaybackAndService(0)
        }
    }

    private fun pausePlayback() {
        val mp = mediaPlayer ?: return
        try {
            if (mp.isPlaying) mp.pause()
            isPausedState = true
            val track = queue.getOrNull(currentIndex)
            if (track != null) {
                updateMediaSession(track, PlaybackStateCompat.STATE_PAUSED)
                startForegroundWithTrack(track, paused = true)
                broadcastState("paused", track, 0)
            }
        } catch (_: Exception) {
            // ignore
        }
    }

    private fun resumePlayback() {
        val mp = mediaPlayer ?: return
        try {
            requestAudioFocus()
            mp.start()
            isPausedState = false
            val track = queue.getOrNull(currentIndex)
            if (track != null) {
                updateMediaSession(track, PlaybackStateCompat.STATE_PLAYING)
                startForegroundWithTrack(track, paused = false)
                broadcastState("playing", track, 0)
            }
        } catch (_: Exception) {
            // ignore
        }
    }

    private fun playPrevTrack() {
        if (currentIndex > 0) {
            playTrackAt(currentIndex - 1)
        }
    }

    private fun playNextTrack() {
        val curTrack = queue.getOrNull(currentIndex)
        if (curTrack == null) {
            stopPlaybackAndService(0)
            return
        }
        val nextIdx = currentIndex + 1
        if (nextIdx < queue.size) {
            val nextTrack = queue[nextIdx]
            if (juzNum in 1..30 && isPastJuzEnd(juzNum, nextTrack.surahNum, nextTrack.ayatNum)) {
                stopPlaybackAndService(juzNum)
                return
            }
            playTrackAt(nextIdx)
            return
        }

        // End of current Surah
        val shouldAdvance = juzNum in 1..30 || autoAdvanceSurah
        if (!shouldAdvance) {
            stopPlaybackAndService(0)
            return
        }

        val nextSurahNum = curTrack.surahNum + 1
        if (juzNum in 1..30 && isPastJuzEnd(juzNum, nextSurahNum, 1)) {
            stopPlaybackAndService(juzNum)
            return
        }
        if (nextSurahNum > 114) {
            stopPlaybackAndService(0)
            return
        }

        val token = ++sessionToken
        broadcastState("loading", curTrack, 0)
        ioExecutor.execute {
            var nextQueue = fetchSurahTracksFromApi(nextSurahNum, qariCode)
            if (token != sessionToken) return@execute
            if (nextQueue.isEmpty()) {
                val offlineTracks = mutableListOf<MurottalTrack>()
                var ayatCursor = 1
                while (ayatCursor <= 286) {
                    val offlineFile = PrayerStorage.getOfflineMurottalFile(
                        applicationContext,
                        qariCode,
                        nextSurahNum,
                        ayatCursor
                    )
                    if (!offlineFile.exists() || offlineFile.length() <= 0L) break
                    offlineTracks.add(
                        MurottalTrack(
                            url = offlineFile.absolutePath,
                            surahNum = nextSurahNum,
                            surahName = "Surat $nextSurahNum",
                            totalAyat = ayatCursor,
                            ayatNum = ayatCursor
                        )
                    )
                    ayatCursor++
                }
                if (offlineTracks.isNotEmpty()) {
                    val total = offlineTracks.size
                    nextQueue = offlineTracks.map { it.copy(totalAyat = total) }.toMutableList()
                }
            }
            if (nextQueue.isEmpty()) {
                stopPlaybackAndService(0)
                return@execute
            }
            queue = nextQueue
            playTrackAt(0)
        }
    }

    private fun fetchSurahTracksFromApi(surahNum: Int, qari: String): MutableList<MurottalTrack> {
        val result = mutableListOf<MurottalTrack>()
        var conn: HttpURLConnection? = null
        try {
            conn = (URL("https://equran.id/api/v2/surat/$surahNum").openConnection() as HttpURLConnection).apply {
                connectTimeout = 8000
                readTimeout = 8000
                requestMethod = "GET"
            }
            if (conn.responseCode != 200) return result
            val body = conn.inputStream.bufferedReader().use { it.readText() }
            val data = JSONObject(body).optJSONObject("data") ?: return result
            val surahName = data.optString("namaLatin", "Surat $surahNum")
            val totalAyat = data.optInt("jumlahAyat", 1)
            val ayats = data.optJSONArray("ayat") ?: return result
            for (i in 0 until ayats.length()) {
                val a = ayats.optJSONObject(i) ?: continue
                val audioObj = a.optJSONObject("audio") ?: continue
                val url = audioObj.optString(qari, "").ifBlank { audioObj.optString("05", "") }
                if (url.isBlank()) continue
                result.add(
                    MurottalTrack(
                        url = url,
                        surahNum = surahNum,
                        surahName = surahName,
                        totalAyat = totalAyat,
                        ayatNum = a.optInt("nomorAyat", i + 1)
                    )
                )
            }
        } catch (_: Exception) {
            // ignore network failure
        } finally {
            conn?.disconnect()
        }
        return result
    }

    private fun updateMediaSession(track: MurottalTrack?, state: Int) {
        val session = mediaSession ?: return
        try {
            val actions = PlaybackStateCompat.ACTION_PLAY or
                PlaybackStateCompat.ACTION_PAUSE or
                PlaybackStateCompat.ACTION_PLAY_PAUSE or
                PlaybackStateCompat.ACTION_SKIP_TO_NEXT or
                PlaybackStateCompat.ACTION_SKIP_TO_PREVIOUS or
                PlaybackStateCompat.ACTION_STOP
            val pos = try {
                mediaPlayer?.currentPosition?.toLong() ?: 0L
            } catch (_: Exception) {
                0L
            }
            session.setPlaybackState(
                PlaybackStateCompat.Builder()
                    .setActions(actions)
                    .setState(state, pos, playbackSpeed)
                    .build()
            )
            if (track != null) {
                val title = if (juzNum in 1..30) {
                    "Juz $juzNum · QS. ${track.surahName} : Ayat ${track.ayatNum}"
                } else {
                    "QS. ${track.surahName} : Ayat ${track.ayatNum}/${track.totalAyat}"
                }
                val qariLabel = QARI_NAMES[qariCode] ?: "Murottal Al-Qur'an"
                session.setMetadata(
                    MediaMetadataCompat.Builder()
                        .putString(MediaMetadataCompat.METADATA_KEY_TITLE, title)
                        .putString(MediaMetadataCompat.METADATA_KEY_ARTIST, qariLabel)
                        .putString(MediaMetadataCompat.METADATA_KEY_ALBUM, "Muslim Companion")
                        .build()
                )
            }
            session.isActive = state != PlaybackStateCompat.STATE_STOPPED
        } catch (_: Exception) {
            // ignore
        }
    }

    private fun startForegroundWithTrack(track: MurottalTrack, paused: Boolean) {
        val openIntent = Intent(this, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
        }
        val openPending = PendingIntent.getActivity(
            this,
            8101,
            openIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val prevPending = PendingIntent.getService(
            this, 8102,
            Intent(this, MurottalPlayerService::class.java).apply { action = ACTION_PREV },
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        val togglePending = PendingIntent.getService(
            this, 8103,
            Intent(this, MurottalPlayerService::class.java).apply { action = ACTION_TOGGLE },
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        val nextPending = PendingIntent.getService(
            this, 8104,
            Intent(this, MurottalPlayerService::class.java).apply { action = ACTION_NEXT },
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        val stopPending = PendingIntent.getService(
            this, 8105,
            Intent(this, MurottalPlayerService::class.java).apply { action = ACTION_STOP },
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val title = if (juzNum in 1..30) {
            "Juz $juzNum · QS. ${track.surahName} : Ayat ${track.ayatNum}"
        } else {
            "QS. ${track.surahName} : Ayat ${track.ayatNum}/${track.totalAyat}"
        }
        val qariLabel = QARI_NAMES[qariCode] ?: "Murottal"
        val body = if (paused) "Dijeda · $qariLabel" else "$qariLabel · Kontrol headset & layar kunci aktif"

        val mediaStyle = MediaNotificationCompat.MediaStyle()
            .setMediaSession(mediaSession?.sessionToken)
            .setShowActionsInCompactView(0, 1, 2)
            .setShowCancelButton(true)
            .setCancelButtonIntent(stopPending)

        val notification = NotificationCompat.Builder(this, NotificationHelper.CHANNEL_MUROTTAL_PLAYBACK)
            .setSmallIcon(R.mipmap.ic_launcher)
            .setContentTitle(title)
            .setContentText(body)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setCategory(NotificationCompat.CATEGORY_TRANSPORT)
            .setOngoing(!paused)
            .setOnlyAlertOnce(true)
            .setContentIntent(openPending)
            .setStyle(mediaStyle)
            .addAction(android.R.drawable.ic_media_previous, "Prev", prevPending)
            .addAction(
                if (paused) android.R.drawable.ic_media_play else android.R.drawable.ic_media_pause,
                if (paused) "Lanjut" else "Jeda",
                togglePending
            )
            .addAction(android.R.drawable.ic_media_next, "Next", nextPending)
            .addAction(android.R.drawable.ic_menu_close_clear_cancel, "Stop", stopPending)
            .build()

        val fgType = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK
        } else {
            0
        }
        ServiceCompat.startForeground(this, NOTIF_ID, notification, fgType)
    }

    private fun releasePlayer() {
        mediaPlayer?.let { mp ->
            try {
                if (mp.isPlaying) mp.stop()
            } catch (_: Exception) {
                // ignore
            }
            try {
                mp.release()
            } catch (_: Exception) {
                // ignore
            }
        }
        mediaPlayer = null
    }

    private fun broadcastState(status: String, track: MurottalTrack?, completedJuzNum: Int) {
        val intent = Intent(ACTION_STATE_CHANGED).apply {
            setPackage(packageName)
            putExtra("status", status)
            putExtra("surahNum", track?.surahNum ?: 0)
            putExtra("surahName", track?.surahName ?: "")
            putExtra("ayatNum", track?.ayatNum ?: 0)
            putExtra("totalAyat", track?.totalAyat ?: 0)
            putExtra("juzNum", juzNum)
            putExtra("completedJuzNum", completedJuzNum)
        }
        sendBroadcast(intent)
    }

    private fun stopPlaybackAndService(completedJuzNum: Int) {
        sessionToken++
        val lastTrack = queue.getOrNull(currentIndex)
        releasePlayer()
        abandonAudioFocus()
        updateMediaSession(lastTrack, PlaybackStateCompat.STATE_STOPPED)
        isPausedState = false
        currentIndex = -1
        queue.clear()
        broadcastState("stopped", lastTrack, completedJuzNum)
        ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE)
        stopSelf()
    }

    override fun onDestroy() {
        sessionToken++
        releasePlayer()
        abandonAudioFocus()
        mediaSession?.isActive = false
        mediaSession?.release()
        mediaSession = null
        ioExecutor.shutdownNow()
        super.onDestroy()
    }

    companion object {
        const val ACTION_PLAY_QUEUE = "com.fajrulmubarok.muslimcompanion.MUROTTAL_PLAY_QUEUE"
        const val ACTION_PAUSE = "com.fajrulmubarok.muslimcompanion.MUROTTAL_PAUSE"
        const val ACTION_RESUME = "com.fajrulmubarok.muslimcompanion.MUROTTAL_RESUME"
        const val ACTION_TOGGLE = "com.fajrulmubarok.muslimcompanion.MUROTTAL_TOGGLE"
        const val ACTION_NEXT = "com.fajrulmubarok.muslimcompanion.MUROTTAL_NEXT"
        const val ACTION_PREV = "com.fajrulmubarok.muslimcompanion.MUROTTAL_PREV"
        const val ACTION_STOP = "com.fajrulmubarok.muslimcompanion.MUROTTAL_STOP"
        const val ACTION_UPDATE_OPTS = "com.fajrulmubarok.muslimcompanion.MUROTTAL_UPDATE_OPTS"
        const val ACTION_STATE_CHANGED = "com.fajrulmubarok.muslimcompanion.MUROTTAL_STATE_CHANGED"

        const val EXTRA_QUEUE_JSON = "extra_queue_json"
        const val EXTRA_START_INDEX = "extra_start_index"
        const val EXTRA_JUZ_NUM = "extra_juz_num"
        const val EXTRA_SPEED = "extra_speed"
        const val EXTRA_QARI = "extra_qari"
        const val EXTRA_REPEAT = "extra_repeat"
        const val EXTRA_AUTO_SURAH = "extra_auto_surah"
        private const val NOTIF_ID = 6200

        private val QARI_NAMES = mapOf(
            "01" to "Abdullah Al-Juhany",
            "02" to "Abdul Muhsin Al-Qasim",
            "03" to "Abdurrahman As-Sudais",
            "04" to "Ibrahim Al-Dossari",
            "05" to "Misyari Rasyid Alafasy",
            "06" to "Yasser Al-Dosari"
        )

        private val JUZ_STARTS = arrayOf(
            1 to 1, 2 to 142, 2 to 253, 3 to 93, 4 to 24,
            4 to 148, 5 to 83, 6 to 111, 7 to 88, 8 to 41,
            9 to 93, 11 to 6, 12 to 53, 15 to 1, 17 to 1,
            18 to 75, 21 to 1, 23 to 1, 25 to 21, 27 to 56,
            29 to 46, 33 to 31, 36 to 28, 39 to 32, 41 to 47,
            46 to 1, 51 to 31, 58 to 1, 67 to 1, 78 to 1
        )

        fun isPastJuzEnd(juzNum: Int, surahNum: Int, ayatNum: Int): Boolean {
            if (juzNum >= 30) return surahNum > 114 || (surahNum == 114 && ayatNum > 6)
            val next = JUZ_STARTS[juzNum]
            return surahNum > next.first || (surahNum == next.first && ayatNum >= next.second)
        }

        fun playQueue(
            context: Context,
            queueJson: String,
            startIndex: Int,
            juzNum: Int,
            speed: Float,
            qariCode: String,
            repeatAyah: Boolean,
            autoAdvanceSurah: Boolean
        ): Boolean {
            val intent = Intent(context, MurottalPlayerService::class.java).apply {
                action = ACTION_PLAY_QUEUE
                putExtra(EXTRA_QUEUE_JSON, queueJson)
                putExtra(EXTRA_START_INDEX, startIndex)
                putExtra(EXTRA_JUZ_NUM, juzNum)
                putExtra(EXTRA_SPEED, speed)
                putExtra(EXTRA_QARI, qariCode)
                putExtra(EXTRA_REPEAT, repeatAyah)
                putExtra(EXTRA_AUTO_SURAH, autoAdvanceSurah)
            }
            return try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    context.startForegroundService(intent)
                } else {
                    context.startService(intent)
                }
                true
            } catch (_: Exception) {
                false
            }
        }

        fun sendCommand(context: Context, command: String) {
            val act = when (command) {
                "pause" -> ACTION_PAUSE
                "resume" -> ACTION_RESUME
                "toggle" -> ACTION_TOGGLE
                "next" -> ACTION_NEXT
                "prev" -> ACTION_PREV
                else -> ACTION_STOP
            }
            try {
                context.startService(Intent(context, MurottalPlayerService::class.java).apply { action = act })
            } catch (_: Exception) {
                // ignore if not running
            }
        }

        fun updateOptions(context: Context, speed: Float, repeatAyah: Boolean, autoAdvanceSurah: Boolean) {
            try {
                val intent = Intent(context, MurottalPlayerService::class.java).apply {
                    action = ACTION_UPDATE_OPTS
                    putExtra(EXTRA_SPEED, speed)
                    putExtra(EXTRA_REPEAT, repeatAyah)
                    putExtra(EXTRA_AUTO_SURAH, autoAdvanceSurah)
                }
                context.startService(intent)
            } catch (_: Exception) {
                // ignore if not running
            }
        }
    }
}
