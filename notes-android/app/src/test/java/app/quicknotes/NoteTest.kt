package app.quicknotes

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner

@RunWith(RobolectricTestRunner::class)
class NoteTest {
    @Test fun checklistRoundTrip() {
        val body = "[ ] Γάλα\n[x] Ψωμί\nΑυγά"
        val items = parseItems(body)
        assertEquals(listOf("Γάλα", "Ψωμί", "Αυγά"), items.map { it.text })
        assertEquals(listOf(false, true, false), items.map { it.checked })
        assertEquals("[ ] Γάλα\n[x] Ψωμί\n[ ] Αυγά", itemsToBody(items))
    }

    @Test fun conversions() {
        assertEquals("[ ] α\n[ ] β", textToItemsBody("α\n\n β "))
        assertEquals("α\nβ", itemsBodyToText("[ ] α\n[x] β\n[ ] "))
    }

    @Test fun blankDetection() {
        assertTrue(Note(1, body = "  ").isBlank)
        assertTrue(Note(1, checklist = true, body = "[ ] ").isBlank)
        assertEquals("Λίστα\n\n☐ α\n☑ β", Note(1, "Λίστα", "[ ] α\n[x] β", checklist = true).asText())
    }

    @Test fun backupRoundTrip() {
        val n = listOf(Note(5, "Τ", "Σ", pinned = true, color = 3, label = "Σπίτι"))
        assertEquals(n, Backup.fromJson(Backup.toJson(n)))
    }
}
