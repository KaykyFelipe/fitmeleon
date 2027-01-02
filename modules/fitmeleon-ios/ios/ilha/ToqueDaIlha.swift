import AppIntents
import Foundation
#if !ILHA
internal import FitmeleonIos
#endif

/// Um toque em um botão da Ilha Dinâmica. Este arquivo entra na extensão, que desenha o botão, e no app, que é quem o sistema acorda para atender.
@available(iOS 26.0, *)
struct ToqueDaIlha: LiveActivityIntent {
  static let title: LocalizedStringResource = "Toque na Ilha Dinâmica"
  static let isDiscoverable = false

  @Parameter(title: "Ação")
  var action: String

  @Parameter(title: "Alvo")
  var target: String

  init() {}

  init(_ action: String, _ target: String = "") {
    self.action = action
    self.target = target
  }

  func perform() async throws -> some IntentResult {
    #if !ILHA
    await Fila.tap(action, target)
    #endif
    return .result()
  }
}
