import ActivityKit
import SwiftUI
import UIKit
import WidgetKit

/// O roxo da Musculação, o mesmo do app.
private let violet = Color(red: 160 / 255, green: 113 / 255, blue: 1)

/**
 O treino ao vivo com o app fora da tela. Fechada: o exercício de um lado e o relógio do outro. Aberta e na tela bloqueada: a carga, as
 repetições e o confirmar; no descanso, quanto falta, +15 s e Pular.
 */
struct TreinoLiveActivity: Widget {
  var body: some WidgetConfiguration {
    ActivityConfiguration(for: TreinoAttributes.self) { context in
      let now = Moment(context)
      VStack(spacing: 12) {
        HStack(spacing: 14) {
          Figure(state: context.state, size: 48)
          Names(now: now)
          Spacer(minLength: 8)
          Side(color: now.resting ? violet : .white) { Watch(now: now) }.frame(width: 92, alignment: .trailing)
        }
        Controls(now: now)
      }
      .padding(16)
      .activityBackgroundTint(ink)
      .activitySystemActionForegroundColor(.white)
      .widgetURL(URL(string: context.attributes.url))
    } dynamicIsland: { context in
      let now = Moment(context)
      return DynamicIsland {
        DynamicIslandExpandedRegion(.leading) {
          Figure(state: context.state, size: 44).padding(.leading, 4)
        }
        DynamicIslandExpandedRegion(.trailing) {
          Side(color: now.resting ? violet : .white) { Watch(now: now) }
            .frame(width: 92, alignment: .trailing)
            .frame(maxHeight: .infinity)
            .padding(.trailing, 6)
        }
        DynamicIslandExpandedRegion(.bottom) {
          VStack(spacing: 8) {
            OneLine(title: context.state.name, detail: context.state.stage == .paused ? "Pausado" : context.state.line)
            Controls(now: now)
          }
          .padding(.horizontal, 6)
        }
      } compactLeading: {
        Figure(state: context.state, size: 24)
      } compactTrailing: {
        // O relógio do sistema pede a largura toda se ninguém disser quanto ele ocupa.
        Watch(now: now)
          .font(.system(size: 15, weight: .semibold, design: .rounded))
          .monospacedDigit()
          .foregroundStyle(now.resting ? violet : .white)
          .lineLimit(1)
          .minimumScaleFactor(0.7)
          .frame(width: 46, alignment: .trailing)
      } minimal: {
        Figure(state: context.state, size: 22)
      }
      .widgetURL(URL(string: context.attributes.url))
      .keylineTint(violet)
    }
  }
}

/// O que a ilha mostra agora. Acabado o descanso, o sistema a marca como vencida e redesenha: aí já é a vez da série.
private struct Moment {
  let state: TreinoAttributes.ContentState
  let resting: Bool

  init(_ context: ActivityViewContext<TreinoAttributes>) {
    state = context.state
    resting = context.state.rest != nil && !context.isStale
  }
}

/// O boneco do app no exercício. As imagens são as que já vêm dentro dele, sem cópia aqui.
private struct Figure: View {
  let state: TreinoAttributes.ContentState
  let size: CGFloat

  var body: some View {
    Group {
      if let figure = Self.load(state.body, size), let lit = Self.load(state.lit, size) {
        ZStack {
          Image(uiImage: lit).renderingMode(.template).resizable().foregroundStyle(violet)
          Image(uiImage: figure).resizable()
        }
      } else {
        Image(systemName: "dumbbell.fill").font(.system(size: size * 0.5, weight: .bold)).foregroundStyle(violet)
      }
    }
    .frame(width: size, height: size)
    .accessibilityHidden(true)
  }

  /// A extensão mora em Fitmeleon.app/PlugIns. Imagem maior que o lugar dela pode impedir a ilha de abrir: por isso ela encolhe antes.
  private static func load(_ path: String?, _ size: CGFloat) -> UIImage? {
    guard let path else { return nil }
    let app = Bundle.main.bundleURL.deletingLastPathComponent().deletingLastPathComponent()
    return UIImage(contentsOfFile: app.appendingPathComponent(path).path)?.preparingThumbnail(of: CGSize(width: size * 3, height: size * 3))
  }
}

private struct Names: View {
  let now: Moment

  private var line: String {
    if now.state.stage == .paused { return "Pausado" }
    return now.resting ? "Descanso · \(now.state.line)" : now.state.line
  }

  var body: some View {
    VStack(alignment: .leading, spacing: 1) {
      Text(now.state.name).font(.system(size: 17, weight: .bold)).foregroundStyle(.white).lineLimit(1)
      Text(line).font(.system(size: 14, weight: .medium)).foregroundStyle(soft).lineLimit(1)
    }
  }
}

/// No descanso, quanto falta; no cardio, o tempo dele; no resto, o do treino. Anda sozinho, sem o app.
private struct Watch: View {
  let now: Moment
  /// O sistema pede um fim: nenhuma ilha passa de oito horas.
  private static let long: TimeInterval = 12 * 3600

  var body: some View {
    Group {
      if let seconds = now.state.stoppedAt {
        Text(Duration.seconds(seconds.rounded(.down)).formatted(.time(pattern: seconds < 3600 ? .minuteSecond : .hourMinuteSecond)))
      } else if now.resting, let rest = now.state.rest {
        Text(timerInterval: rest, countsDown: true)
      } else {
        let from = now.state.running ?? now.state.clock
        Text(timerInterval: from...from.addingTimeInterval(Self.long), countsDown: false)
      }
    }
    .multilineTextAlignment(.trailing)
  }
}

private struct Controls: View {
  let now: Moment
  private var state: TreinoAttributes.ContentState { now.state }

  var body: some View {
    HStack(spacing: 8) {
      switch state.stage {
      case .paused:
        Spacer(minLength: 0)
        Touch("resume") { Pill(text: "Continuar", color: violet) }
      case .done:
        EmptyView()
      case _ where now.resting:
        Touch("rest") { Pill(text: "+15 s", color: violet, filled: false) }
        Spacer(minLength: 0)
        Touch("skip") { Pill(text: "Pular", color: violet) }
      case .cardio:
        Spacer(minLength: 0)
        if state.running == nil { Touch("start", state.row) { Pill(text: "Começar", color: violet, filled: false) } }
        Check(row: state.row)
      case .set:
        Dial(value: Self.kg(state.kg), unit: "kg", name: "carga", key: "kg", row: state.row)
        Spacer(minLength: 0)
        Dial(value: "\(state.reps)", unit: "reps", name: "repetições", key: "reps", row: state.row)
        Spacer(minLength: 0)
        Check(row: state.row)
      }
    }
  }

  private static func kg(_ kg: Double) -> String {
    kg.formatted(.number.grouping(.never).precision(.fractionLength(0...2)).locale(Locale(identifier: "pt_BR")))
  }
}

private struct Touch<Label: View>: View {
  let action: String
  let row: String
  let label: Label

  init(_ action: String, _ row: String = "", @ViewBuilder label: () -> Label) {
    self.action = action
    self.row = row
    self.label = label()
  }

  var body: some View {
    Button(intent: ToqueDaIlha(action, row)) { label }.buttonStyle(.plain)
  }
}

private struct Dial: View {
  let value: String
  let unit: String
  let name: String
  let key: String
  let row: String

  var body: some View {
    HStack(spacing: 2) {
      Touch("\(key)-", row) { Sign(symbol: "minus") }.accessibilityLabel("Diminuir \(name)")
      VStack(spacing: -1) {
        Text(value).font(.system(size: 19, weight: .bold, design: .rounded)).monospacedDigit().foregroundStyle(.white).contentTransition(.numericText())
        Text(unit).font(.system(size: 11, weight: .medium)).foregroundStyle(soft)
      }
      .lineLimit(1)
      .minimumScaleFactor(0.7)
      .frame(width: 46)
      Touch("\(key)+", row) { Sign(symbol: "plus") }.accessibilityLabel("Aumentar \(name)")
    }
  }
}

private struct Sign: View {
  let symbol: String

  var body: some View {
    Image(systemName: symbol)
      .font(.system(size: 15, weight: .bold))
      .foregroundStyle(.white)
      .frame(width: 36, height: 40)
      .background(.white.opacity(0.14), in: RoundedRectangle(cornerRadius: 12, style: .continuous))
      .contentShape(Rectangle())
  }
}

private struct Check: View {
  let row: String

  var body: some View {
    Touch("done", row) {
      Image(systemName: "checkmark")
        .font(.system(size: 18, weight: .heavy))
        .foregroundStyle(ink)
        .frame(width: 44, height: 44)
        .background(violet, in: Circle())
        .contentShape(Circle())
    }
    .accessibilityLabel("Marcar como feito")
  }
}
