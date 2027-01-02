import ActivityKit
import Foundation

/// O lembrete que aparece na Ilha Dinâmica. Este arquivo entra no app e na extensão da ilha (plugin.js copia): o sistema liga os dois pelo nome do tipo.
struct LembreteAttributes: ActivityAttributes {
  struct ContentState: Codable, Hashable {
    var title: String
    var body: String
    /// O que fica do lado direito da ilha: a hora da refeição ou a água do dia.
    var side: String
    /// Só na água, em mililitros. Sem meta, zero.
    var ml: Int
    var goalMl: Int
    /// A pessoa já tocou em Comi ou bateu a meta: os botões saem.
    var done: Bool

    /// Mais água no dia, com os textos da ilha acertados.
    mutating func drink(_ more: Int) {
      ml += more
      side = "\(Self.litres(ml, 1)) L"
      done = goalMl > 0 && ml >= goalMl
      if done {
        body = "Meta batida"
      } else if goalMl > 0 {
        body = "\(Self.litres(ml, 2)) de \(Self.litres(goalMl, 2)) L"
      } else {
        body = "\(Self.litres(ml, 2)) L hoje"
      }
    }

    private static func litres(_ ml: Int, _ digits: Int) -> String {
      (Double(ml) / 1000).formatted(.number.precision(.fractionLength(0...digits)).locale(Locale(identifier: "pt_BR")))
    }
  }

  /// Muda quando o horário ou o texto muda. Começa com o nome do lembrete.
  var key: String
  var id: String { key.prefix { $0 != "|" }.description }
  var water: Bool
  var at: Date
  var url: String
  /// De quem é e de que dia, para o toque nos botões.
  var owner: String
  var day: String
  var meal: String
  /// A única comida da refeição. Vazio: o Comi abre o app para escolher.
  var option: String
}
