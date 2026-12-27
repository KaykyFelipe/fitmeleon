import ExpoModulesCore

public final class FitmeleonIosModule: Module {
  public func definition() -> ModuleDefinition {
    Name("FitmeleonIos")

    View(ClearEdgeView.self) {}

    View(BarTouchView.self) {
      Events("onBarTouch")
    }
  }
}
