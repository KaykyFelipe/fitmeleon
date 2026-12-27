import UIKit

/// Só do teste: anota a árvore de peças da tela, para achar quem pinta o fundo.
enum Dump {
  static func start() {
    DispatchQueue.main.async {
      try? FileManager.default.createDirectory(atPath: "/tmp/arv", withIntermediateDirectories: true)
      Timer.scheduledTimer(withTimeInterval: 1, repeats: true) { _ in write() }
    }
  }

  static func write() {
    guard let scene = UIApplication.shared.connectedScenes.first as? UIWindowScene, let window = scene.windows.first else { return }
    var out = ""
    func walk(_ v: UIView, _ d: Int) {
      let f = v.convert(v.bounds, to: nil)
      // Só o que toca a parte de baixo da tela.
      if f.maxY < window.bounds.height - 130 && d > 0 { return }
      if f.minX >= window.bounds.width || f.maxX <= 0 { return }
      out += String(repeating: " ", count: d) + "\(type(of: v)) [\(Int(f.minX)),\(Int(f.minY)) \(Int(f.width))x\(Int(f.height))]"
      if v.alpha < 1 { out += " a=\(v.alpha)" }
      if v.isHidden { out += " OCULTO" }
      if let c = v.backgroundColor, c.cgColor.alpha > 0 { out += " bg=\(c.cgColor.components ?? [])" }
      if let e = v as? UIVisualEffectView { out += " efeito=\(String(describing: e.effect))" }
      if let s = v as? UIScrollView {
        out += " y=\(Int(s.contentOffset.y)) ins=\(s.adjustedContentInset)"
        #if compiler(>=6.2)
        if #available(iOS 26.0, *) { out += " bordaBaixo oculto=\(s.bottomEdgeEffect.isHidden) estilo=\(s.bottomEdgeEffect.style)" }
        #endif
      }
      if let t = v as? UITabBar { out += " std=\(String(describing: t.standardAppearance.backgroundEffect)) item=\(String(describing: t.selectedItem?.standardAppearance?.backgroundEffect)) sombra=\(String(describing: t.selectedItem?.standardAppearance?.shadowColor)) safe=\(v.safeAreaInsets)" }
      out += "\n"
      for s in v.subviews { walk(s, d + 1) }
    }
    walk(window, 0)
    let t = DateFormatter()
    t.dateFormat = "HHmmss"
    try? out.write(toFile: "/tmp/arv/\(t.string(from: Date())).txt", atomically: true, encoding: .utf8)
  }
}
