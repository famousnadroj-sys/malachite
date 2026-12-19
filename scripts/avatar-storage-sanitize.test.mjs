import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const app = readFileSync(new URL("../app-core.js", import.meta.url), "utf8");
function extractFunction(source, signature) {
  const start = source.indexOf(signature);
  assert.ok(start >= 0, signature + " must exist");
  let depth = 0, begun = false;
  for (let i = start; i < source.length; i++) {
    if (source[i] === "{") { depth++; begun = true; }
    if (source[i] === "}") { depth--; if (begun && depth === 0) return source.slice(start, i + 1); }
  }
  throw new Error("unterminated function");
}
const sanitize = vm.runInNewContext("(" + extractFunction(app, "function malAvatarForStorage(avatar)") + ")");

test("a runtime signed imageUrl is never part of the stored avatar", () => {
  const stored = sanitize({ type: "humanforge-3d", version: 1, config: { skin: 2 }, imagePath: "uid/avatar-1.png", imageUrl: "https://x/storage/v1/object/sign/p/a.png?token=abc" });
  assert.deepEqual(JSON.parse(JSON.stringify(stored)), { type: "humanforge-3d", version: 1, config: { skin: 2 }, imagePath: "uid/avatar-1.png" });
});

test("sanitising does not mutate the in-memory avatar still needed for display", () => {
  const live = { type: "humanforge-3d", imagePath: "uid/a.png", imageUrl: "https://signed" };
  sanitize(live);
  assert.equal(live.imageUrl, "https://signed");
});

test("empty or invalid avatars become an empty object", () => {
  for (const value of [null, undefined, "x", 7, []]) assert.deepEqual(JSON.parse(JSON.stringify(sanitize(value))), {});
});

test("the profile save path stores the sanitised avatar", () => {
  assert.match(app, /var avatarForSave=malAvatarForStorage\(malAvatar3dDraft\|\|/);
  assert.match(app, /avatar:avatarForSave/);
  // no other save_my_profile payload may carry a raw avatar object
  const raw = [...app.matchAll(/avatar:(?!avatarForSave)[a-zA-Z_.]*mine\.avatar/g)];
  assert.equal(raw.length, 0);
});
