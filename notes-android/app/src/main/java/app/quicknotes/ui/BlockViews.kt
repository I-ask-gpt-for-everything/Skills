package app.quicknotes.ui

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Add
import androidx.compose.material.icons.outlined.AudioFile
import androidx.compose.material.icons.outlined.BrokenImage
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.Description
import androidx.compose.material.icons.outlined.InsertDriveFile
import androidx.compose.material.icons.outlined.MoreVert
import androidx.compose.material.icons.outlined.PictureAsPdf
import androidx.compose.material.icons.outlined.TableChart
import androidx.compose.material.icons.outlined.VideoFile
import androidx.compose.material3.Checkbox
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.produceState
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onPreviewKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.TextRange
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import app.quicknotes.Attachments
import app.quicknotes.Block

/** Runs a pending focus request addressed to [key]. */
@Composable
fun FocusEffect(model: EditorModel, key: Long, focus: (pos: Int) -> Unit) {
    val req = model.focusRequest
    LaunchedEffect(req) {
        if (req != null && req.key == key) {
            withFrameNanos { }
            runCatching { focus(req.pos) }
            if (model.focusRequest == req) model.focusRequest = null
        }
    }
}

@Composable
fun TextBlockView(key: Long, model: EditorModel, placeholder: String?, style: TextStyle, modifier: Modifier = Modifier) {
    val v = model.values[key] ?: return
    val fr = remember { FocusRequester() }
    var focused by remember { mutableStateOf(false) }
    val cs = MaterialTheme.colorScheme
    FocusEffect(model, key) { pos ->
        fr.requestFocus()
        model.values[key]?.let { cur -> model.values[key] = cur.copy(selection = TextRange(if (pos < 0) cur.text.length else pos.coerceAtMost(cur.text.length))) }
    }
    Box(modifier.padding(vertical = 8.dp)) {
        if (v.text.isEmpty() && placeholder != null) Text(placeholder, style = style.copy(color = cs.onSurfaceVariant))
        BasicTextField(
            value = v,
            onValueChange = { model.onText(key, it) },
            textStyle = style,
            cursorBrush = SolidColor(cs.primary),
            visualTransformation = MdTransformation(if (focused) v.selection else null, cs.primary, cs.onSurfaceVariant.copy(alpha = 0.6f)),
            keyboardOptions = KeyboardOptions(capitalization = KeyboardCapitalization.Sentences),
            modifier = Modifier.fillMaxWidth().focusRequester(fr).onFocusChanged {
                focused = it.isFocused
                model.onFocus(key, it.isFocused)
            },
        )
    }
}

@Composable
fun CheckBlockView(b: Block.Check, model: EditorModel, style: TextStyle, lastOfGroup: Boolean, modifier: Modifier = Modifier) {
    val v = model.values[b.key] ?: return
    val fr = remember { FocusRequester() }
    var focused by remember { mutableStateOf(false) }
    val cs = MaterialTheme.colorScheme
    FocusEffect(model, b.key) { pos ->
        fr.requestFocus()
        model.values[b.key]?.let { cur -> model.values[b.key] = cur.copy(selection = TextRange(if (pos < 0) cur.text.length else pos.coerceAtMost(cur.text.length))) }
    }
    Column(modifier) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Checkbox(checked = b.checked, onCheckedChange = { model.setChecked(b.key, it) }, modifier = Modifier.size(40.dp))
            BasicTextField(
                value = v,
                onValueChange = { model.onText(b.key, it) },
                textStyle = if (b.checked) style.copy(textDecoration = TextDecoration.LineThrough, color = cs.onSurfaceVariant) else style,
                cursorBrush = SolidColor(cs.primary),
                visualTransformation = MdTransformation(if (focused) v.selection else null, cs.primary, cs.onSurfaceVariant.copy(alpha = 0.6f)),
                keyboardOptions = KeyboardOptions(capitalization = KeyboardCapitalization.Sentences),
                modifier = Modifier.weight(1f).padding(vertical = 6.dp).focusRequester(fr)
                    .onFocusChanged { focused = it.isFocused; model.onFocus(b.key, it.isFocused) }
                    .onPreviewKeyEvent { e ->
                        if (e.type == KeyEventType.KeyDown && e.key == Key.Backspace && v.text.isEmpty()) {
                            model.deleteBlock(b.key); true
                        } else false
                    },
            )
            if (focused) IconButton(onClick = { model.deleteBlock(b.key) }, modifier = Modifier.size(36.dp)) {
                Icon(Icons.Outlined.Close, "Αφαίρεση στοιχείου", Modifier.size(18.dp))
            }
        }
        if (lastOfGroup) Row(
            verticalAlignment = Alignment.CenterVertically,
            modifier = Modifier.fillMaxWidth().clip(RoundedCornerShape(8.dp)).clickable { model.addCheckAfter(b.key) }.padding(vertical = 8.dp),
        ) {
            Icon(Icons.Outlined.Add, null, Modifier.padding(start = 8.dp, end = 10.dp).size(22.dp).alpha(0.7f))
            Text("Στοιχείο λίστας", style = style.copy(color = cs.onSurfaceVariant))
        }
    }
}

@Composable
fun rememberAttachmentBitmap(file: String, maxPx: Int): Pair<ImageBitmap?, Boolean> {
    val ctx = LocalContext.current
    val state = produceState<Pair<ImageBitmap?, Boolean>>(null to false, file, maxPx) {
        value = Attachments.loadBitmap(ctx, file, maxPx) to true
    }
    return state.value
}

@Composable
fun ImageBlockView(b: Block.Image, onOpen: () -> Unit, onRemove: () -> Unit, modifier: Modifier = Modifier) {
    val (bmp, done) = rememberAttachmentBitmap(b.file, 1280)
    Box(modifier.padding(vertical = 6.dp).clip(RoundedCornerShape(12.dp))) {
        if (bmp != null) {
            Image(
                bmp, b.name, contentScale = ContentScale.Crop,
                modifier = Modifier.fillMaxWidth().aspectRatio((bmp.width.toFloat() / bmp.height).coerceIn(0.6f, 3f))
                    .clickable(onClick = onOpen),
            )
        } else {
            Box(
                Modifier.fillMaxWidth().height(160.dp).background(Color.Black.copy(alpha = 0.06f)),
                contentAlignment = Alignment.Center,
            ) { if (done) Icon(Icons.Outlined.BrokenImage, "Η εικόνα δεν βρέθηκε") }
        }
        Surface(
            onClick = onRemove, shape = CircleShape, color = Color.Black.copy(alpha = 0.45f),
            modifier = Modifier.align(Alignment.TopEnd).padding(8.dp).size(32.dp),
        ) {
            Box(contentAlignment = Alignment.Center) { Icon(Icons.Outlined.Close, "Αφαίρεση εικόνας", tint = Color.White, modifier = Modifier.size(18.dp)) }
        }
    }
}

fun fileIcon(name: String) = when {
    name.endsWith(".pdf", true) -> Icons.Outlined.PictureAsPdf
    Attachments.mimeOf(name).startsWith("audio/") -> Icons.Outlined.AudioFile
    Attachments.mimeOf(name).startsWith("video/") -> Icons.Outlined.VideoFile
    Attachments.mimeOf(name).startsWith("text/") || name.substringAfterLast('.').lowercase() in setOf("doc", "docx", "odt", "xls", "xlsx", "ppt", "pptx") ->
        Icons.Outlined.Description
    else -> Icons.Outlined.InsertDriveFile
}

@Composable
fun FileBlockView(b: Block.File, onRemove: () -> Unit, modifier: Modifier = Modifier) {
    val ctx = LocalContext.current
    val size = remember(b.file) { Attachments.sizeLabel(ctx, b.file) }
    Surface(
        onClick = { Attachments.open(ctx, b.file) },
        shape = RoundedCornerShape(12.dp),
        color = Color.Black.copy(alpha = 0.05f),
        modifier = modifier.padding(vertical = 6.dp).fillMaxWidth(),
    ) {
        Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.padding(start = 12.dp, top = 6.dp, bottom = 6.dp)) {
            Icon(fileIcon(b.name), null, tint = MaterialTheme.colorScheme.primary)
            Column(Modifier.weight(1f).padding(horizontal = 12.dp)) {
                Text(b.name, style = MaterialTheme.typography.bodyMedium, maxLines = 1, overflow = TextOverflow.Ellipsis)
                Text(size, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
            IconButton(onClick = onRemove) { Icon(Icons.Outlined.Close, "Αφαίρεση αρχείου", Modifier.size(18.dp)) }
        }
    }
}

@Composable
fun TableBlockView(b: Block.Table, model: EditorModel, style: TextStyle, modifier: Modifier = Modifier) {
    val cs = MaterialTheme.colorScheme
    val cols = b.rows.firstOrNull()?.size ?: 1
    var cell by remember { mutableStateOf<Pair<Int, Int>?>(null) }
    var menu by remember { mutableStateOf(false) }
    val requesters = remember { mutableMapOf<Pair<Int, Int>, FocusRequester>() }
    fun fr(r: Int, c: Int) = requesters.getOrPut(r to c) { FocusRequester() }

    FocusEffect(model, b.key) { pos ->
        val p = pos.coerceAtLeast(0)
        fr(p / cols, p % cols).requestFocus()
    }

    Column(modifier.padding(vertical = 6.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Icon(Icons.Outlined.TableChart, null, Modifier.size(18.dp).alpha(0.6f))
            Text(
                "Πίνακας ${b.rows.size}×$cols", style = MaterialTheme.typography.labelMedium, color = cs.onSurfaceVariant,
                modifier = Modifier.padding(start = 6.dp).weight(1f),
            )
            IconButton(onClick = { model.addRow(b.key, cell?.first ?: (b.rows.size - 1)) }, modifier = Modifier.size(36.dp)) {
                Icon(Icons.Outlined.Add, "Νέα γραμμή", Modifier.size(20.dp))
            }
            Box {
                IconButton(onClick = { menu = true }, modifier = Modifier.size(36.dp)) { Icon(Icons.Outlined.MoreVert, "Επιλογές πίνακα", Modifier.size(20.dp)) }
                DropdownMenu(expanded = menu, onDismissRequest = { menu = false }) {
                    val r = cell?.first ?: (b.rows.size - 1)
                    val c = cell?.second ?: (cols - 1)
                    DropdownMenuItem(text = { Text("Γραμμή από κάτω") }, onClick = { menu = false; model.addRow(b.key, r) })
                    DropdownMenuItem(text = { Text("Στήλη δεξιά") }, onClick = { menu = false; model.addCol(b.key, c) })
                    HorizontalDivider()
                    DropdownMenuItem(
                        text = { Text("Διαγραφή γραμμής ${r + 1}") }, enabled = b.rows.size > 1,
                        onClick = { menu = false; cell = null; model.deleteRow(b.key, r) },
                    )
                    DropdownMenuItem(
                        text = { Text("Διαγραφή στήλης ${c + 1}") }, enabled = cols > 1,
                        onClick = { menu = false; cell = null; model.deleteCol(b.key, c) },
                    )
                    DropdownMenuItem(text = { Text("Διαγραφή πίνακα") }, onClick = { menu = false; model.deleteBlock(b.key) })
                }
            }
        }
        Row(Modifier.horizontalScroll(rememberScrollState())) {
            Column(Modifier.clip(RoundedCornerShape(8.dp)).border(1.dp, cs.outlineVariant, RoundedCornerShape(8.dp))) {
                b.rows.forEachIndexed { r, row ->
                    Row(Modifier.height(IntrinsicSize.Min)) {
                        row.forEachIndexed { c, text ->
                            BasicTextField(
                                value = text,
                                onValueChange = { s ->
                                    if ('\n' in s) {
                                        model.setCell(b.key, r, c, s.replace("\n", ""))
                                        if (r + 1 >= b.rows.size) model.addRow(b.key, r)
                                        model.focusRequest = FocusReq(b.key, (r + 1) * cols + c)
                                    } else model.setCell(b.key, r, c, s)
                                },
                                textStyle = if (r == 0) style.copy(fontWeight = FontWeight.SemiBold) else style,
                                cursorBrush = SolidColor(cs.primary),
                                keyboardOptions = KeyboardOptions(capitalization = KeyboardCapitalization.Sentences),
                                modifier = Modifier.width(140.dp).fillMaxHeight()
                                    .background(if (r == 0) cs.onSurface.copy(alpha = 0.06f) else Color.Transparent)
                                    .border(0.5.dp, cs.outlineVariant)
                                    .padding(horizontal = 10.dp, vertical = 8.dp)
                                    .focusRequester(fr(r, c))
                                    .onFocusChanged { if (it.isFocused) cell = r to c },
                            )
                        }
                    }
                }
            }
        }
        Spacer(Modifier.height(2.dp))
    }
}
