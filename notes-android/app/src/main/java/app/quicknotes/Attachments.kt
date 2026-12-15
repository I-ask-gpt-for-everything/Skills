package app.quicknotes

import android.content.ActivityNotFoundException
import android.content.ClipData
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Matrix
import android.net.Uri
import android.provider.OpenableColumns
import android.util.LruCache
import android.webkit.MimeTypeMap
import android.widget.Toast
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import androidx.core.content.FileProvider
import androidx.exifinterface.media.ExifInterface
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.File
import java.util.UUID

object Attachments {
    private const val MAX_IMAGE = 2048

    fun dir(ctx: Context) = File(ctx.filesDir, "att").apply { mkdirs() }
    fun file(ctx: Context, name: String) = File(dir(ctx), name)
    fun uri(ctx: Context, name: String): Uri = FileProvider.getUriForFile(ctx, ctx.packageName + ".files", file(ctx, name))

    fun mimeOf(name: String): String =
        MimeTypeMap.getSingleton().getMimeTypeFromExtension(name.substringAfterLast('.', "").lowercase())
            ?: "application/octet-stream"

    /** A temp file the camera writes into. */
    fun newCameraFile(ctx: Context): Pair<File, Uri> {
        val f = File(File(ctx.cacheDir, "camera").apply { mkdirs() }, "${UUID.randomUUID()}.jpg")
        return f to FileProvider.getUriForFile(ctx, ctx.packageName + ".files", f)
    }

    /** Copies [uri] into the app. Images become an image block, everything else a file block. */
    suspend fun import(ctx: Context, uri: Uri, forceFile: Boolean = false): Block? = withContext(Dispatchers.IO) {
        runCatching {
            val cr = ctx.contentResolver
            var name = uri.lastPathSegment?.substringAfterLast('/') ?: "αρχείο"
            if (uri.scheme == "content") {
                cr.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use { c ->
                    if (c.moveToFirst() && !c.isNull(0)) name = c.getString(0)
                }
            }
            val mime = cr.getType(uri) ?: mimeOf(name)
            if (!forceFile && mime.startsWith("image/") && mime != "image/gif") {
                saveImage(ctx, { cr.openInputStream(uri)!! })?.let { return@runCatching Block.Image(newKey(), it, cleanName(name)) }
            }
            val ext = name.substringAfterLast('.', "").takeIf { it.length in 1..6 }
                ?: MimeTypeMap.getSingleton().getExtensionFromMimeType(mime) ?: "bin"
            val stored = "${UUID.randomUUID()}.${ext.lowercase()}"
            cr.openInputStream(uri)!!.use { input -> file(ctx, stored).outputStream().use { input.copyTo(it) } }
            Block.File(newKey(), stored, cleanName(name))
        }.getOrNull()
    }

    suspend fun importCamera(ctx: Context, tmp: File): Block? = withContext(Dispatchers.IO) {
        val stored = runCatching { saveImage(ctx, { tmp.inputStream() }) }.getOrNull()
        tmp.delete()
        stored?.let { Block.Image(newKey(), it, "Φωτογραφία") }
    }

    /** Decodes, fixes rotation, scales to ≤2048 px and stores as JPEG (PNG if transparent). */
    private fun saveImage(ctx: Context, open: () -> java.io.InputStream): String? {
        val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        open().use { BitmapFactory.decodeStream(it, null, bounds) }
        if (bounds.outWidth <= 0) return null
        var sample = 1
        while (bounds.outWidth / (sample * 2) >= MAX_IMAGE || bounds.outHeight / (sample * 2) >= MAX_IMAGE) sample *= 2
        var bmp = open().use { BitmapFactory.decodeStream(it, null, BitmapFactory.Options().apply { inSampleSize = sample }) }
            ?: return null
        val rotation = runCatching {
            open().use {
                when (ExifInterface(it).getAttributeInt(ExifInterface.TAG_ORIENTATION, ExifInterface.ORIENTATION_NORMAL)) {
                    ExifInterface.ORIENTATION_ROTATE_90 -> 90f
                    ExifInterface.ORIENTATION_ROTATE_180 -> 180f
                    ExifInterface.ORIENTATION_ROTATE_270 -> 270f
                    else -> 0f
                }
            }
        }.getOrDefault(0f)
        val scale = minOf(1f, MAX_IMAGE.toFloat() / maxOf(bmp.width, bmp.height))
        if (rotation != 0f || scale < 1f) {
            val m = Matrix().apply { postScale(scale, scale); postRotate(rotation) }
            bmp = Bitmap.createBitmap(bmp, 0, 0, bmp.width, bmp.height, m, true)
        }
        val png = bmp.hasAlpha()
        val stored = "${UUID.randomUUID()}.${if (png) "png" else "jpg"}"
        file(ctx, stored).outputStream().use {
            bmp.compress(if (png) Bitmap.CompressFormat.PNG else Bitmap.CompressFormat.JPEG, 85, it)
        }
        return stored
    }

    // ---------- display ----------

    private val cache = object : LruCache<String, ImageBitmap>((Runtime.getRuntime().maxMemory() / 8).toInt()) {
        override fun sizeOf(key: String, value: ImageBitmap) = value.width * value.height * 4
    }

    suspend fun loadBitmap(ctx: Context, name: String, maxPx: Int): ImageBitmap? {
        val key = "$name@$maxPx"
        cache.get(key)?.let { return it }
        return withContext(Dispatchers.IO) {
            runCatching {
                val f = file(ctx, name)
                val o = BitmapFactory.Options().apply { inJustDecodeBounds = true }
                BitmapFactory.decodeFile(f.path, o)
                var sample = 1
                while (o.outWidth / (sample * 2) >= maxPx) sample *= 2
                BitmapFactory.decodeFile(f.path, BitmapFactory.Options().apply { inSampleSize = sample })
                    ?.asImageBitmap()?.also { cache.put(key, it) }
            }.getOrNull()
        }
    }

    fun sizeLabel(ctx: Context, name: String): String {
        val b = file(ctx, name).length()
        return when {
            b >= 1_000_000 -> String.format("%.1f MB", b / 1_000_000.0)
            b >= 1_000 -> "${b / 1_000} KB"
            else -> "$b B"
        }
    }

    // ---------- actions ----------

    fun open(ctx: Context, name: String) {
        val i = Intent(Intent.ACTION_VIEW).setDataAndType(uri(ctx, name), mimeOf(name))
            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
        try { ctx.startActivity(i) } catch (_: ActivityNotFoundException) {
            Toast.makeText(ctx, "Δεν βρέθηκε εφαρμογή για αυτό το αρχείο", Toast.LENGTH_SHORT).show()
        }
    }

    fun share(ctx: Context, text: String?, subject: String?, files: List<String>) {
        val uris = ArrayList(files.map { uri(ctx, it) })
        val send = when {
            uris.isEmpty() -> Intent(Intent.ACTION_SEND).setType("text/plain")
            uris.size == 1 -> Intent(Intent.ACTION_SEND).setType(mimeOf(files[0])).putExtra(Intent.EXTRA_STREAM, uris[0])
            else -> Intent(Intent.ACTION_SEND_MULTIPLE).setType("*/*").putParcelableArrayListExtra(Intent.EXTRA_STREAM, uris)
        }
        if (!text.isNullOrBlank()) send.putExtra(Intent.EXTRA_TEXT, text)
        if (!subject.isNullOrBlank()) send.putExtra(Intent.EXTRA_SUBJECT, subject)
        if (uris.isNotEmpty()) {
            send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            send.clipData = ClipData.newRawUri("", uris[0]).apply { uris.drop(1).forEach { addItem(ClipData.Item(it)) } }
        }
        ctx.startActivity(Intent.createChooser(send, "Κοινοποίηση").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    }

    /** Deletes stored files that no note refers to any more (older than an hour, so nothing in flight). */
    fun cleanup(ctx: Context, referenced: Set<String>) {
        val cutoff = System.currentTimeMillis() - 60 * 60 * 1000
        dir(ctx).listFiles()?.forEach { f -> if (f.name !in referenced && f.lastModified() < cutoff) f.delete() }
        File(ctx.cacheDir, "camera").listFiles()?.forEach { if (it.lastModified() < cutoff) it.delete() }
    }
}
