package com.fajrulmubarok.muslimcompanion

import android.app.job.JobInfo
import android.app.job.JobParameters
import android.app.job.JobScheduler
import android.app.job.JobService
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.location.Location
import android.os.Build
import android.os.PersistableBundle
import java.util.concurrent.Executors

class LocationSyncJobService : JobService() {

    companion object {
        private const val JOB_ID_PERIODIC = 7901
        private const val JOB_ID_IMMEDIATE = 7902
        private const val PERIODIC_INTERVAL_MS = 15L * 60_000L
        private const val EXTRA_FORCE_FRESH = "forceFreshFix"
        private const val EXTRA_FORCE_DISTANCE = "forceIgnoreDistance"
        private const val EXTRA_SOURCE = "source"
        private const val EXTRA_HAS_LOC = "hasDeliveredLoc"
        private const val EXTRA_LOC_LAT = "deliveredLat"
        private const val EXTRA_LOC_LON = "deliveredLon"
        private const val EXTRA_LOC_ACC = "deliveredAcc"
        private const val EXTRA_LOC_TIME = "deliveredTime"

        const val ACTION_BG_LOCATION_DIAGNOSTICS =
            "com.fajrulmubarok.muslimcompanion.ACTION_BG_LOCATION_DIAGNOSTICS"

        private val jobExecutor = Executors.newSingleThreadExecutor()

        fun schedulePeriodic(context: Context) {
            val appCtx = context.applicationContext
            val scheduler = appCtx.getSystemService(Context.JOB_SCHEDULER_SERVICE) as? JobScheduler
                ?: return
            if (!PrayerStorage.isAutoGpsEnabled(appCtx)) {
                cancelAll(appCtx)
                return
            }

            // Avoid resetting the periodic timer if already scheduled with matching id
            val alreadyScheduled = try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                    scheduler.getPendingJob(JOB_ID_PERIODIC) != null
                } else {
                    scheduler.allPendingJobs.any { it.id == JOB_ID_PERIODIC }
                }
            } catch (_: Throwable) {
                false
            }
            if (alreadyScheduled) return

            val component = ComponentName(appCtx, LocationSyncJobService::class.java)
            val extras = PersistableBundle().apply {
                putInt(EXTRA_FORCE_FRESH, 1)
                putInt(EXTRA_FORCE_DISTANCE, 0)
                putString(EXTRA_SOURCE, "job_periodic")
            }
            val builder = JobInfo.Builder(JOB_ID_PERIODIC, component)
                .setRequiredNetworkType(JobInfo.NETWORK_TYPE_NONE)
                .setPersisted(true)
                .setExtras(extras)

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                builder.setPeriodic(PERIODIC_INTERVAL_MS, 5L * 60_000L)
            } else {
                builder.setPeriodic(PERIODIC_INTERVAL_MS)
            }

            try {
                scheduler.schedule(builder.build())
            } catch (_: Throwable) {
                // ignore OEM JobScheduler limits
            }
        }

        fun enqueueImmediate(
            context: Context,
            forceFreshFix: Boolean = true,
            source: String = "job_now",
            forceIgnoreDistance: Boolean = false,
            deliveredLocation: Location? = null
        ): Boolean {
            val appCtx = context.applicationContext
            val scheduler = appCtx.getSystemService(Context.JOB_SCHEDULER_SERVICE) as? JobScheduler
                ?: return false
            if (!PrayerStorage.isAutoGpsEnabled(appCtx) && !forceIgnoreDistance) return false

            val component = ComponentName(appCtx, LocationSyncJobService::class.java)
            val extras = PersistableBundle().apply {
                putInt(EXTRA_FORCE_FRESH, if (forceFreshFix) 1 else 0)
                putInt(EXTRA_FORCE_DISTANCE, if (forceIgnoreDistance) 1 else 0)
                putString(EXTRA_SOURCE, source)
                if (deliveredLocation != null) {
                    putInt(EXTRA_HAS_LOC, 1)
                    putDouble(EXTRA_LOC_LAT, deliveredLocation.latitude)
                    putDouble(EXTRA_LOC_LON, deliveredLocation.longitude)
                    putDouble(EXTRA_LOC_ACC, deliveredLocation.accuracy.toDouble())
                    putLong(EXTRA_LOC_TIME, deliveredLocation.time)
                } else {
                    putInt(EXTRA_HAS_LOC, 0)
                }
            }
            val builder = JobInfo.Builder(JOB_ID_IMMEDIATE, component)
                .setRequiredNetworkType(JobInfo.NETWORK_TYPE_NONE)
                .setMinimumLatency(0L)
                .setOverrideDeadline(5_000L)
                .setExtras(extras)

            return try {
                scheduler.schedule(builder.build()) == JobScheduler.RESULT_SUCCESS
            } catch (_: Throwable) {
                false
            }
        }

        fun cancelAll(context: Context) {
            val appCtx = context.applicationContext
            val scheduler = appCtx.getSystemService(Context.JOB_SCHEDULER_SERVICE) as? JobScheduler
                ?: return
            try {
                scheduler.cancel(JOB_ID_PERIODIC)
                scheduler.cancel(JOB_ID_IMMEDIATE)
            } catch (_: Throwable) {
                // ignore
            }
        }
    }

    @Volatile
    private var cancelled = false

    override fun onStartJob(params: JobParameters?): Boolean {
        val jobParams = params ?: return false
        cancelled = false
        val appCtx = applicationContext
        val extras = jobParams.extras
        val forceFresh = (extras.getInt(EXTRA_FORCE_FRESH, 1)) == 1
        val forceDist = (extras.getInt(EXTRA_FORCE_DISTANCE, 0)) == 1
        val source = extras.getString(EXTRA_SOURCE, "job") ?: "job"
        val delivered = if (extras.getInt(EXTRA_HAS_LOC, 0) == 1) {
            Location("delivered").apply {
                latitude = extras.getDouble(EXTRA_LOC_LAT, 0.0)
                longitude = extras.getDouble(EXTRA_LOC_LON, 0.0)
                accuracy = extras.getDouble(EXTRA_LOC_ACC, 50.0).toFloat()
                time = extras.getLong(EXTRA_LOC_TIME, System.currentTimeMillis())
            }
        } else {
            null
        }

        jobExecutor.execute {
            try {
                if (!cancelled) {
                    LocationSyncReceiver.runSyncBlocking(
                        context = appCtx,
                        deliveredLocation = delivered,
                        forceFreshFix = forceFresh,
                        source = source,
                        forceIgnoreDistance = forceDist
                    )
                    appCtx.sendBroadcast(
                        Intent(ACTION_BG_LOCATION_DIAGNOSTICS).apply {
                            setPackage(appCtx.packageName)
                        }
                    )
                }
            } catch (_: Throwable) {
                // ignore background job error
            } finally {
                try {
                    jobFinished(jobParams, false)
                } catch (_: Throwable) {
                    // ignore
                }
            }
        }
        return true
    }

    override fun onStopJob(params: JobParameters?): Boolean {
        cancelled = true
        return true
    }
}
