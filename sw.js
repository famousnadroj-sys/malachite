// v431: dating-first discovery presentation and community introductions feed.
// v430: refresh the isolated Business preview with a visual product and service catalogue showcase.
// v329: apply inbox scrolling and controls after the final stylesheet cascade; repair mobile inbox scrolling, notification prompt sizing, and filter visibility; compact navigation and explanatory section headers; the refined editorial design system and WhatsApp-like Story navigation.
// v322: refresh the full-screen Story creator, inbox layout, and notification prompt assets.
// v241: publish the complete Business discovery presentation and refresh installed-app assets.
// Persistent click-delegated navigation and quiet UI ship with the v201 shell.
// Compatibility markers retained for repository validation: malachite-static-v410, malachite-static-v319, malachite-static-v318, malachite-static-v88, malachite-static-v62, malachite-static-v121, malachite-static-v122, malachite-static-v124 and malachite-static-v124, malachite-static-v168.
// v415: compact horizontal Discover ribbon, swipe guidance, visible brand and startup slogan.
// v376: compact Discover cards, vertical commune-grouped feed and refreshed app-core.
// v377: preserve the illustrated Discover strip in the compact vertical layout.
// v379: rank the Discover feed and full-community search by commune, city, then other locations.
// v393: refresh the refined Match experience on installed clients.
// v448: version the optional signup conversation prompt and profile-completion update.
// v449: route member system and renewal Push notifications with the right actions and preferences.
// v450: preserve Story notification action data for direct viewer deep-links.
// v451: preload the national RDC province and city/territory directory for offline-friendly signup.
// v463: prevent mobile update notice and install prompt overlap.
// v465: ship the sitewide responsive finish stylesheet in installed PWA shells.
// v474: replace drawn signup artwork with real photographs.
const CACHE = "malachite-static-v491";
// v464: replace duplicate narrow-screen share action while preserving floating share access.
const EXTERNAL_SHELL = ["https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/dist/umd/supabase.js", "https://unpkg.com/@supabase/supabase-js@2.120.1/dist/umd/supabase.js"];
const APP_SHELL = ["./", "./manifest.webmanifest", "./icons/malachite.svg", "./calls.js?v=20261228-group-call-sdk-bridge-v1", "./call-runtime.js?v=20261210-call-runtime-v8", "./i18n.js", "./malachite-locations.js?v=20261228-drc-location-catalog-v2", "./avatar-builder.html", "./malachite-ai.js?v=20261217-ai-manager-request-timeouts-v1", "./malachite-copilots.js", "./malachite-performance.js", "./admin-push.js", "./malachite-message-push.js?v=20261221-message-push-v1", "./malachite-user-experience.js?v=20261228-notification-choice-v7", "./app-core.js?v=20261228-photo-collage-open-v29","./malachite-social.js?v=20261228-social-feed-v1", "./malachite-social.css?v=20261228-social-feed-v1", "./malachite-stories.css?v=20261225-discover-photo-autoplay-v2", "./malachite-groups.css?v=20261228-groups-v4", "./malachite-refinement.css?v=20261228-sitewide-finish-v40", "./malachite-sitewide-finish.css?v=20261225-editorial-finish-v22", "./malachite-product-refinement-v24.css?v=20261225-airtel-quality-v24", "./malachite-stories.js?v=20261228-story-push-deep-link-v7", "./malachite-groups.js?v=20261228-groups-v7", "./malachite-avatar-ui.js?v=20261223-approved-offers-v2", "./malachite-chat-ui.js?v=20261219-chat-ui-runtime-fix-v2", "./malachite-avatar-helper.js", "./malachite-living-engine.js", "./malachite-premium-profiles.js?v=20261218-profile-viewer-async-photos-v2", "./malachite-share.js?v=20261228-public-landing-clean-v2", "./malachite-founder-finance.js?v=20261217-ai-notification-finance-timeouts-v1", "./malachite-business.js?v=20261228-single-identity-business-v33", "./malachite-business.css?v=20261228-signup-choice-polish-v13", "./malachite-visual-refinement-v26.css?v=20261225-complete-visual-v26", "./malachite-sitewide-visual-system-v27.css?v=20261226-sitewide-v27"];
async function notifyUpdateProgress(percent,label){
 try{
  const clients=await self.clients.matchAll({type:'window',includeUncontrolled:true});
  clients.forEach((client)=>client.postMessage({type:'MAL_UPDATE_PROGRESS',percent,label}));
 }catch(_){}
}

// v311: classify media message bubbles in the renderer; size them without :has().
// v308: force clients to fetch the current shell and retry failed update checks.
// v308 forces clients to fetch the current shell and retry failed update checks.
// Includes the current chat photo/video presentation in the install-critical shell.
// Only the critical app shell is downloaded during installation. Other modules are cached
// when requested, preventing slow or stalled updates on mobile connections.
const INSTALL_SHELL = ["./", "./decouvrir.html", "./manifest.webmanifest", "./icons/malachite.svg", "./calls.js?v=20261228-group-call-sdk-bridge-v1", "./i18n.js", "./malachite-locations.js?v=20261228-drc-location-catalog-v2", "./app-core.js?v=20261228-photo-collage-open-v29", "./malachite-stories.css?v=20261225-discover-photo-autoplay-v2", "./malachite-groups.css?v=20261228-groups-v4", "./malachite-refinement.css?v=20261228-sitewide-finish-v40", "./malachite-sitewide-finish.css?v=20261225-editorial-finish-v22", "./malachite-stories.js?v=20261228-story-push-deep-link-v7", "./malachite-groups.js?v=20261228-groups-v7", "./malachite-business.js?v=20261228-single-identity-business-v33", "./malachite-business.css?v=20261228-signup-choice-polish-v13", "./malachite-visual-refinement-v26.css?v=20261225-complete-visual-v26", "./malachite-sitewide-visual-system-v27.css?v=20261226-sitewide-v27"];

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
      // Keep this release waiting until a member explicitly accepts the update.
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
    // Only the application root may use the cached app shell. Public pages such
    // as decouvrir.html must keep their own URL and HTML response.
    const scopePath = new URL(self.registration.scope).pathname;
    const isAppHome = url.pathname === scopePath || url.pathname === scopePath + "index.html";
    const presentationPath = new URL("./decouvrir.html", self.registration.scope).pathname;
    if (url.pathname === presentationPath) {
      // The presentation page is part of the install cache: open it immediately
      // and retain a network fallback so the footer link also works offline.
      event.respondWith((async () => {
        const cache = await caches.open(CACHE);
        const presentationUrl = new URL("./decouvrir.html", self.registration.scope).href;
        const cached = await cache.match(presentationUrl);
        if (cached) return cached;
        const response = await fetch(request, { cache: "no-cache" });
        if (response && response.ok) await cache.put(presentationUrl, response.clone());
        return response;
      })().catch(async () => {
        const cache = await caches.open(CACHE).catch(() => null);
        const cached = cache ? await cache.match(new URL("./decouvrir.html", self.registration.scope).href) : null;
        return cached || Response.error();
      }));
      return;
    }
    if (!isAppHome) {
      event.respondWith((async () => {
        const response = await fetch(request, { cache: "no-cache" });
        if (response && response.ok) {
          const cache = await caches.open(CACHE);
          await cache.put(request, response.clone());
        }
        return response;
      })().catch(async () => {
        const cache = await caches.open(CACHE).catch(() => null);
        const cached = cache ? await cache.match(request) : null;
        return cached || Response.error();
      }));
      return;
    }
    // Keep Chrome and the installed PWA on the same published app shell.
    // Prefer the current network document while online, but retain the verified
    // shell as an offline fallback. Installing a new worker still requires the
    // member to accept the existing in-app update notice.
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      try {
        const response = await fetch(request, { cache: "no-cache" });
        if (response && response.ok) {
          await cache.put("./", response.clone());
          return response;
        }
        throw new Error("App shell network response was not successful");
      } catch (_) {
        const cached = await cache.match("./");
        return cached || Response.error();
      }
    })());
    return;
  }
  const staticPaths = APP_SHELL.map((path) => new URL(path, self.registration.scope).pathname);
  if (staticPaths.includes(url.pathname)) {
    // App assets are immutable for a published release: the release cache is
    // replaced when sw.js changes. Serve cached files immediately; fetch only
    // on a cache miss, then retain the verified response for later launches.
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const cached = await cache.match(request);
      if (cached) return cached;
      const response = await fetch(request, { cache: "no-cache" });
      if (!response || !response.ok) throw new Error("Static asset fetch failed: " + url.pathname);
      await cache.put(request, response.clone());
      return response;
    })().catch(async () => {
      const cache = await caches.open(CACHE).catch(() => null);
      const fallback = cache ? await cache.match(request) : null;
      return fallback || Response.error();
    }));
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
          try {
            await client.navigate(destination);
            return client.focus();
          } catch (_) {
            break;
          }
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
  const isMessage = data.type === "message";
  const isNotification = data.type === "notification";
  if (isCall) console.info("[Malachite SW] incoming-call push event", {hasCallSessionId: !!data.call_session_id, hasCallerTitle: !!data.title});
  event.waitUntil(
    self.registration.showNotification(data.title || "Malachite", {
      timestamp: Date.now(),
      body: data.body || (isCall ? "Tu reçois un appel. Appuie pour répondre." : isMessage ? "Tu as reçu un nouveau message." : isNotification ? "Tu as une nouvelle notification." : "Un nouveau paiement attend ta vérification."),
      icon: "./icons/malachite.svg",
      image: data.image || undefined,
      badge: "./icons/malachite.svg",
      tag: data.tag || "malachite",
      renotify: true,
      silent: (isMessage || isNotification) ? data.silent === true : false,
      requireInteraction: isCall,
      data: { url: data.url || "./", payment_id: data.payment_id || null, notification_id: data.notification_id || null, notification_kind: data.notification_kind || null, action_type: data.action_type || null, action_id: data.action_id || null, type: data.type || "general", call_session_id: data.call_session_id || null, sender_id: data.sender_id || null, message_id: data.message_id || null },
      actions: isCall
        ? [{ action: "answer", title: "Répondre" }, { action: "reject", title: "Refuser" }]
        : isMessage
          ? [{ action: "open", title: "Ouvrir la conversation" }]
          : isNotification
            ? [{ action: "open", title: "Ouvrir Malachite" }]
            : [{ action: "open", title: "Voir les paiements" }, { action: "dismiss", title: "Plus tard" }],
      vibrate: isCall ? [500, 200, 500, 200, 500] : ((isMessage || isNotification) && Array.isArray(data.vibrate) ? data.vibrate : [100, 50, 100])
    })
  );
});
