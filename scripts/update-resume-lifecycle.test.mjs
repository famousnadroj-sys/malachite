import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const app=readFileSync(new URL("../app-core.js",import.meta.url),"utf8");
const worker=readFileSync(new URL("../sw.js",import.meta.url),"utf8");
const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
test("PWA update checks resume when a hidden tab becomes visible",()=>{assert.match(app,/document\\.addEventListener\\('visibilitychange'/);assert.doesNotMatch(app,/window\\.addEventListener\\('visibilitychange'/);assert.match(app,/runPeriodicUpdateCheck\\(\\);\\s*}\\);\\s*schedulePeriodicUpdateCheck/);});
test("PWA update stays user-initiated and the changed app-core asset is cache-busted",()=>{assert.match(app,/reg\\.waiting\\.postMessage\\(\\{type:'SKIP_WAITING'\\}\\)/);assert.match(app,/Never activate or reload automatically: each member chooses when to refresh/);assert.ok(html.includes("./app-core.js?v=20261224-message-push-dismiss-v2"));assert.ok(worker.includes("./app-core.js?v=20261224-message-push-dismiss-v2"));assert.match(worker,/const CACHE = "malachite-static-v353"/);});
