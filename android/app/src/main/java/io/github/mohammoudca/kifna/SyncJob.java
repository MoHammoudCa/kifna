package io.github.mohammoudca.kifna;

import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.ComponentName;
import android.content.Context;
import android.util.Log;

/** Looks for new moods every 15 minutes, and sends waiting ones as soon as there's signal. */
public final class SyncJob extends JobService {
    private static final int REGULAR = 1, WAITING = 2, UNDO_OVER = 3;

    static void everyQuarterHour(Context c) {
        JobScheduler jobs = c.getSystemService(JobScheduler.class);
        if (jobs.getPendingJob(REGULAR) != null) return;
        jobs.schedule(new JobInfo.Builder(REGULAR, new ComponentName(c, SyncJob.class))
            .setPeriodic(15 * 60_000).setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).setPersisted(true).build());
    }

    static void whenOnline(Context c) {
        c.getSystemService(JobScheduler.class).schedule(new JobInfo.Builder(WAITING, new ComponentName(c, SyncJob.class))
            .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).setPersisted(true).setBackoffCriteria(30_000, JobInfo.BACKOFF_POLICY_LINEAR).build());
    }

    /** Swaps Undo back for the refresh arrow when its time is up. */
    static void whenUndoEnds(Context c) {
        c.getSystemService(JobScheduler.class).schedule(new JobInfo.Builder(UNDO_OVER, new ComponentName(c, SyncJob.class))
            .setMinimumLatency(Moods.UNDO_FOR + 500).setOverrideDeadline(Moods.UNDO_FOR + 10_000).build());
    }

    static void stop(Context c) { c.getSystemService(JobScheduler.class).cancelAll(); }

    @Override public boolean onStartJob(JobParameters job) {
        Log.i("Kifna", "job " + job.getJobId());
        if (job.getJobId() == UNDO_OVER) {
            MoodWidget.draw(this);
            return false;
        }
        new Thread(() -> {
            boolean done = new Moods(this).sync();
            MoodWidget.draw(this);
            jobFinished(job, !done && job.getJobId() == WAITING);
        }).start();
        return true;
    }

    @Override public boolean onStopJob(JobParameters job) { return job.getJobId() == WAITING; }
}
