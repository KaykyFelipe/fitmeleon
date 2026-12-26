package com.fitmeleon.tela

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Rect
import android.view.Choreographer
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.views.ExpoView

/** Os quadros ficam em folhas, quatro por linha. */
private const val COLUMNS = 4
/** A linha do tempo vem pronta do app, com um quadro para cada fração destas. */
private const val STEPS_PER_SECOND = 60

/**
 * O manequim fazendo o exercício. Troca de quadro sozinho, no ritmo da tela, sem passar pelo JavaScript nem recalcular o layout:
 * cada troca só redesenha este pedaço. O movimento é o de `src/workouts/move-time.ts`.
 */
class MoveSpriteView(context: Context, appContext: AppContext) : ExpoView(context, appContext), Choreographer.FrameCallback {
  /** A imagem parada, ou a primeira pose, que espera as folhas. */
  var poster: List<String> = emptyList()
  /** As folhas de quadros, que se alternam: com duas, a primeira tem os pares e a segunda os ímpares. */
  var sheets: List<List<String>> = emptyList()
  var tint: Color = Color.valueOf(Color.WHITE)
  /** Um caractere para cada passo, de '0' em diante. Vazia, a figura fica parada em `rest`. */
  var frames = ""
  var rest = 0
  var playing = false

  private val store = MoveSheets.of(context)
  private val paint = Paint(Paint.FILTER_BITMAP_FLAG)
  private val from = Rect()
  private val to = Rect()
  private val seen = Rect()

  private var asked: Any? = null
  private val requests = mutableListOf<MoveSheets.Request>()
  private var still: Bitmap? = null
  private var strips: Array<Bitmap?> = emptyArray()

  private var ticking = false
  /** Quanto do movimento já passou, em nanossegundos, e quando foi a última conta. Parado, ele segue depois de onde estava. */
  private var elapsed = 0L
  private var last = 0L
  private var frame = -1

  init {
    setWillNotDraw(false)
  }

  /** Depois de toda mudança: pede o que falta e liga ou desliga o movimento. */
  fun update() {
    val size = minOf(width, height)
    if (size == 0 || !isAttachedToWindow) return
    val cell = store.cellFor(size)
    val now = listOf(poster, sheets, tint.toArgb(), cell)
    if (now != asked) {
      forget()
      asked = now
      strips = arrayOfNulls(sheets.size)
      elapsed = 0
      last = 0
      frame = -1
      poster.takeIf { it.size == 2 }?.let { (body, lit) -> ask(Sheet(body, lit, tint.toArgb(), 1, cell)) { still = it } }
      sheets.forEachIndexed { i, (body, lit) -> ask(Sheet(body, lit, tint.toArgb(), COLUMNS, cell)) { strips[i] = it } }
    }
    invalidate()
    run()
  }

  private fun ask(sheet: Sheet, keep: (Bitmap) -> Unit) {
    store.find(sheet)?.let { return keep(it) }
    requests += store.load(sheet) {
      keep(it)
      invalidate()
      run()
    }
  }

  private fun forget() {
    requests.forEach { it.cancelled = true }
    requests.clear()
    asked = null
    still = null
    strips = emptyArray()
  }

  /** O movimento começa quando a primeira folha chega, da mesma pose que já estava na tela. As outras deixam ele mais liso. */
  private fun run() {
    val go = playing && frames.isNotEmpty() && strips.firstOrNull() != null && isAttachedToWindow && isShown && windowVisibility == VISIBLE
    if (go == ticking) return
    ticking = go
    last = 0
    if (go) Choreographer.getInstance().postFrameCallback(this) else Choreographer.getInstance().removeFrameCallback(this)
  }

  override fun doFrame(now: Long) {
    if (!ticking) return
    Choreographer.getInstance().postFrameCallback(this)
    if (last != 0L) elapsed += now - last
    last = now
    val next = frameAt(elapsed)
    // Fora da parte visível da rolagem, o tempo anda e nada é desenhado.
    if (next != frame && getLocalVisibleRect(seen)) invalidate()
  }

  private fun frameAt(time: Long): Int {
    if (frames.isEmpty()) return rest
    return frames[(time * STEPS_PER_SECOND / 1_000_000_000L % frames.length).toInt()] - '0'
  }

  override fun onDraw(canvas: Canvas) {
    super.onDraw(canvas)
    // As imagens estão na memória da placa de vídeo: uma cópia da tela feita pelo processador não sabe ler, e fecharia o app.
    if (!canvas.isHardwareAccelerated) return
    to.set(0, 0, width, height)
    val now = frameAt(elapsed)
    frame = now
    val count = strips.size
    val strip = if (count == 0) null else strips[now % count] ?: strips[0]
    if (strip == null) {
      still?.let { canvas.drawBitmap(it, null, to, paint) }
      return
    }
    val at = now / count
    val cell = strip.width / COLUMNS
    from.set(at % COLUMNS * cell, at / COLUMNS * cell, (at % COLUMNS + 1) * cell, (at / COLUMNS + 1) * cell)
    canvas.drawBitmap(strip, from, to, paint)
  }

  override fun onSizeChanged(w: Int, h: Int, oldw: Int, oldh: Int) {
    super.onSizeChanged(w, h, oldw, oldh)
    update()
  }

  override fun onAttachedToWindow() {
    super.onAttachedToWindow()
    update()
  }

  override fun onDetachedFromWindow() {
    super.onDetachedFromWindow()
    run()
    // As folhas são grandes: com a tela fechada ou por baixo de outra, só a memória curta de `MoveSheets` fica com elas.
    forget()
  }

  override fun onVisibilityAggregated(isVisible: Boolean) {
    super.onVisibilityAggregated(isVisible)
    // Chamada também na construção, antes de o resto existir.
    if (isAttachedToWindow) run()
  }
}
