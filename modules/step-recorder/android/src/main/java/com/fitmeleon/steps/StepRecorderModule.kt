package com.fitmeleon.steps

import android.annotation.SuppressLint
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import com.google.android.gms.common.ConnectionResult
import com.google.android.gms.common.GoogleApiAvailability
import com.google.android.gms.fitness.FitnessLocal
import com.google.android.gms.fitness.LocalRecordingClient
import com.google.android.gms.fitness.data.LocalDataType
import com.google.android.gms.fitness.data.LocalField
import com.google.android.gms.fitness.request.LocalDataReadRequest
import com.google.android.gms.tasks.Task
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.util.concurrent.TimeUnit

/**
 * Conta passos pelo sensor do próprio aparelho, sem conta do Google e com o app fechado
 * (https://developer.android.com/health-and-fitness/recording-api). Os números ficam no aparelho, por até 10 dias.
 * A permissão ACTIVITY_RECOGNITION é pedida pelo app, antes de `start`.
 */
@SuppressLint("MissingPermission")
class StepRecorderModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()
  private val client: LocalRecordingClient
    get() = FitnessLocal.getLocalRecordingClient(context)

  override fun definition() = ModuleDefinition {
    Name("StepRecorder")

    Function("isAvailable") {
      val services = GoogleApiAvailability.getInstance()
        .isGooglePlayServicesAvailable(context, LocalRecordingClient.LOCAL_RECORDING_CLIENT_MIN_VERSION_CODE)
      services == ConnectionResult.SUCCESS && context.packageManager.hasSystemFeature(PackageManager.FEATURE_SENSOR_STEP_COUNTER)
    }

    // O Samsung Health só manda os passos para o Health Connect depois que a pessoa libera dentro dele.
    Function("hasSamsungHealth") { samsungHealth() != null }

    Function("openSamsungHealth") {
      samsungHealth()?.let { context.startActivity(it.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }
      Unit
    }

    // Repetir não faz mal: o Google pede para renovar a inscrição quando o app abre.
    AsyncFunction("start") { promise: Promise ->
      client.subscribe(LocalDataType.TYPE_STEP_COUNT_DELTA).settle(promise) { null }
    }

    AsyncFunction("stop") { promise: Promise ->
      client.unsubscribe(LocalDataType.TYPE_STEP_COUNT_DELTA).settle(promise) { null }
    }

    // `null` quando não há nenhum registro no período: zero seria inventado.
    AsyncFunction("read") { from: Double, to: Double, promise: Promise ->
      val request = LocalDataReadRequest.Builder()
        .aggregate(LocalDataType.TYPE_STEP_COUNT_DELTA)
        .bucketByTime(1, TimeUnit.DAYS)
        .setTimeRange(from.toLong(), to.toLong(), TimeUnit.MILLISECONDS)
        .build()
      client.readData(request).settle(promise) { response ->
        val points = response.buckets.flatMap { it.dataSets }.flatMap { it.dataPoints }
        if (points.isEmpty()) null else points.sumOf { it.getValue(LocalField.FIELD_STEPS).asInt() }
      }
    }
  }

  private fun samsungHealth(): Intent? = context.packageManager.getLaunchIntentForPackage("com.sec.android.app.shealth")

  private fun <T> Task<T>.settle(promise: Promise, answer: (T) -> Any?) {
    addOnSuccessListener { result ->
      try {
        promise.resolve(answer(result))
      } catch (e: Exception) {
        promise.reject("ERR_STEP_RECORDER", e.message, e)
      }
    }
    addOnFailureListener { e -> promise.reject("ERR_STEP_RECORDER", e.message, e) }
  }
}
