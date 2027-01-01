import ActivityKit
import ExpoModulesCore

struct IlhaItem: Record {
  @Field var id: String = ""
  /// Milissegundos desde 1970, como no JavaScript.
  @Field var at: Double = 0
  @Field var water: Bool = false
  @Field var title: String = ""
  @Field var body: String = ""
  @Field var side: String = ""
  @Field var url: String = ""

  var key: String { "\(id)|\(at)|\(title)|\(body)|\(side)" }
}

/// Marca os lembretes na Ilha Dinâmica. Antes do iOS 26, o app só consegue abrir a ilha estando na tela, e por isso nada é marcado.
@available(iOS 26.0, *)
enum Ilha {
  /// O som já vem com a notificação do mesmo horário: aqui toca um arquivo mudo.
  private static let quiet = AlertConfiguration.AlertSound.named("silencio.wav")

  /// Deixa marcados exatamente estes. O que já está certo fica como está.
  static func set(_ items: [IlhaItem]) async {
    var kept = Set<String>()
    for activity in Activity<LembreteAttributes>.activities {
      let key = activity.attributes.key
      if activity.activityState == .pending, !kept.contains(key), items.contains(where: { $0.key == key }) {
        kept.insert(key)
      } else {
        await activity.end(nil, dismissalPolicy: .immediate)
      }
    }
    guard ActivityAuthorizationInfo().areActivitiesEnabled else { return }
    for item in items where !kept.contains(item.key) {
      let start = Date(timeIntervalSince1970: item.at / 1000)
      guard start > Date() else { continue }
      do {
        _ = try Activity<LembreteAttributes>.request(
          attributes: LembreteAttributes(key: item.key, water: item.water, at: start, url: item.url),
          content: ActivityContent(state: LembreteAttributes.ContentState(title: item.title, body: item.body, side: item.side), staleDate: nil),
          pushType: nil,
          style: .standard,
          alertConfiguration: AlertConfiguration(
            title: LocalizedStringResource(stringLiteral: item.title),
            body: LocalizedStringResource(stringLiteral: item.body),
            sound: quiet
          ),
          start: start
        )
      } catch {
        // O iPhone tem um limite de ilhas marcadas, que ele não diz qual é. As mais próximas já entraram; a notificação comum cobre o resto.
        return
      }
    }
  }

  /// Tira da ilha os lembretes que já apareceram há pelo menos estes minutos.
  static func clear(after minutes: Double) async {
    for activity in Activity<LembreteAttributes>.activities where activity.activityState != .pending {
      if Date().timeIntervalSince(activity.attributes.at) >= minutes * 60 {
        await activity.end(nil, dismissalPolicy: .immediate)
      }
    }
  }
}
