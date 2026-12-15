package app.quicknotes

import androidx.compose.ui.text.TextRange
import androidx.compose.ui.text.input.TextFieldValue
import app.quicknotes.ui.EditorModel
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import java.io.ByteArrayOutputStream
import java.io.File
import java.nio.file.Files

@RunWith(RobolectricTestRunner::class)
class NoteTest {
    private val body = """
        |# Τίτλος
        |Κείμενο με **έντονα** και *πλάγια*
        |- [ ] Γάλα
        |- [x] Ψωμί
        |![φωτο](att:a.jpg)
        |[έγγραφο.pdf](att:b.pdf)
        || Είδος | Τιμή |
        || --- | --- |
        || Καφές | 3\|5 |
        |τέλος""".trimMargin()

    @Test fun blocksRoundTrip() {
        val blocks = parseBlocks(body)
        assertEquals(
            listOf("Text", "Check", "Check", "Image", "File", "Table", "Text"),
            blocks.map { it::class.simpleName },
        )
        val table = blocks[5] as Block.Table
        assertEquals(listOf(listOf("Είδος", "Τιμή"), listOf("Καφές", "3|5")), table.rows)
        assertTrue((blocks[2] as Block.Check).checked)
        assertEquals(serializeBlocks(blocks), serializeBlocks(parseBlocks(serializeBlocks(blocks))))
        assertEquals(listOf("a.jpg", "b.pdf"), Note(1, body = body).attachments)
    }

    @Test fun emptyAndBlank() {
        assertTrue(parseBlocks("").isEmpty())
        assertTrue(Note(1, body = "- [ ] ").isBlank)
        assertTrue(Note(1, body = "  \n ").isBlank)
        assertFalse(Note(1, body = "![x](att:a.jpg)").isBlank)
    }

    @Test fun legacyChecklist() {
        assertEquals("- [ ] α\n- [x] β", legacyChecklistToMarkdown("[ ] α\n[x] β"))
    }

    @Test fun searchFolding() {
        assertEquals("σημειωση", fold("Σημείωση"))
        assertEquals("οδοσ", fold("ΟΔΟΣ")); assertEquals(fold("οδός"), fold("ΟΔΟΣ"))
        assertTrue(Note(1, "Ραντεβού", "Στον ΟΔΟΝΤΙΑΤΡΟ").searchText.contains(fold("οδοντίατρο")))
        assertTrue(Note(1, body = "**Έντονα**", labels = listOf("Σπίτι")).searchText.contains("σπιτι"))
    }

    @Test fun markdown() {
        assertEquals("Τίτλος\nμε έντονα, πλάγια, υπογράμμιση και διαγραφή\n• λίστα",
            Md.plain("# Τίτλος\nμε **έντονα**, *πλάγια*, __υπογράμμιση__ και ~~διαγραφή~~\n- λίστα"))
        val p = Md.parse("Κάλεσε 210 123 4567 ή γράψε στο a@b.gr, δες www.example.com")
        assertEquals(
            listOf("tel:2101234567", "mailto:a@b.gr", "https://www.example.com").sorted(),
            p.links.mapNotNull { it.uri }.sorted(),
        )
        assertTrue(Md.parse("έτος 2024-2025").links.isEmpty())
    }

    @Test fun formatting() {
        val v = TextFieldValue("γεια σου", TextRange(0, 4))
        val bold = Format.toggleWrap(v, "**")
        assertEquals("**γεια** σου", bold.text)
        assertEquals("γεια σου", Format.toggleWrap(bold, "**").text)
        assertEquals("# α\nβ", Format.toggleHeading(TextFieldValue("α\nβ", TextRange(0)), 1).text)
        assertEquals("- α\n- β", Format.toggleBullets(TextFieldValue("α\nβ", TextRange(0, 3))).text)
        assertEquals("1. α\n2. β", Format.toggleNumbers(TextFieldValue("α\nβ", TextRange(0, 3))).text)
        // Enter in a list continues it, Enter on an empty item ends it
        val cont = Format.continueList(TextFieldValue("1. α\n", TextRange(5)), 4)
        assertEquals("1. α\n2. ", cont.text)
        assertEquals("1. α\n", Format.continueList(TextFieldValue("1. α\n2. \n", TextRange(9)), 8).text)
    }

    @Test fun editorModel() {
        val m = EditorModel(Note(1, body = "πρώτο\nδεύτερο"))
        val key = m.blocks[0].key
        m.onFocus(key, true)
        m.values[key] = m.values[key]!!.copy(selection = TextRange(6))   // start of "δεύτερο"
        m.insert(listOf(Block.Table(newKey(), List(2) { List(2) { "" } })), key, 6)
        assertEquals(listOf("Text", "Table", "Text"), m.blocks.map { it::class.simpleName })
        m.setCell(m.blocks[1].key, 0, 1, "Τιμή")
        m.addCol(m.blocks[1].key, 1)
        assertEquals(listOf("", "Τιμή", ""), (m.blocks[1] as Block.Table).rows[0])
        // text → checklist, Enter splits an item, Enter on an empty item ends the list
        m.onFocus(m.blocks[2].key, true)
        m.toggleChecklist()
        val c = m.blocks[2] as Block.Check
        assertEquals("δεύτερο", c.text)
        m.onText(c.key, TextFieldValue("δεύ\nτερο"))
        assertEquals(listOf("δεύ", "τερο"), m.blocks.filterIsInstance<Block.Check>().map { it.text })
        m.move(0, 3)
        assertTrue(m.body().endsWith("πρώτο"))
    }

    @Test fun backupZipRoundTrip() {
        val dir = Files.createTempDirectory("att").toFile()
        File(dir, "a.jpg").writeBytes(byteArrayOf(1, 2, 3))
        val notes = listOf(
            Note(5, "Τ", "![x](att:a.jpg)", pinned = true, color = 3, labels = listOf("Σπίτι", "Κήπος"), reminderAt = 42, position = 7.5),
        )
        val out = ByteArrayOutputStream()
        Backup.writeZip(out, notes, dir)
        val target = Files.createTempDirectory("att2").toFile()
        assertEquals(notes, Backup.read(out.toByteArray().inputStream(), target))
        assertEquals(3L, File(target, "a.jpg").length())
        // version 1 JSON backups still import
        val v1 = """{"notes":[{"id":1,"title":"Λίστα","body":"[ ] α","checklist":true,"label":"Σπίτι"}]}"""
        val old = Backup.read(v1.byteInputStream(), target).single()
        assertEquals("- [ ] α", old.body)
        assertEquals(listOf("Σπίτι"), old.labels)
    }
}
