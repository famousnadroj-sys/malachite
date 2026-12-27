import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const migration = readFileSync("supabase/migrations/20261227201107_align_boost_premium_entitlements.sql", "utf8");

test("Boost lasts 30 days and Premium prevents separate Boost or call charges", () => {
  assert.match(migration, /interval '30 days'/);
  assert.match(migration, /p\.offre in \('Appels','Boost'\)/);
  assert.match(migration, /service_deja_inclus_dans_premium/);
  assert.match(migration, /private\.is_admin\(\)/);
  assert.match(migration, /interval '7 days'/);
});

const notificationMigration = readFileSync("supabase/migrations/20261227205828_align_payment_notifications_with_offer_durations.sql", "utf8");

test("payment notifications match the approved Premium and Boost durations", () => {
  assert.match(notificationMigration, /Boost est activé pour 30 jours/);
  assert.match(notificationMigration, /Premium est activé pour 30 jours/);
  assert.match(notificationMigration, /Malachite Rencontre et Spotlight/);
});
