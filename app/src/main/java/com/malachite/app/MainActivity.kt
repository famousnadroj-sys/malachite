package com.malachite.app

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.app.AlertDialog
import android.app.DownloadManager
import android.app.ProgressDialog
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.media.AudioDeviceInfo
import android.media.AudioManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import android.view.Gravity
import android.view.View
import android.webkit.PermissionRequest
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Button
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ImageView
import android.widget.ProgressBar
import android.widget.TextView
import androidx.webkit.JavaScriptReplyProxy
import androidx.webkit.WebMessageCompat
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL

class MainActivity : Activity() {
    private lateinit var webView: WebView
    private lateinit var audioManager: AudioManager
    private lateinit var loadingOverlay: LinearLayout
    private lateinit var loadingText: TextView
    private lateinit var loadingBar: ProgressBar
    private var pendingWebPermission: PermissionRequest? = null
    private val permissionRequestCode = 4102
    private val mainHandler = Handler(Looper.getMainLooper())
    private var updatePromptShown = false
    private var lastAndroidUpdateCheckAt = 0L
    private var lastPageProgress = 0
    private val startupTimeoutTask = Runnable {
        if (::loadingOverlay.isInitialized && loadingOverlay.visibility == View.VISIBLE) showLoadingFailure()
    }
    private var activeDownloadId = -1L
    private var pendingInstallUri: Uri? = null
    private var installerPermissionRequested = false
    private var updateProgressDialog: ProgressDialog? = null
    private var lastDownloadBytes = -1L
    private var lastDownloadProgressAt = 0L
    private var downloadStartedAt = 0L
    private val downloadStallTimeoutMs = 120_000L

    private val downloadProgressTask = object : Runnable {
        override fun run() {
            if (activeDownloadId < 0) return
            val manager = getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager
            val cursor = manager.query(DownloadManager.Query().setFilterById(activeDownloadId))
            if (cursor == null) { failUpdateDownload(); return }
            cursor.use {
                if (!it.moveToFirst()) { failUpdateDownload(); return }
                when (it.getInt(it.getColumnIndexOrThrow(DownloadManager.COLUMN_STATUS))) {
                    DownloadManager.STATUS_SUCCESSFUL -> {
                        val uri = manager.getUriForDownloadedFile(activeDownloadId)
                        activeDownloadId = -1L
                        lastDownloadBytes = -1L; lastDownloadProgressAt = 0L; downloadStartedAt = 0L
                        updateProgressDialog?.dismiss()
                        updateProgressDialog = null
                        if (uri == null) showUpdateError("Le fichier téléchargé est introuvable.")
                        else { pendingInstallUri = uri; installDownloadedApk() }
                    }
                    DownloadManager.STATUS_FAILED -> failUpdateDownload()
                    else -> {
                        val total = it.getLong(it.getColumnIndexOrThrow(DownloadManager.COLUMN_TOTAL_SIZE_BYTES))
                        val downloaded = it.getLong(it.getColumnIndexOrThrow(DownloadManager.COLUMN_BYTES_DOWNLOADED_SO_FAR))
                        val now = System.currentTimeMillis()
                        if (downloaded > lastDownloadBytes) {
                            lastDownloadBytes = downloaded
                            lastDownloadProgressAt = now
                        }
                        val percent = if (total > 0) ((downloaded * 100L) / total).toInt().coerceIn(0, 100) else 0
                        updateProgressDialog?.progress = percent
                        if (now - lastDownloadProgressAt >= downloadStallTimeoutMs) {
                            failUpdateDownload("Le téléchargement est bloqué à $percent %. Vérifie ta connexion puis relance la mise à jour.")
                            return
                        }
                        val pauseMessage = when (it.getInt(it.getColumnIndexOrThrow(DownloadManager.COLUMN_REASON))) {
                            DownloadManager.PAUSED_WAITING_FOR_NETWORK -> "En attente d’une connexion Internet…"
                            DownloadManager.PAUSED_WAITING_TO_RETRY -> "Reprise du téléchargement…"
                            DownloadManager.PAUSED_QUEUED_FOR_WIFI -> "En attente du Wi-Fi…"
                            else -> "Téléchargement en pause…"
                        }
                        val status = it.getInt(it.getColumnIndexOrThrow(DownloadManager.COLUMN_STATUS))
                        updateProgressDialog?.setMessage(
                            if (status == DownloadManager.STATUS_PAUSED) "$pauseMessage $percent %"
                            else if (total > 0) "Téléchargement de Malachite… $percent %"
                            else "Connexion au serveur de mise à jour…"
                        )
                        mainHandler.postDelayed(this, 1000)
                    }
                }
            }
        }
    }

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
        buildApplicationShell()
        webView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                val uri = request.url
                return if (request.isForMainFrame) !isAllowedOrigin(uri) else !isAllowedMediaOrigin(uri)
            }
            @Suppress("DEPRECATION")
            override fun shouldOverrideUrlLoading(view: WebView, url: String): Boolean =
                !isAllowedMediaOrigin(Uri.parse(url))
            override fun onPageFinished(view: WebView, url: String) {
                super.onPageFinished(view, url)
                if (!updatePromptShown) { updatePromptShown = true; checkForAndroidUpdate(manual = false) }
            }
            override fun onReceivedError(view: WebView, request: WebResourceRequest, error: WebResourceError) {
                super.onReceivedError(view, request, error)
                if (request.isForMainFrame) showLoadingFailure()
            }
        }
        webView.webChromeClient = object : WebChromeClient() {
            override fun onProgressChanged(view: WebView, progress: Int) {
                lastPageProgress = progress
                loadingBar.progress = progress
                loadingText.text = "Ouverture de Malachite… $progress %"
                if (progress >= 100) { mainHandler.removeCallbacks(startupTimeoutTask); loadingOverlay.visibility = View.GONE }
                else if (loadingOverlay.visibility != View.VISIBLE) loadingOverlay.visibility = View.VISIBLE
            }
            override fun onPermissionRequest(request: PermissionRequest) {
                if (!isAllowedMediaOrigin(request.origin) ||
                    request.resources.any { it != PermissionRequest.RESOURCE_AUDIO_CAPTURE && it != PermissionRequest.RESOURCE_VIDEO_CAPTURE }) {
                    request.deny(); return
                }
                val missing = mutableListOf<String>()
                if (request.resources.contains(PermissionRequest.RESOURCE_AUDIO_CAPTURE) &&
                    checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) missing += Manifest.permission.RECORD_AUDIO
                if (request.resources.contains(PermissionRequest.RESOURCE_VIDEO_CAPTURE) &&
                    checkSelfPermission(Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) missing += Manifest.permission.CAMERA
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
            WebViewCompat.addWebMessageListener(webView, "MalachiteAudio", setOf("https://$ALLOWED_HOST"),
                object : WebViewCompat.WebMessageListener {
                    override fun onPostMessage(view: WebView, message: WebMessageCompat, sourceOrigin: Uri,
                                               isMainFrame: Boolean, replyProxy: JavaScriptReplyProxy) {
                        if (!isMainFrame || !isAllowedOrigin(sourceOrigin)) return
                        val request = try { JSONObject(message.data ?: "{}") } catch (_: Exception) { return }
                        val requestId = request.optString("id")
                        val result: Any = try {
                            when (request.optString("action")) {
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
                                "checkForUpdates" -> { runOnUiThread { checkForAndroidUpdate(manual = true) }; true }
                                else -> false
                            }
                        } catch (_: SecurityException) { false }
                        replyProxy.postMessage(JSONObject().put("id", requestId).put("result", result).toString())
                    }
                })
        }
        mainHandler.postDelayed(startupTimeoutTask, 25000)
        if (savedInstanceState == null) webView.loadUrl(APP_URL) else webView.restoreState(savedInstanceState)
    }

    private fun buildApplicationShell() {
        val root = FrameLayout(this).apply { setBackgroundColor(Color.WHITE) }
        root.addView(webView, FrameLayout.LayoutParams(-1, -1))
        loadingOverlay = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setPadding(dp(28), dp(22), dp(28), dp(22))
            setBackgroundColor(Color.WHITE)
            elevation = dp(8).toFloat()
        }
        val brandRow = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER
        }
        val brandLogo = ImageView(this).apply {
            setImageResource(com.malachite.app.R.drawable.ic_malachite_foreground)
            scaleType = ImageView.ScaleType.FIT_CENTER
        }
        brandRow.addView(brandLogo, LinearLayout.LayoutParams(dp(44), dp(44)))
        val brand = TextView(this).apply {
            text = "Malachite"; textSize = 24f; setTextColor(Color.rgb(216, 27, 96))
            gravity = Gravity.CENTER_VERTICAL
            typeface = android.graphics.Typeface.create("sans-serif-medium", android.graphics.Typeface.BOLD)
            setPadding(dp(8), 0, 0, 0)
        }
        brandRow.addView(brand, LinearLayout.LayoutParams(-2, -2))
        loadingText = TextView(this).apply {
            text = "Ouverture de Malachite… 0 %"; textSize = 14f
            setTextColor(Color.rgb(110, 70, 85)); gravity = Gravity.CENTER
            setPadding(0, dp(14), 0, dp(12))
        }
        loadingBar = ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal).apply { max = 100; progress = 0 }
        loadingOverlay.addView(brandRow, LinearLayout.LayoutParams(-1, -2))
        loadingOverlay.addView(loadingText, LinearLayout.LayoutParams(-1, -2))
        loadingOverlay.addView(loadingBar, LinearLayout.LayoutParams(-1, dp(5)))
        root.addView(loadingOverlay, FrameLayout.LayoutParams(-1, -2, Gravity.CENTER))
        setContentView(root)
    }

    private fun showLoadingFailure() {
        loadingOverlay.visibility = View.VISIBLE
        loadingText.text = "Le chargement s’est arrêté à $lastPageProgress %. Vérifie Internet puis réessaie."
        loadingBar.visibility = View.GONE
        if (loadingOverlay.childCount < 4) {
            loadingOverlay.addView(Button(this).apply {
                text = "Réessayer"
                setOnClickListener {
                    loadingBar.visibility = View.VISIBLE; loadingBar.progress = 0
                    loadingText.text = "Reconnexion à Malachite… 0 %"; webView.reload()
                }
            })
        }
    }
    private fun dp(value: Int): Int = (value * resources.displayMetrics.density).toInt()

    private fun checkForAndroidUpdate(manual: Boolean) {
        val now = System.currentTimeMillis()
        if (!manual && now - lastAndroidUpdateCheckAt < 15 * 60 * 1000L) return
        lastAndroidUpdateCheckAt = now
        Thread {
            try {
                val connection = (URL(UPDATE_MANIFEST_URL).openConnection() as HttpURLConnection).apply {
                    connectTimeout = 7000; readTimeout = 7000; requestMethod = "GET"
                    setRequestProperty("Cache-Control", "no-cache")
                }
                val data = connection.inputStream.bufferedReader().use { it.readText() }
                connection.disconnect()
                val manifest = JSONObject(data)
                val remoteVersion = manifest.optInt("versionCode", 0)
                val remoteName = manifest.optString("versionName", "nouvelle version")
                val apkUrl = manifest.optString("apkUrl", "")
                val notes = manifest.optString("notes", "Améliorations et corrections.")
                if (remoteVersion > BuildConfig.VERSION_CODE) {
                    if (isAllowedUpdateUrl(apkUrl)) runOnUiThread { showUpdatePrompt(remoteName, apkUrl, notes) }
                    else if (manual) runOnUiThread { showUpdateError("Adresse de mise à jour non autorisée.") }
                } else if (manual) runOnUiThread {
                    AlertDialog.Builder(this).setTitle("Malachite est à jour")
                        .setMessage("Tu utilises déjà la version " + BuildConfig.VERSION_NAME + ".")
                        .setPositiveButton("OK", null).show()
                }
            } catch (_: Exception) {
                if (manual) runOnUiThread { showUpdateError("Impossible de vérifier les mises à jour. Réessaie lorsque la connexion Internet est stable.") }
            }
        }.start()
    }

    private fun showUpdatePrompt(version: String, apkUrl: String, notes: String) {
        if (isFinishing()) return
        AlertDialog.Builder(this).setTitle("Mise à jour Malachite disponible")
            .setMessage("Version $version\n\n$notes\n\nLe téléchargement affichera sa progression. Android demandera ensuite de confirmer l'installation.")
            .setNegativeButton("Plus tard", null)
            .setPositiveButton("Actualiser") { _, _ -> downloadAndroidUpdate(apkUrl) }.show()
    }

    private fun isAllowedUpdateUrl(raw: String): Boolean = try {
        val uri = Uri.parse(raw)
        uri.scheme == "https" && uri.host == "github.com" &&
            uri.path?.startsWith("/famousnadroj-sys/malachite/releases/") == true &&
            uri.path?.endsWith("/Malachite.apk") == true
    } catch (_: Exception) { false }

    private fun downloadAndroidUpdate(apkUrl: String) {
        try {
            val uri = Uri.parse(apkUrl)
            if (!isAllowedUpdateUrl(apkUrl)) {
                showUpdateError("Adresse de mise à jour non autorisée."); return
            }
            val request = DownloadManager.Request(uri)
                .setTitle("Mise à jour Malachite")
                .setDescription("Téléchargement sécurisé de la nouvelle version")
                .setMimeType("application/vnd.android.package-archive")
                .setAllowedOverMetered(true).setAllowedOverRoaming(false)
                .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
                .setDestinationInExternalFilesDir(this, Environment.DIRECTORY_DOWNLOADS, "Malachite-update.apk")
            val manager = getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager
            if (activeDownloadId >= 0) manager.remove(activeDownloadId)
            activeDownloadId = manager.enqueue(request)
            lastDownloadBytes = 0L
            lastDownloadProgressAt = System.currentTimeMillis()
            downloadStartedAt = lastDownloadProgressAt
            @Suppress("DEPRECATION")
            updateProgressDialog = ProgressDialog(this).apply {
                setTitle("Actualisation de Malachite"); setMessage("Préparation du téléchargement…")
                setProgressStyle(ProgressDialog.STYLE_HORIZONTAL); max = 100; progress = 0
                setCancelable(false)
                setButton(android.content.DialogInterface.BUTTON_NEGATIVE, "Annuler") { _, _ -> cancelUpdateDownload() }
                show()
            }
            mainHandler.post(downloadProgressTask)
        } catch (_: Exception) {
            showUpdateError("Le téléchargement n'a pas pu démarrer. Vérifie la connexion puis réessaie.")
        }
    }

    private fun cancelUpdateDownload() {
        val id = activeDownloadId
        if (id >= 0) runCatching { (getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager).remove(id) }
        activeDownloadId = -1L
        lastDownloadBytes = -1L; lastDownloadProgressAt = 0L; downloadStartedAt = 0L
        mainHandler.removeCallbacks(downloadProgressTask)
        updateProgressDialog?.dismiss(); updateProgressDialog = null
        showUpdateError("Téléchargement annulé. Tu peux relancer la vérification quand tu veux.")
    }

    private fun failUpdateDownload(message: String = "Le téléchargement a échoué. Tu peux réessayer sans désinstaller Malachite.") {
        val id = activeDownloadId
        if (id >= 0) runCatching { (getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager).remove(id) }
        activeDownloadId = -1L
        lastDownloadBytes = -1L; lastDownloadProgressAt = 0L; downloadStartedAt = 0L
        mainHandler.removeCallbacks(downloadProgressTask)
        updateProgressDialog?.dismiss(); updateProgressDialog = null
        showUpdateError(message)
    }

    private fun installDownloadedApk() {
        val apkUri = pendingInstallUri ?: return
        if (Build.VERSION.SDK_INT >= 26 && !packageManager.canRequestPackageInstalls()) {
            if (!installerPermissionRequested) {
                installerPermissionRequested = true
                AlertDialog.Builder(this).setTitle("Autoriser l'installation")
                    .setMessage("Android doit autoriser Malachite à lancer l'installation de ses mises à jour. Active cette autorisation pour cette application, puis reviens ici.")
                    .setPositiveButton("Continuer") { _, _ ->
                        startActivity(Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:$packageName")))
                    }.setNegativeButton("Annuler", null).show()
            }
            return
        }
        try {
            startActivity(Intent(Intent.ACTION_VIEW).apply {
                setDataAndType(apkUri, "application/vnd.android.package-archive")
                addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            })
            pendingInstallUri = null; installerPermissionRequested = false
        } catch (_: Exception) {
            showUpdateError("Android n'a pas pu ouvrir l'installateur. Le fichier téléchargé reste disponible pour réessayer.")
        }
    }

    override fun onResume() {
        super.onResume()
        if (pendingInstallUri != null && Build.VERSION.SDK_INT >= 26 && packageManager.canRequestPackageInstalls()) {
            installerPermissionRequested = false; installDownloadedApk()
        }
        if (updatePromptShown && pendingInstallUri == null && activeDownloadId < 0 &&
            System.currentTimeMillis() - lastAndroidUpdateCheckAt >= 15 * 60 * 1000L) {
            checkForAndroidUpdate(manual = false)
        }
    }
    private fun showUpdateError(message: String) {
        if (!isFinishing) AlertDialog.Builder(this).setTitle("Actualisation Malachite")
            .setMessage(message).setPositiveButton("OK", null).show()
    }
    private fun isAllowedOrigin(uri: Uri): Boolean = uri.scheme == "https" && uri.host == ALLOWED_HOST
    private fun isAllowedMediaOrigin(uri: Uri): Boolean =
        uri.scheme == "https" && (uri.host == ALLOWED_HOST || uri.host == JAAS_HOST || uri.host?.endsWith(".$JAAS_HOST") == true)

    override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<out String>, grantResults: IntArray) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        if (requestCode == permissionRequestCode) {
            val request = pendingWebPermission; pendingWebPermission = null
            if (request != null) {
                if (!isAllowedMediaOrigin(request.origin)) { request.deny(); return }
                val grantedResources = request.resources.filter { resource ->
                    when (resource) {
                        PermissionRequest.RESOURCE_AUDIO_CAPTURE -> checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED
                        PermissionRequest.RESOURCE_VIDEO_CAPTURE -> checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED
                        else -> false
                    }
                }
                if (grantedResources.isNotEmpty()) request.grant(grantedResources.toTypedArray()) else request.deny()
            }
        }
    }
    override fun onSaveInstanceState(outState: Bundle) { webView.saveState(outState); super.onSaveInstanceState(outState) }
    @Suppress("DEPRECATION")
    override fun onBackPressed() { if (webView.canGoBack()) webView.goBack() else super.onBackPressed() }
    override fun onDestroy() {
        mainHandler.removeCallbacks(downloadProgressTask); mainHandler.removeCallbacks(startupTimeoutTask); updateProgressDialog?.dismiss()
        if (Build.VERSION.SDK_INT >= 31) audioManager.clearCommunicationDevice()
        @Suppress("DEPRECATION")
        audioManager.isSpeakerphoneOn = false
        audioManager.mode = AudioManager.MODE_NORMAL
        webView.destroy(); super.onDestroy()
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
        "earpiece" -> "Écouteur du téléphone"; "speaker" -> "Haut-parleur"
        "bluetooth" -> "Casque Bluetooth"; "wired" -> "Écouteurs filaires"; else -> "Automatique"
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
        private const val UPDATE_MANIFEST_URL = "https://famousnadroj-sys.github.io/malachite/android/latest.json"
        private const val ALLOWED_HOST = "famousnadroj-sys.github.io"
        private const val JAAS_HOST = "8x8.vc"
    }
}
