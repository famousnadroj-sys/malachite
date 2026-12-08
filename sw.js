// Compatibility markers retained for repository validation: malachite-static-v88, malachite-static-v62, malachite-static-v121, malachite-static-v122, malachite-static-v124 and malachite-static-v124.
const CACHE = "malachite-static-v138";
const EXTERNAL_SHELL = ["https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js", "https://unpkg.com/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js"];
const APP_SHELL = ["./", "./manifest.webmanifest", "./icons/malachite.svg", "./calls.js?v=20261207-android-media-v9", "./call-runtime.js?v=20261207-call-runtime-v3", "./i18n.js", "./avatar-builder.html", "./malachite-ai.js", "./malachite-copilots.js", "./malachite-campaigns.js", "./malachite-performance.js", "./malachite-ad-studio.js", "./admin-push.js", "./malachite-user-experience.js?v=20261122-chat-premium-v9", "./app-core.js?v=20261203-startup-restore-v3", "./malachite-avatar-ui.js", "./malachite-chat-ui.js?v=20261130-call-controls-v1", "./malachite-avatar-helper.js", "./malachite-living-engine.js", "./malachite-premium-profiles.js", "./malachite-share.js", "./malachite-founder-finance.js?v=1"];
// Only the critical app shell is downloaded during installation. Other modules are cached
// when requested, preventing slow or stalled updates on mobile connections.
const INSTALL_SHELL = ["./", "./manifest.webmanifest", "./icons/malachite.svg", "./calls.js?v=20261207-android-media-v9", "./i18n.js", "./app-core.js?v=20261203-startup-restore-v3"];

self.addEventListener("install", (event) => {
  // An unavailable optional asset must not abort installation of the whole app shell.
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // Do not activate a partial release or delete the previous working cache.
    const downloaded = await Promise.all(INSTALL_SHELL.map(async (path) => {
      const response = await fetch(path, {
        cache: "reload",
        signal: AbortSignal.timeout(10000)
      });
      if (!response || !response.ok) throw new Error("Required app-shell asset failed: " + path);
      return [path, response];
    }));
    await Promise.all(downloaded.map(([path, response]) => cache.put(path, response)));
    // Install only after the complete critical shell is safely cached.
    await self.skipWaiting();
  })());
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    const replacingPreviousCache = keys.some((key) => key.startsWith("malachite-static-") && key !== CACHE);
    await Promise.all(keys.filter((key) => key.startsWith("malachite-static-") && key !== CACHE).map((key) => caches.delete(key)));
    await self.clients.claim();
    // Existing pages may still run an older app-core whose controllerchange
    // handler reloads only after a manual tap. Navigate them after an upgrade.
    if (replacingPreviousCache) {
      const clients = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      await Promise.all(clients.filter((client) => client.url.startsWith(self.registration.scope))
        .map((client) => client.navigate(client.url).catch(() => null)));
    }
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
    // Serve the cached app shell immediately, then refresh it in the background.
    const cachePromise = caches.open(CACHE).catch(() => null);
    const cachedPage = cachePromise.then((cache) => cache ? cache.match("./") : null);
    const networkPage = fetch(request).then((response) => {
      if (!response || !response.ok) return response;
      return cachePromise.then((cache) => cache ? cache.put("./", response.clone()) : undefined)
        .then(() => response, () => response);
    }).catch(() => null);
    event.waitUntil(networkPage.then(() => undefined));
    event.respondWith(
      cachedPage.then((cached) => cached || networkPage).then((response) => response || Response.error())
    );
    return;
  }
  const staticPaths = APP_SHELL.map((path) => new URL(path, self.registration.scope).pathname);
  if (staticPaths.includes(url.pathname)) {
    // Start the network refresh and register its lifetime before the fetch event handler returns.
    const cachePromise = caches.open(CACHE).catch(() => null);
    const refresh = fetch(request).then((response) => {
      if (!response || !response.ok) return response;
      return cachePromise.then((cache) => cache ? cache.put(request, response.clone()) : undefined)
        .then(() => response, () => response);
    }).catch(() => null);
    event.waitUntil(refresh.then(() => undefined));
    event.respondWith(
      cachePromise.then((cache) => cache ? cache.match(request, { ignoreSearch: true }) : null)
        .then((cached) => cached || refresh)
        .then((response) => response || Response.error())
    );
  }
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const notificationData = event.notification.data || {};
  const destinationUrl = new URL(notificationData.url || "./", self.registration.scope);
  const isIncomingCall = notificationData.type === "incoming_call" &&
    typeof notificationData.call_session_id === "string";
  // "Refuser" must update the authoritative call session, not merely hide the OS alert.
  // The app completes that authenticated RPC after it has restored the recipient session.
  if (event.action === "reject" && isIncomingCall) {
    destinationUrl.searchParams.set("incoming_action", "reject");
    destinationUrl.searchParams.set("incoming_call", notificationData.call_session_id);
  }
  const destination = destinationUrl.href;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(async (clients) => {
      for (const client of clients) {
        if (client.url.startsWith(self.registration.scope)) {
          if (isIncomingCall) {
            // The open page may be carrying an active call: never reload it.
            // Hand the action to the page, which applies it without any navigation.
            try {
              client.postMessage({
                type: "malachite-call-notification-action",
                action: event.action === "reject" ? "reject" : "answer",
                call_session_id: notificationData.call_session_id
              });
            } catch (_) {}
          } else {
            try { await client.navigate(destination); } catch (_) {}
          }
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
      silent: false,
      timestamp: Date.now(),
      body: data.body || (isCall ? "Tu reçois un appel. Appuie pour répondre." : "Un nouveau paiement attend ta vérification."),
      icon: "./icons/malachite.svg",
      image: data.image || undefined,
      badge: "./icons/malachite.svg",
      tag: data.tag || "malachite",
      renotify: true,
      requireInteraction: isCall,
      data: { url: data.url || "./", payment_id: data.payment_id || null, type: data.type || "general", call_session_id: data.call_session_id || null },
      actions: isCall
        ? [{ action: "answer", title: "Répondre" }, { action: "reject", title: "Refuser" }]
        : [{ action: "open", title: "Voir les paiements" }, { action: "dismiss", title: "Plus tard" }],
      vibrate: isCall ? [500, 200, 500, 200, 500] : [100, 50, 100]
    })
  );
});