import ActivityKit
import ExpoModulesCore
import UIKit
import UserNotifications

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

/// Um lembrete pronto para marcar. Fica guardado no aparelho, para a ilha se completar sem o JavaScript.
@available(iOS 26.0, *)
private struct Marca: Codable {
  var id: String
  var title: String
  var body: String
  var attributes: LembreteAttributes
  var state: LembreteAttributes.ContentState

  init(_ item: IlhaItem) {
    id = item.id
    title = item.title
    body = item.body
    attributes = LembreteAttributes(
      key: item.key, water: item.water, at: Date(timeIntervalSince1970: item.at / 1000), url: item.url, owner: item.owner, day: item.day, meal: item.meal,
      option: item.option
    )
    state = item.state
  }

  func request() throws {
    _ = try Activity<LembreteAttributes>.request(
      attributes: attributes,
      content: ActivityContent(state: state, staleDate: nil),
      pushType: nil,
      style: .standard,
      alertConfiguration: AlertConfiguration(
        title: LocalizedStringResource(stringLiteral: title),
        body: LocalizedStringResource(stringLiteral: body),
        sound: .default
      ),
      start: attributes.at
    )
  }
}

/// Marca os lembretes na Ilha Dinâmica. Antes do iOS 26, o app só consegue abrir a ilha estando na tela, e por isso nada é marcado.
@available(iOS 26.0, *)
enum Ilha {
  private static let listKey = "fitmeleon.ilha.lembretes"

  /// Deixa marcados os próximos, até onde o iPhone aceitar. Dos que já apareceram, ficam só os que ainda valem: abrir o app não tira nenhum.
  /// Devolve os que ficaram marcados: para esses, a ilha é o aviso, com som, e o app não manda notificação.
  static func set(_ coming: [IlhaItem], standing: [IlhaItem]) async -> [String] {
    let open = await MainActor.run { UIApplication.shared.applicationState != .background }
    UserDefaults.standard.set(try? JSONEncoder().encode(coming.map(Marca.init)), forKey: listKey)
    var kept = Set<String>()
    for activity in Activity<LembreteAttributes>.activities {
      let about = activity.attributes
      if activity.activityState == .pending {
        // Por trás, o iPhone não deixa marcar outra no lugar: a do mesmo horário fica, mesmo com o texto antigo.
        let same = coming.contains {
          $0.key == about.key || (!open && $0.id == about.id && $0.owner == about.owner && $0.at / 1000 == about.at.timeIntervalSince1970)
        }
        if same, !kept.contains(about.id) {
          kept.insert(about.id)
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
    if open { kept.formUnion(mark(coming.map(Marca.init), but: kept)) }
    return coming.map(\.id).filter { kept.contains($0) }
  }

  /// O iPhone tem um limite de ilhas marcadas, que ele não diz qual é. As mais próximas entram primeiro, e a notificação comum cobre o resto.
  private static func mark(_ list: [Marca], but kept: Set<String>) -> [String] {
    var done: [String] = []
    for item in list where !kept.contains(item.id) && item.attributes.at > Date() {
      do { try item.request() } catch { break }
      done.append(item.id)
    }
    return done
  }

  /// Depois de um toque na ilha, a próxima da lista ocupa o lugar que vagou, mesmo com o app fechado, e a notificação dela sai.
  static func refill() {
    guard ActivityAuthorizationInfo().areActivitiesEnabled, let data = UserDefaults.standard.data(forKey: listKey),
      let list = try? JSONDecoder().decode([Marca].self, from: data)
    else { return }
    let there = Set(Activity<LembreteAttributes>.activities.filter { $0.activityState == .pending }.map(\.attributes.id))
    UNUserNotificationCenter.current().removePendingNotificationRequests(withIdentifiers: mark(list, but: there))
  }

  /// Abre lugar para o treino: a mais distante sai. Ela volta para a lista quando o app abrir de novo.
  static func makeRoom() async -> Bool {
    let waiting = Activity<LembreteAttributes>.activities.filter { $0.activityState == .pending }
    guard let last = waiting.max(by: { $0.attributes.at < $1.attributes.at }) else { return false }
    await last.end(nil, dismissalPolicy: .immediate)
    return true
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
