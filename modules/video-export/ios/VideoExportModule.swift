import AVFoundation
import ExpoModulesCore

/// O pedido. O recorte vem em partes do quadro como ele aparece na tela, de 0 a 1.
struct ExportOptions: Record {
  @Field var startMs: Double = 0
  @Field var endMs: Double = 0
  @Field var x: Double = 0
  @Field var y: Double = 0
  @Field var width: Double = 1
  @Field var height: Double = 1
  @Field var muted: Bool = false
  @Field var maxSide: Double = 1280
  @Field var bitrate: Int = 4_500_000
}

final class ExportFailed: GenericException<String> {
  override var reason: String { "O vídeo não ficou pronto: \(param)" }
}

/// Refaz o vídeo só com o trecho e a parte do quadro escolhidos, em H.264. O arquivo nasce sem os dados da câmera, como o lugar da gravação.
public final class VideoExportModule: Module {
  public func definition() -> ModuleDefinition {
    Name("VideoExport")
    Events("progress")

    AsyncFunction("run") { (source: URL, options: ExportOptions) async throws -> [String: Any] in
      try await self.export(source, options)
    }
  }

  private func export(_ source: URL, _ options: ExportOptions) async throws -> [String: Any] {
    let asset = AVURLAsset(url: source)
    guard let video = try await asset.loadTracks(withMediaType: .video).first else { throw ExportFailed("sem imagem") }
    let (natural, turn, frameRate) = try await video.load(.naturalSize, .preferredTransform, .nominalFrameRate)
    let total = try await asset.load(.duration)

    let start = CMTime(seconds: max(0, options.startMs / 1000), preferredTimescale: 600)
    let end = CMTimeMinimum(CMTime(seconds: options.endMs / 1000, preferredTimescale: 600), total)
    guard CMTimeCompare(end, start) > 0 else { throw ExportFailed("trecho vazio") }
    let range = CMTimeRange(start: start, end: end)

    // O celular grava deitado e anota quanto girar: o quadro da tela é o de depois do giro.
    let shown = CGRect(origin: .zero, size: natural).applying(turn).standardized
    let crop = CGRect(
      x: shown.width * options.x, y: shown.height * options.y,
      width: shown.width * options.width, height: shown.height * options.height)
    let scale = min(1, options.maxSide / max(crop.width, crop.height))
    let size = CGSize(width: Self.even(crop.width * scale), height: Self.even(crop.height * scale))

    let mix = AVMutableComposition()
    guard let picture = mix.addMutableTrack(withMediaType: .video, preferredTrackID: kCMPersistentTrackID_Invalid) else { throw ExportFailed("composição") }
    try picture.insertTimeRange(range, of: video, at: .zero)
    if !options.muted, let sound = try await asset.loadTracks(withMediaType: .audio).first,
      let voice = mix.addMutableTrack(withMediaType: .audio, preferredTrackID: kCMPersistentTrackID_Invalid) {
      try? voice.insertTimeRange(range, of: sound, at: .zero)
    }

    let place = AVMutableVideoCompositionLayerInstruction(assetTrack: picture)
    place.setTransform(
      turn
        .concatenating(CGAffineTransform(translationX: -shown.minX - crop.minX, y: -shown.minY - crop.minY))
        .concatenating(CGAffineTransform(scaleX: scale, y: scale)),
      at: .zero)
    let step = AVMutableVideoCompositionInstruction()
    step.timeRange = CMTimeRange(start: .zero, duration: mix.duration)
    step.layerInstructions = [place]
    let look = AVMutableVideoComposition()
    look.renderSize = size
    look.frameDuration = CMTime(value: 1, timescale: CMTimeScale(max(24, min(30, frameRate.rounded()))))
    look.instructions = [step]
    // O iPhone grava em HDR; em outro celular as cores sairiam lavadas.
    look.colorPrimaries = AVVideoColorPrimaries_ITU_R_709_2
    look.colorTransferFunction = AVVideoTransferFunction_ITU_R_709_2
    look.colorYCbCrMatrix = AVVideoYCbCrMatrix_ITU_R_709_2

    let target = FileManager.default.temporaryDirectory.appendingPathComponent("video-\(UUID().uuidString).mp4")
    do {
      try await write(mix, look, to: target, size: size, bitrate: options.bitrate)
    } catch {
      try? FileManager.default.removeItem(at: target)
      throw error
    }
    return [
      "uri": target.absoluteString, "width": Double(size.width), "height": Double(size.height),
      "durationMs": CMTimeGetSeconds(mix.duration) * 1000,
    ]
  }

  private func write(_ mix: AVComposition, _ look: AVVideoComposition, to target: URL, size: CGSize, bitrate: Int) async throws {
    let reader = try AVAssetReader(asset: mix)
    let writer = try AVAssetWriter(outputURL: target, fileType: .mp4)
    writer.shouldOptimizeForNetworkUse = true

    let frames = AVAssetReaderVideoCompositionOutput(
      videoTracks: mix.tracks(withMediaType: .video),
      videoSettings: [kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_420YpCbCr8BiPlanarVideoRange])
    frames.videoComposition = look
    frames.alwaysCopiesSampleData = false
    let picture = AVAssetWriterInput(
      mediaType: .video,
      outputSettings: [
        AVVideoCodecKey: AVVideoCodecType.h264,
        AVVideoWidthKey: Int(size.width),
        AVVideoHeightKey: Int(size.height),
        AVVideoCompressionPropertiesKey: [
          AVVideoAverageBitRateKey: bitrate,
          AVVideoProfileLevelKey: AVVideoProfileLevelH264HighAutoLevel,
        ],
      ])
    picture.expectsMediaDataInRealTime = false
    guard reader.canAdd(frames), writer.canAdd(picture) else { throw ExportFailed("formato") }
    reader.add(frames)
    writer.add(picture)
    var lanes: [Pump.Lane] = [(frames, picture)]

    let sounds = mix.tracks(withMediaType: .audio)
    if !sounds.isEmpty {
      let heard = AVAssetReaderAudioMixOutput(audioTracks: sounds, audioSettings: [
        AVFormatIDKey: kAudioFormatLinearPCM, AVSampleRateKey: 44_100, AVNumberOfChannelsKey: 2,
        AVLinearPCMBitDepthKey: 16, AVLinearPCMIsFloatKey: false, AVLinearPCMIsBigEndianKey: false, AVLinearPCMIsNonInterleaved: false,
      ])
      let voice = AVAssetWriterInput(mediaType: .audio, outputSettings: [
        AVFormatIDKey: kAudioFormatMPEG4AAC, AVSampleRateKey: 44_100, AVNumberOfChannelsKey: 2, AVEncoderBitRateKey: 128_000,
      ])
      voice.expectsMediaDataInRealTime = false
      if reader.canAdd(heard), writer.canAdd(voice) {
        reader.add(heard)
        writer.add(voice)
        lanes.append((heard, voice))
      }
    }

    guard reader.startReading() else { throw reader.error ?? ExportFailed("leitura") }
    guard writer.startWriting() else { throw writer.error ?? ExportFailed("gravação") }
    writer.startSession(atSourceTime: .zero)

    let whole = max(0.1, CMTimeGetSeconds(mix.duration))
    await Pump(lanes, writer: writer) { [weak self] time in self?.sendEvent("progress", ["done": min(1, time / whole)]) }.run()
    guard writer.status == .writing else {
      reader.cancelReading()
      throw writer.error ?? ExportFailed("gravação")
    }
    guard reader.status != .failed else {
      writer.cancelWriting()
      throw reader.error ?? ExportFailed("leitura")
    }
    await writer.finishWriting()
    guard writer.status == .completed else { throw writer.error ?? ExportFailed("gravação") }
  }

  /// O H.264 só aceita lados pares.
  private static func even(_ value: CGFloat) -> CGFloat { max(2, (value / 2).rounded() * 2) }
}

/// Passa imagem e som de um lado ao outro, no ritmo de quem grava. Tudo em uma fila só, então nada aqui muda ao mesmo tempo.
private final class Pump {
  typealias Lane = (AVAssetReaderOutput, AVAssetWriterInput)
  private let queue = DispatchQueue(label: "fitmeleon.video")
  private let lanes: [Lane]
  private let writer: AVAssetWriter
  private let moved: (Double) -> Void
  private var left: Int
  private var finished: CheckedContinuation<Void, Never>?
  private var watch: NSKeyValueObservation?

  init(_ lanes: [Lane], writer: AVAssetWriter, moved: @escaping (Double) -> Void) {
    self.lanes = lanes
    self.writer = writer
    self.moved = moved
    left = lanes.count
  }

  func run() async {
    await withCheckedContinuation { (waiting: CheckedContinuation<Void, Never>) in
      queue.async {
        self.finished = waiting
        // Trocar de app no meio interrompe a gravação, e aí ninguém mais pede quadros: sem isto, a espera não acabaria.
        self.watch = self.writer.observe(\.status) { writer, _ in
          if writer.status == .failed { self.queue.async { self.end() } }
        }
        for index in self.lanes.indices { self.feed(index) }
      }
    }
  }

  private func feed(_ index: Int) {
    let (output, input) = lanes[index]
    var over = false
    var told = 0.0
    input.requestMediaDataWhenReady(on: queue) {
      while !over && self.finished != nil && input.isReadyForMoreMediaData {
        guard let sample = output.copyNextSampleBuffer() else {
          over = true
          if self.writer.status == .writing { input.markAsFinished() }
          self.left -= 1
          if self.left == 0 { self.end() }
          return
        }
        guard input.append(sample) else {
          over = true
          self.end()
          return
        }
        let time = CMTimeGetSeconds(CMSampleBufferGetPresentationTimeStamp(sample))
        if index == 0 && time - told > 0.4 {
          told = time
          self.moved(time)
        }
      }
    }
  }

  private func end() {
    watch = nil
    finished?.resume()
    finished = nil
  }
}
