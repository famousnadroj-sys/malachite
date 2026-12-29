import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const match = /<script id="malachite-dependency-loader">([\s\S]*?)<\/script>/.exec(html);
assert.ok(match, "the dependency loader must exist");
const loaderSource = match[1];

function runLoader(readyState = "loading") {
  const appended = [], domListeners = [], loadListeners = [], timers = [];
  const document = {
    readyState,
    head: { appendChild(node) { node.parentNode = this; appended.push(node); return node; }, removeChild(node) { const i = appended.indexOf(node); if (i >= 0) appended.splice(i, 1); node.parentNode = null; } },
    createElement: () => ({ parentNode: null }),
    addEventListener(type, fn) { if (type === "DOMContentLoaded") domListeners.push(fn); }
  };
  const window = {
    supabase: { createClient() {} },
    setTimeout(fn, ms) { timers.push({ fn, ms }); return timers.length; },
    clearTimeout() {},
    addEventListener(type, fn) { if (type === "load") loadListeners.push(fn); },
    malShowStartupRecovery() {}
  };
  window.window = window;
  vm.runInNewContext(loaderSource, { document, window, console }, { filename: "index.html#malachite-dependency-loader" });
  return {
    appended,
    domListeners,
    loadListeners,
    timers,
    get cdnScripts() { return appended.filter(node => /supabase\.js/.test(node.src || "")); },
    get locationScripts() { return appended.filter(node => /malachite-locations\.js/.test(node.src || "")); }
  };
}
const coreScripts = appended => appended.filter(node => /app-core\.js/.test(node.src || ""));
const finishLocationCatalog = ctx => ctx.locationScripts.forEach(node => node.onload && node.onload());

test("app-core waits for DOMContentLoaded when the SDK arrives first", () => {
  const ctx = runLoader();
  assert.equal(ctx.cdnScripts.length, 2);
  ctx.cdnScripts[0].onload();
  assert.equal(coreScripts(ctx.appended).length, 0);
  ctx.domListeners.forEach(fn => fn());
  assert.equal(ctx.locationScripts.length, 1);
  assert.equal(coreScripts(ctx.appended).length, 0);
  finishLocationCatalog(ctx);
  assert.equal(coreScripts(ctx.appended).length, 1);
});

test("app-core starts after DOMContentLoaded when the SDK arrives later", () => {
  const ctx = runLoader();
  ctx.domListeners.forEach(fn => fn());
  assert.equal(coreScripts(ctx.appended).length, 0);
  ctx.cdnScripts[0].onload();
  assert.equal(ctx.locationScripts.length, 1);
  assert.equal(coreScripts(ctx.appended).length, 0);
  finishLocationCatalog(ctx);
  assert.equal(coreScripts(ctx.appended).length, 1);
});

test("a completed document loads the location catalog before app-core", () => {
  const ctx = runLoader("complete");
  ctx.cdnScripts[0].onload();
  assert.equal(ctx.locationScripts.length, 1);
  assert.equal(coreScripts(ctx.appended).length, 0);
  finishLocationCatalog(ctx);
  assert.equal(coreScripts(ctx.appended).length, 1);
});

test("a failed location catalog does not block the main application", () => {
  const ctx = runLoader("complete");
  ctx.cdnScripts[0].onload();
  assert.equal(ctx.locationScripts.length, 1);
  ctx.locationScripts[0].onerror();
  assert.equal(coreScripts(ctx.appended).length, 1);
});

test("the load event is a safe fallback if DOMContentLoaded was missed", () => {
  const ctx = runLoader("interactive");
  ctx.cdnScripts[0].onload();
  assert.equal(coreScripts(ctx.appended).length, 0);
  ctx.loadListeners.forEach(fn => fn());
  assert.equal(ctx.locationScripts.length, 1);
  assert.equal(coreScripts(ctx.appended).length, 0);
  finishLocationCatalog(ctx);
  assert.equal(coreScripts(ctx.appended).length, 1);
});

test("CDN timeout callbacks cannot bypass the deferred-module ordering gate", () => {
  const ctx = runLoader();
  ctx.cdnScripts[0].onload();
  ctx.timers.filter(timer => timer.ms !== 6000).forEach(timer => timer.fn());
  assert.equal(coreScripts(ctx.appended).length, 0);
});

test("DOMContentLoaded and load cannot start app-core more than once", () => {
  const ctx = runLoader();
  ctx.cdnScripts[0].onload();
  ctx.domListeners.forEach(fn => fn());
  ctx.loadListeners.forEach(fn => fn());
  assert.equal(ctx.locationScripts.length, 1);
  assert.equal(coreScripts(ctx.appended).length, 0);
  finishLocationCatalog(ctx);
  assert.equal(coreScripts(ctx.appended).length, 1);
});

test("the six-second DOM readiness failsafe starts app-core once the SDK is ready", () => {
  const ctx = runLoader();
  ctx.cdnScripts[0].onload();
  assert.equal(coreScripts(ctx.appended).length, 0);
  ctx.timers.filter(timer => timer.ms === 6000).forEach(timer => timer.fn());
  assert.equal(ctx.locationScripts.length, 1);
  assert.equal(coreScripts(ctx.appended).length, 0);
  finishLocationCatalog(ctx);
  assert.equal(coreScripts(ctx.appended).length, 1);
});
