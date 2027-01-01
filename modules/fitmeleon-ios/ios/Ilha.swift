import ActivityKit
import ExpoModulesCore
import UIKit

struct IlhaItem: Record {
  @Field var id: String = ""
  /// Milissegundos desde 1970, como no JavaScript.
  @Field var at: Double = 0
  @Field var water: Bool = false
  @Field var title: String = ""
  @Field var body: String = ""
  @Field var side: String = ""
  @Field var url: String = ""
  @Field var owner: String = ""
  @Field var day: String = ""
  @Field var meal: String = ""
  @Field var option: String = ""
  @Field var ml: Int = 0
  @Field var goalMl: Int = 0

  var key: String { "\(id)|\(at)|\(title)|\(body)|\(side)|\(option)|\(goalMl)|\(owner)" }

  /// Na água, a ilha mostra quanto já foi bebido no lugar da frase da notificação.
  var state: LembreteAttributes.ContentState {
    var state = LembreteAttributes.ContentState(title: title, body: body, side: side, ml: ml, goalMl: goalMl, done: false)
    if water { state.drink(0) }
    return state
  }
}

/// Marca os lembretes na Ilha Dinâmica. Antes do iOS 26, o app só consegue abrir a ilha estando na tela, e por isso nada é marcado.
@available(iOS 26.0, *)
enum Ilha {
  /// O som já vem com a notificação do mesmo horário: aqui toca um arquivo mudo.
  private static let quiet = AlertConfiguration.AlertSound.named("silencio.wav")

  /// Deixa marcados exatamente estes. O que já está certo fica como está.
  static func set(_ items: [IlhaItem]) async {
    // Um toque na ilha acorda o app por trás: o lembrete que está à vista continua, para a pessoa somar mais um copo.
    let open = await MainActor.run { UIApplication.shared.applicationState == .active }
    var kept = Set<String>()
    for activity in Activity<LembreteAttributes>.activities {
      if !open, activity.activityState != .pending { continue }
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
          attributes: LembreteAttributes(
            key: item.key, water: item.water, at: start, url: item.url, owner: item.owner, day: item.day, meal: item.meal, option: item.option
          ),
          content: ActivityContent(state: item.state, staleDate: nil),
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
