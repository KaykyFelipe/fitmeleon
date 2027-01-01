import ActivityKit
import Foundation

/// O lembrete que aparece na Ilha Dinâmica. Este arquivo entra no app e na extensão da ilha (plugin.js copia): o sistema liga os dois pelo nome do tipo.
struct LembreteAttributes: ActivityAttributes {
  struct ContentState: Codable, Hashable {
    var title: String
    var body: String
    /// O que fica do lado direito da ilha: a hora da refeição ou a água do dia.
    var side: String
  }

  /// Muda quando o horário ou o texto muda.
  var key: String
  var water: Bool
  var at: Date
  var url: String
}
