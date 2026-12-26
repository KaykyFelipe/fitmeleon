package com.fitmeleon.tela

import android.annotation.SuppressLint
import android.app.ActivityManager
import android.content.ComponentCallbacks2
import android.content.Context
import android.content.res.Configuration
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.ImageDecoder
import android.graphics.Paint
import android.graphics.PorterDuff
import android.graphics.PorterDuffColorFilter
import android.graphics.PorterDuffXfermode
import android.graphics.Rect
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.Process
import android.util.Log
import android.util.LruCache
import java.io.File
import java.net.URL
import java.nio.ByteBuffer
import java.util.concurrent.CopyOnWriteArrayList
import java.util.concurrent.Executors
import kotlin.math.ceil
import kotlin.math.min

/** Uma folha de quadros: o corpo, a mancha do músculo aceso e a cor dela. `cell` é o lado de cada quadro na tela, em pixels. */
internal data class Sheet(val body: String, val lit: String, val tint: Int, val columns: Int, val cell: Int)

/**
 * Lê as folhas dos manequins fora da linha da tela, no tamanho em que elas aparecem, e junta a cor e o corpo em uma imagem só,
 * já na memória da placa de vídeo. As mesmas folhas servem a todos os manequins iguais. Tudo aqui é chamado da linha da tela.
 */
internal class MoveSheets private constructor(private val context: Context) : ComponentCallbacks2 {
  /** Um pedido vale enquanto quem pediu ainda quiser. */
  class Request(val done: (Bitmap) -> Unit) {
    @Volatile
    var cancelled = false
  }

  private val screen = Handler(Looper.getMainLooper())
  private val memory = context.getSystemService(Context.ACTIVITY_SERVICE) as ActivityManager
  private val small = memory.isLowRamDevice || ActivityManager.MemoryInfo().also { memory.getMemoryInfo(it) }.totalMem < MODEST
  private val big = cache(if (small) 40 else 110)
  private val stills = cache(if (small) 8 else 16)
  private val waiting = HashMap<Sheet, CopyOnWriteArrayList<Request>>()
  private val quick = Executors.newFixedThreadPool(2) { worker(it, "bonecos-parados") }
  private val heavy = Executors.newFixedThreadPool(if (small) 1 else 2) { worker(it, "bonecos") }

  /** Em um aparelho com pouca memória, os quadros são menores que a figura: ela perde um pouco de nitidez e não trava o resto. */
  fun cellFor(size: Int): Int = if (small) min(size, SMALL_CELL) else size

  fun find(sheet: Sheet): Bitmap? = cacheOf(sheet).get(sheet)

  fun load(sheet: Sheet, done: (Bitmap) -> Unit): Request {
    val request = Request(done)
    // Vários manequins iguais esperam a mesma leitura.
    waiting[sheet]?.add(request) ?: start(sheet, CopyOnWriteArrayList(listOf(request)))
    return request
  }

  private fun start(sheet: Sheet, requests: CopyOnWriteArrayList<Request>) {
    waiting[sheet] = requests
    (if (sheet.columns > 1) heavy else quick).execute {
      // Rolou ou saiu da tela antes da vez: não gasta o aparelho com uma folha que ninguém espera.
      val skipped = requests.all { it.cancelled }
      val image = if (skipped) null else try {
        draw(sheet)
      } catch (e: Throwable) {
        Log.w("Fitmeleon", "Não deu para ler ${sheet.body}", e)
        null
      }
      screen.post {
        waiting.remove(sheet)
        val wanted = requests.filter { !it.cancelled }
        if (image != null) {
          cacheOf(sheet).put(sheet, image)
          wanted.forEach { it.done(image) }
        } else if (skipped && wanted.isNotEmpty()) {
          // Alguém pediu de novo depois da desistência dos outros.
          start(sheet, CopyOnWriteArrayList(wanted))
        }
      }
    }
  }

  private fun cacheOf(sheet: Sheet) = if (sheet.columns > 1) big else stills

  private fun draw(sheet: Sheet): Bitmap {
    val body = read(sheet.body, sheet)
    val lit = read(sheet.lit, sheet)
    val whole = if (body.isMutable) body else body.copy(Bitmap.Config.ARGB_8888, true).also { body.recycle() }
    // A cor vai por baixo: no lugar do músculo, a imagem do corpo só tem a luz e a sombra dele.
    val paint = Paint(Paint.FILTER_BITMAP_FLAG).apply {
      colorFilter = PorterDuffColorFilter(sheet.tint, PorterDuff.Mode.SRC_IN)
      xfermode = PorterDuffXfermode(PorterDuff.Mode.DST_OVER)
    }
    Canvas(whole).drawBitmap(lit, null, Rect(0, 0, whole.width, whole.height), paint)
    lit.recycle()
    // Na memória da placa de vídeo desde já: senão, a primeira vez na tela pararia o app para copiar.
    if (Build.VERSION.SDK_INT >= 28) {
      whole.copy(Bitmap.Config.HARDWARE, false)?.let {
        whole.recycle()
        return it
      }
    }
    whole.prepareToDraw()
    return whole
  }

  private fun read(uri: String, sheet: Sheet): Bitmap {
    val bytes = bytes(uri)
    val wide = sheet.cell * sheet.columns
    if (Build.VERSION.SDK_INT >= 28) {
      return ImageDecoder.decodeBitmap(ImageDecoder.createSource(ByteBuffer.wrap(bytes))) { decoder, info, _ ->
        decoder.allocator = ImageDecoder.ALLOCATOR_SOFTWARE
        decoder.isMutableRequired = true
        if (info.size.width > wide) decoder.setTargetSize(wide, ceil(info.size.height.toDouble() * wide / info.size.width).toInt())
      }
    }
    val size = BitmapFactory.Options().apply { inJustDecodeBounds = true }
    BitmapFactory.decodeByteArray(bytes, 0, bytes.size, size)
    var step = 1
    while (size.outWidth / (step * 2) >= wide) step *= 2
    return BitmapFactory.decodeByteArray(bytes, 0, bytes.size, BitmapFactory.Options().apply {
      inSampleSize = step
      inMutable = true
    })
  }

  /** No app instalado, a imagem é um recurso com esse nome. No desenvolvimento, vem do computador. */
  @SuppressLint("DiscouragedApi")
  private fun bytes(uri: String): ByteArray = when {
    uri.startsWith("http") -> URL(uri).openStream()
    uri.startsWith("file://") -> File(uri.removePrefix("file://")).inputStream()
    else -> {
      val kinds = listOf("drawable", "raw")
      val id = kinds.firstNotNullOf { kind -> context.resources.getIdentifier(uri, kind, context.packageName).takeIf { it != 0 } }
      context.resources.openRawResource(id)
    }
  }.use { it.readBytes() }

  override fun onTrimMemory(level: Int) {
    // As que estão na tela continuam com os manequins delas.
    big.evictAll()
    if (level != ComponentCallbacks2.TRIM_MEMORY_UI_HIDDEN) stills.evictAll()
  }

  override fun onConfigurationChanged(newConfig: Configuration) {}

  @Deprecated("O Android antigo ainda chama")
  override fun onLowMemory() {
    big.evictAll()
    stills.evictAll()
  }

  companion object {
    private const val SMALL_CELL = 420
    /** Celular de entrada: até 3 GB de memória. */
    private const val MODEST = 3_300_000_000L

    @SuppressLint("StaticFieldLeak") // É o contexto do app, que vive tanto quanto ele.
    private var one: MoveSheets? = null

    fun of(context: Context): MoveSheets = one ?: MoveSheets(context.applicationContext).also {
      it.context.registerComponentCallbacks(it)
      one = it
    }

    private fun cache(megabytes: Int) = object : LruCache<Sheet, Bitmap>(megabytes * 1024) {
      override fun sizeOf(key: Sheet, value: Bitmap) = value.allocationByteCount / 1024
    }

    private fun worker(task: Runnable, name: String) = Thread({
      Process.setThreadPriority(Process.THREAD_PRIORITY_BACKGROUND)
      task.run()
    }, name)
  }
}
