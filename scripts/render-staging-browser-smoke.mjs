import { chromium } from "playwright";

const base = process.env.MALACHITE_STAGING_URL || "https://malachite-staging-preview-v4.onrender.com";
const errors = [];
const failedRequests = [];
const badResponses = [];
const pageResults = [];
let pwaResults = [];

const browser = await chromium.launch({ headless: true });
try {
  for (const viewport of [
    { name: "android-small", width: 360, height: 800, isMobile: true, hasTouch: true },
    { name: "mobile", width: 390, height: 844, isMobile: true, hasTouch: true },
    { name: "desktop", width: 1365, height: 900, isMobile: false, hasTouch: false }
  ]) {
    const context = await browser.newContext({
      viewport: { width: viewport.width, height: viewport.height },
      isMobile: viewport.isMobile,
      hasTouch: viewport.hasTouch,
      serviceWorkers: "block"
    });
    const page = await context.newPage();
    page.on("pageerror", error => errors.push({ viewport: viewport.name, type: "pageerror", message: error.message }));
    page.on("console", message => {
      if (message.type() === "error") errors.push({ viewport: viewport.name, type: "console", message: message.text() });
    });
    page.on("requestfailed", request => failedRequests.push({
      viewport: viewport.name, url: request.url(), error: request.failure()?.errorText || "unknown"
    }));
    page.on("response", response => {
      if (response.status() >= 400 && new URL(response.url()).origin === new URL(base).origin) {
        badResponses.push({ viewport: viewport.name, status: response.status(), url: response.url() });
      }
    });

    let response;
    try {
      response = await page.goto(base, { waitUntil: "domcontentloaded", timeout: 60000 });
      await page.waitForTimeout(12000);
    } catch (error) {
      errors.push({ viewport: viewport.name, type: "navigation", message: error.message });
    }

    const snapshot = await page.evaluate(() => ({
      title: document.title,
      readyState: document.readyState,
      bodyText: (document.body?.innerText || "").slice(0, 1800),
      bodyHtmlLength: document.body?.innerHTML?.length || 0,
      scriptSources: [...document.scripts].map(script => script.src).filter(Boolean),
      stylesheetLinks: [...document.querySelectorAll('link[rel="stylesheet"]')].map(link => link.href),
      stagingBanner: Boolean(document.querySelector("#mal-staging-banner")),
      robotsNoIndex: /noindex/i.test(document.querySelector('meta[name="robots"]')?.content || ""),
      canonicalRemoved: !document.querySelector('link[rel="canonical"]'),
      supabaseTestHostMentioned: document.documentElement.innerHTML.includes("sbawknyxcjslvhknomkd"),
      productionHostMentioned: document.documentElement.innerHTML.includes("tscsmemsvgacqioncash"),
      horizontalOverflow: document.documentElement.scrollWidth > window.innerWidth,
      visibleButtons: [...document.querySelectorAll("button")].filter(el => {
        const rect = el.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0;
      }).slice(0, 30).map(el => (el.innerText || el.getAttribute("aria-label") || "").trim()).filter(Boolean)
    }));
    pageResults.push({ viewport: viewport.name, httpStatus: response?.status() ?? null, ...snapshot });

    // Check the key PWA and runtime endpoints without registering a service worker.
    const assetPaths = ["/manifest.webmanifest", "/sw.js", "/app-core.js", "/malachite-business.js",
      "/malachite-stories.js", "/malachite-groups.js", "/calls.js"];
    const assets = [];
    for (const path of assetPaths) {
      const result = await page.request.get(new URL(path, base).toString());
      assets.push({ path, status: result.status(), contentType: result.headers()["content-type"] || "" });
    }
    const coreResponse = await page.request.get(new URL("/app-core.js", base).toString());
    const coreText = await coreResponse.text();
    const businessScriptUrl = snapshot.scriptSources.find(url => url.includes("/malachite-business.js"));
    const businessResponse = businessScriptUrl
      ? await page.request.get(businessScriptUrl, { headers: { "Cache-Control": "no-cache" } })
      : null;
    const businessText = businessResponse ? await businessResponse.text() : "";
    const workerResponse = await page.request.get(new URL("/sw.js?mal-smoke=" + Date.now(), base).toString(), { headers: { "Cache-Control": "no-cache" } });
    const workerText = await workerResponse.text();
    pageResults[pageResults.length - 1].businessModuleFreeDemo =
      Boolean(businessResponse?.ok()) && businessText.includes("ACCÈS DE DÉMONSTRATION") &&
      !businessText.includes("À partir de $3") && !businessText.includes("Croissance · $5 / 30 jours");
    pageResults[pageResults.length - 1].coreFallbackFreeDemo =
      coreText.includes("ACCÈS DE DÉMONSTRATION") && !coreText.includes("À partir de $3");
    pageResults[pageResults.length - 1].serviceWorkerCacheCurrent =
      workerResponse.ok() && workerText.includes('const CACHE = "malachite-static-v502"') &&
      workerText.includes("malachite-business.js?v=20261229-business-free-demo-v37") &&
      workerText.includes("app-core.js?v=20261229-welcome-poster-v34");
    pageResults[pageResults.length - 1].supabaseTestHostMentioned =
      coreText.includes("sbawknyxcjslvhknomkd.supabase.co") &&
      coreText.includes("sb_publishable_rXT4ztk4NLX-PeK2spwzqg_UcKMnRD5");
    pageResults[pageResults.length - 1].productionHostMentioned =
      coreText.includes("tscsmemsvgacqioncash.supabase.co") ||
      coreText.includes("sb_publishable_XDpqSzsPNeVduv6aGyjuoA_suakeFN0");
    pageResults[pageResults.length - 1].assets = assets;
    const forbiddenPaths = [
      "/supabase/migrations/20261228200337_malachite_business_member_self_signup.sql",
      "/scripts/validate.mjs",
      "/.github/workflows/deploy-call-test-preview.yml",
      "/android/build.gradle.kts",
      "/upload-campaign-videos.html",
      "/vercel.json",
      "/sitemap.xml"
    ];
    const forbiddenResults = [];
    for (const path of forbiddenPaths) {
      const result = await page.request.get(new URL(path, base).toString());
      forbiddenResults.push({ path, status: result.status() });
      if (result.status() !== 404) errors.push({ viewport: viewport.name, type: "public-source-exposure", message: path + " unexpectedly returned HTTP " + result.status() });
    }
    pageResults[pageResults.length - 1].forbiddenPaths = forbiddenResults;

    if (viewport.name === "android-small") {
      const signup = page.getByRole("button", { name: /Créer mon compte/i }).first();
      if (!(await signup.count()) || !(await signup.isEnabled())) {
        errors.push({ viewport: viewport.name, type: "signup", message: "The public signup entry is missing or disabled." });
      } else {
        await signup.click();
        await page.waitForTimeout(700);
        const choiceCards = page.locator(".mb-choice-grid .mb-choice-card");
        const cardCount = await choiceCards.count();
        const choiceText = await page.locator(".mb-choice-grid").innerText().catch(() => "");
        if (cardCount !== 2) errors.push({ viewport: viewport.name, type: "signup", message: "Expected personal and Business signup choices; found " + cardCount });
        if (!choiceText.includes("ACCÈS DE DÉMONSTRATION") || /\\$\\s*[35]/.test(choiceText)) {
          errors.push({ viewport: viewport.name, type: "business-pricing", message: "Business signup choice must show free demo access only; text=" + choiceText.slice(0, 1200) });
        }

        const personal = page.getByRole("button", { name: /Créer mon compte de rencontre/i }).first();
        if (!(await personal.count()) || !(await personal.isEnabled())) {
          errors.push({ viewport: viewport.name, type: "personal-signup", message: "Personal signup choice is not actionable." });
        } else {
          await personal.click();
          await page.waitForSelector("#suFirst", { timeout: 10000 });
          await page.locator("#suFirst").fill("Test Parcours");
          await page.locator("#suUsername").fill("mal_smoke_" + Date.now().toString(36));
          await page.locator("#suEmail").fill("malachite-flow@example.invalid");
          await page.locator("#suPassword").fill("MalachiteFlow-2026!");
          await page.locator("#suPasswordConfirm").fill("MalachiteFlow-2026!");
          await page.locator('button[onclick="signupNext()"]').click();
          await page.waitForSelector("#suAge", { timeout: 15000 });
          await page.locator("#suAge").fill("30");
          const provinces = await page.locator("#suProvince option").evaluateAll(options =>
            options.map(option => ({ value: option.value, label: (option.textContent || "").trim() }))
              .filter(option => option.value && option.value !== "__other__")
          );
          if (!provinces.length) throw new Error("Signup flow did not load selectable provinces.");
          await page.locator("#suProvince").selectOption(provinces[0].value);
          await page.waitForTimeout(500);
          const cities = await page.locator("#suVille option").evaluateAll(options =>
            options.map(option => ({ value: option.value, label: (option.textContent || "").trim() }))
              .filter(option => option.value && option.value !== "__other__")
          );
          if (!cities.length) throw new Error("Signup flow did not load selectable cities.");
          await page.locator("#suVille").selectOption(cities[0].value);
          await page.locator('button[onclick="signupNext()"]').click();
          await page.waitForSelector("#malConsent", { timeout: 10000 });
          const welcomeMedia = await page.evaluate(() => {
            const video = document.querySelector(".mal-welcome-video-player");
            const source = video?.querySelector("source");
            return {
              poster: video?.poster || "",
              sourceMedia: source?.media || "",
              currentSrc: video?.currentSrc || "",
              soundButtonHidden: Boolean(document.querySelector(".mal-welcome-video-sound")?.hidden)
            };
          });
          const posterResponse = await page.request.get(new URL("/assets/malachite-welcome-poster.svg", base).toString());
          if (posterResponse.status() !== 200 || !welcomeMedia.poster.endsWith("/assets/malachite-welcome-poster.svg") ||
              welcomeMedia.sourceMedia !== "not all" || welcomeMedia.currentSrc ||
              !welcomeMedia.soundButtonHidden) {
            errors.push({ viewport: viewport.name, type: "welcome-media", message: "Staging welcome poster fallback is not active: " + JSON.stringify(welcomeMedia) });
          }
          await page.locator("#malConsent").check();
          const finishEnabled = await page.locator("#malFinishSignup").isEnabled();
          if (!finishEnabled) errors.push({ viewport: viewport.name, type: "personal-signup", message: "Final consent step did not enable signup." });
        }

        await page.evaluate(() => { window.mode = "signup-choice"; window.signupStep = 1; if (window.draw) window.draw(true); });
        await page.waitForTimeout(500);
        const businessExplore = page.getByRole("button", { name: /Découvrir l’espace Business/i }).first();
        if (!(await businessExplore.count())) {
          errors.push({ viewport: viewport.name, type: "business-preview", message: "Business preview entry is missing." });
        } else {
          await businessExplore.click();
          await page.waitForTimeout(700);
          const businessText = await page.locator("body").innerText();
          if (!businessText.includes("Votre activité mérite") ||
              !businessText.includes("Les paiements professionnels ne sont pas ouverts.")) {
            errors.push({ viewport: viewport.name, type: "business-preview", message: "Business preview did not render its free preparation state." });
          }
          const vitrine = page.locator('.mb-tab[data-tab="shop"]').first();
          if (await vitrine.count()) {
            await vitrine.click();
            await page.waitForTimeout(300);
            const panel = await page.locator("#mbPreviewPanel").innerText().catch(() => "");
            if (!panel.toLowerCase().includes("vitrine")) errors.push({ viewport: viewport.name, type: "business-tabs", message: "Business vitrine tab did not update the preview panel." });
          } else {
            errors.push({ viewport: viewport.name, type: "business-tabs", message: "Business preview navigation tabs are missing." });
          }
        }
      }
    }
    await context.close();
  }

  // Verify a clean mobile PWA install with the renewed cache key, then confirm
  // the next visit is controlled by the installed worker (no forced page reload).
  const pwaContext = await browser.newContext({
    viewport: { width: 360, height: 800 },
    isMobile: true,
    hasTouch: true,
    serviceWorkers: "allow"
  });
  const pwaPage = await pwaContext.newPage();
  pwaPage.on("pageerror", error => errors.push({ viewport: "pwa-mobile", type: "pageerror", message: error.message }));
  pwaPage.on("console", message => {
    if (message.type() === "error") errors.push({ viewport: "pwa-mobile", type: "console", message: message.text() });
  });
  const pwaResponse = await pwaPage.goto(base, { waitUntil: "domcontentloaded", timeout: 60000 });
  await pwaPage.waitForTimeout(8000);
  const manifestResponse = await pwaPage.request.get(new URL("/manifest.webmanifest", base).toString());
  const manifest = await manifestResponse.json();
  const pwaCoreResponse = await pwaPage.request.get(new URL("/app-core.js?v=20261229-welcome-poster-v34", base).toString());
  const pwaCoreText = await pwaCoreResponse.text();
  const publishableKey = pwaCoreText.match(/sb_publishable_[A-Za-z0-9_-]+/)?.[0] || "";
  const authSettingsResponse = publishableKey
    ? await pwaPage.request.get("https://sbawknyxcjslvhknomkd.supabase.co/auth/v1/settings", { headers: { apikey: publishableKey } })
    : null;
  let authSettings = null;
  try { authSettings = authSettingsResponse ? await authSettingsResponse.json() : null; } catch (_) {}
  const functionBase = "https://sbawknyxcjslvhknomkd.supabase.co/functions/v1";
  const functionOrigin = new URL(base).origin;
  const edgeFunctionSlugs = [
    "username-login",
    "malachite-jaas-token",
    "malachite-jaas-group-token",
    "malachite-call-push",
    "malachite-message-push",
    "malachite-admin-push",
    "admin-user-moderation",
    "malachite-ai-manager"
  ];
  const edgeCorsResults = [];
  for (const slug of edgeFunctionSlugs) {
    const response = await pwaPage.request.fetch(functionBase + "/" + slug, {
      method: "OPTIONS",
      headers: {
        Origin: functionOrigin,
        "Access-Control-Request-Method": "POST",
        "Access-Control-Request-Headers": "authorization, apikey, content-type, x-client-info"
      },
      timeout: 20000
    });
    const allowOrigin = response.headers()["access-control-allow-origin"] || "";
    edgeCorsResults.push({ slug, status: response.status(), allowOrigin });
    if (![200, 204].includes(response.status()) || allowOrigin !== functionOrigin) {
      errors.push({ viewport: "edge-cors", type: "preflight", message: slug + " returned " + response.status() + " with allow-origin " + allowOrigin });
    }
  }
  const deniedOrigin = await pwaPage.request.fetch(functionBase + "/username-login", {
    method: "OPTIONS",
    headers: {
      Origin: "https://not-authorized.example.invalid",
      "Access-Control-Request-Method": "POST",
      "Access-Control-Request-Headers": "authorization, apikey, content-type"
    },
    timeout: 20000
  });
  if (deniedOrigin.status() !== 403) {
    errors.push({ viewport: "edge-cors", type: "origin-denial", message: "Unapproved origin should be rejected; got " + deniedOrigin.status() });
  }
  const smokeUsername = "mal_smoke_" + Date.now().toString(36);
  const usernameCheckResponse = await pwaPage.request.post(functionBase + "/username-login", {
    headers: {
      Origin: functionOrigin,
      apikey: publishableKey,
      Authorization: "Bearer " + publishableKey,
      "Content-Type": "application/json"
    },
    data: { action: "check", username: smokeUsername },
    timeout: 20000
  });
  let usernameCheck = null;
  try { usernameCheck = await usernameCheckResponse.json(); } catch (_) {}
  if (usernameCheckResponse.status() !== 200 || usernameCheck?.available !== true) {
    errors.push({ viewport: "edge-cors", type: "username-check", message: "Username availability check failed: HTTP " + usernameCheckResponse.status() + " " + JSON.stringify(usernameCheck) });
  }
  const registration = await pwaPage.evaluate(async () => {
    const reg = await navigator.serviceWorker.getRegistration();
    return {
      scope: reg?.scope || null,
      scriptURL: reg?.active?.scriptURL || reg?.waiting?.scriptURL || reg?.installing?.scriptURL || null,
      active: Boolean(reg?.active),
      cacheNames: await caches.keys(),
      controller: Boolean(navigator.serviceWorker.controller)
    };
  });
  if (pwaResponse?.status() !== 200 || !manifestResponse.ok() ||
      manifest.start_url !== "./" || manifest.scope !== "./") {
    errors.push({ viewport: "pwa-mobile", type: "manifest", message: "PWA entry URL, scope or HTTP response is invalid." });
  }
  if (!registration.active || !registration.scriptURL?.endsWith("/sw.js") ||
      !registration.cacheNames.includes("malachite-static-v502")) {
    errors.push({ viewport: "pwa-mobile", type: "service-worker", message: "PWA worker did not activate with the v502 cache: " + JSON.stringify(registration) });
  }
  await pwaPage.reload({ waitUntil: "domcontentloaded", timeout: 60000 });
  await pwaPage.waitForTimeout(1200);
  const controlledAfterReturn = await pwaPage.evaluate(() => Boolean(navigator.serviceWorker.controller));
  if (!controlledAfterReturn) errors.push({ viewport: "pwa-mobile", type: "pwa-return", message: "A subsequent visit was not controlled by the installed service worker." });
  pwaResults = [{
    status: pwaResponse?.status() ?? null,
    manifest,
    registration,
    controlledAfterReturn,
    authSettingsStatus: authSettingsResponse?.status() ?? null,
    authSettings: authSettings ? {
      disable_signup: authSettings.disable_signup,
      mailer_autoconfirm: authSettings.mailer_autoconfirm,
      phone_autoconfirm: authSettings.phone_autoconfirm
    } : null,
    edgeCorsResults,
    usernameCheckStatus: usernameCheckResponse.status(),
    usernameCheck
  }];
  await pwaContext.close();
} finally {
  await browser.close();
}

const criticalFailedRequests = failedRequests.filter(item =>
  item.url.startsWith(base) || item.url.includes("sbawknyxcjslvhknomkd.supabase.co/storage/")
);
const summary = {
  base,
  pageResults,
  pwaResults,
  badResponses,
  failedRequests: failedRequests.slice(0, 80),
  criticalFailedRequests,
  errors: errors.slice(0, 120)
};
console.log(JSON.stringify(summary, null, 2));

const first = pageResults[0];
if (!first || first.httpStatus !== 200 || first.bodyHtmlLength < 1000 ||
    /(^|\\n)\\s*ERROR\\s*(\\n|$)/i.test(first.bodyText) ||
    /render.*error|service unavailable|not found/i.test(first.bodyText.slice(0, 500))) {
  process.exitCode = 1;
}
if (errors.length || badResponses.length || criticalFailedRequests.length || !pwaResults[0]?.controlledAfterReturn) process.exitCode = 1;
if (pageResults.some(result => result.assets?.some(asset => asset.status >= 400))) process.exitCode = 1;
if (pageResults.some(result => !result.stagingBanner || !result.robotsNoIndex || !result.canonicalRemoved ||
    !result.supabaseTestHostMentioned || result.productionHostMentioned ||
    !result.businessModuleFreeDemo || !result.coreFallbackFreeDemo || !result.serviceWorkerCacheCurrent ||
    result.forbiddenPaths?.some(item => item.status !== 404))) process.exitCode = 1;
