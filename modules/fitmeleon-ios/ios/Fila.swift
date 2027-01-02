import ActivityKit
import ExpoModulesCore
import UIKit

/// Uma série, um drop-set ou um cardio que falta. Os nomes são os de src/workouts/island.ts.
struct Passo: Codable {
  struct Art: Codable {
    var body: String
    var lit: String
  }
  struct Cardio: Codable {
    var ms: Double
    var since: Double?
    var held: Bool
  }

  var item: Int
  var row: Int
  var name: String
  var line: String
  var art: Art?
  var kg: Double
  var reps: Int
  var by: Double
  var rests: Bool
  var fresh: Bool
  var drop: Bool
  var own: Bool
  var cardio: Cardio?

  var key: String { "\(item).\(row)" }
}

/// O treino como a ilha o conhece. Os horários são milissegundos desde 1970, como no JavaScript.
struct Plano: Codable {
  struct Rest: Codable {
    var from: Double
    var to: Double
  }

  var id: String
  var owner: String
  var seen: Int
  var clock: Double
  var pausedAt: Double?
  var restS: Double
  var rest: Rest?
  var steps: [Passo]
}

/// Um toque na ilha, à espera de o app guardar.
struct Toque: Codable {
  var n = 0
  var owner: String
  var at: Double
  var what: String
  var id: String?
  var item: Int?
  var row: Int?
  var name: String?
  var kg: Double?
  var reps: Int?
  var by: Double?
  var day: String?
  var meal: String?
  var option: String?
  var ml: Int?
}

private func now() -> Double { (Date().timeIntervalSince1970 * 1000).rounded() }
private func date(_ ms: Double) -> Date { Date(timeIntervalSince1970: ms / 1000) }

/**
 Os toques nos botões da ilha. O sistema acorda o app por trás para cada um, muitas vezes sem o JavaScript: por isso a ilha muda daqui mesmo,
 e o toque fica guardado no aparelho até o JavaScript pôr no treino ou na dieta.
 */
@available(iOS 26.0, *)
public actor Fila {
  static let shared = Fila()
  static let changed = Notification.Name("fitmeleon.toque")

  private static let planKey = "fitmeleon.ilha.treino"
  private static let tapsKey = "fitmeleon.ilha.toques"
  private static let countKey = "fitmeleon.ilha.conta"
  /// O treino que já foi para a ilha: se a pessoa o tirou dali, ele não volta sozinho.
  private static let shownKey = "fitmeleon.ilha.mostrado"
  private static let restMax = 600.0
  private static let kgMax = 500.0
  private static let repsMax = 100
  /// Quanto o "Anotado" fica à vista.
  private static let doneS = 2.5

  private let store = UserDefaults.standard

  /// Chamada pelo ToqueDaIlha, que mora no app.
  public static func tap(_ action: String, _ target: String) async {
    switch action {
    case "comi", "agua": await shared.food(target)
    case "agora-nao": await shared.leave(target)
    default: await shared.workout(action, target)
    }
  }

  // MARK: - O que fica guardado

  private func read<T: Decodable>(_ key: String) -> T? {
    store.data(forKey: key).flatMap { try? JSONDecoder().decode(T.self, from: $0) }
  }

  private func write<T: Encodable>(_ value: T?, _ key: String) {
    store.set(value.flatMap { try? JSONEncoder().encode($0) }, forKey: key)
  }

  private var plan: Plano? {
    get { read(Self.planKey) }
    set { write(newValue, Self.planKey) }
  }

  private var queue: [Toque] {
    get { read(Self.tapsKey) ?? [] }
    set { write(newValue, Self.tapsKey) }
  }

  var isEmpty: Bool { queue.isEmpty }

  private func add(_ tap: Toque) {
    var tap = tap
    tap.n = store.integer(forKey: Self.countKey) + 1
    store.set(tap.n, forKey: Self.countKey)
    // De uma mesma linha, só vale o último número escolhido.
    queue = queue.filter { !($0.what == "set" && $0.id == tap.id && $0.item == tap.item && $0.row == tap.row) } + [tap]
    NotificationCenter.default.post(name: Self.changed, object: nil)
    Task { await Folego.hold() }
  }

  func taps() throws -> String {
    String(decoding: try JSONEncoder().encode(queue), as: UTF8.self)
  }

  func drop(_ numbers: [Int]) {
    queue = queue.filter { !numbers.contains($0.n) }
  }

  // MARK: - Treino

  /// O treino como está no JavaScript. Com um toque que ele ainda não viu, a ilha fica como está: ele manda de novo depois de ver.
  func put(_ json: String?) async throws {
    guard let json else {
      plan = nil
      store.removeObject(forKey: Self.shownKey)
      for activity in Activity<TreinoAttributes>.activities { await activity.end(nil, dismissalPolicy: .immediate) }
      return
    }
    let next = try JSONDecoder().decode(Plano.self, from: Data(json.utf8))
    if queue.contains(where: { $0.id == next.id && $0.n > next.seen }) { return }
    plan = next
    for activity in Activity<TreinoAttributes>.activities where activity.attributes.id != next.id {
      await activity.end(nil, dismissalPolicy: .immediate)
    }
    if Activity<TreinoAttributes>.activities.contains(where: { $0.attributes.id == next.id && ($0.activityState == .active || $0.activityState == .stale) }) {
      return await show()
    }
    guard ActivityAuthorizationInfo().areActivitiesEnabled, store.string(forKey: Self.shownKey) != next.id else { return }
    do {
      try Self.start(next)
    } catch {
      // Os lembretes marcados contam no limite de ilhas do iPhone: o treino, que é agora, passa na frente.
      guard Ilha.isFull(error), await Ilha.makeRoom() != nil else { throw error }
      try? await Task.sleep(for: .milliseconds(400))
      try Self.start(next)
    }
    store.set(next.id, forKey: Self.shownKey)
  }

  private static func start(_ plan: Plano) throws {
    _ = try Activity<TreinoAttributes>.request(
      attributes: TreinoAttributes(id: plan.id, url: "fitmeleon://aviso?open=workout"),
      content: content(plan),
      pushType: nil
    )
  }

  private func show() async {
    guard let plan else { return }
    let content = Self.content(plan)
    for activity in Activity<TreinoAttributes>.activities where activity.attributes.id == plan.id && activity.content.state != content.state {
      await activity.update(content)
    }
  }

  private static func content(_ plan: Plano) -> ActivityContent<TreinoAttributes.ContentState> {
    let step = plan.steps.first
    let stage: TreinoAttributes.Stage
    if plan.pausedAt != nil { stage = .paused } else if let step { stage = step.cardio == nil ? .set : .cardio } else { stage = .done }
    var rest: ClosedRange<Date>?
    if let time = plan.rest, plan.pausedAt == nil, time.to > max(now(), time.from) { rest = date(time.from)...date(time.to) }
    var running: Date?
    if let cardio = step?.cardio, let since = cardio.since { running = date(since - cardio.ms) }
    let state = TreinoAttributes.ContentState(
      stage: stage,
      name: step?.name ?? "Tudo feito",
      line: step?.line ?? "Abra o app para concluir",
      body: step?.art?.body,
      lit: step?.art?.lit,
      row: step?.key ?? "",
      kg: step?.kg ?? 0,
      reps: step?.reps ?? 0,
      clock: date(plan.clock),
      stoppedAt: plan.pausedAt.map { max(0, ($0 - plan.clock) / 1000) },
      rest: rest,
      running: running
    )
    // Passada a hora, o iPhone redesenha a ilha sem o app: o descanso dá lugar à próxima série.
    return ActivityContent(state: state, staleDate: state.rest?.upperBound, relevanceScore: 100)
  }

  private func workout(_ action: String, _ target: String) async {
    guard var plan else { return }
    let at = now()
    var tap = Toque(owner: plan.owner, at: at, what: action, id: plan.id)

    switch action {
    case "resume":
      guard let paused = plan.pausedAt else { return }
      plan.clock += at - paused
      plan.pausedAt = nil
      if plan.steps.first?.cardio?.held == true {
        plan.steps[0].cardio?.since = at
        plan.steps[0].cardio?.held = false
      }
    case "rest":
      guard let rest = plan.rest else { return }
      let restS = min(Self.restMax, plan.restS + 15)
      plan.rest?.to = max(at, rest.to + (restS - plan.restS) * 1000)
      plan.restS = restS
      tap.by = 15
    case "skip":
      guard plan.rest != nil else { return }
      plan.rest = nil
    default:
      // O toque é de uma linha: se ela já saiu da ilha, não vale para a seguinte.
      guard plan.pausedAt == nil, let step = plan.steps.first, step.key == target else { return }
      tap.item = step.item
      switch action {
      case "start":
        plan.steps[0].cardio?.since = at
        plan.rest = nil
      case "done":
        plan.steps.removeFirst()
        plan.rest = step.rests && !plan.steps.isEmpty ? Plano.Rest(from: at, to: at + plan.restS * 1000) : nil
        tap.say(step)
      case "kg+", "kg-", "reps+", "reps-":
        Self.nudge(&plan.steps, action)
        tap.what = "set"
        tap.say(plan.steps[0])
      default:
        return
      }
    }

    self.plan = plan
    add(tap)
    await show()
  }

  /// Muda a primeira e, na primeira vez no exercício, as séries de baixo junto, como na tabela do app.
  private static func nudge(_ steps: inout [Passo], _ action: String) {
    let first = steps[0]
    let up = action.hasSuffix("+")
    let weight = action.hasPrefix("kg")
    let kg = min(kgMax, max(0, ((first.kg + (up ? first.by : -first.by)) * 100).rounded() / 100))
    let reps = min(repsMax, max(1, first.reps + (up ? 1 : -1)))
    for k in steps.indices where steps[k].item == first.item {
      if k > 0 {
        if !first.fresh || first.drop { break }
        if steps[k].drop { continue }
        if steps[k].own { break }
      }
      if weight { steps[k].kg = kg } else { steps[k].reps = reps }
    }
    steps[0].own = true
  }

  // MARK: - Refeição e água

  private static let glass = 250
  /// Como cada lembrete ficou: dois toques seguidos somam, mesmo antes de o sistema desenhar o primeiro.
  private var latest: [String: LembreteAttributes.ContentState] = [:]

  /// Agora não: sai da ilha sem registrar nada.
  private func leave(_ target: String) async {
    latest[target] = nil
    await Activity<LembreteAttributes>.activities.first { $0.id == target }?.end(nil, dismissalPolicy: .immediate)
    await Ilha.refill()
  }

  /// A água registrada dentro do app também aparece na ilha. Com um toque ainda por guardar, a conta da ilha é a mais nova.
  func settle(_ activity: Activity<LembreteAttributes>, ml: Int, goalMl: Int) async {
    var state = latest[activity.id] ?? activity.content.state
    guard queue.isEmpty, state.ml != ml || state.goalMl != goalMl else { return }
    state.ml = ml
    state.goalMl = goalMl
    state.drink(0)
    latest[activity.id] = state
    await activity.update(ActivityContent(state: state, staleDate: nil))
  }

  private func food(_ target: String) async {
    guard let activity = Activity<LembreteAttributes>.activities.first(where: { $0.id == target }) else { return }
    let about = activity.attributes
    var state = latest[target] ?? activity.content.state
    guard !state.done else { return }
    var tap = Toque(owner: about.owner, at: now(), what: about.water ? "water" : "ate", day: about.day)
    if about.water {
      state.drink(Self.glass)
      tap.ml = Self.glass
    } else {
      state.body = "Anotado"
      state.done = true
      tap.meal = about.meal
      tap.option = about.option
    }
    latest[target] = state
    add(tap)
    await activity.update(ActivityContent(state: state, staleDate: nil))
    guard state.done else { return }
    try? await Task.sleep(for: .seconds(Self.doneS))
    await activity.end(nil, dismissalPolicy: .immediate)
    await Ilha.refill()
  }
}

private extension Toque {
  mutating func say(_ step: Passo) {
    row = step.row
    name = step.name
    kg = step.kg
    reps = step.reps
  }
}

/// Segura o app acordado, por pouco tempo, até o JavaScript guardar o toque no aparelho e no servidor.
@available(iOS 26.0, *)
@MainActor
enum Folego {
  /// Sem JavaScript para ouvir, não há o que esperar: o toque entra quando o app abrir.
  static var listening = false
  private static var id = UIBackgroundTaskIdentifier.invalid

  static func hold() async {
    guard listening, id == .invalid else { return }
    id = UIApplication.shared.beginBackgroundTask { release() }
    for _ in 0..<40 {
      try? await Task.sleep(for: .milliseconds(500))
      if await Fila.shared.isEmpty { break }
    }
    release()
  }

  private static func release() {
    guard id != .invalid else { return }
    UIApplication.shared.endBackgroundTask(id)
    id = .invalid
  }
}
