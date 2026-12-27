import ExpoModulesCore
import UIKit

/// Dentro de uma lista ou página que rola, apaga a faixa lisa que o iOS 26 põe entre o conteúdo e a barra de abas.
/// Sem ela, o conteúdo passa por trás do vidro.
public final class ClearEdgeView: ExpoView {
  public override func didMoveToWindow() {
    super.didMoveToWindow()
    guard window != nil else {
      return
    }
    #if compiler(>=6.2) // Xcode 26
    if #available(iOS 26.0, *) {
      var ancestor = superview
      while let view = ancestor {
        if let scrollView = view as? UIScrollView {
          scrollView.bottomEdgeEffect.isHidden = true
          return
        }
        ancestor = view.superview
      }
    }
    #endif
  }
}
