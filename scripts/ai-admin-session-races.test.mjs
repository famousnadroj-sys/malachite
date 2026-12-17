import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../malachite-ai.js', import.meta.url), 'utf8');

test('AI dashboard and operations discard stale account responses', () => {
  assert.match(source, /dashboardGeneration\\s*=\\s*0/);
  assert.match(source, /requestGeneration!==dashboardGeneration/);
  assert.match(source, /operationsGeneration\\s*=\\s*0/);
  assert.match(source, /requestGeneration!==operationsGeneration/);
  assert.match(source, /lastDashboardUserId===userId/);
});

test('AI chat history and review actions are isolated to the initiating account', () => {
  assert.match(source, /historyUserId!==userId\\)\\{history=\\[\\];historyUserId=userId/);
  assert.match(source, /requestGeneration!==chatGeneration/);
  assert.match(source, /if\\(!isCurrentAdminUser\\(userId\\)\\)return;[\\s\\S]{0,120}if \\(result\\.error/);
});
