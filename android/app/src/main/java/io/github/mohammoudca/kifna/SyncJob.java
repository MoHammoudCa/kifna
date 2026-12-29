package io.github.mohammoudca.kifna;

import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.ComponentName;
import android.content.Context;

/** Looks for new moods every 15 minutes, and sends waiting ones as soon as there's signal. */
public final class SyncJob extends JobService {
    private static final int REGULAR = 1, WAITING = 2;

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

    static void stop(Context c) { c.getSystemService(JobScheduler.class).cancelAll(); }

    @Override public boolean onStartJob(JobParameters job) {
        new Thread(() -> {
            boolean done = new Moods(this).sync();
            MoodWidget.draw(this);
            jobFinished(job, !done && job.getJobId() == WAITING);
        }).start();
        return true;
    }

    @Override public boolean onStopJob(JobParameters job) { return job.getJobId() == WAITING; }
}
