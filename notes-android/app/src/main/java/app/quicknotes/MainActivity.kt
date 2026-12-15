package app.quicknotes

import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.viewModels
import app.quicknotes.ui.App
import app.quicknotes.ui.NotesTheme

class MainActivity : ComponentActivity() {
    private val vm: NotesViewModel by viewModels()

    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge()
        super.onCreate(savedInstanceState)
        if (savedInstanceState == null) handle(intent)
        setContent { NotesTheme { App(vm) } }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        handle(intent)
    }

    override fun onPause() {
        super.onPause()
        vm.flushAll()
    }

    @Suppress("DEPRECATION")
    private fun streams(i: Intent): List<Uri> = when (i.action) {
        Intent.ACTION_SEND -> listOfNotNull(
            if (Build.VERSION.SDK_INT >= 33) i.getParcelableExtra(Intent.EXTRA_STREAM, Uri::class.java)
            else i.getParcelableExtra(Intent.EXTRA_STREAM)
        )
        else -> (if (Build.VERSION.SDK_INT >= 33) i.getParcelableArrayListExtra(Intent.EXTRA_STREAM, Uri::class.java)
        else i.getParcelableArrayListExtra(Intent.EXTRA_STREAM)).orEmpty()
    }

    private fun handle(i: Intent?) {
        when (i?.action) {
            ACTION_NEW_NOTE -> vm.newNote()
            ACTION_NEW_LIST -> vm.newNote(checklist = true)
            ACTION_OPEN_NOTE -> i.getLongExtra("id", 0).takeIf { it != 0L }?.let(vm::open)
            Intent.ACTION_SEND, Intent.ACTION_SEND_MULTIPLE -> {
                val text = i.getStringExtra(Intent.EXTRA_TEXT).orEmpty()
                val subject = i.getStringExtra(Intent.EXTRA_SUBJECT).orEmpty()
                val uris = streams(i)
                when {
                    uris.isNotEmpty() -> vm.newNoteFromShare(uris, text, subject)
                    text.isNotBlank() || subject.isNotBlank() -> vm.newNote(text = text, title = subject)
                }
            }
        }
        // Don't replay the same action after a configuration change / recreate.
        i?.action = Intent.ACTION_MAIN
    }

    companion object {
        const val ACTION_NEW_NOTE = "app.quicknotes.NEW_NOTE"
        const val ACTION_NEW_LIST = "app.quicknotes.NEW_LIST"
        const val ACTION_OPEN_NOTE = "app.quicknotes.OPEN_NOTE"
    }
}
