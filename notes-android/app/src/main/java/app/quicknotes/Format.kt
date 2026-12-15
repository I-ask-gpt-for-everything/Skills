package app.quicknotes

import androidx.compose.ui.text.TextRange
import androidx.compose.ui.text.input.TextFieldValue

/** Editing commands of the formatting bar. Pure functions on the text + selection. */
object Format {
    private val headingRe = Regex("^#{1,3} ")
    private val bulletRe = Regex("""^(\s*)[-*] (?!\[[ xX]\])""")
    private val numberRe = Regex("""^(\s*)\d+\. """)
    private val listLineRe = Regex("""^(\s*)([-*]|(\d+)\.) (.*)$""")

    /** **bold**, *italic*, __underline__, ~~strike~~ around the selection (or toggled off). */
    fun toggleWrap(v: TextFieldValue, m: String): TextFieldValue {
        val t = v.text
        val s = v.selection.min
        val e = v.selection.max
        val n = m.length
        val before = s >= n && t.regionMatches(s - n, m, 0, n)
        val after = e + n <= t.length && t.regionMatches(e, m, 0, n)
        if (before && after) {
            val nt = t.removeRange(e, e + n).removeRange(s - n, s)
            return TextFieldValue(nt, TextRange(s - n, e - n))
        }
        if (s == e) {
            return TextFieldValue(t.substring(0, s) + m + m + t.substring(s), TextRange(s + n))
        }
        val sel = t.substring(s, e)
        if (sel.length >= 2 * n && sel.startsWith(m) && sel.endsWith(m)) {
            val inner = sel.substring(n, sel.length - n)
            return TextFieldValue(t.substring(0, s) + inner + t.substring(e), TextRange(s, s + inner.length))
        }
        // wrap every non-blank line segment of the selection (markers must hug the words)
        val out = StringBuilder(t.substring(0, s))
        var added = 0
        sel.split('\n').forEachIndexed { i, part ->
            if (i > 0) out.append('\n')
            val lead = part.length - part.trimStart().length
            val core = part.trim()
            if (core.isEmpty()) out.append(part)
            else {
                out.append(part, 0, lead).append(m).append(core).append(m).append(part.substring(lead + core.length))
                added += 2 * n
            }
        }
        out.append(t.substring(e))
        return TextFieldValue(out.toString(), TextRange(s, e + added))
    }

    /** Applies [f] to every line touched by the selection. */
    private fun mapLines(v: TextFieldValue, f: (List<String>) -> List<String>): TextFieldValue {
        val t = v.text
        val ls = t.lastIndexOf('\n', v.selection.min - 1) + 1
        val le = t.indexOf('\n', v.selection.max).let { if (it < 0) t.length else it }
        val old = t.substring(ls, le).split('\n')
        val new = f(old)
        val joined = new.joinToString("\n")
        val nt = t.substring(0, ls) + joined + t.substring(le)
        val sel = if (v.selection.collapsed) {
            val delta = new[0].length - old[0].length
            TextRange((v.selection.start + delta).coerceIn(ls, ls + new[0].length))
        } else TextRange(ls, ls + joined.length)
        return TextFieldValue(nt, sel)
    }

    fun toggleHeading(v: TextFieldValue, level: Int): TextFieldValue = mapLines(v) { lines ->
        val prefix = "#".repeat(level) + " "
        val all = lines.all { it.startsWith(prefix) }
        lines.map { l ->
            val bare = l.replaceFirst(headingRe, "")
            if (all) bare else prefix + bare
        }
    }

    fun toggleBullets(v: TextFieldValue): TextFieldValue = mapLines(v) { lines ->
        val all = lines.all { bulletRe.containsMatchIn(it) }
        lines.map { l ->
            if (all) l.replaceFirst(bulletRe, "$1")
            else "- " + l.replaceFirst(numberRe, "").replaceFirst(bulletRe, "").trimStart()
        }
    }

    fun toggleNumbers(v: TextFieldValue): TextFieldValue = mapLines(v) { lines ->
        val all = lines.all { numberRe.containsMatchIn(it) }
        lines.mapIndexed { i, l ->
            if (all) l.replaceFirst(numberRe, "$1")
            else "${i + 1}. " + l.replaceFirst(numberRe, "").replaceFirst(bulletRe, "").trimStart()
        }
    }

    /** Enter was typed at [p] inside a list line: continue the list, or end it on an empty item. */
    fun continueList(v: TextFieldValue, p: Int): TextFieldValue {
        val t = v.text
        val ls = t.lastIndexOf('\n', p - 1) + 1
        val m = listLineRe.matchEntire(t.substring(ls, p)) ?: return v
        if (m.groupValues[4].isBlank()) {
            // empty item: remove its marker and the new line
            return TextFieldValue(t.removeRange(ls, p + 1), TextRange(ls))
        }
        val indent = m.groupValues[1]
        val marker = m.groupValues[3].toIntOrNull()?.let { "${it + 1}. " } ?: (m.groupValues[2] + " ")
        val ins = indent + marker
        return TextFieldValue(t.substring(0, p + 1) + ins + t.substring(p + 1), TextRange(p + 1 + ins.length))
    }

    /** Index range of the lines touched by the selection. */
    fun selectedLines(v: TextFieldValue): IntRange {
        val t = v.text
        val first = t.substring(0, v.selection.min.coerceIn(0, t.length)).count { it == '\n' }
        val last = t.substring(0, v.selection.max.coerceIn(0, t.length)).count { it == '\n' }
        return first..last
    }

    fun stripListMarker(line: String): String =
        line.replaceFirst(numberRe, "").replaceFirst(bulletRe, "").trim()
}
