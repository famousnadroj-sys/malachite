package com.malachite.app

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.content.pm.PackageManager
import android.media.AudioDeviceInfo
import android.media.AudioManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.webkit.PermissionRequest
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.webkit.JavaScriptReplyProxy
import androidx.webkit.WebMessageCompat
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import org.json.JSONArray
import org.json.JSONObject

class MainActivity : Activity() {
    private lateinit var webView: WebView
    private lateinit var audioManager: AudioManager
    private var pendingWebPermission: PermissionRequest? = null
    private val permissionRequestCode = 4102

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        audioManager = getSystemService(AUDIO_SERVICE) as AudioManager
        webView = WebView(this)
        webView.settings.javaScriptEnabled = true
        webView.settings.domStorageEnabled = true
        webView.settings.mediaPlaybackRequiresUserGesture = false
        webView.settings.allowFileAccess = false
        webView.settings.allowContentAccess = false
        webView.settings.javaScriptCanOpenWindowsAutomatically = false
        webView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                val uri = request.url
                // Keep the top-level app pinned to GitHub Pages, but permit the
                // trusted JaaS iframe to load its own HTTPS resources.
                return if (request.isForMainFrame) !isAllowedOrigin(uri) else !isAllowedMediaOrigin(uri)
            }

            @Suppress("DEPRECATION")
            override fun shouldOverrideUrlLoading(view: WebView, url: String): Boolean {
                // Legacy callback has no main-frame flag. Allow only the app
                // origin and the dedicated JaaS origin family.
                return !isAllowedMediaOrigin(Uri.parse(url))
            }
        }
        webView.webChromeClient = object : WebChromeClient() {
            override fun onPermissionRequest(request: PermissionRequest) {
                if (!isAllowedMediaOrigin(request.origin) ||
                    request.resources.any { it != PermissionRequest.RESOURCE_AUDIO_CAPTURE && it != PermissionRequest.RESOURCE_VIDEO_CAPTURE }) {
                    request.deny()
                    return
                }
                val needsAudio = request.resources.contains(PermissionRequest.RESOURCE_AUDIO_CAPTURE)
                val needsCamera = request.resources.contains(PermissionRequest.RESOURCE_VIDEO_CAPTURE)
                val missing = mutableListOf<String>()
                if (needsAudio && checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) missing += Manifest.permission.RECORD_AUDIO
                if (needsCamera && checkSelfPermission(Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) missing += Manifest.permission.CAMERA
                if (missing.isEmpty()) request.grant(request.resources) else {
                    pendingWebPermission = request
                    requestPermissions(missing.toTypedArray(), permissionRequestCode)
                }
            }
            override fun onPermissionRequestCanceled(request: PermissionRequest) {
                if (pendingWebPermission == request) pendingWebPermission = null
            }
        }
        if (WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) {
            WebViewCompat.addWebMessageListener(
                webView,
                "MalachiteAudio",
                setOf("https://$ALLOWED_HOST"),
                object : WebViewCompat.WebMessageListener {
                    override fun onPostMessage(
                        view: WebView,
                        message: WebMessageCompat,
                        sourceOrigin: Uri,
                        isMainFrame: Boolean,
                        replyProxy: JavaScriptReplyProxy
                    ) {
                        if (!isMainFrame || !isAllowedOrigin(sourceOrigin)) return
                        val request = try { JSONObject(message.data ?: "{}") } catch (_: Exception) { return }
                        val requestId = request.optString("id")
                        val action = request.optString("action")
                        val result: Any = try {
                            when (action) {
                                "beginCallAudio" -> { audioManager.mode = AudioManager.MODE_IN_COMMUNICATION; true }
                                "endCallAudio" -> {
                                    if (Build.VERSION.SDK_INT >= 31) audioManager.clearCommunicationDevice()
                                    @Suppress("DEPRECATION")
                                    audioManager.isSpeakerphoneOn = false
                                    audioManager.mode = AudioManager.MODE_NORMAL
                                    true
                                }
                                "getAudioRoutes" -> getAudioRoutes()
                                "getCurrentAudioRoute" -> getCurrentAudioRoute()
                                "selectAudioRoute" -> selectAudioRoute(request.optString("value"))
                                else -> false
                            }
                        } catch (_: SecurityException) { false }
                        replyProxy.postMessage(JSONObject().put("id", requestId).put("result", result).toString())
                    }
                }
            )
        }
        setContentView(webView)
        if (savedInstanceState == null) webView.loadUrl(APP_URL) else webView.restoreState(savedInstanceState)
    }

    private fun isAllowedOrigin(uri: Uri): Boolean =
        uri.scheme == "https" && uri.host == ALLOWED_HOST

    // WebRTC capture is requested by the cross-origin JaaS iframe, not by the
    // top-level GitHub Pages document. Keep this allowlist limited to Malachite
    // and the HTTPS 8x8 JaaS domain; the JS bridge remains Malachite-only.
    private fun isAllowedMediaOrigin(uri: Uri): Boolean =
        uri.scheme == "https" && (uri.host == ALLOWED_HOST || uri.host == JAAS_HOST || uri.host?.endsWith(".$JAAS_HOST") == true)

    override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<out String>, grantResults: IntArray) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        if (requestCode == permissionRequestCode) {
            val request = pendingWebPermission
            pendingWebPermission = null
            if (request != null) {
                if (!isAllowedMediaOrigin(request.origin)) {
                    request.deny()
                    return
                }
                // Grant each WebRTC capability independently. Refusing camera
                // must never revoke an already-approved microphone request.
                val grantedResources = request.resources.filter { resource ->
                    when (resource) {
                        PermissionRequest.RESOURCE_AUDIO_CAPTURE ->
                            checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED
                        PermissionRequest.RESOURCE_VIDEO_CAPTURE ->
                            checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED
                        else -> false
                    }
                }
                if (grantedResources.isNotEmpty()) request.grant(grantedResources.toTypedArray()) else request.deny()
            }
        }
    }

    override fun onSaveInstanceState(outState: Bundle) {
        webView.saveState(outState)
        super.onSaveInstanceState(outState)
    }

    @Suppress("DEPRECATION")
    override fun onBackPressed() {
        if (webView.canGoBack()) webView.goBack() else super.onBackPressed()
    }

    override fun onDestroy() {
        if (Build.VERSION.SDK_INT >= 31) audioManager.clearCommunicationDevice()
        @Suppress("DEPRECATION")
        audioManager.isSpeakerphoneOn = false
        audioManager.mode = AudioManager.MODE_NORMAL
        webView.destroy()
        super.onDestroy()
    }

    private fun getAudioRoutes(): JSONArray {
        val routes = JSONArray().put(JSONObject().put("id", "auto").put("label", "Automatique").put("available", true))
        if (Build.VERSION.SDK_INT >= 31) {
            audioManager.availableCommunicationDevices.forEach { device ->
                val id = routeId(device) ?: return@forEach
                routes.put(JSONObject().put("id", id).put("label", routeLabel(id)).put("available", true))
            }
        } else {
            routes.put(JSONObject().put("id", "earpiece").put("label", "Écouteur du téléphone").put("available", packageManager.hasSystemFeature("android.hardware.telephony")))
            routes.put(JSONObject().put("id", "speaker").put("label", "Haut-parleur").put("available", true))
            routes.put(JSONObject().put("id", "bluetooth").put("label", "Casque Bluetooth").put("available", audioManager.isBluetoothScoAvailableOffCall))
            routes.put(JSONObject().put("id", "wired").put("label", "Écouteurs filaires").put("available", true))
        }
        return routes
    }

    private fun routeId(device: AudioDeviceInfo): String? = when (device.type) {
        AudioDeviceInfo.TYPE_BUILTIN_EARPIECE -> "earpiece"
        AudioDeviceInfo.TYPE_BUILTIN_SPEAKER -> "speaker"
        AudioDeviceInfo.TYPE_BLUETOOTH_SCO, AudioDeviceInfo.TYPE_BLE_HEADSET -> "bluetooth"
        AudioDeviceInfo.TYPE_WIRED_HEADSET, AudioDeviceInfo.TYPE_WIRED_HEADPHONES, AudioDeviceInfo.TYPE_USB_HEADSET -> "wired"
        else -> null
    }

    private fun routeLabel(id: String) = when (id) {
        "earpiece" -> "Écouteur du téléphone"
        "speaker" -> "Haut-parleur"
        "bluetooth" -> "Casque Bluetooth"
        "wired" -> "Écouteurs filaires"
        else -> "Automatique"
    }

    private fun getCurrentAudioRoute(): String {
        if (Build.VERSION.SDK_INT >= 31) audioManager.communicationDevice?.let { return routeId(it) ?: "auto" }
        @Suppress("DEPRECATION")
        return if (audioManager.isSpeakerphoneOn) "speaker" else "auto"
    }

    @Suppress("DEPRECATION")
    private fun selectAudioRoute(id: String): Boolean {
        audioManager.mode = AudioManager.MODE_IN_COMMUNICATION
        if (Build.VERSION.SDK_INT >= 31) {
            if (id == "auto") { audioManager.clearCommunicationDevice(); return true }
            val target = audioManager.availableCommunicationDevices.firstOrNull { routeId(it) == id } ?: return false
            return audioManager.setCommunicationDevice(target)
        }
        return when (id) {
            "auto", "earpiece", "wired" -> { audioManager.isSpeakerphoneOn = false; audioManager.stopBluetoothSco(); true }
            "speaker" -> { audioManager.stopBluetoothSco(); audioManager.isSpeakerphoneOn = true; true }
            "bluetooth" -> { audioManager.isSpeakerphoneOn = false; audioManager.startBluetoothSco(); true }
            else -> false
        }
    }

    companion object {
        private const val APP_URL = "https://famousnadroj-sys.github.io/malachite/"
        private const val ALLOWED_HOST = "famousnadroj-sys.github.io"
        private const val JAAS_HOST = "8x8.vc"
    }
}
