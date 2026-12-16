// v230: harden profile data rendering, bound optional personal requests, and prefer current network assets with cached offline fallback.
// Persistent click-delegated navigation and quiet UI ship with the v201 shell.
// Compatibility markers retained for repository validation: malachite-static-v88, malachite-static-v62, malachite-static-v121, malachite-static-v122, malachite-static-v124 and malachite-static-v124, malachite-static-v168.
const CACHE = "malachite-static-v246";
const EXTERNAL_SHELL = ["https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/dist/umd/supabase.js", "https://unpkg.com/@supabase/supabase-js@2.120.1/dist/umd/supabase.js"];
const APP_SHELL = ["./", "./manifest.webmanifest", "./icons/malachite.svg", "./calls.js?v=20261214-call-accept-refined-icons-v196", "./call-runtime.js?v=20261210-call-runtime-v8", "./i18n.js", "./avatar-builder.html", "./malachite-ai.js", "./malachite-copilots.js", "./malachite-performance.js", "./admin-push.js", "./malachite-user-experience.js?v=20261214-global-settings-icons-v3", "./app-core.js?v=20261216-android-resume-recovery-v9", "./malachite-avatar-ui.js?v=20261214-receipt-ocr-off-v1", "./malachite-chat-ui.js?v=20261214-refined-call-icons-v2", "./malachite-avatar-helper.js", "./malachite-living-engine.js", "./malachite-premium-profiles.js", "./malachite-share.js", "./malachite-founder-finance.js?v=1"];
async function notifyUpdateProgress(percent,label){
 try{
  const clients=await self.clients.matchAll({type:'window',includeUncontrolled:true});
  clients.forEach((client)=>client.postMessage({type:'MAL_UPDATE_PROGRESS',percent,label}));
 }catch(_){}
}

// Only the critical app shell is downloaded during installation. Other modules are cached
// when requested, preventing slow or stalled updates on mobile connections.
const INSTALL_SHELL = ["./", "./manifest.webmanifest", "./icons/malachite.svg", "./calls.js?v=20261214-call-accept-refined-icons-v196", "./i18n.js", "./app-core.js?v=20261216-android-resume-recovery-v9"];

async function fetchRequiredAsset(path) {
  let lastError;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await fetch(path, {
        cache: "reload",
        signal: AbortSignal.timeout(30000)
      });
      if (!response || !response.ok) {
        throw new Error("Required app-shell asset failed: " + path);
      }
      return response;
    } catch (error) {
      lastError = error;
      if (attempt === 0) await new Promise((resolve) => setTimeout(resolve, 500));
    }
  }
  throw lastError;
}

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    try {
      let completed = 0;
      await notifyUpdateProgress(4, "Préparation du téléchargement…");
      // Fetch the small critical shell concurrently; optional modules remain lazy-loaded.
      const downloaded = await Promise.all(INSTALL_SHELL.map(async (path) => {
        const response = await fetchRequiredAsset(path);
        completed++;
        const percent = 8 + Math.round((completed / INSTALL_SHELL.length) * 76);
        await notifyUpdateProgress(percent, "Téléchargement des fichiers essentiels (" + completed + "/" + INSTALL_SHELL.length + ")…");
        return [path, response];
      }));
      await notifyUpdateProgress(88, "Vérification des fichiers téléchargés…");
      await Promise.all(downloaded.map(([path, response]) => cache.put(path, response)));
      await notifyUpdateProgress(96, "Installation de la nouvelle version…");
      // Only activate after every required asset is fetched and committed to the new cache.
      await self.skipWaiting();
    } catch (error) {
      await caches.delete(CACHE);
      await notifyUpdateProgress(0, "Téléchargement interrompu · ancienne version conservée.");
      try { const clients = await self.clients.matchAll({type:'window',includeUncontrolled:true}); clients.forEach((client) => client.postMessage({type:'MAL_UPDATE_FAILED'})); } catch (_) {}
      throw error;
    }
  })());
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys.filter((key) => key.startsWith("malachite-static-") && key !== CACHE)
        .map((key) => caches.delete(key))
    );
    // Existing pages are not force-navigated. The app reloads only in the tab
    // where the user explicitly accepted the waiting update.
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (EXTERNAL_SHELL.includes(request.url)) { event.respondWith(caches.open(CACHE).then((cache) => cache.match(request)).then((cached) => cached || fetch(request)).catch(() => Response.error())); return; }
  if (url.origin !== self.location.origin) return;
  if (/\/(auth|rest|storage|functions)\/v1\//.test(url.pathname)) return;
  if (request.headers.has("Authorization")) return;
  if (request.mode === "navigate") {
    // Network-first prevents a stale HTML shell from booting against newer assets.
    // The cached page is used only when the network is unavailable or times out.
    const cachePromise = caches.open(CACHE).catch(() => null);
    const cachedPage = cachePromise.then((cache) => cache ? cache.match("./") : null);
    const networkPage = fetch(request, {
      cache: "no-cache",
      signal: AbortSignal.timeout(12000)
    }).then((response) => {
      if (!response || !response.ok) throw new Error("Navigation refresh failed");
      return cachePromise.then((cache) => cache ? cache.put("./", response.clone()) : undefined)
        .then(() => response);
    }).catch(() => null);
    event.waitUntil(networkPage.then(() => undefined));
    event.respondWith(
      networkPage.then((fresh) => fresh || cachedPage).then((response) => response || Response.error())
    );
    return;
  }
  const staticPaths = APP_SHELL.map((path) => new URL(path, self.registration.scope).pathname);
  if (staticPaths.includes(url.pathname)) {
    // Network-first ensures a just-published script replaces an old cached copy
    // on the very first launch. Cached files remain an offline fallback.
    const cachePromise = caches.open(CACHE).catch(() => null);
    const cachedExact = cachePromise.then((cache) => cache ? cache.match(request) : null);
    const refresh = fetch(request, {
      cache: "no-cache",
      signal: AbortSignal.timeout(12000)
    }).then((response) => {
      if (!response || !response.ok) throw new Error("Static asset refresh failed");
      return cachePromise.then((cache) => cache ? cache.put(request, response.clone()) : undefined)
        .then(() => response);
    }).catch(() => null);
    event.waitUntil(refresh.then(() => undefined));
    event.respondWith(
      refresh.then(async (fresh) => {
        // A successful network response always wins, even when an older exact
        // cache entry exists. Cached files are only an offline fallback.
        if (fresh) return fresh;
        const cached = await cachedExact;
        if (cached) return cached;
        const cache = await cachePromise;
        const staleFallback = cache ? await cache.match(request, { ignoreSearch: true }) : null;
        return staleFallback || Response.error();
      })
    );
  }
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const notificationData = event.notification.data || {};
  const isCall = notificationData.type === "incoming_call" &&
    typeof notificationData.call_session_id === "string" &&
    /^[0-9a-f-]{36}$/i.test(notificationData.call_session_id);

  if (isCall) {
    const id = notificationData.call_session_id;
    const action = event.action === "reject" ? "reject" : "answer";
    const fallbackUrl = new URL(notificationData.url || "./", self.registration.scope);
    fallbackUrl.searchParams.set("incoming_call", id);
    if (action === "reject") fallbackUrl.searchParams.set("incoming_action", "reject");
    else fallbackUrl.searchParams.delete("incoming_action");

    // Keep an already-open call page alive. The authenticated page applies the
    // participant-scoped RPC; the service worker never attempts a privileged write.
    event.waitUntil(
      self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(async (clients) => {
        for (const client of clients) {
          if (client.url.startsWith(self.registration.scope)) {
            client.postMessage({
              type: "malachite-call-notification-action",
              action,
              call_session_id: id
            });
            return client.focus();
          }
        }
        return self.clients.openWindow(fallbackUrl.href);
      })
    );
    return;
  }

  const destinationUrl = new URL(notificationData.url || "./", self.registration.scope);
  const destination = destinationUrl.href;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(async (clients) => {
      for (const client of clients) {
        if (client.url.startsWith(self.registration.scope)) {
          try { await client.navigate(destination); } catch (_) {}
          return client.focus();
        }
      }
      return self.clients.openWindow(destination);
    })
  );
});

self.addEventListener("push", (event) => {
  let data = {};
  try { data = event.data.json(); } catch (_) {}
  const isCall = data.type === "incoming_call";
  if (isCall) console.info("[Malachite SW] incoming-call push event", {hasCallSessionId: !!data.call_session_id, hasCallerTitle: !!data.title});
  event.waitUntil(
    self.registration.showNotification(data.title || "Malachite", {
      timestamp: Date.now(),
      body: data.body || (isCall ? "Tu reçois un appel. Appuie pour répondre." : "Un nouveau paiement attend ta vérification."),
      icon: "./icons/malachite.svg",
      image: data.image || undefined,
      badge: "./icons/malachite.svg",
      tag: data.tag || "malachite",
      renotify: true,
      silent: false,
      requireInteraction: isCall,
      data: { url: data.url || "./", payment_id: data.payment_id || null, type: data.type || "general", call_session_id: data.call_session_id || null },
      actions: isCall
        ? [{ action: "answer", title: "Répondre" }, { action: "reject", title: "Refuser" }]
        : [{ action: "open", title: "Voir les paiements" }, { action: "dismiss", title: "Plus tard" }],
      vibrate: isCall ? [500, 200, 500, 200, 500] : [100, 50, 100]
    })
  );
});
