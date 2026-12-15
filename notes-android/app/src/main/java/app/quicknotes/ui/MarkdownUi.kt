package app.quicknotes.ui

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.TextRange
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.OffsetMapping
import androidx.compose.ui.text.input.TransformedText
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.unit.em
import app.quicknotes.Md
import app.quicknotes.MdKind
import app.quicknotes.MdParse

fun mdStyle(kind: MdKind, link: Color): SpanStyle = when (kind) {
    MdKind.BOLD -> SpanStyle(fontWeight = FontWeight.Bold)
    MdKind.ITALIC -> SpanStyle(fontStyle = FontStyle.Italic)
    MdKind.UNDERLINE -> SpanStyle(textDecoration = TextDecoration.Underline)
    MdKind.STRIKE -> SpanStyle(textDecoration = TextDecoration.LineThrough)
    MdKind.H1 -> SpanStyle(fontSize = 1.45.em, fontWeight = FontWeight.Bold)
    MdKind.H2 -> SpanStyle(fontSize = 1.22.em, fontWeight = FontWeight.SemiBold)
    MdKind.H3 -> SpanStyle(fontSize = 1.08.em, fontWeight = FontWeight.Bold)
    MdKind.LINK -> SpanStyle(color = link, textDecoration = TextDecoration.Underline)
}

/**
 * Shows Markdown as formatted text while editing. Same characters, same offsets (no risky offset maps):
 * marker characters are dimmed on the lines being edited and shrunk to nothing on the others.
 */
data class MdTransformation(
    val selection: TextRange?,
    val link: Color,
    val dim: Color,
) : VisualTransformation {
    override fun filter(text: AnnotatedString): TransformedText {
        val s = text.text
        val p = Md.parse(s)
        val reveal = selection?.let { p.lineOf(it.min.coerceIn(0, s.length))..p.lineOf(it.max.coerceIn(0, s.length)) }
        val chars = s.toCharArray()
        p.bullets.forEach { if (it in chars.indices) chars[it] = '•' }
        val b = AnnotatedString.Builder(String(chars))
        p.spans.forEach { b.addStyle(mdStyle(it.kind, link), it.start, it.end) }
        val hidden = SpanStyle(color = Color.Transparent, fontSize = 0.05.em)
        val shown = SpanStyle(color = dim)
        p.markers.forEach { r ->
            val line = p.lineOf(r.first)
            b.addStyle(if (reveal != null && line in reveal) shown else hidden, r.first, r.last + 1)
        }
        return TransformedText(b.toAnnotatedString(), OffsetMapping.Identity)
    }
}

/** Formatted, read-only text with markers removed (cards, previews). */
fun mdPreview(text: String, link: Color, p: MdParse = Md.parse(text)): AnnotatedString {
    val hide = BooleanArray(text.length)
    p.markers.forEach { r -> for (i in r) if (i in hide.indices) hide[i] = true }
    val bullets = p.bullets.toHashSet()
    val map = IntArray(text.length + 1)
    val sb = StringBuilder(text.length)
    for (i in text.indices) {
        map[i] = sb.length
        if (!hide[i]) sb.append(if (i in bullets) '•' else text[i])
    }
    map[text.length] = sb.length
    val b = AnnotatedString.Builder(sb.toString())
    p.spans.forEach { sp ->
        val a = map[sp.start.coerceIn(0, text.length)]
        val e = map[sp.end.coerceIn(0, text.length)]
        if (e > a) b.addStyle(mdStyle(sp.kind, link), a, e)
    }
    return b.toAnnotatedString()
}
