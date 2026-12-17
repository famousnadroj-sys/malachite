import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../admin-push.js', import.meta.url), 'utf8');

test('push workflows capture and recheck the initiating account', () => {
  assert.equal((source.match(/var userId=currentPushUserId\(\);/g)||[]).length, 6);
  assert.ok(source.includes('function samePushUser(id){return !!id&&currentPushUserId()===id;}'));
  assert.ok((source.match(/if\(!samePushUser\(userId\)\)return;/g)||[]).length >= 18);
});

test('push status and device mutations stop after an account switch', () => {
  for (const action of ['status', 'unsubscribe', 'test', 'subscribe']) {
    assert.ok(source.includes('action:"'+action+'"'));
  }
  assert.match(source, /await malPushBoundedRequest\(window\.sb\.functions\.invoke\("malachite-admin-push",\{body:\{action:"status"\}\}\),10000,"Lecture du statut des notifications"\);\s*if\(!samePushUser\(userId\)\)return/);
});
