package com.malachite.app

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.content.pm.PackageManager
import android.media.AudioDeviceInfo
import android.media.AudioManager
import android.os.Build
import android.os.Bundle
import android.webkit.JavascriptInterface
import android.webkit.PermissionRequest
import android.webkit.WebChromeClient
import android.webkit.WebView
import android.webkit.WebViewClient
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
        audioManager.mode = AudioManager.MODE_IN_COMMUNICATION
        webView = WebView(this)
        webView.settings.javaScriptEnabled = true
        webView.settings.domStorageEnabled = true
        webView.settings.mediaPlaybackRequiresUserGesture = false
        webView.settings.allowFileAccess = false
        webView.settings.allowContentAccess = false
        webView.settings.javaScriptCanOpenWindowsAutomatically = false
        webView.webViewClient = WebViewClient()
        webView.webChromeClient = object : WebChromeClient() {
            override fun onPermissionRequest(request: PermissionRequest) {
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
            override fun onPermissionRequestCanceled(request: PermissionRequest) { if (pendingWebPermission == request) pendingWebPermission = null }
        }
        webView.addJavascriptInterface(AudioBridge(), "MalachiteAudio")
        setContentView(webView)
        if (savedInstanceState == null) webView.loadUrl(APP_URL) else webView.restoreState(savedInstanceState)
    }

    override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<out String>, grantResults: IntArray) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        if (requestCode == permissionRequestCode) {
            val request = pendingWebPermission
            pendingWebPermission = null
            if (request != null && grantResults.isNotEmpty() && grantResults.all { it == PackageManager.PERMISSION_GRANTED }) request.grant(request.resources) else request?.deny()
        }
    }

    override fun onSaveInstanceState(outState: Bundle) { webView.saveState(outState); super.onSaveInstanceState(outState) }
    @Suppress("DEPRECATION") override fun onBackPressed() { if (webView.canGoBack()) webView.goBack() else super.onBackPressed() }

    override fun onDestroy() {
        if (Build.VERSION.SDK_INT >= 31) audioManager.clearCommunicationDevice()
        @Suppress("DEPRECATION") audioManager.isSpeakerphoneOn = false
        audioManager.mode = AudioManager.MODE_NORMAL
        webView.removeJavascriptInterface("MalachiteAudio")
        webView.destroy()
        super.onDestroy()
    }

    private inner class AudioBridge {
        @JavascriptInterface fun getAudioRoutes(): String = routesJson().toString()
        @JavascriptInterface fun getCurrentAudioRoute(): String = currentRoute()
        @JavascriptInterface fun selectAudioRoute(routeId: String): Boolean = selectRoute(routeId)

        private fun routesJson(): JSONArray {
            val result = JSONArray().put(JSONObject().put("id", "auto").put("label", "Automatique").put("available", true))
            if (Build.VERSION.SDK_INT >= 31) {
                audioManager.availableCommunicationDevices.forEach { device ->
                    val route = routeId(device) ?: return@forEach
                    result.put(JSONObject().put("id", route).put("label", routeLabel(route)).put("available", true))
                }
            } else {
                result.put(JSONObject().put("id", "earpiece").put("label", "Écouteur du téléphone").put("available", packageManager.hasSystemFeature("android.hardware.telephony")))
                result.put(JSONObject().put("id", "speaker").put("label", "Haut-parleur").put("available", true))
                result.put(JSONObject().put("id", "bluetooth").put("label", "Bluetooth").put("available", audioManager.isBluetoothScoAvailableOffCall))
                result.put(JSONObject().put("id", "wired").put("label", "Écouteurs filaires").put("available", true))
            }
            return result
        }

        private fun routeId(device: AudioDeviceInfo): String? = when (device.type) {
            AudioDeviceInfo.TYPE_BUILTIN_EARPIECE -> "earpiece"
            AudioDeviceInfo.TYPE_BUILTIN_SPEAKER -> "speaker"
            AudioDeviceInfo.TYPE_BLUETOOTH_SCO, AudioDeviceInfo.TYPE_BLE_HEADSET -> "bluetooth"
            AudioDeviceInfo.TYPE_WIRED_HEADSET, AudioDeviceInfo.TYPE_WIRED_HEADPHONES, AudioDeviceInfo.TYPE_USB_HEADSET -> "wired"
            else -> null
        }
        private fun routeLabel(id: String) = when (id) { "earpiece" -> "Écouteur du téléphone"; "speaker" -> "Haut-parleur"; "bluetooth" -> "Casque Bluetooth"; "wired" -> "Écouteurs filaires"; else -> "Automatique" }
        private fun currentRoute(): String {
            if (Build.VERSION.SDK_INT >= 31) audioManager.communicationDevice?.let { return routeId(it) ?: "auto" }
            @Suppress("DEPRECATION") return if (audioManager.isSpeakerphoneOn) "speaker" else "auto"
        }
        @Suppress("DEPRECATION") private fun selectRoute(id: String): Boolean {
            audioManager.mode = AudioManager.MODE_IN_COMMUNICATION
            if (Build.VERSION.SDK_INT >= 31) {
                if (id == "auto") { audioManager.clearCommunicationDevice(); return true }
                val target = audioManager.availableCommunicationDevices.firstOrNull { routeId(it) == id } ?: return false
                return audioManager.setCommunicationDevice(target)
            }
            when (id) {
                "auto", "earpiece", "wired" -> { audioManager.isSpeakerphoneOn = false; audioManager.stopBluetoothSco(); return true }
                "speaker" -> { audioManager.stopBluetoothSco(); audioManager.isSpeakerphoneOn = true; return true }
                "bluetooth" -> { audioManager.isSpeakerphoneOn = false; audioManager.startBluetoothSco(); return true }
                else -> return false
            }
        }
    }
    companion object { private const val APP_URL = "https://famousnadroj-sys.github.io/malachite/" }
}
