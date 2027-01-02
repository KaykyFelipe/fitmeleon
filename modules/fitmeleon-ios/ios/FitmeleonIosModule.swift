import ExpoModulesCore

public final class FitmeleonIosModule: Module {
  private var watching: NSObjectProtocol?

  public func definition() -> ModuleDefinition {
    Name("FitmeleonIos")

    View(ClearEdgeView.self) {}

    Events("onToque")

    OnStartObserving {
      guard #available(iOS 26.0, *), self.watching == nil else { return }
      self.watching = NotificationCenter.default.addObserver(forName: Fila.changed, object: nil, queue: nil) { [weak self] _ in
        self?.sendEvent("onToque")
      }
      Task { @MainActor in Folego.listening = true }
    }

    OnStopObserving {
      guard #available(iOS 26.0, *), let watching = self.watching else { return }
      NotificationCenter.default.removeObserver(watching)
      self.watching = nil
      Task { @MainActor in Folego.listening = false }
    }

    AsyncFunction("setIsland") { (coming: [IlhaItem], standing: [IlhaItem]) async -> [String] in
      if #available(iOS 26.0, *) { return await Ilha.set(coming, standing: standing) }
      return []
    }

    AsyncFunction("tidyIsland") { () async -> Void in
      if #available(iOS 26.0, *) { await Ilha.tidy() }
    }

    AsyncFunction("setWorkout") { (workout: String?) async throws -> Void in
      if #available(iOS 26.0, *) { try await Fila.shared.put(workout) }
    }

    AsyncFunction("taps") { () async throws -> String in
      if #available(iOS 26.0, *) { return try await Fila.shared.taps() }
      return "[]"
    }

    AsyncFunction("dropTaps") { (numbers: [Int]) async -> Void in
      if #available(iOS 26.0, *) { await Fila.shared.drop(numbers) }
    }
  }
}
