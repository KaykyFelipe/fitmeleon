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
  /// Deixa marcados exatamente os próximos. Dos que já apareceram, ficam só os que ainda valem: abrir o app não tira nenhum.
  /// Devolve os que ficaram marcados: para esses, a ilha é o aviso, com som, e o app não manda notificação.
  static func set(_ coming: [IlhaItem], standing: [IlhaItem]) async -> [String] {
    let open = await MainActor.run { UIApplication.shared.applicationState == .active }
    var kept = Set<String>()
    for activity in Activity<LembreteAttributes>.activities {
      let about = activity.attributes
      if activity.activityState == .pending {
        if !kept.contains(about.key), coming.contains(where: { $0.key == about.key }) {
          kept.insert(about.key)
        } else {
          await activity.end(nil, dismissalPolicy: .immediate)
        }
      } else if let item = standing.first(where: { $0.id == about.id && $0.owner == about.owner }) {
        if item.water { await Fila.shared.settle(activity, ml: item.ml, goalMl: item.goalMl) }
      } else if open || !activity.content.state.done {
        // Com o app por trás, o "Anotado" ainda está à vista: quem tira é a Fila.
        await activity.end(nil, dismissalPolicy: .immediate)
      }
    }
    guard ActivityAuthorizationInfo().areActivitiesEnabled else { return [] }
    for item in coming where !kept.contains(item.key) {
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
            sound: .default
          ),
          start: start
        )
        kept.insert(item.key)
      } catch {
        // O iPhone tem um limite de ilhas marcadas, que ele não diz qual é. As mais próximas já entraram; a notificação comum cobre o resto.
        break
      }
    }
    return coming.filter { kept.contains($0.key) }.map(\.id)
  }

  /// Com o app fechado, a refeição nova entra ao lado da anterior, que ninguém registrou: fica só a mais nova.
  static func tidy() async {
    let meals = Activity<LembreteAttributes>.activities.filter { $0.activityState != .pending && !$0.attributes.water }
    guard let last = meals.map(\.attributes.at).max() else { return }
    for activity in meals where activity.attributes.at < last {
      await activity.end(nil, dismissalPolicy: .immediate)
    }
  }
}
