package app.quicknotes.ui

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.widget.Toast
import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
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
import androidx.compose.foundation.layout.heightIn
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
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.ArrowBack
import androidx.compose.material.icons.automirrored.outlined.Label
import androidx.compose.material.icons.automirrored.outlined.Notes
import androidx.compose.material.icons.filled.PushPin
import androidx.compose.material.icons.outlined.Add
import androidx.compose.material.icons.outlined.Check
import androidx.compose.material.icons.outlined.Checklist
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.ContentCopy
import androidx.compose.material.icons.outlined.Delete
import androidx.compose.material.icons.outlined.ExpandLess
import androidx.compose.material.icons.outlined.ExpandMore
import androidx.compose.material.icons.outlined.FileCopy
import androidx.compose.material.icons.outlined.FormatColorReset
import androidx.compose.material.icons.outlined.MoreVert
import androidx.compose.material.icons.outlined.Palette
import androidx.compose.material.icons.outlined.PushPin
import androidx.compose.material.icons.outlined.Share
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Checkbox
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
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshots.SnapshotStateList
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onPreviewKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.TextRange
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.input.TextFieldValue
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import app.quicknotes.CheckItem
import app.quicknotes.Note
import app.quicknotes.NotesViewModel
import app.quicknotes.itemsToBody
import app.quicknotes.newKey
import app.quicknotes.parseItems

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun EditorScreen(n: Note, vm: NotesViewModel) {
    val id = n.id
    val ctx = LocalContext.current
    BackHandler { vm.closeEditor() }

    var title by remember(id) { mutableStateOf(TextFieldValue(n.title)) }
    var body by remember(id, n.checklist) { mutableStateOf(TextFieldValue(n.body, TextRange(n.body.length))) }
    val items = remember(id, n.checklist) { mutableStateListOf<CheckItem>().apply { addAll(parseItems(n.body)) } }

    val bodyFocus = remember { FocusRequester() }
    val fresh = vm.freshId == id
    var showColors by remember { mutableStateOf(false) }
    var showLabel by remember { mutableStateOf(false) }
    var menu by remember { mutableStateOf(false) }

    LaunchedEffect(id) { if (fresh && !n.checklist) bodyFocus.requestFocus() }

    val textStyle = TextStyle(color = MaterialTheme.colorScheme.onSurface, fontSize = 17.sp, lineHeight = 25.sp)
    val cursor = SolidColor(MaterialTheme.colorScheme.primary)
    val hint = MaterialTheme.colorScheme.onSurfaceVariant

    Column(
        Modifier.fillMaxSize().background(noteColor(n.color)).navigationBarsPadding().imePadding()
    ) {
        // ---- top bar ----
        Row(
            verticalAlignment = Alignment.CenterVertically,
            modifier = Modifier.statusBarsPadding().fillMaxWidth().height(56.dp).padding(horizontal = 4.dp),
        ) {
            IconButton(onClick = vm::closeEditor) { Icon(Icons.AutoMirrored.Outlined.ArrowBack, "Πίσω") }
            Spacer(Modifier.weight(1f))
            IconButton(onClick = { vm.togglePin(id) }) {
                Icon(if (n.pinned) Icons.Filled.PushPin else Icons.Outlined.PushPin, if (n.pinned) "Ξεκαρφίτσωμα" else "Καρφίτσωμα")
            }
            IconButton(onClick = { vm.toggleChecklist(id) }) {
                Icon(
                    if (n.checklist) Icons.AutoMirrored.Outlined.Notes else Icons.Outlined.Checklist,
                    if (n.checklist) "Μετατροπή σε κείμενο" else "Μετατροπή σε λίστα",
                )
            }
        }

        // ---- content ----
        Column(Modifier.weight(1f).verticalScroll(rememberScrollState()).padding(horizontal = 20.dp)) {
            Box {
                if (title.text.isEmpty()) Text("Τίτλος", style = textStyle.copy(fontSize = 22.sp, fontWeight = FontWeight.SemiBold, color = hint))
                BasicTextField(
                    value = title,
                    onValueChange = { v ->
                        val clean = v.copy(text = v.text.replace('\n', ' '))
                        title = clean
                        vm.edit(id) { it.copy(title = clean.text) }
                    },
                    textStyle = textStyle.copy(fontSize = 22.sp, fontWeight = FontWeight.SemiBold, lineHeight = 30.sp),
                    cursorBrush = cursor,
                    keyboardOptions = KeyboardOptions(capitalization = KeyboardCapitalization.Sentences, imeAction = ImeAction.Next),
                    keyboardActions = KeyboardActions(onNext = { if (!n.checklist) bodyFocus.requestFocus() }),
                    modifier = Modifier.fillMaxWidth(),
                )
            }
            Spacer(Modifier.height(12.dp))
            if (n.checklist) {
                ChecklistEditor(
                    items = items,
                    focusFirst = fresh,
                    textStyle = textStyle,
                    onChange = { vm.edit(id) { it.copy(body = itemsToBody(items)) } },
                )
                Spacer(Modifier.height(80.dp))
            } else {
                Box {
                    if (body.text.isEmpty()) Text("Σημείωση", style = textStyle.copy(color = hint))
                    BasicTextField(
                        value = body,
                        onValueChange = { v ->
                            val changed = v.text != body.text
                            body = v
                            if (changed) vm.edit(id) { it.copy(body = v.text) }
                        },
                        textStyle = textStyle,
                        cursorBrush = cursor,
                        keyboardOptions = KeyboardOptions(capitalization = KeyboardCapitalization.Sentences),
                        modifier = Modifier.fillMaxWidth().heightIn(min = 420.dp).focusRequester(bodyFocus),
                    )
                }
            }
        }

        // ---- bottom bar ----
        Row(
            verticalAlignment = Alignment.CenterVertically,
            modifier = Modifier.fillMaxWidth().height(52.dp).padding(horizontal = 4.dp),
        ) {
            IconButton(onClick = { showColors = true }) { Icon(Icons.Outlined.Palette, "Χρώμα") }
            IconButton(onClick = { showLabel = true }) { Icon(Icons.AutoMirrored.Outlined.Label, "Ετικέτα") }
            Text(
                if (n.label.isNotBlank()) n.label else "",
                style = MaterialTheme.typography.labelMedium, maxLines = 1,
                modifier = Modifier.clickable { showLabel = true },
            )
            Spacer(Modifier.weight(1f))
            Text(formatEdited(n.updated), style = MaterialTheme.typography.labelSmall, color = hint)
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

    if (showLabel) LabelDialog(
        current = n.label,
        all = vm.labels,
        onPick = { vm.setLabel(id, it); showLabel = false },
        onDismiss = { showLabel = false },
    )
}

@Composable
private fun ChecklistEditor(
    items: SnapshotStateList<CheckItem>,
    focusFirst: Boolean,
    textStyle: TextStyle,
    onChange: () -> Unit,
) {
    var focusKey by remember { mutableStateOf(if (focusFirst) items.firstOrNull { !it.checked }?.key else null) }
    var showDone by remember { mutableStateOf(true) }

    fun indexOf(k: Long) = items.indexOfFirst { it.key == k }

    fun addAfterOpen(): Long {
        val item = CheckItem(newKey(), "", false)
        items.add(items.indexOfLast { !it.checked } + 1, item)
        onChange()
        return item.key
    }

    val open = items.filter { !it.checked }
    val done = items.filter { it.checked }

    @Composable
    fun row(item: CheckItem) = key(item.key) {
        CheckRow(
            item = item,
            focusMe = focusKey == item.key,
            onFocused = { focusKey = null },
            textStyle = textStyle,
            onText = { t -> indexOf(item.key).takeIf { it >= 0 }?.let { items[it] = items[it].copy(text = t); onChange() } },
            onCheck = { c -> indexOf(item.key).takeIf { it >= 0 }?.let { items[it] = items[it].copy(checked = c); onChange() } },
            onSplit = { parts ->
                val i = indexOf(item.key)
                if (i >= 0) {
                    items[i] = items[i].copy(text = parts.first())
                    val added = parts.drop(1).map { CheckItem(newKey(), it, false) }
                    items.addAll(i + 1, added)
                    focusKey = added.lastOrNull()?.key
                    onChange()
                }
            },
            onDelete = {
                val i = indexOf(item.key)
                if (i >= 0) {
                    items.removeAt(i)
                    // focus the previous open item, like a text editor
                    focusKey = items.take(i).lastOrNull { !it.checked }?.key
                    onChange()
                }
            },
        )
    }

    open.forEach { row(it) }
    Row(
        verticalAlignment = Alignment.CenterVertically,
        modifier = Modifier.fillMaxWidth().clickable { focusKey = addAfterOpen() }.padding(vertical = 10.dp),
    ) {
        Icon(Icons.Outlined.Add, null, Modifier.padding(start = 12.dp, end = 14.dp).alpha(0.7f))
        Text("Στοιχείο λίστας", style = textStyle.copy(color = MaterialTheme.colorScheme.onSurfaceVariant))
    }
    if (done.isNotEmpty()) {
        HorizontalDivider(Modifier.padding(vertical = 6.dp))
        Row(
            verticalAlignment = Alignment.CenterVertically,
            modifier = Modifier.fillMaxWidth().clickable { showDone = !showDone }.padding(vertical = 8.dp),
        ) {
            Icon(if (showDone) Icons.Outlined.ExpandLess else Icons.Outlined.ExpandMore, null, Modifier.padding(start = 12.dp, end = 14.dp))
            Text(
                if (done.size == 1) "1 ολοκληρωμένο" else "${done.size} ολοκληρωμένα",
                style = MaterialTheme.typography.labelLarge, color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
        if (showDone) done.forEach { row(it) }
    }
}

@Composable
private fun CheckRow(
    item: CheckItem,
    focusMe: Boolean,
    onFocused: () -> Unit,
    textStyle: TextStyle,
    onText: (String) -> Unit,
    onCheck: (Boolean) -> Unit,
    onSplit: (List<String>) -> Unit,
    onDelete: () -> Unit,
) {
    val fr = remember { FocusRequester() }
    var focused by remember { mutableStateOf(false) }
    LaunchedEffect(focusMe) { if (focusMe) { fr.requestFocus(); onFocused() } }

    Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.fillMaxWidth()) {
        Checkbox(checked = item.checked, onCheckedChange = onCheck)
        BasicTextField(
            value = item.text,
            onValueChange = { v -> if ('\n' in v) onSplit(v.split('\n')) else onText(v) },
            textStyle = if (item.checked) textStyle.copy(
                textDecoration = TextDecoration.LineThrough,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            ) else textStyle,
            cursorBrush = SolidColor(MaterialTheme.colorScheme.primary),
            keyboardOptions = KeyboardOptions(capitalization = KeyboardCapitalization.Sentences),
            modifier = Modifier
                .weight(1f)
                .padding(vertical = 6.dp)
                .focusRequester(fr)
                .onFocusChanged { focused = it.isFocused }
                .onPreviewKeyEvent { e ->
                    if (e.type == KeyEventType.KeyDown && e.key == Key.Backspace && item.text.isEmpty()) {
                        onDelete(); true
                    } else false
                },
        )
        if (focused) IconButton(onClick = onDelete, modifier = Modifier.size(40.dp)) {
            Icon(Icons.Outlined.Close, "Αφαίρεση στοιχείου", Modifier.size(20.dp))
        } else Spacer(Modifier.width(40.dp))
    }
}

@Composable
fun ColorRow(selected: Int, onPick: (Int) -> Unit) {
    LazyRow(
        contentPadding = PaddingValues(horizontal = 16.dp, vertical = 8.dp),
        horizontalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        itemsIndexed(NotePalette) { i, _ ->
            val c = noteColor(i)
            Box(
                contentAlignment = Alignment.Center,
                modifier = Modifier
                    .size(44.dp)
                    .background(c, CircleShape)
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
private fun LabelDialog(current: String, all: List<String>, onPick: (String) -> Unit, onDismiss: () -> Unit) {
    var text by remember { mutableStateOf(current) }
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Ετικέτα") },
        text = {
            Column {
                OutlinedTextField(
                    value = text, onValueChange = { text = it.replace('\n', ' ') }, singleLine = true,
                    placeholder = { Text("π.χ. Δουλειά, Σπίτι, Ιδέες") },
                    keyboardOptions = KeyboardOptions(capitalization = KeyboardCapitalization.Sentences, imeAction = ImeAction.Done),
                    keyboardActions = KeyboardActions(onDone = { onPick(text) }),
                    modifier = Modifier.fillMaxWidth(),
                )
                if (all.isNotEmpty()) {
                    Spacer(Modifier.height(12.dp))
                    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        all.forEach { l -> FilterChip(selected = l == current, onClick = { onPick(l) }, label = { Text(l) }) }
                    }
                }
            }
        },
        confirmButton = { TextButton(onClick = { onPick(text) }) { Text("OK") } },
        dismissButton = {
            if (current.isNotBlank()) TextButton(onClick = { onPick("") }) { Text("Αφαίρεση") }
            else TextButton(onClick = onDismiss) { Text("Άκυρο") }
        },
    )
}

private fun copyToClipboard(ctx: Context, text: String) {
    val cm = ctx.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
    cm.setPrimaryClip(ClipData.newPlainText("Σημείωση", text))
    if (android.os.Build.VERSION.SDK_INT < 33) Toast.makeText(ctx, "Αντιγράφηκε", Toast.LENGTH_SHORT).show()
}
