import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const workflow = readFileSync(new URL("../.github/workflows/validate.yml", import.meta.url), "utf8");
const liveWorkflow = readFileSync(new URL("../.github/workflows/verify-live-pages.yml", import.meta.url), "utf8");
const smoke = readFileSync(new URL("./smoke-live-pages.mjs", import.meta.url), "utf8");

test("live Pages smoke check receives the real GitHub event", () => {
  assert.doesNotMatch(workflow, /\bnode scripts\/smoke-live-pages\.mjs\b/);
  assert.match(liveWorkflow, /node scripts\/smoke-live-pages\.mjs/);
  assert.match(liveWorkflow, /Wait for this commit.s production artifact deployment/);
  assert.doesNotMatch(workflow, /GITHUB_EVENT_NAME\s*=\s*pull_request\s+node scripts\/smoke-live-pages\.mjs/);
  assert.match(smoke, /process\.env\.GITHUB_EVENT_NAME\s*===\s*["']pull_request["']/);
  assert.ok(smoke.includes("static cache ${staticCacheMarker}"));
  assert.ok(!smoke.includes("static cache v264"));
});
