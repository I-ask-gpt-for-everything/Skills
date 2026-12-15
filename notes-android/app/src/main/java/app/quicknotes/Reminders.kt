package app.quicknotes

import android.Manifest
import android.app.AlarmManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale

object Reminders {
    private const val CHANNEL = "reminders"
    const val ACTION_REMIND = "app.quicknotes.REMIND"

    private fun code(id: Long) = (id xor (id ushr 32)).toInt()
    private fun noteUri(id: Long) = Uri.parse("simeioseis://note/$id")

    private fun alarmIntent(ctx: Context, id: Long, flags: Int): PendingIntent? =
        PendingIntent.getBroadcast(
            ctx, code(id),
            Intent(ctx, ReminderReceiver::class.java).setAction(ACTION_REMIND).setData(noteUri(id)).putExtra("id", id),
            flags or PendingIntent.FLAG_IMMUTABLE,
        )

    fun openIntent(ctx: Context, id: Long): Intent =
        Intent(ctx, MainActivity::class.java).setAction(MainActivity.ACTION_OPEN_NOTE).setData(noteUri(id))
            .putExtra("id", id).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)

    fun schedule(ctx: Context, n: Note) {
        val am = ctx.getSystemService(AlarmManager::class.java)
        if (n.reminderAt <= System.currentTimeMillis() || n.inTrash) { cancel(ctx, n.id); return }
        val pi = alarmIntent(ctx, n.id, PendingIntent.FLAG_UPDATE_CURRENT) ?: return
        val exact = Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms()
        if (exact) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, n.reminderAt, pi)
        else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, n.reminderAt, pi)
    }

    fun cancel(ctx: Context, id: Long) {
        val pi = alarmIntent(ctx, id, PendingIntent.FLAG_NO_CREATE) ?: return
        ctx.getSystemService(AlarmManager::class.java).cancel(pi)
        pi.cancel()
    }

    fun rescheduleAll(ctx: Context, notes: List<Note>) {
        notes.filter { it.reminderAt > System.currentTimeMillis() && !it.inTrash }.forEach { schedule(ctx, it) }
    }

    fun canNotify(ctx: Context) = Build.VERSION.SDK_INT < 33 ||
        ContextCompat.checkSelfPermission(ctx, Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED

    fun notify(ctx: Context, n: Note) {
        val nm = ctx.getSystemService(NotificationManager::class.java)
        nm.createNotificationChannel(
            NotificationChannel(CHANNEL, "Υπενθυμίσεις", NotificationManager.IMPORTANCE_HIGH)
        )
        if (!canNotify(ctx)) return
        val text = blocksToPlain(n.blocks).trim()
        val content = PendingIntent.getActivity(
            ctx, code(n.id), openIntent(ctx, n.id), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
        )
        val notification = NotificationCompat.Builder(ctx, CHANNEL)
            .setSmallIcon(R.drawable.ic_tile)
            .setContentTitle(n.title.ifBlank { "Υπενθύμιση" })
            .setContentText(text.lineSequence().firstOrNull().orEmpty())
            .setStyle(NotificationCompat.BigTextStyle().bigText(text.take(600)))
            .setContentIntent(content)
            .setAutoCancel(true)
            .setCategory(NotificationCompat.CATEGORY_REMINDER)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .build()
        try { NotificationManagerCompat.from(ctx).notify(code(n.id), notification) } catch (_: SecurityException) {}
    }

    fun label(t: Long): String {
        val el = Locale.forLanguageTag("el")
        val c = Calendar.getInstance()
        val today = c.get(Calendar.DAY_OF_YEAR) to c.get(Calendar.YEAR)
        c.add(Calendar.DAY_OF_YEAR, 1)
        val tomorrow = c.get(Calendar.DAY_OF_YEAR) to c.get(Calendar.YEAR)
        c.timeInMillis = t
        val day = c.get(Calendar.DAY_OF_YEAR) to c.get(Calendar.YEAR)
        val time = SimpleDateFormat("HH:mm", el).format(Date(t))
        return when (day) {
            today -> "Σήμερα $time"
            tomorrow -> "Αύριο $time"
            else -> SimpleDateFormat("d MMM, HH:mm", el).format(Date(t))
        }
    }
}

class ReminderReceiver : BroadcastReceiver() {
    override fun onReceive(ctx: Context, intent: Intent) {
        val id = intent.getLongExtra("id", 0)
        val pending = goAsync()
        Thread {
            try {
                NoteDb.get(ctx).get(id)?.let { n -> if (!n.inTrash && n.reminderAt > 0) Reminders.notify(ctx, n) }
            } finally { pending.finish() }
        }.start()
    }
}

/** Alarms are lost on reboot / app update: schedule them again. */
class BootReceiver : BroadcastReceiver() {
    override fun onReceive(ctx: Context, intent: Intent) {
        val pending = goAsync()
        Thread {
            try { Reminders.rescheduleAll(ctx, NoteDb.get(ctx).all()) } finally { pending.finish() }
        }.start()
    }
}
