import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const worker = readFileSync(new URL("../sw.js", import.meta.url), "utf8");
const pushStart = worker.indexOf('self.addEventListener("push"');
const clickStart = worker.indexOf('self.addEventListener("notificationclick"', pushStart);
assert.ok(pushStart >= 0, "service worker must register its Push handler");
assert.ok(clickStart > pushStart, "Push handler must end before notification-click handling");
const pushHandler = worker.slice(pushStart, clickStart);

test("generic Push fallback never advertises disabled payments", () => {
  assert.match(pushHandler, /Tu as une nouvelle activité sur Malachite\./);
  assert.doesNotMatch(pushHandler, /nouveau paiement|Voir les paiements|paiements à vérifier/i);
});

test("generic Push fallback opens Malachite and keeps a later-dismiss action", () => {
  assert.match(pushHandler, /title: "Ouvrir Malachite"/);
  assert.match(pushHandler, /action: "dismiss", title: "Plus tard"/);
  assert.doesNotMatch(pushHandler, /title: "Voir les paiements"/);
});

test("call, direct-message and typed-notification fallbacks remain distinct", () => {
  assert.match(pushHandler, /Tu reçois un appel\. Appuie pour répondre\./);
  assert.match(pushHandler, /Tu as reçu un nouveau message\./);
  assert.match(pushHandler, /Tu as une nouvelle notification\./);
  assert.match(pushHandler, /title: "Ouvrir la conversation"/);
});
