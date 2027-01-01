import ExpoModulesCore

public final class FitmeleonIosModule: Module {
  public func definition() -> ModuleDefinition {
    Name("FitmeleonIos")

    View(ClearEdgeView.self) {}

    AsyncFunction("setIsland") { (items: [IlhaItem]) async -> Void in
      if #available(iOS 26.0, *) { await Ilha.set(items) }
    }

    AsyncFunction("clearIsland") { (minutes: Double) async -> Void in
      if #available(iOS 26.0, *) { await Ilha.clear(after: minutes) }
    }
  }
}
