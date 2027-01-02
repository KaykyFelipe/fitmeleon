import ActivityKit
import Foundation

/// O treino ao vivo na Ilha Dinâmica. Como o LembreteAttributes, entra no app e na extensão.
struct TreinoAttributes: ActivityAttributes {
  enum Stage: String, Codable {
    case set, cardio, paused, done
  }

  struct ContentState: Codable, Hashable {
    var stage: Stage
    var name: String
    /// "Série 2/4"
    var line: String
    /// Os desenhos do exercício, pelo caminho dentro do app: o corpo e o músculo aceso.
    var body: String?
    var lit: String?
    /// Qual linha do treino está na ilha. Volta com o toque: um segundo toque atrasado não marca a série seguinte.
    var row: String
    var kg: Double
    var reps: Int
    /// De onde o relógio conta, ou quantos segundos ele mostra parado.
    var clock: Date
    var stoppedAt: Double?
    var rest: ClosedRange<Date>?
    /// Desde quando o cardio corre. Vazio: parado ou ainda não começou.
    var running: Date?
  }

  var id: String
  var url: String
}
