import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const app=readFileSync(new URL("../app-core.js",import.meta.url),"utf8");
const worker=readFileSync(new URL("../sw.js",import.meta.url),"utf8");
const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
test("PWA update checks resume when a hidden tab becomes visible",()=>{
 assert.ok(app.includes("document.addEventListener('visibilitychange'"));
 assert.ok(!app.includes("window.addEventListener('visibilitychange'"));
 assert.ok(app.includes("runPeriodicUpdateCheck();"));
 assert.ok(app.includes("schedulePeriodicUpdateCheck();"));
});
test("PWA update stays user-initiated and the changed app-core asset is cache-busted",()=>{
 assert.ok(app.includes("reg.waiting.postMessage({type:'SKIP_WAITING'})"));
 assert.ok(app.includes("Never activate or reload automatically: each member chooses when to refresh."));
 const appCoreAsset=html.match(/(?:src|href)=["'](\.\/app-core\.js\?v=[^"']+)["']/i)?.[1];
 assert.ok(appCoreAsset,"the HTML shell must declare a versioned app-core asset");
 assert.ok(worker.includes(appCoreAsset),"the service worker must precache the exact app-core version declared by the HTML shell");
 assert.ok(/const CACHE = ["']malachite-static-v\d+["'];/.test(worker));
});
