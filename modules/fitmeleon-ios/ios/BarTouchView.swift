import ExpoModulesCore
import UIKit
import UIKit.UIGestureRecognizerSubclass

/// Avisa quando o dedo encosta na barra de abas recolhida, que fica no canto de baixo à esquerda.
/// Só escuta: o toque segue para a barra, que se abre sozinha.
public final class BarTouchView: ExpoView {
  let onBarTouch = EventDispatcher()

  private let watcher = TouchWatcher()
  private weak var watched: UIView?

  public required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    watcher.onTouch = { [weak self] point, size in
      // Um pouco maior que o círculo da barra.
      if point.x < 100 && point.y > size.height - 90 {
        self?.onBarTouch()
      }
    }
  }

  public override func didMoveToWindow() {
    super.didMoveToWindow()
    watched?.removeGestureRecognizer(watcher)
    watched = nil
    guard window != nil else {
      return
    }
    var responder: UIResponder? = self
    while let current = responder {
      if let tabs = current as? UITabBarController {
        tabs.view.addGestureRecognizer(watcher)
        watched = tabs.view
        return
      }
      responder = current.next
    }
  }
}

/// Vê onde o toque começou e desiste na hora, para não disputar com nenhum outro gesto.
private final class TouchWatcher: UIGestureRecognizer {
  var onTouch: ((CGPoint, CGSize) -> Void)?

  init() {
    super.init(target: nil, action: nil)
    cancelsTouchesInView = false
    delaysTouchesEnded = false
  }

  override func touchesBegan(_ touches: Set<UITouch>, with event: UIEvent) {
    if let touch = touches.first, let view {
      onTouch?(touch.location(in: view), view.bounds.size)
    }
    state = .failed
  }
}
