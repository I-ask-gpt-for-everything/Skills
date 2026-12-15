package app.quicknotes.ui

import android.os.Build
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.dynamicDarkColorScheme
import androidx.compose.material3.dynamicLightColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext

private val Amber = Color(0xFFF5B400)

@Composable
fun NotesTheme(content: @Composable () -> Unit) {
    val dark = isSystemInDarkTheme()
    val ctx = LocalContext.current
    val scheme = when {
        Build.VERSION.SDK_INT >= 31 -> if (dark) dynamicDarkColorScheme(ctx) else dynamicLightColorScheme(ctx)
        dark -> darkColorScheme(primary = Amber, secondary = Amber)
        else -> lightColorScheme(primary = Color(0xFF7A5900), secondary = Color(0xFF7A5900))
    }
    MaterialTheme(colorScheme = scheme, content = content)
}

/** Note colours: (light, dark). Index 0 = default surface. */
val NotePalette = listOf(
    Color.Unspecified to Color.Unspecified,
    Color(0xFFFAAFA8) to Color(0xFF77172E),
    Color(0xFFF39F76) to Color(0xFF692B17),
    Color(0xFFFFF8B8) to Color(0xFF7C4A03),
    Color(0xFFE2F6D3) to Color(0xFF264D3B),
    Color(0xFFB4DDD3) to Color(0xFF0C625D),
    Color(0xFFD4E4ED) to Color(0xFF256377),
    Color(0xFFAECCDC) to Color(0xFF284255),
    Color(0xFFD3BFDB) to Color(0xFF472E5B),
    Color(0xFFF6E2DD) to Color(0xFF6C394F),
    Color(0xFFE9E3D4) to Color(0xFF4B443A),
    Color(0xFFEFEFF1) to Color(0xFF232427),
)

@Composable
fun noteColor(index: Int): Color {
    val pair = NotePalette.getOrElse(index) { NotePalette[0] }
    val c = if (isSystemInDarkTheme()) pair.second else pair.first
    return if (c == Color.Unspecified) MaterialTheme.colorScheme.surface else c
}
