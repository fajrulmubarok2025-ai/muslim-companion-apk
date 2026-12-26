package com.fajrulmubarok.muslimcompanion

import android.graphics.drawable.Icon
import android.os.Build
import android.service.quicksettings.Tile
import android.service.quicksettings.TileService
import androidx.annotation.RequiresApi

@RequiresApi(Build.VERSION_CODES.N)
class SilentPrayerTileService : TileService() {

    override fun onStartListening() {
        super.onStartListening()
        refreshTile()
    }

    override fun onClick() {
        super.onClick()
        val current = PrayerStorage.load(this)?.autoSilentPrayer ?: false
        val next = !current
        PrayerStorage.setAutoSilentPrayerEnabled(this, next)
        NotificationHelper.scheduleAllPrayerAlarms(this)
        refreshTile(next)
    }

    private fun refreshTile(forcedState: Boolean? = null) {
        val tile = qsTile ?: return
        val enabled = forcedState ?: (PrayerStorage.load(this)?.autoSilentPrayer ?: false)
        tile.icon = Icon.createWithResource(this, R.drawable.ic_notif_crescent)
        tile.label = getString(R.string.tile_silent_label)
        tile.state = if (enabled) Tile.STATE_ACTIVE else Tile.STATE_INACTIVE
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            tile.subtitle = if (enabled) "Aktif" else "Nonaktif"
        }
        tile.updateTile()
    }
}
