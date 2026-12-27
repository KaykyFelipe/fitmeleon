package com.fitmeleon.tela

import android.graphics.RectF
import android.os.Build
import android.view.DisplayCutout
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * Onde fica o furo da câmera no alto da tela. Não há tela acesa ali: o que o app desenha nesse lugar
 * só aparece nas capturas (https://developer.android.com/develop/ui/views/layout/display-cutout).
 */
class CameraHoleModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("CameraHole")

    // Em dp, a partir do canto da janela. `null` quando o aparelho não tem furo em cima.
    AsyncFunction("find") {
      val decor = appContext.currentActivity?.window?.decorView
      val cutout = if (Build.VERSION.SDK_INT >= 28) decor?.rootWindowInsets?.displayCutout else null
      val density = decor?.resources?.displayMetrics?.density ?: 1f
      cutout?.let { top(it) }?.let { r ->
        mapOf("x" to r.left / density, "y" to r.top / density, "width" to r.width() / density, "height" to r.height() / density)
      }
    }.runOnQueue(Queues.MAIN)
  }

  /** O retângulo do sistema vai até a borda da tela. O contorno, do Android 12 em diante, é o do furo mesmo. */
  private fun top(cutout: DisplayCutout): RectF? {
    if (Build.VERSION.SDK_INT < 29) return null
    val area = RectF(cutout.boundingRectTop)
    if (area.isEmpty) return null
    if (Build.VERSION.SDK_INT >= 31) {
      val hole = RectF()
      cutout.cutoutPath?.computeBounds(hole, true)
      if (hole.intersect(area)) return hole
    }
    return area
  }
}
