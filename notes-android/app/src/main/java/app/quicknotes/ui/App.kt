package app.quicknotes.ui

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.SnackbarDuration
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.SnackbarResult
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import app.quicknotes.NotesViewModel

@Composable
fun App(vm: NotesViewModel) {
    val snackbar = remember { SnackbarHostState() }

    LaunchedEffect(vm.snack) {
        val s = vm.snack ?: return@LaunchedEffect
        snackbar.currentSnackbarData?.dismiss()
        val r = snackbar.showSnackbar(
            s.text,
            actionLabel = if (s.undoId != null) "Αναίρεση" else null,
            duration = SnackbarDuration.Short,
        )
        if (r == SnackbarResult.ActionPerformed && s.undoId != null) vm.restore(s.undoId)
    }

    Box(Modifier.fillMaxSize().background(MaterialTheme.colorScheme.surface)) {
        AnimatedContent(
            targetState = vm.editingId,
            transitionSpec = { fadeIn() togetherWith fadeOut() },
            label = "screen",
        ) { id ->
            val note = vm.note(id)
            if (id == null) ListScreen(vm, snackbar)
            else if (note != null) EditorScreen(note, vm)
        }
    }
}
