package app.quicknotes

import android.content.Intent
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

    private fun handle(i: Intent?) {
        when (i?.action) {
            ACTION_NEW_NOTE -> vm.newNote()
            ACTION_NEW_LIST -> vm.newNote(checklist = true)
            Intent.ACTION_SEND -> {
                val text = i.getStringExtra(Intent.EXTRA_TEXT).orEmpty()
                val subject = i.getStringExtra(Intent.EXTRA_SUBJECT).orEmpty()
                if (text.isNotBlank() || subject.isNotBlank()) vm.newNote(text = text, title = subject)
            }
        }
        // Don't replay the same action after a configuration change / recreate.
        i?.action = Intent.ACTION_MAIN
    }

    companion object {
        const val ACTION_NEW_NOTE = "app.quicknotes.NEW_NOTE"
        const val ACTION_NEW_LIST = "app.quicknotes.NEW_LIST"
    }
}
