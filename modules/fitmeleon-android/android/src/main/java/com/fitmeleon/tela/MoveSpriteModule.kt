package com.fitmeleon.tela

import android.graphics.Color
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class MoveSpriteModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("MoveSprite")

    View(MoveSpriteView::class) {
      Prop("poster") { view, value: List<String> -> view.poster = value }
      Prop("sheets") { view, value: List<List<String>> -> view.sheets = value }
      Prop("tint") { view, value: Color -> view.tint = value }
      Prop("frames") { view, value: String -> view.frames = value }
      Prop("rest") { view, value: Int -> view.rest = value }
      Prop("playing") { view, value: Boolean -> view.playing = value }
      OnViewDidUpdateProps { view -> view.update() }
    }
  }
}
