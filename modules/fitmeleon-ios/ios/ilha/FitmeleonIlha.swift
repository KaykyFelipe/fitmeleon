import ActivityKit
import SwiftUI
import WidgetKit

@main
struct FitmeleonIlhaBundle: WidgetBundle {
  var body: some Widget {
    LembreteLiveActivity()
  }
}

private let ink = Color(red: 11 / 255, green: 12 / 255, blue: 13 / 255)

private extension LembreteAttributes {
  var symbol: String { water ? "drop.fill" : "fork.knife" }
  /// O laranja da Dieta e o azul da água, os mesmos do app.
  var color: Color { water ? Color(red: 61 / 255, green: 139 / 255, blue: 1) : Color(red: 1, green: 156 / 255, blue: 46 / 255) }
}

/// A ilha fechada: o garfo de um lado e a hora do outro. Aberta e na tela bloqueada, o lembrete inteiro. Tocar em qualquer uma abre o app.
struct LembreteLiveActivity: Widget {
  var body: some WidgetConfiguration {
    ActivityConfiguration(for: LembreteAttributes.self) { context in
      HStack(spacing: 14) {
        Badge(of: context.attributes)
        Words(state: context.state)
        Spacer(minLength: 8)
        Side(text: context.state.side, color: context.attributes.color)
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
          Side(text: context.state.side, color: context.attributes.color).padding(.trailing, 6).frame(maxHeight: .infinity)
        }
        DynamicIslandExpandedRegion(.bottom) {
          HStack {
            Words(state: context.state)
            Spacer(minLength: 0)
          }
          .padding(.horizontal, 6)
          .padding(.top, 4)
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
  let state: LembreteAttributes.ContentState

  var body: some View {
    VStack(alignment: .leading, spacing: 2) {
      Text(state.title).font(.system(size: 18, weight: .bold)).foregroundStyle(.white).lineLimit(1)
      Text(state.body).font(.system(size: 15)).foregroundStyle(.white.opacity(0.72)).lineLimit(2)
    }
  }
}

private struct Side: View {
  let text: String
  let color: Color

  var body: some View {
    Text(text).font(.system(size: 24, weight: .bold, design: .rounded)).monospacedDigit().foregroundStyle(color).lineLimit(1).minimumScaleFactor(0.7)
  }
}
