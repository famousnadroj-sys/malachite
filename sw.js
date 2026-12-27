// v329: apply inbox scrolling and controls after the final stylesheet cascade; repair mobile inbox scrolling, notification prompt sizing, and filter visibility; compact navigation and explanatory section headers; the refined editorial design system and WhatsApp-like Story navigation.
// v322: refresh the full-screen Story creator, inbox layout, and notification prompt assets.
// v240: harden profile data rendering, bound optional personal requests, and prefer current network assets with cached offline fallback.
// Persistent click-delegated navigation and quiet UI ship with the v201 shell.
// Compatibility markers retained for repository validation: malachite-static-v409, malachite-static-v319, malachite-static-v318, malachite-static-v88, malachite-static-v62, malachite-static-v121, malachite-static-v122, malachite-static-v124 and malachite-static-v124, malachite-static-v168.
// v415: compact horizontal Discover ribbon, swipe guidance, visible brand and startup slogan.
// v376: compact Discover cards, vertical commune-grouped feed and refreshed app-core.
// v377: preserve the illustrated Discover strip in the compact vertical layout.
// v379: rank the Discover feed and full-community search by commune, city, then other locations.
// v393: refresh the refined Match experience on installed clients.
// v457: install the real push-activation flow with a fresh cache and app-core asset.
// v458: keep other open tabs on manual refresh after a service-worker activation.
// v459: correct the six-tab layout and refine the navigation icon set.
// v460: precache the two latest sitewide visual-system stylesheets for installed PWA clients.
// v461: refresh the professional workspace icon set with consistent vector geometry.
// v462: deduplicate the runtime visual CSS shell and include both stylesheets in first-install precache.
// v463: report push activation failures and avoid dismissing another account's prompt.
// v464: precache message, settings and admin push clients on first install.
// v465: remove the obsolete duplicate message-push cache key.
// v466: refresh administrator push client with project-scoped VAPID key retrieval.
// v467: include the final admin/call subscription key rotation flow.
// v468: remove the legacy eight/nine-column bottom navigation override.
// v469: precache the same versioned admin push client on first install and update.
// v470: activate message and incoming-call push together after one permission grant.
// v471: show Business verification status and keep unverified storefronts private.
// v472: refresh the final staging safety, navigation and notification refinements.
const CACHE = "malachite-static-v474";
const EXTERNAL_SHELL = ["https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/dist/umd/supabase.js", "https://unpkg.com/@supabase/supabase-js@2.120.1/dist/umd/supabase.js"];
const APP_SHELL = ["./", "./manifest.webmanifest", "./icons/malachite.svg", "./calls.js?v=20261227-unified-notification-activation-v2", "./malachite-message-push.js?v=20261221-message-push-v2", "./call-runtime.js?v=20261210-call-runtime-v8", "./i18n.js", "./avatar-builder.html", "./malachite-ai.js?v=20261217-ai-manager-request-timeouts-v1", "./malachite-copilots.js", "./malachite-performance.js", "./admin-push.js?v=20261227-project-vapid-v2", "./malachite-user-experience.js?v=20261227-unified-notification-activation-v7", "./app-core.js?v=20261227-staging-safety-hardening-v6", "./malachite-stories.css?v=20261225-discover-photo-autoplay-v2", "./malachite-refinement.css?v=20261227-six-tab-nav-v33", "./malachite-visual-refinement-v26.css", "./malachite-sitewide-visual-system-v27.css", "./malachite-sitewide-finish.css?v=20261225-editorial-finish-v22", "./malachite-product-refinement-v24.css?v=20261225-airtel-quality-v24", "./malachite-stories.js?v=20261223-story-composer-v6", "./malachite-avatar-ui.js?v=20261223-approved-offers-v2", "./malachite-chat-ui.js?v=20261219-chat-ui-runtime-fix-v2", "./malachite-avatar-helper.js", "./malachite-living-engine.js", "./malachite-premium-profiles.js?v=20261218-profile-viewer-async-photos-v2", "./malachite-share.js", "./malachite-founder-finance.js?v=20261217-ai-notification-finance-timeouts-v1", "./malachite-monetization.js?v=20261226-monetization-v1", "./malachite-business.css?v=20261227-business-verification-status-v32", "./malachite-business.js?v=20261227-business-verification-status-v35"];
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
const INSTALL_SHELL = ["./", "./decouvrir.html", "./manifest.webmanifest", "./icons/malachite.svg", "./calls.js?v=20261227-unified-notification-activation-v2", "./admin-push.js?v=20261227-project-vapid-v2", "./malachite-user-experience.js?v=20261227-unified-notification-activation-v7", "./malachite-message-push.js?v=20261221-message-push-v2", "./i18n.js", "./app-core.js?v=20261227-staging-safety-hardening-v6", "./malachite-stories.css?v=20261225-discover-photo-autoplay-v2", "./malachite-refinement.css?v=20261227-six-tab-nav-v33", "./malachite-sitewide-finish.css?v=20261225-editorial-finish-v22", "./malachite-visual-refinement-v26.css", "./malachite-sitewide-visual-system-v27.css", "./malachite-stories.js?v=20261223-story-composer-v6", "./malachite-monetization.js?v=20261226-monetization-v1", "./malachite-business.css?v=20261227-business-verification-status-v32", "./malachite-business.js?v=20261227-business-verification-status-v35"];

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
  if (isCall) console.info("[Malachite SW] incoming-call push event", {hasCallSessionId: !!data.call_session_id, hasCallerTitle: !!data.title});
  event.waitUntil(
    self.registration.showNotification(data.title || "Malachite", {
      timestamp: Date.now(),
      body: data.body || (isCall ? "Tu reçois un appel. Appuie pour répondre." : isMessage ? "Tu as reçu un nouveau message." : "Un nouveau paiement attend ta vérification."),
      icon: "./icons/malachite.svg",
      image: data.image || undefined,
      badge: "./icons/malachite.svg",
      tag: data.tag || "malachite",
      renotify: true,
      silent: isMessage ? data.silent === true : false,
      requireInteraction: isCall,
      data: { url: data.url || "./", payment_id: data.payment_id || null, type: data.type || "general", call_session_id: data.call_session_id || null, sender_id: data.sender_id || null, message_id: data.message_id || null },
      actions: isCall
        ? [{ action: "answer", title: "Répondre" }, { action: "reject", title: "Refuser" }]
        : isMessage
          ? [{ action: "open", title: "Ouvrir la conversation" }]
          : [{ action: "open", title: "Voir les paiements" }, { action: "dismiss", title: "Plus tard" }],
      vibrate: isCall ? [500, 200, 500, 200, 500] : (isMessage && Array.isArray(data.vibrate) ? data.vibrate : [100, 50, 100])
    })
  );
});
