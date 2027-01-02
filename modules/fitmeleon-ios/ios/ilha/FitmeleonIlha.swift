import ActivityKit
import SwiftUI
import WidgetKit

@main
struct FitmeleonIlhaBundle: WidgetBundle {
  var body: some Widget {
    LembreteLiveActivity()
    TreinoLiveActivity()
  }
}

// MARK: - Peças das duas ilhas

let ink = Color(red: 11 / 255, green: 12 / 255, blue: 13 / 255)
let soft = Color.white.opacity(0.72)

/// O número ou o relógio do lado direito.
struct Side<Content: View>: View {
  let color: Color
  @ViewBuilder let content: Content

  var body: some View {
    content
      .font(.system(size: 24, weight: .bold, design: .rounded))
      .monospacedDigit()
      .foregroundStyle(color)
      .lineLimit(1)
      .minimumScaleFactor(0.7)
  }
}

/// O texto de um botão cheio, na cor da ilha.
struct Pill: View {
  let text: String
  let color: Color
  var filled = true

  var body: some View {
    Text(text)
      .font(.system(size: 16, weight: .bold))
      .lineLimit(1)
      .foregroundStyle(filled ? ink : .white)
      .padding(.horizontal, 18)
      .frame(height: 40)
      .background(filled ? color : .white.opacity(0.16), in: Capsule())
      .contentShape(Capsule())
  }
}

/// Nome e detalhe em uma linha só, para a ilha aberta. O iPhone corta o que passa de 160 pontos de altura: embaixo do símbolo sobram uns 77,
/// e esta linha (22), o espaço (8) e os botões (até 44) cabem neles.
struct OneLine: View {
  let title: String
  let detail: String

  var body: some View {
    HStack(alignment: .firstTextBaseline, spacing: 8) {
      Text(title).font(.system(size: 18, weight: .bold)).foregroundStyle(.white).minimumScaleFactor(0.8)
      Spacer(minLength: 0)
      Text(detail).font(.system(size: 15, weight: .medium)).foregroundStyle(soft).contentTransition(.numericText()).fixedSize()
    }
    .lineLimit(1)
    .frame(height: 22)
  }
}

// MARK: - Refeição e água

private extension LembreteAttributes {
  var symbol: String { water ? "drop.fill" : "fork.knife" }
  /// O laranja da Dieta e o azul da água, os mesmos do app.
  var color: Color { water ? Color(red: 61 / 255, green: 139 / 255, blue: 1) : Color(red: 1, green: 156 / 255, blue: 46 / 255) }
}

/// Fechada: o garfo de um lado e a hora do outro. Aberta e na tela bloqueada, o lembrete inteiro com o botão dele. Tocar fora do botão abre o app.
struct LembreteLiveActivity: Widget {
  var body: some WidgetConfiguration {
    ActivityConfiguration(for: LembreteAttributes.self) { context in
      VStack(spacing: 12) {
        HStack(spacing: 14) {
          Badge(of: context.attributes)
          Words(title: context.state.title, text: context.state.body)
          Spacer(minLength: 8)
          Side(color: context.attributes.color) { Text(context.state.side) }
        }
        Answer(context: context)
      }
      .padding(16)
      .activityBackgroundTint(ink)
      .activitySystemActionForegroundColor(.white)
      .widgetURL(URL(string: context.attributes.url))
    } dynamicIsland: { context in
      DynamicIsland {
        DynamicIslandExpandedRegion(.leading) {
          Badge(of: context.attributes).padding(.leading, 4)
        }
        DynamicIslandExpandedRegion(.trailing) {
          Side(color: context.attributes.color) { Text(context.state.side) }.padding(.trailing, 6).frame(maxHeight: .infinity)
        }
        DynamicIslandExpandedRegion(.bottom) {
          VStack(spacing: 8) {
            // Na refeição, os botões já dizem o que fazer: o detalhe só entra depois do toque.
            OneLine(title: context.state.title, detail: context.attributes.water || context.state.done ? context.state.body : "")
            Answer(context: context)
          }
          .padding(.horizontal, 6)
        }
      } compactLeading: {
        Image(systemName: context.attributes.symbol).foregroundStyle(context.attributes.color)
      } compactTrailing: {
        Text(context.state.side).font(.system(size: 15, weight: .semibold, design: .rounded)).monospacedDigit().foregroundStyle(context.attributes.color)
      } minimal: {
        Image(systemName: context.attributes.symbol).foregroundStyle(context.attributes.color)
      }
      .widgetURL(URL(string: context.attributes.url))
      .keylineTint(context.attributes.color)
    }
  }
}

private struct Badge: View {
  let attributes: LembreteAttributes
  init(of attributes: LembreteAttributes) { self.attributes = attributes }

  var body: some View {
    Image(systemName: attributes.symbol)
      .font(.system(size: 21, weight: .bold))
      .foregroundStyle(ink)
      .frame(width: 44, height: 44)
      .background(attributes.color, in: RoundedRectangle(cornerRadius: 13, style: .continuous))
      .accessibilityHidden(true)
  }
}

private struct Words: View {
  let title: String
  let text: String

  var body: some View {
    VStack(alignment: .leading, spacing: 2) {
      Text(title).font(.system(size: 18, weight: .bold)).foregroundStyle(.white).lineLimit(1)
      Text(text).font(.system(size: 15)).foregroundStyle(soft).lineLimit(2).contentTransition(.numericText())
    }
  }
}

/// O Comi da refeição ou, na água, quanto já foi e mais um copo. Agora não tira da ilha sem registrar.
private struct Answer: View {
  let context: ActivityViewContext<LembreteAttributes>

  var body: some View {
    let about = context.attributes
    let state = context.state
    if about.water {
      HStack(spacing: 14) {
        if state.goalMl > 0 {
          Level(share: Double(state.ml) / Double(state.goalMl), color: about.color)
        } else {
          Spacer(minLength: 0)
        }
        if !state.done {
          Button(intent: ToqueDaIlha("agua", context.activityID)) { Pill(text: "+250 ml", color: about.color) }.buttonStyle(.plain)
          Button(intent: ToqueDaIlha("agora-nao", context.activityID)) {
            Image(systemName: "xmark")
              .font(.system(size: 15, weight: .bold))
              .foregroundStyle(.white)
              .frame(width: 40, height: 40)
              .background(.white.opacity(0.16), in: Circle())
          }
          .buttonStyle(.plain)
          .accessibilityLabel("Agora não")
        }
      }
      .frame(height: 40)
    } else if !state.done {
      HStack(spacing: 10) {
        Spacer(minLength: 0)
        Button(intent: ToqueDaIlha("agora-nao", context.activityID)) { Pill(text: "Agora não", color: about.color, filled: false) }.buttonStyle(.plain)
        // Com mais de uma comida, ou nenhuma, a pessoa escolhe no app.
        if about.option.isEmpty, let url = URL(string: about.url) {
          Link(destination: url) { Pill(text: "Comi", color: about.color) }
        } else {
          Button(intent: ToqueDaIlha("comi", context.activityID)) { Pill(text: "Comi", color: about.color) }.buttonStyle(.plain)
        }
      }
    }
  }
}

private struct Level: View {
  let share: Double
  let color: Color

  var body: some View {
    GeometryReader { box in
      ZStack(alignment: .leading) {
        Capsule().fill(color.opacity(0.24))
        Capsule().fill(color).frame(width: max(share > 0 ? 10 : 0, box.size.width * min(1, share)))
      }
    }
    .frame(height: 10)
    .accessibilityHidden(true)
  }
}
