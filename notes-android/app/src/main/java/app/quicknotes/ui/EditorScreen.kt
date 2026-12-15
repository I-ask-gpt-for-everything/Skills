package app.quicknotes.ui

import android.Manifest
import android.content.ActivityNotFoundException
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.widget.Toast
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.animation.core.animateDpAsState
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.gestures.detectTransformGestures
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.ArrowBack
import androidx.compose.material.icons.automirrored.outlined.Label
import androidx.compose.material.icons.automirrored.outlined.OpenInNew
import androidx.compose.material.icons.filled.PushPin
import androidx.compose.material.icons.outlined.Add
import androidx.compose.material.icons.outlined.AttachFile
import androidx.compose.material.icons.outlined.CameraAlt
import androidx.compose.material.icons.outlined.Check
import androidx.compose.material.icons.outlined.CheckBox
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.ContentCopy
import androidx.compose.material.icons.outlined.Delete
import androidx.compose.material.icons.outlined.DragIndicator
import androidx.compose.material.icons.outlined.FileCopy
import androidx.compose.material.icons.outlined.FormatBold
import androidx.compose.material.icons.outlined.FormatColorReset
import androidx.compose.material.icons.outlined.FormatItalic
import androidx.compose.material.icons.outlined.FormatListBulleted
import androidx.compose.material.icons.outlined.FormatListNumbered
import androidx.compose.material.icons.outlined.FormatStrikethrough
import androidx.compose.material.icons.outlined.FormatUnderlined
import androidx.compose.material.icons.outlined.Image
import androidx.compose.material.icons.outlined.MoreVert
import androidx.compose.material.icons.outlined.NotificationAdd
import androidx.compose.material.icons.outlined.Notifications
import androidx.compose.material.icons.outlined.NotificationsActive
import androidx.compose.material.icons.outlined.Palette
import androidx.compose.material.icons.outlined.PushPin
import androidx.compose.material.icons.outlined.Share
import androidx.compose.material.icons.outlined.TableChart
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.AssistChip
import androidx.compose.material3.AssistChipDefaults
import androidx.compose.material3.DatePicker
import androidx.compose.material3.DatePickerDialog
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TimePicker
import androidx.compose.material3.VerticalDivider
import androidx.compose.material3.rememberDatePickerState
import androidx.compose.material3.rememberTimePickerState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.input.TextFieldValue
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import app.quicknotes.Attachments
import app.quicknotes.Block
import app.quicknotes.Format
import app.quicknotes.Md
import app.quicknotes.Note
import app.quicknotes.NotesViewModel
import app.quicknotes.Reminders
import app.quicknotes.newKey
import kotlinx.coroutines.launch
import sh.calvin.reorderable.ReorderableColumn
import java.io.File
import java.time.Instant
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.LocalTime
import java.time.ZoneId
import java.time.ZoneOffset
import java.time.temporal.TemporalAdjusters

@OptIn(ExperimentalMaterial3Api::class, ExperimentalLayoutApi::class)
@Composable
fun EditorScreen(n: Note, vm: NotesViewModel) {
    val id = n.id
    val ctx = LocalContext.current
    val scope = rememberCoroutineScope()
    val model = remember(id) { EditorModel(n) }
    model.onChange = { vm.edit(id) { it.copy(body = model.body()) } }
    BackHandler { vm.closeEditor() }

    var title by remember(id) { mutableStateOf(TextFieldValue(n.title)) }
    var showColors by remember { mutableStateOf(false) }
    var showLabels by remember { mutableStateOf(false) }
    var showReminder by remember { mutableStateOf(false) }
    var insertMenu by remember { mutableStateOf(false) }
    var menu by remember { mutableStateOf(false) }
    var viewer by remember { mutableStateOf<String?>(null) }

    LaunchedEffect(id) {
        if (vm.freshId == id) model.blocks.firstOrNull { it is Block.Text || it is Block.Check }?.let { model.focusRequest = FocusReq(it.key) }
    }

    // ---- attachments ----
    var anchor by remember { mutableStateOf<Pair<Long?, Int?>>(null to null) }
    fun captureAnchor() {
        val k = model.focused ?: model.lastFocused
        anchor = k to k?.let { model.values[it]?.selection?.start }
    }
    fun insertBlocks(bs: List<Block>) = model.insert(bs, anchor.first, anchor.second)

    val pickImages = rememberLauncherForActivityResult(ActivityResultContracts.PickMultipleVisualMedia(20)) { uris ->
        if (uris.isNotEmpty()) scope.launch { insertBlocks(uris.mapNotNull { Attachments.import(ctx, it) }) }
    }
    val pickFiles = rememberLauncherForActivityResult(ActivityResultContracts.OpenMultipleDocuments()) { uris ->
        if (uris.isNotEmpty()) scope.launch { insertBlocks(uris.mapNotNull { Attachments.import(ctx, it, forceFile = true) }) }
    }
    var cameraFile by remember { mutableStateOf<File?>(null) }
    val takePhoto = rememberLauncherForActivityResult(ActivityResultContracts.TakePicture()) { ok ->
        val f = cameraFile
        if (ok && f != null) scope.launch { Attachments.importCamera(ctx, f)?.let { insertBlocks(listOf(it)) } }
    }
    val notifPermission = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { }

    val textStyle = TextStyle(color = MaterialTheme.colorScheme.onSurface, fontSize = 17.sp, lineHeight = 25.sp)
    val hint = MaterialTheme.colorScheme.onSurfaceVariant
    val bg = noteColor(n.color)

    Column(Modifier.fillMaxSize().background(bg).navigationBarsPadding().imePadding()) {
        // ---- top bar ----
        Row(
            verticalAlignment = Alignment.CenterVertically,
            modifier = Modifier.statusBarsPadding().fillMaxWidth().height(56.dp).padding(horizontal = 4.dp),
        ) {
            IconButton(onClick = vm::closeEditor) { Icon(Icons.AutoMirrored.Outlined.ArrowBack, "Πίσω") }
            Spacer(Modifier.weight(1f))
            IconButton(onClick = { showReminder = true }) {
                Icon(if (n.reminderAt > 0) Icons.Outlined.NotificationsActive else Icons.Outlined.NotificationAdd, "Υπενθύμιση")
            }
            IconButton(onClick = { vm.togglePin(id) }) {
                Icon(if (n.pinned) Icons.Filled.PushPin else Icons.Outlined.PushPin, if (n.pinned) "Ξεκαρφίτσωμα" else "Καρφίτσωμα")
            }
        }

        // ---- content ----
        Column(Modifier.weight(1f).verticalScroll(rememberScrollState())) {
            Box(Modifier.padding(start = 32.dp, end = 16.dp)) {
                val titleStyle = textStyle.copy(fontSize = 22.sp, fontWeight = FontWeight.SemiBold, lineHeight = 30.sp)
                if (title.text.isEmpty()) Text("Τίτλος", style = titleStyle.copy(color = hint))
                BasicTextField(
                    value = title,
                    onValueChange = { v ->
                        val clean = v.copy(text = v.text.replace('\n', ' '))
                        title = clean
                        vm.edit(id) { it.copy(title = clean.text) }
                    },
                    textStyle = titleStyle,
                    cursorBrush = SolidColor(MaterialTheme.colorScheme.primary),
                    keyboardOptions = KeyboardOptions(capitalization = KeyboardCapitalization.Sentences, imeAction = ImeAction.Next),
                    keyboardActions = KeyboardActions(onNext = {
                        model.blocks.firstOrNull { it is Block.Text || it is Block.Check }?.let { model.focusRequest = FocusReq(it.key, 0) }
                    }),
                    modifier = Modifier.fillMaxWidth(),
                )
            }
            if (n.labels.isNotEmpty() || n.reminderAt > 0) {
                FlowRow(
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                    modifier = Modifier.padding(start = 32.dp, end = 16.dp, top = 6.dp),
                ) {
                    if (n.reminderAt > 0) ReminderChip(n.reminderAt) { showReminder = true }
                    n.labels.forEach { l -> LabelChip(l) { showLabels = true } }
                }
            }
            Spacer(Modifier.height(6.dp))

            ReorderableColumn(
                list = model.blocks.toList(),
                onSettle = { from, to -> model.move(from, to) },
                modifier = Modifier.padding(start = 4.dp, end = 12.dp),
            ) { index, block, isDragging ->
                key(block.key) {
                    val elevation by animateDpAsState(if (isDragging) 6.dp else 0.dp, label = "drag")
                    Surface(
                        color = if (isDragging) bg else Color.Transparent,
                        shadowElevation = elevation,
                        shape = RoundedCornerShape(8.dp),
                    ) {
                        Row(verticalAlignment = Alignment.Top) {
                            Box(
                                Modifier.width(28.dp).height(42.dp).draggableHandle(),
                                contentAlignment = Alignment.Center,
                            ) {
                                if (model.blocks.size > 1) Icon(Icons.Outlined.DragIndicator, "Μετακίνηση", Modifier.size(18.dp).alpha(0.3f))
                            }
                            val m = Modifier.weight(1f)
                            when (block) {
                                is Block.Text -> TextBlockView(
                                    block.key, model,
                                    placeholder = if (model.blocks.size == 1) "Σημείωση" else null,
                                    style = textStyle, modifier = m,
                                )
                                is Block.Check -> CheckBlockView(
                                    block, model, textStyle,
                                    lastOfGroup = model.blocks.getOrNull(index + 1) !is Block.Check, modifier = m,
                                )
                                is Block.Image -> ImageBlockView(block, onOpen = { viewer = block.file }, onRemove = { model.deleteBlock(block.key) }, modifier = m)
                                is Block.File -> FileBlockView(block, onRemove = { model.deleteBlock(block.key) }, modifier = m)
                                is Block.Table -> TableBlockView(block, model, textStyle.copy(fontSize = 15.sp, lineHeight = 21.sp), modifier = m)
                            }
                        }
                    }
                }
            }
            // empty space: tap to keep writing at the end
            Box(
                Modifier.fillMaxWidth().height(240.dp).clickable(
                    interactionSource = remember { MutableInteractionSource() }, indication = null,
                ) { model.focusEnd() }
            )
        }

        // ---- formatting bar (while typing) ----
        if (model.focused != null) FormatBar(model)

        // ---- bottom bar ----
        Row(
            verticalAlignment = Alignment.CenterVertically,
            modifier = Modifier.fillMaxWidth().height(52.dp).padding(horizontal = 4.dp),
        ) {
            Box {
                IconButton(onClick = { captureAnchor(); insertMenu = true }) { Icon(Icons.Outlined.Add, "Προσθήκη") }
                DropdownMenu(expanded = insertMenu, onDismissRequest = { insertMenu = false }) {
                    DropdownMenuItem(
                        text = { Text("Λίστα ελέγχου") }, leadingIcon = { Icon(Icons.Outlined.CheckBox, null) },
                        onClick = { insertMenu = false; insertBlocks(listOf(Block.Check(newKey(), "", false))) },
                    )
                    DropdownMenuItem(
                        text = { Text("Εικόνα") }, leadingIcon = { Icon(Icons.Outlined.Image, null) },
                        onClick = {
                            insertMenu = false
                            pickImages.launch(PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly))
                        },
                    )
                    DropdownMenuItem(
                        text = { Text("Φωτογραφία") }, leadingIcon = { Icon(Icons.Outlined.CameraAlt, null) },
                        onClick = {
                            insertMenu = false
                            val (f, uri) = Attachments.newCameraFile(ctx)
                            cameraFile = f
                            try { takePhoto.launch(uri) } catch (_: ActivityNotFoundException) {
                                Toast.makeText(ctx, "Δεν βρέθηκε κάμερα", Toast.LENGTH_SHORT).show()
                            }
                        },
                    )
                    DropdownMenuItem(
                        text = { Text("Αρχείο") }, leadingIcon = { Icon(Icons.Outlined.AttachFile, null) },
                        onClick = { insertMenu = false; pickFiles.launch(arrayOf("*/*")) },
                    )
                    DropdownMenuItem(
                        text = { Text("Πίνακας") }, leadingIcon = { Icon(Icons.Outlined.TableChart, null) },
                        onClick = {
                            insertMenu = false
                            insertBlocks(listOf(Block.Table(newKey(), List(3) { List(3) { "" } })))
                        },
                    )
                }
            }
            IconButton(onClick = { showColors = true }) { Icon(Icons.Outlined.Palette, "Χρώμα") }
            IconButton(onClick = { showLabels = true }) { Icon(Icons.AutoMirrored.Outlined.Label, "Ετικέτες") }
            Spacer(Modifier.weight(1f))
            Text(formatEdited(n.updated), style = MaterialTheme.typography.labelSmall, color = hint, maxLines = 1)
            Spacer(Modifier.weight(1f))
            Box {
                IconButton(onClick = { menu = true }) { Icon(Icons.Outlined.MoreVert, "Περισσότερα") }
                DropdownMenu(expanded = menu, onDismissRequest = { menu = false }) {
                    DropdownMenuItem(
                        text = { Text("Κοινοποίηση") }, leadingIcon = { Icon(Icons.Outlined.Share, null) },
                        onClick = { menu = false; shareNote(ctx, n) },
                    )
                    DropdownMenuItem(
                        text = { Text("Αντιγραφή κειμένου") }, leadingIcon = { Icon(Icons.Outlined.ContentCopy, null) },
                        onClick = { menu = false; copyToClipboard(ctx, n.asText()) },
                    )
                    DropdownMenuItem(
                        text = { Text("Δημιουργία αντιγράφου") }, leadingIcon = { Icon(Icons.Outlined.FileCopy, null) },
                        onClick = { menu = false; vm.duplicate(id) },
                    )
                    HorizontalDivider()
                    DropdownMenuItem(
                        text = { Text("Διαγραφή") }, leadingIcon = { Icon(Icons.Outlined.Delete, null) },
                        onClick = { menu = false; vm.trash(id) },
                    )
                }
            }
        }
    }

    if (showColors) ModalBottomSheet(onDismissRequest = { showColors = false }) {
        Text("Χρώμα", style = MaterialTheme.typography.titleMedium, modifier = Modifier.padding(start = 20.dp, bottom = 8.dp))
        ColorRow(selected = n.color, onPick = { vm.setColor(id, it) })
        Spacer(Modifier.height(32.dp))
    }

    if (showLabels) LabelsDialog(
        current = n.labels, all = vm.labels,
        onDone = { vm.setLabels(id, it); showLabels = false },
        onDismiss = { showLabels = false },
    )

    if (showReminder) ReminderDialog(
        current = n.reminderAt,
        onSet = { at ->
            showReminder = false
            if (at > 0 && at <= System.currentTimeMillis()) {
                Toast.makeText(ctx, "Αυτή η ώρα έχει ήδη περάσει", Toast.LENGTH_SHORT).show()
                return@ReminderDialog
            }
            if (at > 0 && Build.VERSION.SDK_INT >= 33 && !Reminders.canNotify(ctx)) {
                notifPermission.launch(Manifest.permission.POST_NOTIFICATIONS)
            }
            vm.setReminder(id, at)
        },
        onDismiss = { showReminder = false },
    )

    viewer?.let { file ->
        ImageViewer(
            file = file,
            onClose = { viewer = null },
            onShare = { Attachments.share(ctx, null, null, listOf(file)) },
            onOpen = { Attachments.open(ctx, file) },
        )
    }
}

// ---------------- formatting bar ----------------

@Composable
private fun FormatBar(model: EditorModel) {
    val ctx = LocalContext.current
    val block = model.focusedBlock()
    val v = model.focused?.let { model.values[it] }
    val isText = block is Block.Text
    val link = v?.let { if (it.selection.collapsed) Md.linkAt(it.text, it.selection.start) else null }
    Surface(color = MaterialTheme.colorScheme.surfaceContainerHigh, modifier = Modifier.fillMaxWidth()) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            modifier = Modifier.horizontalScroll(rememberScrollState()).padding(horizontal = 4.dp).height(48.dp),
        ) {
            if (link != null) {
                AssistChip(
                    onClick = { openLink(ctx, link.uri!!) },
                    label = { Text(linkLabel(link.uri!!), maxLines = 1, overflow = TextOverflow.Ellipsis, modifier = Modifier.width(140.dp)) },
                    leadingIcon = { Icon(Icons.AutoMirrored.Outlined.OpenInNew, null, Modifier.size(AssistChipDefaults.IconSize)) },
                    modifier = Modifier.padding(horizontal = 4.dp),
                )
                VerticalDivider(Modifier.height(24.dp))
            }
            FmtIcon(Icons.Outlined.FormatBold, "Έντονα") { model.format { Format.toggleWrap(it, "**") } }
            FmtIcon(Icons.Outlined.FormatItalic, "Πλάγια") { model.format { Format.toggleWrap(it, "*") } }
            FmtIcon(Icons.Outlined.FormatUnderlined, "Υπογράμμιση") { model.format { Format.toggleWrap(it, "__") } }
            FmtIcon(Icons.Outlined.FormatStrikethrough, "Διακριτή διαγραφή") { model.format { Format.toggleWrap(it, "~~") } }
            VerticalDivider(Modifier.height(24.dp).padding(horizontal = 4.dp))
            FmtText("H1", "Επικεφαλίδα 1", enabled = isText) { model.format { Format.toggleHeading(it, 1) } }
            FmtText("H2", "Επικεφαλίδα 2", enabled = isText) { model.format { Format.toggleHeading(it, 2) } }
            FmtIcon(Icons.Outlined.FormatListBulleted, "Κουκκίδες", enabled = isText) { model.format(Format::toggleBullets) }
            FmtIcon(Icons.Outlined.FormatListNumbered, "Αρίθμηση", enabled = isText) { model.format(Format::toggleNumbers) }
            FmtIcon(Icons.Outlined.CheckBox, "Λίστα ελέγχου") { model.toggleChecklist() }
        }
    }
}

@Composable
private fun FmtIcon(icon: androidx.compose.ui.graphics.vector.ImageVector, label: String, enabled: Boolean = true, onClick: () -> Unit) {
    IconButton(onClick = onClick, enabled = enabled) { Icon(icon, label) }
}

@Composable
private fun FmtText(text: String, label: String, enabled: Boolean, onClick: () -> Unit) {
    TextButton(onClick = onClick, enabled = enabled, contentPadding = PaddingValues(horizontal = 8.dp), modifier = Modifier.height(40.dp)) {
        Text(text, fontWeight = FontWeight.Bold, color = if (enabled) MaterialTheme.colorScheme.onSurface else MaterialTheme.colorScheme.onSurface.copy(alpha = 0.38f))
    }
}

fun linkLabel(uri: String) = uri.removePrefix("mailto:").removePrefix("tel:").removePrefix("https://").removePrefix("http://")

fun openLink(ctx: Context, uri: String) {
    val action = if (uri.startsWith("tel:")) Intent.ACTION_DIAL else Intent.ACTION_VIEW
    try { ctx.startActivity(Intent(action, Uri.parse(uri))) } catch (_: ActivityNotFoundException) {
        Toast.makeText(ctx, "Δεν βρέθηκε εφαρμογή", Toast.LENGTH_SHORT).show()
    }
}

// ---------------- chips ----------------

@Composable
fun ReminderChip(at: Long, small: Boolean = false, onClick: (() -> Unit)? = null) {
    val past = at <= System.currentTimeMillis()
    Surface(
        shape = RoundedCornerShape(8.dp), color = Color.Black.copy(alpha = 0.07f),
        modifier = if (onClick != null) Modifier.clickable(onClick = onClick) else Modifier,
    ) {
        Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.padding(horizontal = 8.dp, vertical = if (small) 3.dp else 5.dp)) {
            Icon(if (past) Icons.Outlined.Notifications else Icons.Outlined.NotificationsActive, null, Modifier.size(14.dp).alpha(if (past) 0.5f else 0.85f))
            Spacer(Modifier.width(4.dp))
            Text(
                Reminders.label(at), style = MaterialTheme.typography.labelSmall,
                textDecoration = if (past) androidx.compose.ui.text.style.TextDecoration.LineThrough else null,
                modifier = Modifier.alpha(if (past) 0.6f else 1f),
            )
        }
    }
}

@Composable
fun LabelChip(text: String, small: Boolean = false, onClick: (() -> Unit)? = null) {
    Surface(
        shape = RoundedCornerShape(8.dp), color = Color.Black.copy(alpha = 0.07f),
        modifier = if (onClick != null) Modifier.clickable(onClick = onClick) else Modifier,
    ) {
        Text(
            text, style = MaterialTheme.typography.labelSmall, maxLines = 1,
            modifier = Modifier.padding(horizontal = 8.dp, vertical = if (small) 3.dp else 5.dp),
        )
    }
}

// ---------------- dialogs ----------------

@Composable
fun ColorRow(selected: Int, onPick: (Int) -> Unit) {
    LazyRow(
        contentPadding = PaddingValues(horizontal = 16.dp, vertical = 8.dp),
        horizontalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        itemsIndexed(NotePalette) { i, _ ->
            Box(
                contentAlignment = Alignment.Center,
                modifier = Modifier
                    .size(44.dp)
                    .background(noteColor(i), CircleShape)
                    .border(
                        if (i == selected) 2.dp else 1.dp,
                        if (i == selected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.outlineVariant,
                        CircleShape,
                    )
                    .clickable { onPick(i) },
            ) {
                CompositionLocalProvider(LocalContentColor provides MaterialTheme.colorScheme.onSurface) {
                    when {
                        i == selected -> Icon(Icons.Outlined.Check, "Επιλεγμένο")
                        i == 0 -> Icon(Icons.Outlined.FormatColorReset, "Χωρίς χρώμα", Modifier.alpha(0.6f))
                    }
                }
            }
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun LabelsDialog(current: List<String>, all: List<String>, onDone: (List<String>) -> Unit, onDismiss: () -> Unit) {
    val selected = remember { mutableStateListOf<String>().apply { addAll(current) } }
    val options = remember { mutableStateListOf<String>().apply { addAll((all + current).distinct()) } }
    var text by remember { mutableStateOf("") }
    fun addTyped() {
        val t = text.trim()
        if (t.isNotEmpty()) {
            if (t !in options) options.add(t)
            if (t !in selected) selected.add(t)
        }
        text = ""
    }
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Ετικέτες") },
        text = {
            Column {
                OutlinedTextField(
                    value = text, onValueChange = { text = it.replace('\n', ' ') }, singleLine = true,
                    placeholder = { Text("Νέα ετικέτα, π.χ. Δουλειά") },
                    trailingIcon = { IconButton(onClick = ::addTyped, enabled = text.isNotBlank()) { Icon(Icons.Outlined.Add, "Προσθήκη") } },
                    keyboardOptions = KeyboardOptions(capitalization = KeyboardCapitalization.Sentences, imeAction = ImeAction.Done),
                    keyboardActions = KeyboardActions(onDone = { addTyped() }),
                    modifier = Modifier.fillMaxWidth(),
                )
                if (options.isNotEmpty()) {
                    Spacer(Modifier.height(12.dp))
                    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        options.forEach { l ->
                            FilterChip(
                                selected = l in selected,
                                onClick = { if (l in selected) selected.remove(l) else selected.add(l) },
                                label = { Text(l) },
                                leadingIcon = if (l in selected) { { Icon(Icons.Outlined.Check, null, Modifier.size(16.dp)) } } else null,
                            )
                        }
                    }
                }
            }
        },
        confirmButton = { TextButton(onClick = { addTyped(); onDone(selected.toList()) }) { Text("OK") } },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Άκυρο") } },
    )
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun ReminderDialog(current: Long, onSet: (Long) -> Unit, onDismiss: () -> Unit) {
    var step by remember { mutableStateOf(0) }
    val zone = ZoneId.systemDefault()
    fun at(date: LocalDate, h: Int, m: Int) = LocalDateTime.of(date, LocalTime.of(h, m)).atZone(zone).toInstant().toEpochMilli()
    val today = LocalDate.now(zone)
    val nowTime = LocalTime.now(zone)
    val dateState = rememberDatePickerState(
        initialSelectedDateMillis = (if (current > 0) Instant.ofEpochMilli(current).atZone(zone).toLocalDate() else today)
            .atStartOfDay(ZoneOffset.UTC).toInstant().toEpochMilli(),
    )
    val initial = if (current > 0) Instant.ofEpochMilli(current).atZone(zone).toLocalTime() else LocalTime.of(9, 0)
    val timeState = rememberTimePickerState(initialHour = initial.hour, initialMinute = initial.minute, is24Hour = true)

    when (step) {
        0 -> AlertDialog(
            onDismissRequest = onDismiss,
            title = { Text("Υπενθύμιση") },
            text = {
                Column {
                    if (current > 0) Text("Τώρα: " + Reminders.label(current), color = MaterialTheme.colorScheme.primary, modifier = Modifier.padding(bottom = 8.dp))
                    val options = buildList {
                        add("Σε 1 ώρα" to System.currentTimeMillis() + 60 * 60 * 1000)
                        if (nowTime.isBefore(LocalTime.of(18, 0))) add("Σήμερα 18:00" to at(today, 18, 0))
                        else if (nowTime.isBefore(LocalTime.of(21, 0))) add("Απόψε 21:00" to at(today, 21, 0))
                        add("Αύριο 09:00" to at(today.plusDays(1), 9, 0))
                        add("Δευτέρα 09:00" to at(today.with(TemporalAdjusters.next(java.time.DayOfWeek.MONDAY)), 9, 0))
                    }
                    options.forEach { (label, t) ->
                        Text(
                            label, style = MaterialTheme.typography.bodyLarge,
                            modifier = Modifier.fillMaxWidth().clickable { onSet(t) }.padding(vertical = 12.dp),
                        )
                    }
                    Text(
                        "Ημερομηνία και ώρα…", style = MaterialTheme.typography.bodyLarge, color = MaterialTheme.colorScheme.primary,
                        modifier = Modifier.fillMaxWidth().clickable { step = 1 }.padding(vertical = 12.dp),
                    )
                }
            },
            confirmButton = {
                if (current > 0) TextButton(onClick = { onSet(0) }) { Text("Αφαίρεση") }
                else TextButton(onClick = onDismiss) { Text("Άκυρο") }
            },
        )
        1 -> DatePickerDialog(
            onDismissRequest = onDismiss,
            confirmButton = { TextButton(onClick = { step = 2 }, enabled = dateState.selectedDateMillis != null) { Text("Επόμενο") } },
            dismissButton = { TextButton(onClick = onDismiss) { Text("Άκυρο") } },
        ) { DatePicker(dateState) }
        else -> AlertDialog(
            onDismissRequest = onDismiss,
            text = { TimePicker(timeState) },
            confirmButton = {
                TextButton(onClick = {
                    val date = Instant.ofEpochMilli(dateState.selectedDateMillis ?: 0).atZone(ZoneOffset.UTC).toLocalDate()
                    onSet(at(date, timeState.hour, timeState.minute))
                }) { Text("OK") }
            },
            dismissButton = { TextButton(onClick = { step = 1 }) { Text("Πίσω") } },
        )
    }
}

@Composable
private fun ImageViewer(file: String, onClose: () -> Unit, onShare: () -> Unit, onOpen: () -> Unit) {
    Dialog(onDismissRequest = onClose, properties = DialogProperties(usePlatformDefaultWidth = false)) {
        val (bmp, _) = rememberAttachmentBitmap(file, 2048)
        var scale by remember { mutableFloatStateOf(1f) }
        var offset by remember { mutableStateOf(Offset.Zero) }
        Box(
            Modifier.fillMaxSize().background(Color.Black)
                .pointerInput(Unit) {
                    detectTransformGestures { _, pan, zoom, _ ->
                        scale = (scale * zoom).coerceIn(1f, 6f)
                        offset = if (scale == 1f) Offset.Zero else offset + pan
                    }
                }
                .pointerInput(Unit) {
                    detectTapGestures(onDoubleTap = {
                        if (scale > 1f) { scale = 1f; offset = Offset.Zero } else scale = 2.5f
                    })
                },
        ) {
            bmp?.let {
                Image(
                    it, null, contentScale = ContentScale.Fit,
                    modifier = Modifier.fillMaxSize().graphicsLayer(scaleX = scale, scaleY = scale, translationX = offset.x, translationY = offset.y),
                )
            }
            Row(Modifier.fillMaxWidth().statusBarsPadding().padding(4.dp)) {
                CompositionLocalProvider(LocalContentColor provides Color.White) {
                    IconButton(onClick = onClose) { Icon(Icons.Outlined.Close, "Κλείσιμο") }
                    Spacer(Modifier.weight(1f))
                    IconButton(onClick = onShare) { Icon(Icons.Outlined.Share, "Κοινοποίηση") }
                    IconButton(onClick = onOpen) { Icon(Icons.AutoMirrored.Outlined.OpenInNew, "Άνοιγμα με…") }
                }
            }
        }
    }
}

fun shareNote(ctx: Context, n: Note) = Attachments.share(ctx, n.asText(), n.title.trim(), n.attachments)

private fun copyToClipboard(ctx: Context, text: String) {
    val cm = ctx.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
    cm.setPrimaryClip(ClipData.newPlainText("Σημείωση", text))
    if (Build.VERSION.SDK_INT < 33) Toast.makeText(ctx, "Αντιγράφηκε", Toast.LENGTH_SHORT).show()
}
