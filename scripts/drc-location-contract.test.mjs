import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const read = (path) => readFileSync(path, "utf8");
const catalog = read("malachite-locations.js");
const app = read("app-core.js");
const html = read("index.html");
const worker = read("sw.js");
const css = read("malachite-refinement.css");
const migration = read("supabase/migrations/20261227232112_drc_national_location_reference_and_profile_fields.sql");
const legacyMigration = read("supabase/migrations/20261227233138_preserve_private_location_for_legacy_profile_clients.sql");
const profileChecks = read("supabase/tests/profile_write_authorization_checks.sql");

function catalogData() {
  const context = { window: {} };
  vm.runInNewContext(catalog, context, { filename: "malachite-locations.js" });
  assert.ok(context.window.MALACHITE_DRC_LOCATIONS, "the national location catalog must initialize");
  return context.window.MALACHITE_DRC_LOCATIONS;
}
test("national location scripts and app-core remain valid JavaScript", () => {
  assert.doesNotThrow(() => new vm.Script(catalog, { filename: "malachite-locations.js" }));
  assert.doesNotThrow(() => new vm.Script(app, { filename: "app-core.js" }));
});

test("RDC location catalog covers 26 provinces and keeps city/territory status neutral", () => {
  const data = catalogData();
  assert.equal(data.provinces.length, 26);
  assert.equal(data.areas.length, 169);
  assert.equal(new Set(data.provinces.map((x) => x.id)).size, 26);
  assert.equal(new Set(data.areas.map((x) => x.id)).size, 169);
  assert.ok(data.areas.every((area) => data.provinces.some((province) => province.id === area.provinceId)));
  assert.ok(data.areas.every((area) => area.name && area.id && area.provinceId));
  assert.ok(data.source.primary && data.source.primaryUrl && data.source.primaryLicense);
  assert.ok(data.source.cities && data.source.citiesUrl);
  assert.ok(data.source.primary && data.source.primaryUrl && data.source.primaryLicense);
  assert.ok(data.source.cities && data.source.citiesUrl);
  assert.match(catalog, /function findAreaByName\(name,provinceId\)/);
  assert.match(catalog, /return matches\.length===1\?matches\[0\]:null/);
  assert.ok(data.areas.every(area => area.id && area.provinceId && area.name),
    "duplicate locality names are allowed; stable IDs and province parentage disambiguate them");
  assert.match(catalog, /Le niveau 2 est présenté volontairement comme « Ville \/ territoire »/);
  assert.match(catalog, /CC-BY-4\.0/);
});

test("signup and profile editing collect province, city/territory and optional local area", () => {
  assert.match(app, /malLocationMarkup\('su',d\.province_id,d\.location_area_id,d\.ville\)/);
  assert.match(app, /malLocationMarkup\('p',m\.province_id,m\.location_area_id,m\.ville\)/);
  assert.match(app, /malCollectLocation\('su'\)/);
  assert.match(app, /malCollectLocation\('p'\)/);
  assert.match(app, /province_id:d\.province_id\|\|null,location_area_id:d\.location_area_id\|\|null,ville:d\.ville\|\|''/);
  assert.match(app, /province_id:profileLocation\.province_id,location_area_id:profileLocation\.location_area_id,ville:profileLocation\.ville/);
  assert.match(app, /Commune \/ secteur \/ chefferie/);
  assert.match(app, /Quartier \/ village/);
});

test("private profiles keep structured location out of public columns", () => {
  assert.match(app, /province_id:isPrivate\?null:\(md\.province_id\|\|null\)/);
  assert.match(app, /location_area_id:isPrivate\?null:\(md\.location_area_id\|\|null\)/);
  assert.match(app, /province_id:isPrivate\?null:raw\.province_id/);
  assert.match(app, /location_area_id:isPrivate\?null:raw\.location_area_id/);
  assert.match(app, /hidden\.province_id=mine\.province_id\|\|null;hidden\.location_area_id=mine\.location_area_id\|\|null/);
  assert.match(migration, /case when coalesce\(\(p_profile->>'profile_private'\)::boolean,false\) then null/);
});

test("discovery and search use province and city/territory IDs before legacy text fallback", () => {
  assert.match(app, /var provinceId=String\(own\.province_id\|\|''\)\.trim\(\),areaId=String\(own\.location_area_id\|\|''\)\.trim\(\)/);
  assert.match(app, /base\(\)\.eq\('location_area_id',areaId\)/);
  assert.match(app, /base\(\)\.eq\('province_id',provinceId\)/);
  assert.match(app, /if\(Q\.province_id\)query=query\.eq\('province_id',Q\.province_id\)/);
  assert.match(app, /if\(Q\.location_area_id\)query=query\.eq\('location_area_id',Q\.location_area_id\)/);
  assert.match(app, /findProvinceByName\(Q\.t\)/);
  assert.match(app, /malLocationProvinceName\(p\.province_id\)/);
});

test("location schema is read-only to members and enforces province-area consistency", () => {
  assert.match(migration, /create table if not exists public\.drc_provinces/i);
  assert.match(migration, /create table if not exists public\.drc_local_areas/i);
  assert.match(migration, /alter table public\.drc_provinces enable row level security/i);
  assert.match(migration, /alter table public\.drc_local_areas enable row level security/i);
  assert.match(migration, /grant select on public\.drc_provinces,public\.drc_local_areas to anon,authenticated/i);
  assert.match(migration, /foreign key\(location_area_id,province_id\) references public\.drc_local_areas\(id,province_id\)/i);
  assert.match(migration, /p_profile \? 'province_id'/);
  assert.match(migration, /else public\.profiles\.province_id end/);
});

test("profile runtime fixture checks catalog, backward compatibility, privacy and invalid cross-province selections", () => {
  assert.match(profileChecks, /national_location_catalog_incomplete/);
  assert.match(profileChecks, /legacy_profile_save_erased_structured_location/);
  assert.match(profileChecks, /cross_province_location_was_accepted/);
  assert.match(profileChecks, /private_profile_location_was_exposed/);
  assert.match(profileChecks, /private_profile_location_not_retained/);
  assert.match(profileChecks, /legacy_private_profile_save_erased_location/);
  assert.match(legacyMigration, /prefs=case/);
  assert.match(legacyMigration, /public\.prives\.prefs->'profile_private'->'province_id'/);
  assert.match(legacyMigration, /public\.prives\.prefs->'profile_private'->'location_area_id'/);
});

test("PWA loads and precaches the location catalog before app-core", () => {
  const asset = "./malachite-locations.js?v=20261228-drc-location-catalog-v2";
  assert.ok(html.includes(asset));
  assert.ok(html.includes("locations.onload=loadCore"));
  assert.equal((worker.match(/malachite-locations\.js\?v=20261228-drc-location-catalog-v2/g) || []).length, 2);
  assert.match(worker, /const CACHE = "malachite-static-v\\d+";/);
  assert.match(css, /\.mal-location-fields/);
});


test("public first paint is national and an empty bottom navigation never covers it", () => {
  assert.match(html, /MALACHITE · RDC/);
  assert.doesNotMatch(html, /MALACHITE · LUBUMBASHI/);
  assert.ok(!html.includes("</style>\\n<style id=\"mal-admin-tabs-style\">"), "escaped newline must never render as visible page text");
  assert.match(css, /nav#nav:empty/);
});


test("narrow-screen install and share controls stay readable without overlap", () => {
  assert.match(css, /@media\(max-width:420px\)/);
  assert.match(css, /\.mal-share-row\{display:none!important\}/);
  assert.match(css, /#mal-share-launcher\{\s*right:80px!important/);
  assert.match(css, /min-width:54px/);
});


test("voluntary update notice does not overlap the install banner on narrow screens", () => {
  assert.match(html, /malachite-refinement\.css\?v=20261228-sitewide-finish-v40/);
  assert.match(css, /@media\(max-width:640px\)\{\s*body:has\(#malSwUpdateNotice\) #malInstallBanner/);
  assert.match(css, /margin-top:112px!important/);
  assert.match(app, /Never activate or reload automatically: each member chooses when to refresh/);
});
