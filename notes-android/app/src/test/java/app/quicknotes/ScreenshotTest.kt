package app.quicknotes

import android.graphics.Bitmap
import android.graphics.Canvas
import android.view.View
import androidx.test.core.app.ApplicationProvider
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.Robolectric
import org.robolectric.RobolectricTestRunner
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import android.os.Looper
import androidx.lifecycle.ViewModelProvider
import java.io.File

@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = [34], qualifiers = "w400dp-h860dp-xxhdpi")
class ScreenshotTest {
    private fun snap(v: View, name: String) {
        repeat(20) { shadowOf(Looper.getMainLooper()).idleFor(java.time.Duration.ofMillis(100)) }
        val bmp = Bitmap.createBitmap(v.width, v.height, Bitmap.Config.ARGB_8888)
        v.draw(Canvas(bmp))
        val out = File(System.getProperty("shots.dir") ?: "build/shots").apply { mkdirs() }
        File(out, "$name.png").outputStream().use { bmp.compress(Bitmap.CompressFormat.PNG, 100, it) }
    }

    @Test fun screens() {
        val ctl = Robolectric.buildActivity(MainActivity::class.java).setup()
        val act = ctl.get()
        val vm = ViewModelProvider(act)[NotesViewModel::class.java]
        repeat(10) { shadowOf(Looper.getMainLooper()).idleFor(java.time.Duration.ofMillis(100)) }

        fun add(title: String, body: String, checklist: Boolean = false, color: Int = 0, label: String = "", pin: Boolean = false) {
            vm.newNote(checklist = checklist, text = body, title = title)
            val id = vm.editingId!!
            vm.edit(id) { it.copy(color = color, label = label, pinned = pin, body = if (checklist) body else it.body) }
            vm.closeEditor()
        }
        add("Ψώνια", "[ ] Γάλα\n[ ] Ψωμί\n[x] Καφές\n[ ] Ντομάτες", checklist = true, color = 3, pin = true)
        add("Ιδέες για τον κήπο", "Λεβάντα στη νότια πλευρά, φωτισμός στο μονοπάτι και ξύλινη πέργκολα.", color = 4, label = "Κήπος")
        add("Ραντεβού", "Πέμπτη 10:00 οδοντίατρος\nΠαρασκευή 18:30 γυμναστήριο", label = "Προσωπικά")
        add("", "Τηλ. υδραυλικού: 210 000 0000")
        add("Βιβλία", "Να διαβάσω: Ο Μικρός Πρίγκιπας, Ζορμπάς", color = 8)
        val root = act.window.decorView
        snap(root, "1-list")

        vm.open(vm.notes.first { it.title == "Ψώνια" }.id)
        snap(root, "2-checklist")
        vm.closeEditor()
        vm.open(vm.notes.first { it.title == "Ιδέες για τον κήπο" }.id)
        snap(root, "3-editor")
        vm.closeEditor()
        vm.toggleGrid()
        snap(root, "4-list-mode")
        vm.trash(vm.notes.first { it.title == "Βιβλία" }.id)
        snap(root, "5-deleted-snackbar")
    }
}
