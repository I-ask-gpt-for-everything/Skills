package app.quicknotes.ui

import android.content.Context
import android.content.Intent
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.clickable
import androidx.compose.foundation.combinedClickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.staggeredgrid.LazyVerticalStaggeredGrid
import androidx.compose.foundation.lazy.staggeredgrid.StaggeredGridCells
import androidx.compose.foundation.lazy.staggeredgrid.StaggeredGridItemSpan
import androidx.compose.foundation.lazy.staggeredgrid.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.ArrowBack
import androidx.compose.material.icons.automirrored.outlined.Label
import androidx.compose.material.icons.outlined.Add
import androidx.compose.material.icons.outlined.CheckBox
import androidx.compose.material.icons.outlined.CheckBoxOutlineBlank
import androidx.compose.material.icons.outlined.Checklist
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.ContentCopy
import androidx.compose.material.icons.outlined.Delete
import androidx.compose.material.icons.outlined.DeleteForever
import androidx.compose.material.icons.outlined.FileDownload
import androidx.compose.material.icons.outlined.FileUpload
import androidx.compose.material.icons.outlined.GridView
import androidx.compose.material.icons.outlined.MoreVert
import androidx.compose.material.icons.outlined.PushPin
import androidx.compose.material.icons.outlined.RestoreFromTrash
import androidx.compose.material.icons.outlined.Search
import androidx.compose.material.icons.outlined.Share
import androidx.compose.material.icons.outlined.ViewAgenda
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FloatingActionButton
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.ListItem
import androidx.compose.material3.ListItemDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SmallFloatingActionButton
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import app.quicknotes.Note
import app.quicknotes.NotesViewModel
import app.quicknotes.parseItems
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ListScreen(vm: NotesViewModel, snackbar: SnackbarHostState) {
    val trash = vm.showTrash
    BackHandler(enabled = trash || vm.query.isNotEmpty() || vm.labelFilter != null) {
        when {
            trash -> vm.showTrash = false
            vm.query.isNotEmpty() -> vm.query = ""
            else -> vm.labelFilter = null
        }
    }

    val q = vm.query.trim().lowercase()
    val visible = vm.notes.asSequence()
        .filter { it.inTrash == trash && !it.isBlank }
        .filter { trash || vm.labelFilter == null || it.label == vm.labelFilter }
        .filter {
            q.isEmpty() || it.title.lowercase().contains(q) || it.body.lowercase().contains(q) ||
                it.label.lowercase().contains(q)
        }
        .sortedWith(
            if (trash) compareByDescending { it.deletedAt }
            else compareByDescending<Note> { it.pinned }.thenByDescending { it.updated }
        ).toList()
    val pinned = if (trash) emptyList() else visible.filter { it.pinned }
    val others = if (trash) visible else visible.filter { !it.pinned }

    var sheetFor by remember { mutableStateOf<Long?>(null) }
    var confirmEmpty by remember { mutableStateOf(false) }

    Scaffold(
        topBar = {
            if (trash) TrashBar(onBack = { vm.showTrash = false }, onEmpty = { confirmEmpty = true }, hasItems = visible.isNotEmpty())
            else SearchBar(vm)
        },
        floatingActionButton = {
            if (!trash) Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(12.dp)) {
                SmallFloatingActionButton(onClick = { vm.newNote(checklist = true) }) {
                    Icon(Icons.Outlined.Checklist, "Νέα λίστα")
                }
                FloatingActionButton(onClick = { vm.newNote() }) { Icon(Icons.Outlined.Add, "Νέα σημείωση") }
            }
        },
        snackbarHost = { SnackbarHost(snackbar) },
    ) { pad ->
        Column(Modifier.padding(pad).fillMaxSize()) {
            if (!trash && vm.labels.isNotEmpty()) LabelChips(vm)
            if (vm.loaded && visible.isEmpty()) {
                EmptyState(
                    when {
                        trash -> "Ο κάδος είναι άδειος.\nΟι σημειώσεις σβήνονται οριστικά μετά από 30 μέρες."
                        q.isNotEmpty() -> "Δεν βρέθηκε τίποτα για «${vm.query.trim()}»"
                        else -> "Καμία σημείωση ακόμη.\nΠάτα + για να γράψεις κάτι."
                    }
                )
            } else {
                LazyVerticalStaggeredGrid(
                    columns = StaggeredGridCells.Fixed(if (vm.grid) 2 else 1),
                    contentPadding = PaddingValues(start = 12.dp, end = 12.dp, top = 4.dp, bottom = 160.dp),
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                    verticalItemSpacing = 10.dp,
                    modifier = Modifier.fillMaxSize(),
                ) {
                    if (pinned.isNotEmpty()) {
                        item(span = StaggeredGridItemSpan.FullLine) { SectionHeader("ΚΑΡΦΙΤΣΩΜΕΝΕΣ") }
                        items(pinned, key = { it.id }) { n ->
                            NoteCard(n, onClick = { vm.open(n.id) }, onLongClick = { sheetFor = n.id })
                        }
                        if (others.isNotEmpty()) item(span = StaggeredGridItemSpan.FullLine) { SectionHeader("ΑΛΛΕΣ") }
                    }
                    items(others, key = { it.id }) { n ->
                        NoteCard(
                            n,
                            onClick = { if (trash) sheetFor = n.id else vm.open(n.id) },
                            onLongClick = { sheetFor = n.id },
                        )
                    }
                }
            }
        }
    }

    sheetFor?.let { id ->
        val n = vm.note(id)
        if (n == null) sheetFor = null
        else NoteActionsSheet(n, vm, onDismiss = { sheetFor = null })
    }

    if (confirmEmpty) AlertDialog(
        onDismissRequest = { confirmEmpty = false },
        title = { Text("Άδειασμα κάδου;") },
        text = { Text("Όλες οι σημειώσεις του κάδου θα διαγραφούν οριστικά.") },
        confirmButton = { TextButton(onClick = { vm.emptyTrash(); confirmEmpty = false }) { Text("Άδειασμα") } },
        dismissButton = { TextButton(onClick = { confirmEmpty = false }) { Text("Άκυρο") } },
    )
}

@Composable
private fun SearchBar(vm: NotesViewModel) {
    var menu by remember { mutableStateOf(false) }
    val exporter = rememberLauncherForActivityResult(ActivityResultContracts.CreateDocument("application/json")) { uri ->
        uri?.let(vm::export)
    }
    val importer = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        uri?.let(vm::import)
    }
    Surface(
        shape = RoundedCornerShape(28.dp),
        color = MaterialTheme.colorScheme.surfaceContainerHigh,
        modifier = Modifier.statusBarsPadding().padding(horizontal = 12.dp, vertical = 8.dp).fillMaxWidth().height(52.dp),
    ) {
        Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.padding(start = 16.dp, end = 4.dp)) {
            Icon(Icons.Outlined.Search, null, tint = MaterialTheme.colorScheme.onSurfaceVariant)
            Spacer(Modifier.width(12.dp))
            Box(Modifier.weight(1f)) {
                if (vm.query.isEmpty()) Text("Αναζήτηση σημειώσεων", color = MaterialTheme.colorScheme.onSurfaceVariant, fontSize = 16.sp)
                BasicTextField(
                    value = vm.query,
                    onValueChange = { vm.query = it },
                    singleLine = true,
                    textStyle = TextStyle(color = MaterialTheme.colorScheme.onSurface, fontSize = 16.sp),
                    cursorBrush = androidx.compose.ui.graphics.SolidColor(MaterialTheme.colorScheme.primary),
                    modifier = Modifier.fillMaxWidth(),
                )
            }
            if (vm.query.isNotEmpty()) IconButton(onClick = { vm.query = "" }) { Icon(Icons.Outlined.Close, "Καθαρισμός") }
            IconButton(onClick = vm::toggleGrid) {
                Icon(if (vm.grid) Icons.Outlined.ViewAgenda else Icons.Outlined.GridView, "Προβολή")
            }
            Box {
                IconButton(onClick = { menu = true }) { Icon(Icons.Outlined.MoreVert, "Μενού") }
                DropdownMenu(expanded = menu, onDismissRequest = { menu = false }) {
                    DropdownMenuItem(
                        text = { Text("Κάδος") }, leadingIcon = { Icon(Icons.Outlined.Delete, null) },
                        onClick = { menu = false; vm.query = ""; vm.showTrash = true },
                    )
                    HorizontalDivider()
                    DropdownMenuItem(
                        text = { Text("Εξαγωγή αντιγράφου") }, leadingIcon = { Icon(Icons.Outlined.FileUpload, null) },
                        onClick = {
                            menu = false
                            val d = SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date())
                            exporter.launch("simeioseis-$d.json")
                        },
                    )
                    DropdownMenuItem(
                        text = { Text("Εισαγωγή αντιγράφου") }, leadingIcon = { Icon(Icons.Outlined.FileDownload, null) },
                        onClick = { menu = false; importer.launch(arrayOf("application/json", "text/plain", "application/octet-stream")) },
                    )
                }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun TrashBar(onBack: () -> Unit, onEmpty: () -> Unit, hasItems: Boolean) {
    Row(
        verticalAlignment = Alignment.CenterVertically,
        modifier = Modifier.statusBarsPadding().fillMaxWidth().height(64.dp).padding(horizontal = 4.dp),
    ) {
        IconButton(onClick = onBack) { Icon(Icons.AutoMirrored.Outlined.ArrowBack, "Πίσω") }
        Text("Κάδος", style = MaterialTheme.typography.titleLarge, modifier = Modifier.weight(1f).padding(start = 8.dp))
        if (hasItems) TextButton(onClick = onEmpty) { Text("Άδειασμα") }
    }
}

@Composable
private fun LabelChips(vm: NotesViewModel) {
    LazyRow(
        contentPadding = PaddingValues(horizontal = 12.dp),
        horizontalArrangement = Arrangement.spacedBy(8.dp),
        modifier = Modifier.padding(bottom = 6.dp),
    ) {
        item {
            FilterChip(selected = vm.labelFilter == null, onClick = { vm.labelFilter = null }, label = { Text("Όλες") })
        }
        items(vm.labels) { l ->
            FilterChip(
                selected = vm.labelFilter == l,
                onClick = { vm.labelFilter = if (vm.labelFilter == l) null else l },
                label = { Text(l) },
                leadingIcon = { Icon(Icons.AutoMirrored.Outlined.Label, null, Modifier.size(18.dp)) },
            )
        }
    }
}

@Composable
private fun SectionHeader(text: String) {
    Text(
        text, style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurfaceVariant,
        modifier = Modifier.padding(start = 6.dp, top = 8.dp, bottom = 2.dp),
    )
}

@Composable
private fun EmptyState(text: String) {
    Box(Modifier.fillMaxSize().padding(32.dp), contentAlignment = Alignment.Center) {
        Text(
            text, color = MaterialTheme.colorScheme.onSurfaceVariant,
            style = MaterialTheme.typography.bodyLarge, textAlign = androidx.compose.ui.text.style.TextAlign.Center,
        )
    }
}

@OptIn(ExperimentalFoundationApi::class)
@Composable
fun NoteCard(n: Note, onClick: () -> Unit, onLongClick: () -> Unit) {
    val bg = noteColor(n.color)
    Card(
        shape = RoundedCornerShape(14.dp),
        colors = CardDefaults.cardColors(containerColor = bg),
        border = if (n.color == 0) BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant) else null,
        modifier = Modifier.fillMaxWidth().combinedClickable(onClick = onClick, onLongClick = onLongClick),
    ) {
        Column(Modifier.padding(14.dp)) {
            if (n.title.isNotBlank()) {
                Text(
                    n.title.trim(), style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold,
                    maxLines = 3, overflow = TextOverflow.Ellipsis,
                )
            }
            if (n.checklist) {
                val items = parseItems(n.body).filter { it.text.isNotBlank() }
                val open = items.filter { !it.checked }
                val done = items.size - open.size
                if (n.title.isNotBlank() && items.isNotEmpty()) Spacer(Modifier.height(6.dp))
                open.take(8).forEach {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(Icons.Outlined.CheckBoxOutlineBlank, null, Modifier.size(16.dp).alpha(0.7f))
                        Spacer(Modifier.width(6.dp))
                        Text(it.text, style = MaterialTheme.typography.bodyMedium, maxLines = 2, overflow = TextOverflow.Ellipsis)
                    }
                }
                if (open.size > 8) Text("…", style = MaterialTheme.typography.bodyMedium)
                if (done > 0) Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.padding(top = 4.dp).alpha(0.6f)) {
                    Icon(Icons.Outlined.CheckBox, null, Modifier.size(16.dp))
                    Spacer(Modifier.width(6.dp))
                    Text(
                        if (done == 1) "1 ολοκληρωμένο" else "$done ολοκληρωμένα",
                        style = MaterialTheme.typography.bodySmall, textDecoration = TextDecoration.None,
                    )
                }
            } else if (n.body.isNotBlank()) {
                if (n.title.isNotBlank()) Spacer(Modifier.height(4.dp))
                Text(
                    n.body.trim(), style = MaterialTheme.typography.bodyMedium,
                    maxLines = 10, overflow = TextOverflow.Ellipsis,
                )
            }
            if (n.label.isNotBlank() || n.pinned) {
                Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.padding(top = 10.dp)) {
                    if (n.label.isNotBlank()) Surface(
                        shape = RoundedCornerShape(8.dp), color = Color.Black.copy(alpha = 0.08f),
                    ) {
                        Text(
                            n.label, style = MaterialTheme.typography.labelSmall,
                            modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp), maxLines = 1,
                        )
                    }
                    Spacer(Modifier.weight(1f))
                    if (n.pinned) Icon(Icons.Outlined.PushPin, "Καρφιτσωμένη", Modifier.size(16.dp).alpha(0.6f))
                }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun NoteActionsSheet(n: Note, vm: NotesViewModel, onDismiss: () -> Unit) {
    val ctx = LocalContext.current
    ModalBottomSheet(onDismissRequest = onDismiss) {
        val itemColors = ListItemDefaults.colors(containerColor = Color.Transparent)
        if (n.inTrash) {
            ListItem(
                headlineContent = { Text("Επαναφορά") }, leadingContent = { Icon(Icons.Outlined.RestoreFromTrash, null) },
                colors = itemColors, modifier = Modifier.clickableRow { vm.restore(n.id); onDismiss() },
            )
            ListItem(
                headlineContent = { Text("Οριστική διαγραφή") }, leadingContent = { Icon(Icons.Outlined.DeleteForever, null) },
                colors = itemColors, modifier = Modifier.clickableRow { vm.deleteForever(n.id); onDismiss() },
            )
        } else {
            ColorRow(selected = n.color, onPick = { vm.setColor(n.id, it) })
            ListItem(
                headlineContent = { Text(if (n.pinned) "Ξεκαρφίτσωμα" else "Καρφίτσωμα") },
                leadingContent = { Icon(Icons.Outlined.PushPin, null) },
                colors = itemColors, modifier = Modifier.clickableRow { vm.togglePin(n.id); onDismiss() },
            )
            ListItem(
                headlineContent = { Text("Δημιουργία αντιγράφου") }, leadingContent = { Icon(Icons.Outlined.ContentCopy, null) },
                colors = itemColors, modifier = Modifier.clickableRow { vm.duplicate(n.id); onDismiss() },
            )
            ListItem(
                headlineContent = { Text("Κοινοποίηση") }, leadingContent = { Icon(Icons.Outlined.Share, null) },
                colors = itemColors, modifier = Modifier.clickableRow { shareNote(ctx, n); onDismiss() },
            )
            ListItem(
                headlineContent = { Text("Διαγραφή") }, leadingContent = { Icon(Icons.Outlined.Delete, null) },
                colors = itemColors, modifier = Modifier.clickableRow { vm.trash(n.id); onDismiss() },
            )
        }
        Spacer(Modifier.height(24.dp))
    }
}

fun Modifier.clickableRow(onClick: () -> Unit) = clickable(onClick = onClick)

fun shareNote(ctx: Context, n: Note) {
    val send = Intent(Intent.ACTION_SEND).apply {
        type = "text/plain"
        putExtra(Intent.EXTRA_TEXT, n.asText())
        if (n.title.isNotBlank()) putExtra(Intent.EXTRA_SUBJECT, n.title.trim())
    }
    ctx.startActivity(Intent.createChooser(send, "Κοινοποίηση σημείωσης"))
}

fun formatEdited(t: Long): String {
    val el = Locale.forLanguageTag("el")
    val now = System.currentTimeMillis()
    val sameDay = SimpleDateFormat("yyyyMMdd", el).let { it.format(Date(t)) == it.format(Date(now)) }
    return if (sameDay) "Επεξεργασία " + SimpleDateFormat("HH:mm", el).format(Date(t))
    else "Επεξεργασία " + SimpleDateFormat("d MMM yyyy, HH:mm", el).format(Date(t))
}
