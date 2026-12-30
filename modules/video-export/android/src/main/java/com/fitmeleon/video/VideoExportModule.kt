package com.fitmeleon.video

import android.content.Context
import android.media.MediaMetadataRetriever
import android.net.Uri
import android.os.Handler
import android.os.Looper
import androidx.annotation.OptIn
import androidx.media3.common.Effect
import androidx.media3.common.MediaItem
import androidx.media3.common.Metadata
import androidx.media3.common.MimeTypes
import androidx.media3.common.util.UnstableApi
import androidx.media3.container.Mp4OrientationData
import androidx.media3.effect.Crop
import androidx.media3.effect.Presentation
import androidx.media3.muxer.Muxer
import androidx.media3.transformer.Composition
import androidx.media3.transformer.DefaultEncoderFactory
import androidx.media3.transformer.DefaultMuxer
import androidx.media3.transformer.EditedMediaItem
import androidx.media3.transformer.EditedMediaItemSequence
import androidx.media3.transformer.Effects
import androidx.media3.transformer.ExportException
import androidx.media3.transformer.ExportResult
import androidx.media3.transformer.ProgressHolder
import androidx.media3.transformer.Transformer
import androidx.media3.transformer.VideoEncoderSettings
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record
import java.io.File
import java.util.UUID
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

/** O pedido. O recorte vem em partes do quadro como ele aparece na tela, de 0 a 1. */
class ExportOptions : Record {
  @Field val startMs: Double = 0.0
  @Field val endMs: Double = 0.0
  @Field val x: Double = 0.0
  @Field val y: Double = 0.0
  @Field val width: Double = 1.0
  @Field val height: Double = 1.0
  @Field val muted: Boolean = false
  @Field val maxSide: Double = 1280.0
  @Field val bitrate: Int = 4_500_000
}

class ExportFailed(why: String, cause: Throwable? = null) : CodedException("O vídeo não ficou pronto: $why", cause)

/** Refaz o vídeo só com o trecho e a parte do quadro escolhidos, em H.264. O arquivo nasce sem os dados da câmera, como o lugar da gravação. */
@OptIn(UnstableApi::class)
class VideoExportModule : Module() {
  private val context: Context get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("VideoExport")
    Events("progress")

    AsyncFunction("run") { source: Uri, options: ExportOptions, promise: Promise ->
      export(source, options, promise)
    }.runOnQueue(Queues.MAIN)
  }

  private fun export(source: Uri, options: ExportOptions, promise: Promise) {
    val (wide, tall) = shownSize(source)
    val scale = min(1.0, options.maxSide / max(wide * options.width, tall * options.height))
    val width = even(wide * options.width * scale)
    val height = even(tall * options.height * scale)

    val clip = MediaItem.ClippingConfiguration.Builder()
      .setStartPositionMs(options.startMs.toLong())
      .setEndPositionMs(options.endMs.toLong())
      .build()
    // No Media3 o quadro vai de -1 a 1, com o zero no meio e o alto positivo.
    val crop = Crop(
      (options.x * 2 - 1).toFloat(), ((options.x + options.width) * 2 - 1).toFloat(),
      (1 - (options.y + options.height) * 2).toFloat(), (1 - options.y * 2).toFloat(),
    )
    val effects = listOf<Effect>(crop, Presentation.createForWidthAndHeight(width, height, Presentation.LAYOUT_STRETCH_TO_FIT))
    val item = EditedMediaItem.Builder(MediaItem.Builder().setUri(source).setClippingConfiguration(clip).build())
      .setRemoveAudio(options.muted)
      .setEffects(Effects(emptyList(), effects))
      .setFrameRate(30)
      .build()
    val whole = Composition.Builder(EditedMediaItemSequence.Builder(item).build())
      // Vídeo em HDR sairia com as cores lavadas em outro celular.
      .setHdrMode(Composition.HDR_MODE_TONE_MAP_HDR_TO_SDR_USING_OPEN_GL)
      .build()

    val target = File(context.cacheDir, "video-${UUID.randomUUID()}.mp4")
    val handler = Handler(Looper.getMainLooper())
    val encoder = DefaultEncoderFactory.Builder(context)
      .setRequestedVideoEncoderSettings(VideoEncoderSettings.Builder().setBitrate(options.bitrate).build())
      .build()
    val transformer = Transformer.Builder(context)
      .setVideoMimeType(MimeTypes.VIDEO_H264)
      .setAudioMimeType(MimeTypes.AUDIO_AAC)
      .setEncoderFactory(encoder)
      .setMuxerFactory(NoPlace(DefaultMuxer.Factory()))
      .addListener(object : Transformer.Listener {
        override fun onCompleted(composition: Composition, result: ExportResult) {
          handler.removeCallbacksAndMessages(null)
          promise.resolve(
            mapOf(
              "uri" to Uri.fromFile(target).toString(), "width" to width, "height" to height,
              "durationMs" to result.approximateDurationMs.toDouble(),
            ),
          )
        }

        override fun onError(composition: Composition, result: ExportResult, error: ExportException) {
          handler.removeCallbacksAndMessages(null)
          target.delete()
          promise.reject(ExportFailed(error.errorCodeName, error))
        }
      })
      .build()
    transformer.start(whole, target.path)

    val holder = ProgressHolder()
    val tell = object : Runnable {
      override fun run() {
        if (transformer.getProgress(holder) == Transformer.PROGRESS_STATE_AVAILABLE) sendEvent("progress", mapOf("done" to holder.progress / 100.0))
        handler.postDelayed(this, 250)
      }
    }
    handler.postDelayed(tell, 250)
  }

  /** O celular grava deitado e anota quanto girar: o tamanho da tela é o de depois do giro. */
  private fun shownSize(source: Uri): Pair<Double, Double> {
    val reader = MediaMetadataRetriever()
    try {
      reader.setDataSource(context, source)
      val width = reader.extractMetadata(MediaMetadataRetriever.METADATA_KEY_VIDEO_WIDTH)?.toDoubleOrNull()
      val height = reader.extractMetadata(MediaMetadataRetriever.METADATA_KEY_VIDEO_HEIGHT)?.toDoubleOrNull()
      val turn = reader.extractMetadata(MediaMetadataRetriever.METADATA_KEY_VIDEO_ROTATION)?.toIntOrNull() ?: 0
      if (width == null || height == null) throw ExportFailed("sem imagem")
      return if (turn % 180 == 0) width to height else height to width
    } finally {
      reader.release()
    }
  }

  /** O H.264 só aceita lados pares. */
  private fun even(value: Double) = max(2, (value / 2).roundToInt() * 2)
}

/** O Media3 copia para o arquivo novo os dados do antigo, inclusive o lugar da gravação. Daqui só passa o giro da imagem. */
@OptIn(UnstableApi::class)
private class NoPlace(private val inner: Muxer.Factory) : Muxer.Factory by inner {
  override fun create(path: String): Muxer {
    val muxer = inner.create(path)
    return object : Muxer by muxer {
      override fun addMetadataEntry(metadataEntry: Metadata.Entry) {
        if (metadataEntry is Mp4OrientationData) muxer.addMetadataEntry(metadataEntry)
      }
    }
  }
}
