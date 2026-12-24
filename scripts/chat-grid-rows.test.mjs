import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// Root cause of overlapping photo/video bubbles: #msgs is a fixed-height scrolling GRID. With auto rows, a bubble whose
// content cannot shrink (media bubbles are overflow:hidden) gets a 34px row (its padding) and its media spills over the
// neighbouring bubbles. Every rule that turns the message list into a grid must size rows to their content.
const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const rules = [...html.matchAll(/([^{}<>]*#msgs\.chat[^{}<>]*)\{([^{}]*)\}/g)].map(m => ({ selector: m[1].trim(), body: m[2].replace(/\s+/g, "") }));

test("the message list is defined as a grid somewhere", () => {
  assert.ok(rules.some(r => /display:grid/.test(r.body)), "expected a display:grid rule for #msgs.chat");
});

test("every rule that makes #msgs.chat a grid also sizes rows to their content", () => {
  const offenders = rules.filter(r => /display:grid/.test(r.body) && !/grid-auto-rows:max-content/.test(r.body)).map(r => r.selector.slice(0, 90));
  assert.deepEqual(offenders, []);
});

test("the grid-row rule is important, so older flex-era rules cannot undo it", () => {
  const winning = rules.filter(r => /display:grid!important/.test(r.body));
  assert.ok(winning.length > 0);
  for (const r of winning) assert.match(r.body, /grid-auto-rows:max-content!important/);
});
