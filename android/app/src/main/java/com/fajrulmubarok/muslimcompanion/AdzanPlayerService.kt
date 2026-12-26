package com.fajrulmubarok.muslimcompanion

import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.media.AudioAttributes
import android.media.MediaPlayer
import android.media.RingtoneManager
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.PowerManager
import androidx.core.app.NotificationCompat
import androidx.core.app.ServiceCompat

class AdzanPlayerService : Service() {

    private var mediaPlayer: MediaPlayer? = null
    private val mainHandler = Handler(Looper.getMainLooper())
    private var fadeRunnable: Runnable? = null

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        if (intent?.action == ACTION_STOP) {
            stopPlaybackAndService()
            return START_NOT_STICKY
        }

        val title = intent?.getStringExtra(EXTRA_TITLE) ?: "Waktu Sholat Telah Tiba"
        val body = intent?.getStringExtra(EXTRA_BODY) ?: "Mengumandangkan Adzan..."
        val isSubuh = intent?.getBooleanExtra(EXTRA_IS_SUBUH, false) ?: false

        NotificationHelper.ensureChannels(this)

        val openIntent = Intent(this, MainActivity::class.java).apply {
            this.flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
        }
        val openPending = PendingIntent.getActivity(
            this,
            7001,
            openIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val stopIntent = Intent(this, AdzanPlayerService::class.java).apply {
            action = ACTION_STOP
        }
        val stopPending = PendingIntent.getService(
            this,
            7002,
            stopIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val notification = NotificationCompat.Builder(this, NotificationHelper.CHANNEL_ADZAN_PLAYBACK)
            .setSmallIcon(R.mipmap.ic_launcher)
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(NotificationCompat.BigTextStyle().bigText(body))
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setCategory(NotificationCompat.CATEGORY_ALARM)
            .setOngoing(true)
            .setContentIntent(openPending)
            .addAction(0, "Hentikan Adzan", stopPending)
            .build()

        val fgType = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK
        } else {
            0
        }
        ServiceCompat.startForeground(this, NOTIF_ID, notification, fgType)

        startAudioPlayback(isSubuh)
        return START_NOT_STICKY
    }

    private fun startFadeIn(player: MediaPlayer, targetVol: Float) {
        cancelFade()
        val fadeEnabled = PrayerStorage.load(this)?.adzanFadeIn ?: true
        if (!fadeEnabled) {
            try {
                player.setVolume(targetVol, targetVol)
            } catch (_: Exception) {
                // ignore
            }
            return
        }
        val steps = 20
        var step = 1
        val startVol = (targetVol * 0.1f).coerceIn(0.03f, targetVol)
        try {
            player.setVolume(startVol, startVol)
        } catch (_: Exception) {
            return
        }
        val r = object : Runnable {
            override fun run() {
                val mp = mediaPlayer ?: return
                if (mp !== player) return
                val frac = step.toFloat() / steps.toFloat()
                val vol = startVol + (targetVol - startVol) * frac
                try {
                    mp.setVolume(vol, vol)
                } catch (_: Exception) {
                    return
                }
                if (step < steps) {
                    step++
                    mainHandler.postDelayed(this, 500L)
                }
            }
        }
        fadeRunnable = r
        mainHandler.postDelayed(r, 500L)
    }

    private fun cancelFade() {
        fadeRunnable?.let { mainHandler.removeCallbacks(it) }
        fadeRunnable = null
    }

    private fun startAudioPlayback(isSubuh: Boolean) {
        MurottalPlayerService.sendCommand(this, "stop")
        releasePlayer()

        val subuhFile = PrayerStorage.getSubuhAdzanFile(this)
        val regularFile = PrayerStorage.getCustomAdzanFile(this)
        val chosenFile = when {
            isSubuh && subuhFile.exists() && subuhFile.length() > 0L -> subuhFile
            regularFile.exists() && regularFile.length() > 0L -> regularFile
            isSubuh && regularFile.exists() -> regularFile
            else -> null
        }

        val targetVolume = PrayerStorage.load(this)?.adzanVolume ?: 1.0f
        val fallbackUri: Uri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM)
            ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE)
            ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION)

        val player = MediaPlayer()
        try {
            player.setAudioAttributes(
                AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_ALARM)
                    .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                    .build()
            )
            player.setWakeMode(applicationContext, PowerManager.PARTIAL_WAKE_LOCK)
            if (chosenFile != null) {
                player.setDataSource(chosenFile.absolutePath)
            } else {
                player.setDataSource(this, fallbackUri)
            }
            player.isLooping = false
            player.setOnCompletionListener {
                stopPlaybackAndService()
            }
            player.setOnErrorListener { _, _, _ ->
                playFallbackTone(fallbackUri, targetVolume)
                true
            }
            player.prepare()
            mediaPlayer = player
            startFadeIn(player, targetVolume)
            player.start()
        } catch (_: Exception) {
            try {
                player.release()
            } catch (_: Exception) {
                // ignore
            }
            playFallbackTone(fallbackUri, targetVolume)
        }
    }

    private fun playFallbackTone(fallbackUri: Uri, targetVolume: Float) {
        releasePlayer()
        val mp = MediaPlayer()
        try {
            mp.setAudioAttributes(
                AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_ALARM)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                    .build()
            )
            mp.setDataSource(this, fallbackUri)
            mp.setOnCompletionListener { stopPlaybackAndService() }
            mp.setOnErrorListener { _, _, _ ->
                stopPlaybackAndService()
                true
            }
            mp.prepare()
            mediaPlayer = mp
            startFadeIn(mp, targetVolume)
            mp.start()
        } catch (_: Exception) {
            try {
                mp.release()
            } catch (_: Exception) {
                // ignore
            }
            stopPlaybackAndService()
        }
    }

    private fun releasePlayer() {
        cancelFade()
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

    private fun stopPlaybackAndService() {
        releasePlayer()
        sendBroadcast(Intent(ACTION_ADZAN_STOPPED).setPackage(packageName))
        ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE)
        stopSelf()
    }

    override fun onDestroy() {
        releasePlayer()
        sendBroadcast(Intent(ACTION_ADZAN_STOPPED).setPackage(packageName))
        super.onDestroy()
    }

    companion object {
        const val ACTION_PLAY = "com.fajrulmubarok.muslimcompanion.ACTION_PLAY_ADZAN"
        const val ACTION_STOP = "com.fajrulmubarok.muslimcompanion.ACTION_STOP_ADZAN"
        const val ACTION_ADZAN_STOPPED = "com.fajrulmubarok.muslimcompanion.ACTION_ADZAN_STOPPED"
        const val EXTRA_TITLE = "extra_title"
        const val EXTRA_BODY = "extra_body"
        const val EXTRA_IS_SUBUH = "extra_is_subuh"
        private const val NOTIF_ID = 6100

        fun startAdzan(context: Context, title: String, body: String, isSubuh: Boolean = false): Boolean {
            val intent = Intent(context, AdzanPlayerService::class.java).apply {
                action = ACTION_PLAY
                putExtra(EXTRA_TITLE, title)
                putExtra(EXTRA_BODY, body)
                putExtra(EXTRA_IS_SUBUH, isSubuh)
            }
            return try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    context.startForegroundService(intent)
                } else {
                    context.startService(intent)
                }
                true
            } catch (_: Exception) {
                NotificationHelper.showNotification(context, title, body, "adzan", 6101)
                false
            }
        }

        fun stopAdzan(context: Context) {
            val intent = Intent(context, AdzanPlayerService::class.java).apply {
                action = ACTION_STOP
            }
            try {
                context.startService(intent)
            } catch (_: Exception) {
                // ignore if service not running
            }
        }
    }
}
