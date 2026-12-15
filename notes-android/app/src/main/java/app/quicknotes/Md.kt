package app.quicknotes

enum class MdKind { BOLD, ITALIC, UNDERLINE, STRIKE, H1, H2, H3, LINK }

data class MdSpan(val kind: MdKind, val start: Int, val end: Int, val uri: String? = null)

class MdParse(
    val spans: List<MdSpan>,
    /** Marker characters ("**", "# " …) as [start, end) ranges. */
    val markers: List<IntRange>,
    /** Positions of "-" / "*" bullet characters, shown as "•". */
    val bullets: List<Int>,
    private val lineStarts: IntArray,
) {
    fun lineOf(pos: Int): Int {
        var lo = 0
        var hi = lineStarts.size - 1
        while (lo < hi) {
            val mid = (lo + hi + 1) / 2
            if (lineStarts[mid] <= pos) lo = mid else hi = mid - 1
        }
        return lo
    }

    val links get() = spans.filter { it.kind == MdKind.LINK }
}

/** A tiny Markdown subset, enough for notes. Never fails: unknown syntax is plain text. */
object Md {
    private val heading = Regex("^(#{1,3}) ")
    private val bullet = Regex("""^(\s*)([-*]) (?!\[[ xX]\])""")
    private val bold = Regex("""\*\*(?=\S)(.+?)(?<=\S)\*\*""")
    private val under = Regex("""__(?=\S)(.+?)(?<=\S)__""")
    private val strike = Regex("""~~(?=\S)(.+?)(?<=\S)~~""")
    private val italic = Regex("""(?<![*\p{L}\p{N}])\*(?=[^\s*])(.+?)(?<=[^\s*])\*(?![*\p{L}\p{N}])""")

    private val url = Regex("""(?i)\b(?:https?://|www\.)[^\s<>"]*[^\s<>"().,;:!?'*_~]""")
    private val email = Regex("""\b[\w.+-]+@[\w-]+(?:\.[\w-]+)+\b""")
    private val phone = Regex("""(?<![\w+])\+?\d[\d \-]{7,16}\d(?!\w)""")

    fun parse(text: String): MdParse {
        val spans = ArrayList<MdSpan>()
        val markers = ArrayList<IntRange>()
        val bullets = ArrayList<Int>()
        val starts = ArrayList<Int>()
        var ls = 0
        for (line in text.split('\n')) {
            starts += ls
            heading.find(line)?.let { m ->
                markers += ls until ls + m.value.length
                val kind = when (m.groupValues[1].length) { 1 -> MdKind.H1; 2 -> MdKind.H2; else -> MdKind.H3 }
                spans += MdSpan(kind, ls, ls + line.length)
            }
            bullet.find(line)?.let { m -> bullets += ls + m.groups[2]!!.range.first }

            val work = StringBuilder(line)
            for ((re, kind) in listOf(bold to MdKind.BOLD, under to MdKind.UNDERLINE, strike to MdKind.STRIKE)) {
                re.findAll(work.toString()).forEach { m ->
                    val a = m.range.first
                    val b = m.range.last + 1
                    markers += (ls + a) until (ls + a + 2)
                    markers += (ls + b - 2) until (ls + b)
                    spans += MdSpan(kind, ls + a + 2, ls + b - 2)
                    for (k in a until a + 2) work.setCharAt(k, '\u0001')
                    for (k in b - 2 until b) work.setCharAt(k, '\u0001')
                }
            }
            italic.findAll(work.toString()).forEach { m ->
                val a = m.range.first
                val b = m.range.last + 1
                markers += (ls + a) until (ls + a + 1)
                markers += (ls + b - 1) until (ls + b)
                spans += MdSpan(MdKind.ITALIC, ls + a + 1, ls + b - 1)
            }
            ls += line.length + 1
        }

        val taken = ArrayList<IntRange>()
        fun addLink(r: IntRange, uri: String) {
            if (taken.any { it.first <= r.last && r.first <= it.last }) return
            taken += r
            spans += MdSpan(MdKind.LINK, r.first, r.last + 1, uri)
        }
        url.findAll(text).forEach { m ->
            addLink(m.range, if (m.value.startsWith("www.", true)) "https://" + m.value else m.value)
        }
        email.findAll(text).forEach { m -> addLink(m.range, "mailto:" + m.value) }
        phone.findAll(text).forEach { m ->
            val digits = m.value.filter { it.isDigit() }
            if (digits.length in 10..15) addLink(m.range, "tel:" + m.value.filter { it.isDigit() || it == '+' })
        }
        return MdParse(spans, markers, bullets, starts.toIntArray())
    }

    /** Text without markers, bullets as "•". */
    fun plain(text: String): String {
        val p = parse(text)
        val hide = BooleanArray(text.length)
        p.markers.forEach { r -> for (i in r) if (i in hide.indices) hide[i] = true }
        val bullets = p.bullets.toHashSet()
        val sb = StringBuilder(text.length)
        for (i in text.indices) if (!hide[i]) sb.append(if (i in bullets) '•' else text[i])
        return sb.toString()
    }

    fun linkAt(text: String, pos: Int): MdSpan? =
        parse(text).links.firstOrNull { pos in it.start..it.end }
}
