package com.fitmeleon.conta

import androidx.credentials.ClearCredentialStateRequest
import androidx.credentials.CredentialManager
import androidx.credentials.CustomCredential
import androidx.credentials.GetCredentialRequest
import androidx.credentials.exceptions.GetCredentialCancellationException
import androidx.credentials.exceptions.GetCredentialException
import androidx.credentials.exceptions.NoCredentialException
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * A janela "Fazer login com o Google" do Android (Credential Manager). Devolve a prova de quem é a pessoa, que o Firebase confere.
 * https://developer.android.com/identity/sign-in/credential-manager-siwg-implementation
 */
class GoogleSignInModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("GoogleSignIn")

    AsyncFunction("signIn") Coroutine { webClientId: String ->
      val activity = appContext.currentActivity ?: throw Exceptions.MissingActivity()
      val request = GetCredentialRequest.Builder()
        .addCredentialOption(GetSignInWithGoogleOption.Builder(webClientId).build())
        .build()
      val credential = try {
        CredentialManager.create(activity).getCredential(activity, request).credential
      } catch (e: GetCredentialCancellationException) {
        throw CodedException("ERR_GOOGLE_CANCELLED", e.message, e)
      } catch (e: NoCredentialException) {
        throw CodedException("ERR_GOOGLE_NO_ACCOUNT", e.message, e)
      } catch (e: GetCredentialException) {
        throw CodedException("ERR_GOOGLE_FAILED", "${e.type}: ${e.message}", e)
      }
      if (credential !is CustomCredential || credential.type != GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL) {
        throw CodedException("ERR_GOOGLE_FAILED", "Resposta de outro tipo: ${credential.type}", null)
      }
      return@Coroutine GoogleIdTokenCredential.createFrom(credential.data).idToken
    }

    AsyncFunction("forget") Coroutine { ->
      val context = appContext.reactContext ?: throw Exceptions.ReactContextLost()
      CredentialManager.create(context).clearCredentialState(ClearCredentialStateRequest())
    }
  }
}
