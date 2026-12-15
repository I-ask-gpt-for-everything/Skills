package app.quicknotes.ui

import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.animation.core.animateDpAsState
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.Image
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.combinedClickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.staggeredgrid.LazyStaggeredGridItemScope
import androidx.compose.foundation.lazy.staggeredgrid.LazyVerticalStaggeredGrid
import androidx.compose.foundation.lazy.staggeredgrid.StaggeredGridCells
import androidx.compose.foundation.lazy.staggeredgrid.StaggeredGridItemSpan
import androidx.compose.foundation.lazy.staggeredgrid.items
import androidx.compose.foundation.lazy.staggeredgrid.rememberLazyStaggeredGridState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.ArrowBack
import androidx.compose.material.icons.automirrored.outlined.Label
import androidx.compose.material.icons.outlined.Add
import androidx.compose.material.icons.outlined.AttachFile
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
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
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
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import app.quicknotes.Block
import app.quicknotes.Note
import app.quicknotes.NotesViewModel
import app.quicknotes.fold
import sh.calvin.reorderable.ReorderableItem
import sh.calvin.reorderable.rememberReorderableLazyStaggeredGridState
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

@OptIn(ExperimentalMaterial3Api::class, ExperimentalFoundationApi::class)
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

    val q = fold(vm.query.trim())
    val words = q.split(' ').filter { it.isNotEmpty() }
    val visible = vm.notes.asSequence()
        .filter { it.inTrash == trash && !it.isBlank }
        .filter { trash || vm.labelFilter == null || vm.labelFilter in it.labels }
        .filter { n -> words.all { n.searchText.contains(it) } }
        .sortedWith(
            if (trash) compareByDescending { it.deletedAt }
            else compareByDescending<Note> { it.pinned }.thenByDescending { it.position }
        ).toList()
    val pinned = if (trash) emptyList() else visible.filter { it.pinned }
    val others = if (trash) visible else visible.filter { !it.pinned }

    var sheetFor by remember { mutableStateOf<Long?>(null) }
    var confirmEmpty by remember { mutableStateOf(false) }

    val haptic = LocalHapticFeedback.current
    val gridState = rememberLazyStaggeredGridState()
    var moved by remember { mutableStateOf(false) }
    val reorder = rememberReorderableLazyStaggeredGridState(gridState) { from, to ->
        val a = from.key as? Long
        val b = to.key as? Long
        if (a != null && b != null) {
            vm.move(a, b)
            moved = true
            haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
        }
    }

    Scaffold(
        topBar = {
            if (trash) TrashBar(onBack = { vm.showTrash = false }, onEmpty = { confirmEmpty = true }, hasItems = visible.isNotEmpty())
            else SearchBar(vm)
        },
        floatingActionButton = {
            if (!trash) Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(12.dp)) {
                SmallFloatingActionButton(onClick = { vm.newNote(checklist = true) }) { Icon(Icons.Outlined.Checklist, "Νέα λίστα") }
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
                    state = gridState,
                    columns = StaggeredGridCells.Fixed(if (vm.grid) 2 else 1),
                    contentPadding = PaddingValues(start = 12.dp, end = 12.dp, top = 4.dp, bottom = 160.dp),
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                    verticalItemSpacing = 10.dp,
                    modifier = Modifier.fillMaxSize(),
                ) {
                    val card: @Composable LazyStaggeredGridItemScope.(Note) -> Unit = { n ->
                        if (trash) {
                            NoteCard(n, Modifier.combinedClickable(onClick = { sheetFor = n.id }, onLongClick = { sheetFor = n.id }))
                        } else {
                            ReorderableItem(
                                reorder, key = n.id,
                                animateItemModifier = Modifier.animateItem(fadeInSpec = null, fadeOutSpec = null),
                            ) { dragging ->
                                val elevation by animateDpAsState(if (dragging) 10.dp else 0.dp, label = "lift")
                                NoteCard(
                                    n,
                                    Modifier
                                        .shadow(elevation, RoundedCornerShape(14.dp))
                                        .combinedClickable(onClick = { vm.open(n.id) }, onLongClick = {})
                                        .longPressDraggableHandle(
                                            onDragStarted = { moved = false; haptic.performHapticFeedback(HapticFeedbackType.LongPress) },
                                            onDragStopped = { if (!moved) sheetFor = n.id },
                                        ),
                                )
                            }
                        }
                    }
                    if (pinned.isNotEmpty()) {
                        item(key = "h-pinned", span = StaggeredGridItemSpan.FullLine) { SectionHeader("ΚΑΡΦΙΤΣΩΜΕΝΕΣ") }
                        items(pinned, key = { it.id }) { card(it) }
                        if (others.isNotEmpty()) item(key = "h-others", span = StaggeredGridItemSpan.FullLine) { SectionHeader("ΑΛΛΕΣ") }
                    }
                    items(others, key = { it.id }) { card(it) }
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
    val exporter = rememberLauncherForActivityResult(ActivityResultContracts.CreateDocument("application/zip")) { uri ->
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
                    cursorBrush = SolidColor(MaterialTheme.colorScheme.primary),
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
                            exporter.launch("simeioseis-$d.zip")
                        },
                    )
                    DropdownMenuItem(
                        text = { Text("Εισαγωγή αντιγράφου") }, leadingIcon = { Icon(Icons.Outlined.FileDownload, null) },
                        onClick = { menu = false; importer.launch(arrayOf("application/zip", "application/json", "application/octet-stream", "text/plain")) },
                    )
                }
            }
        }
    }
}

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
        Text(text, color = MaterialTheme.colorScheme.onSurfaceVariant, style = MaterialTheme.typography.bodyLarge, textAlign = TextAlign.Center)
    }
}

// ---------------- card ----------------

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun NoteCard(n: Note, modifier: Modifier = Modifier) {
    val link = MaterialTheme.colorScheme.primary
    val firstImage = n.blocks.firstOrNull { it is Block.Image } as Block.Image?
    val moreImages = n.blocks.count { it is Block.Image } - 1
    Card(
        shape = RoundedCornerShape(14.dp),
        colors = CardDefaults.cardColors(containerColor = noteColor(n.color)),
        border = if (n.color == 0) BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant) else null,
        modifier = modifier.fillMaxWidth(),
    ) {
        firstImage?.let { CardImage(it.file, moreImages) }
        Column(Modifier.padding(14.dp)) {
            if (n.title.isNotBlank()) {
                Text(
                    n.title.trim(), style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold,
                    maxLines = 3, overflow = TextOverflow.Ellipsis, modifier = Modifier.padding(bottom = 4.dp),
                )
            }
            var budget = 10
            for (b in n.blocks) {
                if (budget <= 0) break
                when (b) {
                    is Block.Text -> {
                        val t = b.text.trim('\n')
                        if (t.isNotBlank()) {
                            Text(mdPreview(t, link), style = MaterialTheme.typography.bodyMedium, maxLines = budget, overflow = TextOverflow.Ellipsis)
                            budget -= t.count { it == '\n' } + 1
                        }
                    }
                    is Block.Check -> if (b.text.isNotBlank()) {
                        Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.padding(vertical = 1.dp)) {
                            Icon(if (b.checked) Icons.Outlined.CheckBox else Icons.Outlined.CheckBoxOutlineBlank, null, Modifier.size(16.dp).alpha(0.7f))
                            Spacer(Modifier.width(6.dp))
                            Text(
                                mdPreview(b.text, link), style = MaterialTheme.typography.bodyMedium, maxLines = 2, overflow = TextOverflow.Ellipsis,
                                textDecoration = if (b.checked) TextDecoration.LineThrough else null,
                                modifier = Modifier.alpha(if (b.checked) 0.6f else 1f),
                            )
                        }
                        budget -= 1
                    }
                    is Block.Table -> { MiniTable(b); budget -= minOf(4, b.rows.size) }
                    is Block.File -> {
                        Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.padding(vertical = 3.dp)) {
                            Icon(Icons.Outlined.AttachFile, null, Modifier.size(16.dp).alpha(0.7f))
                            Spacer(Modifier.width(4.dp))
                            Text(b.name, style = MaterialTheme.typography.bodySmall, maxLines = 1, overflow = TextOverflow.Ellipsis)
                        }
                        budget -= 1
                    }
                    is Block.Image -> {}
                }
            }
            if (n.labels.isNotEmpty() || n.pinned || n.reminderAt > 0) {
                Row(verticalAlignment = Alignment.Bottom, modifier = Modifier.padding(top = 10.dp)) {
                    FlowRow(
                        horizontalArrangement = Arrangement.spacedBy(4.dp), verticalArrangement = Arrangement.spacedBy(4.dp),
                        modifier = Modifier.weight(1f),
                    ) {
                        if (n.reminderAt > 0) ReminderChip(n.reminderAt, small = true)
                        n.labels.forEach { LabelChip(it, small = true) }
                    }
                    if (n.pinned) Icon(Icons.Outlined.PushPin, "Καρφιτσωμένη", Modifier.size(16.dp).alpha(0.6f))
                }
            }
        }
    }
}

@Composable
private fun CardImage(file: String, more: Int) {
    val (bmp, _) = rememberAttachmentBitmap(file, 720)
    Box {
        if (bmp != null) Image(
            bmp, null, contentScale = ContentScale.Crop,
            modifier = Modifier.fillMaxWidth().aspectRatio((bmp.width.toFloat() / bmp.height).coerceIn(0.8f, 2.2f)),
        ) else Spacer(Modifier.fillMaxWidth().height(120.dp))
        if (more > 0) Surface(
            shape = RoundedCornerShape(8.dp), color = Color.Black.copy(alpha = 0.55f),
            modifier = Modifier.align(Alignment.BottomEnd).padding(8.dp),
        ) { Text("+$more", color = Color.White, style = MaterialTheme.typography.labelMedium, modifier = Modifier.padding(horizontal = 8.dp, vertical = 2.dp)) }
    }
}

@Composable
private fun MiniTable(b: Block.Table) {
    val outline = MaterialTheme.colorScheme.outlineVariant
    Column(
        Modifier.padding(vertical = 4.dp).clip(RoundedCornerShape(6.dp)).border(0.5.dp, outline, RoundedCornerShape(6.dp)),
    ) {
        b.rows.take(4).forEachIndexed { r, row ->
            Row {
                row.take(3).forEach { cell ->
                    Text(
                        cell, maxLines = 1, overflow = TextOverflow.Ellipsis,
                        style = MaterialTheme.typography.bodySmall.copy(fontWeight = if (r == 0) FontWeight.SemiBold else FontWeight.Normal),
                        modifier = Modifier.weight(1f).border(0.25.dp, outline).padding(horizontal = 6.dp, vertical = 3.dp),
                    )
                }
            }
        }
        if (b.rows.size > 4) Text("…", style = MaterialTheme.typography.bodySmall, modifier = Modifier.padding(horizontal = 6.dp))
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun NoteActionsSheet(n: Note, vm: NotesViewModel, onDismiss: () -> Unit) {
    val ctx = LocalContext.current
    ModalBottomSheet(onDismissRequest = onDismiss) {
        val itemColors = ListItemDefaults.colors(containerColor = Color.Transparent)
        @Composable
        fun item(text: String, icon: androidx.compose.ui.graphics.vector.ImageVector, action: () -> Unit) = ListItem(
            headlineContent = { Text(text) }, leadingContent = { Icon(icon, null) }, colors = itemColors,
            modifier = Modifier.clickable { action(); onDismiss() },
        )
        if (n.inTrash) {
            item("Επαναφορά", Icons.Outlined.RestoreFromTrash) { vm.restore(n.id) }
            item("Οριστική διαγραφή", Icons.Outlined.DeleteForever) { vm.deleteForever(n.id) }
        } else {
            ColorRow(selected = n.color, onPick = { vm.setColor(n.id, it) })
            item(if (n.pinned) "Ξεκαρφίτσωμα" else "Καρφίτσωμα", Icons.Outlined.PushPin) { vm.togglePin(n.id) }
            item("Δημιουργία αντιγράφου", Icons.Outlined.ContentCopy) { vm.duplicate(n.id) }
            item("Κοινοποίηση", Icons.Outlined.Share) { shareNote(ctx, n) }
            item("Διαγραφή", Icons.Outlined.Delete) { vm.trash(n.id) }
        }
        Spacer(Modifier.height(24.dp))
    }
}

fun formatEdited(t: Long): String {
    val el = Locale.forLanguageTag("el")
    val now = System.currentTimeMillis()
    val sameDay = SimpleDateFormat("yyyyMMdd", el).let { it.format(Date(t)) == it.format(Date(now)) }
    return if (sameDay) "Επεξεργασία " + SimpleDateFormat("HH:mm", el).format(Date(t))
    else "Επεξεργασία " + SimpleDateFormat("d MMM yyyy, HH:mm", el).format(Date(t))
}
