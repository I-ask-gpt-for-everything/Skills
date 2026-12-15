package app.quicknotes

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.Shader
import android.os.Looper
import android.view.View
import androidx.lifecycle.ViewModelProvider
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.Robolectric
import org.robolectric.RobolectricTestRunner
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import java.io.File
import java.time.Duration
import java.time.LocalDate
import java.time.LocalTime
import java.time.ZoneId

@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = [34], qualifiers = "w400dp-h860dp-xxhdpi")
class ScreenshotTest {
    private fun idle(n: Int = 20) = repeat(n) { shadowOf(Looper.getMainLooper()).idleFor(Duration.ofMillis(100)) }

    private lateinit var window: android.view.Window

    private fun capture(v: View): Bitmap {
        val bmp = Bitmap.createBitmap(v.width, v.height, Bitmap.Config.ARGB_8888)
        var ok = false
        android.view.PixelCopy.request(window, bmp, { ok = it == android.view.PixelCopy.SUCCESS }, android.os.Handler(Looper.getMainLooper()))
        idle(3)
        check(ok) { "PixelCopy failed" }
        return bmp
    }

    // A headless Robolectric window only lays Compose out when it draws, so item
    // animations start at the first capture: draw a few warm-up frames first.
    private fun snap(v: View, name: String) {
        repeat(4) { idle(15); capture(v) }
        idle(15)
        val bmp = capture(v)
        val out = File(System.getProperty("shots.dir") ?: "build/shots").apply { mkdirs() }
        File(out, "$name.png").outputStream().use { bmp.compress(Bitmap.CompressFormat.PNG, 100, it) }
    }

    private fun fakePhoto(dir: File, name: String) {
        val bmp = Bitmap.createBitmap(1200, 800, Bitmap.Config.ARGB_8888)
        val c = Canvas(bmp)
        c.drawPaint(Paint().apply { shader = LinearGradient(0f, 0f, 0f, 800f, 0xFF87CEEB.toInt(), 0xFFFDF6E3.toInt(), Shader.TileMode.CLAMP) })
        c.drawRect(0f, 520f, 1200f, 800f, Paint().apply { color = 0xFF5B8C3A.toInt() })
        c.drawCircle(950f, 200f, 90f, Paint().apply { color = 0xFFFFC83D.toInt() })
        val tree = Paint().apply { color = 0xFF2E5E2A.toInt() }
        listOf(200f, 380f, 640f).forEach { x -> c.drawCircle(x, 430f, 110f, tree); c.drawRect(x - 15, 480f, x + 15, 600f, Paint().apply { color = 0xFF6B4423.toInt() }) }
        val lav = Paint().apply { color = 0xFF9B7FD4.toInt() }
        for (i in 0 until 30) c.drawCircle(60f + i * 38f, 700f + (i % 3) * 12f, 16f, lav)
        File(dir, name).outputStream().use { bmp.compress(Bitmap.CompressFormat.JPEG, 90, it) }
    }

    @Test fun screens() {
        val ctl = Robolectric.buildActivity(MainActivity::class.java).setup()
        val act = ctl.get()
        window = act.window
        val vm = ViewModelProvider(act)[NotesViewModel::class.java]
        idle(10)
        val att = Attachments.dir(act)
        fakePhoto(att, "garden.jpg")
        File(att, "prosfora.pdf").writeBytes(ByteArray(245_000))

        val tomorrow9 = LocalDate.now().plusDays(1).atTime(LocalTime.of(9, 0)).atZone(ZoneId.systemDefault()).toInstant().toEpochMilli()
        fun add(title: String, body: String, color: Int = 0, labels: List<String> = emptyList(), pin: Boolean = false, reminder: Long = 0) {
            vm.newNote(title = title)
            val id = vm.editingId!!
            vm.edit(id) { it.copy(body = body, color = color, labels = labels, pinned = pin, reminderAt = reminder) }
            vm.closeEditor()
        }
        add("Βιβλία", "Να διαβάσω: *Ο Μικρός Πρίγκιπας*, **Ζορμπάς**", color = 8)
        add(
            "Προϋπολογισμός ανακαίνισης",
            "| Εργασία | Κόστος | Πότε |\n| --- | --- | --- |\n| Βάψιμο | 450 € | Μάρτιος |\n| Πλακάκια | 1.200 € | Απρίλιος |\n| Κουζίνα | 3.800 € | Μάιος |\n[Προσφορά μάστορα.pdf](att:prosfora.pdf)",
            labels = listOf("Σπίτι"),
        )
        add("Ραντεβού", "Οδοντίατρος Πέμπτη 10:00\nΤηλ. 210 123 4567\nemail: info@iatreio.gr", labels = listOf("Προσωπικά"))
        add(
            "Ιδέες για τον κήπο",
            "![Κήπος](att:garden.jpg)\n# Νότια πλευρά\nΛεβάντα κατά μήκος του τοίχου, **σταγόνες** στο πότισμα και *χαμηλός* φωτισμός στο μονοπάτι.\n- Πέργκολα από ξύλο\n- Βότσαλα γύρω από τη βρύση\n- [ ] Τιμές για αυτόματο πότισμα\n- [x] Μέτρηση του χώρου",
            color = 4, labels = listOf("Κήπος", "Σπίτι"), reminder = tomorrow9,
        )
        add("Ψώνια", "- [ ] Γάλα\n- [ ] Ψωμί\n- [x] Καφές\n- [ ] Ντομάτες", color = 3, pin = true, labels = listOf("Σπίτι"))

        val root = act.window.decorView
        snap(root, "1-list")

        vm.query = "ΚΗΠΟΣ"   // no accents, capitals: still finds «κήπο»
        snap(root, "2-search")
        vm.query = ""

        vm.open(vm.notes.first { it.title == "Ιδέες για τον κήπο" }.id)
        snap(root, "3-editor-rich")
        vm.closeEditor()

        vm.open(vm.notes.first { it.title.startsWith("Προϋπολογισμός") }.id)
        snap(root, "4-editor-table")
        vm.closeEditor()

        vm.newNote(title = "Γρήγορη σημείωση", text = "Γράφω **έντονα**, *πλάγια* και __υπογραμμισμένα__")
        snap(root, "5-new-note-formatbar")
        vm.closeEditor()

        vm.toggleGrid()
        snap(root, "6-list-mode")
        vm.toggleGrid()

        vm.labelFilter = "Κήπος"
        snap(root, "7-label-filter")
        vm.labelFilter = null

        // drag & drop order: move "Βιβλία" (last) above "Ραντεβού"
        val books = vm.notes.first { it.title == "Βιβλία" }.id
        val appt = vm.notes.first { it.title == "Ραντεβού" }.id
        vm.move(books, appt)
        val order = vm.notes.filter { !it.pinned }.sortedByDescending { it.position }.map { it.title }
        check(order.indexOf("Βιβλία") < order.indexOf("Ραντεβού")) { "move failed: $order" }
    }
}
