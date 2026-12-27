import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const appCore = readFileSync("app-core.js", "utf8");

test("the private preview login explains that test accounts are separate from production", () => {
  assert.ok(appCore.includes('/^malachite-call-preview-[a-z0-9-]+-malachite4\\.vercel\\.app$/i.test'));
  assert.match(appCore, /Prévisualisation isolée/);
  assert.match(appCore, /Les comptes de production ne sont pas copiés ici/);
  assert.match(appCore, /tes données et paiements de production restent inchangés/);
});
