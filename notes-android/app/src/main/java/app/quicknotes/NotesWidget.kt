package app.quicknotes

import android.content.Context
import android.content.Intent
import androidx.compose.runtime.Composable
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.glance.ColorFilter
import androidx.glance.GlanceId
import androidx.glance.GlanceModifier
import androidx.glance.GlanceTheme
import androidx.glance.Image
import androidx.glance.ImageProvider
import androidx.glance.action.clickable
import androidx.glance.appwidget.GlanceAppWidget
import androidx.glance.appwidget.GlanceAppWidgetReceiver
import androidx.glance.appwidget.action.actionStartActivity
import androidx.glance.appwidget.appWidgetBackground
import androidx.glance.appwidget.cornerRadius
import androidx.glance.appwidget.lazy.LazyColumn
import androidx.glance.appwidget.lazy.items
import androidx.glance.appwidget.provideContent
import androidx.glance.appwidget.updateAll
import androidx.glance.background
import androidx.glance.color.ColorProvider
import androidx.glance.layout.Alignment
import androidx.glance.layout.Box
import androidx.glance.layout.Column
import androidx.glance.layout.Row
import androidx.glance.layout.Spacer
import androidx.glance.layout.fillMaxSize
import androidx.glance.layout.fillMaxWidth
import androidx.glance.layout.height
import androidx.glance.layout.padding
import androidx.glance.layout.size
import androidx.glance.text.FontWeight
import androidx.glance.text.Text
import androidx.glance.text.TextStyle
import androidx.glance.unit.ColorProvider as GlanceColor
import app.quicknotes.ui.NotePalette
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

class NotesWidget : GlanceAppWidget() {

    override suspend fun provideGlance(context: Context, id: GlanceId) {
        val notes = withContext(Dispatchers.IO) {
            NoteDb.get(context).all()
                .filter { !it.inTrash && !it.isBlank }
                .sortedWith(compareByDescending<Note> { it.pinned }.thenByDescending { it.position })
                .take(40)
        }
        provideContent { GlanceTheme { Content(context, notes) } }
    }

    @Composable
    private fun Content(ctx: Context, notes: List<Note>) {
        val main = Intent(ctx, MainActivity::class.java)
        Column(
            GlanceModifier.fillMaxSize().appWidgetBackground().cornerRadius(24.dp)
                .background(GlanceTheme.colors.widgetBackground).padding(10.dp),
        ) {
            Row(GlanceModifier.fillMaxWidth().padding(start = 6.dp, bottom = 6.dp), verticalAlignment = Alignment.CenterVertically) {
                Text(
                    "Σημειώσεις",
                    style = TextStyle(fontWeight = FontWeight.Bold, fontSize = 16.sp, color = GlanceTheme.colors.onSurface),
                    modifier = GlanceModifier.defaultWeight().clickable(actionStartActivity(main)),
                )
                Image(
                    ImageProvider(R.drawable.ic_w_list), "Νέα λίστα",
                    colorFilter = ColorFilter.tint(GlanceTheme.colors.onSurface),
                    modifier = GlanceModifier.size(36.dp).padding(6.dp)
                        .clickable(actionStartActivity(Intent(ctx, MainActivity::class.java).setAction(MainActivity.ACTION_NEW_LIST))),
                )
                Image(
                    ImageProvider(R.drawable.ic_w_add), "Νέα σημείωση",
                    colorFilter = ColorFilter.tint(GlanceTheme.colors.onPrimaryContainer),
                    modifier = GlanceModifier.size(36.dp).cornerRadius(18.dp).background(GlanceTheme.colors.primaryContainer).padding(6.dp)
                        .clickable(actionStartActivity(Intent(ctx, MainActivity::class.java).setAction(MainActivity.ACTION_NEW_NOTE))),
                )
            }
            if (notes.isEmpty()) {
                Box(GlanceModifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                    Text("Καμία σημείωση ακόμη", style = TextStyle(color = GlanceTheme.colors.onSurfaceVariant))
                }
            } else {
                LazyColumn {
                    items(notes, itemId = { it.id }) { n -> Item(ctx, n) }
                }
            }
        }
    }

    @Composable
    private fun Item(ctx: Context, n: Note) {
        val (day, night) = NotePalette.getOrElse(n.color) { NotePalette[0] }
        val bg: GlanceColor = if (n.color == 0) GlanceTheme.colors.surface else ColorProvider(day = day, night = night)
        val preview = blocksToPlain(n.blocks).lines().filter { it.isNotBlank() && !it.startsWith("🖼") }.take(4).joinToString("\n")
        Column(GlanceModifier.fillMaxWidth()) {
            Column(
                GlanceModifier.fillMaxWidth().cornerRadius(14.dp).background(bg).padding(horizontal = 12.dp, vertical = 10.dp)
                    .clickable(actionStartActivity(Reminders.openIntent(ctx, n.id))),
            ) {
                if (n.title.isNotBlank()) Text(
                    (if (n.pinned) "📌 " else "") + n.title.trim(), maxLines = 1,
                    style = TextStyle(fontWeight = FontWeight.Bold, fontSize = 14.sp, color = GlanceTheme.colors.onSurface),
                )
                if (preview.isNotBlank()) Text(
                    preview, maxLines = 4,
                    style = TextStyle(fontSize = 13.sp, color = GlanceTheme.colors.onSurface),
                )
            }
            Spacer(GlanceModifier.height(6.dp))
        }
    }

    companion object {
        suspend fun refresh(ctx: Context) = runCatching { NotesWidget().updateAll(ctx) }
    }
}

class NotesWidgetReceiver : GlanceAppWidgetReceiver() {
    override val glanceAppWidget: GlanceAppWidget = NotesWidget()
}
