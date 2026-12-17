import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const ai = readFileSync('malachite-ai.js', 'utf8');
const finance = readFileSync('malachite-founder-finance.js', 'utf8');
const ux = readFileSync('malachite-user-experience.js', 'utf8');

test('AI dashboard, chat, operations and review actions have bounded requests', () => {
  assert.match(ai, /malBoundedRequest\(sb\.functions\.invoke\("malachite-ai-manager", \{body:\{action:"dashboard"\}\}\),15000/);
  assert.match(ai, /malBoundedRequest\(sb\.functions\.invoke\("malachite-ai-manager", \{body:\{action:"chat"/);
  assert.match(ai, /45000,'Réponse de Malachite AI'/);
  assert.match(ai, /malBoundedRequest\(sb\.functions\.invoke\("malachite-ai-manager",\{body:\{action:"operations"\}\}\),15000/);
  assert.match(ai, /malBoundedRequest\(sb\.functions\.invoke\("malachite-ai-manager",\{body:\{action:"review_task"/);
});

test('founder finance dashboard cannot wait forever for its secured RPC', () => {
  assert.match(finance, /malBoundedRequest\(window\.sb\.rpc\("founder_business_overview"/);
  assert.match(finance, /15000,'Chargement des données financières'/);
});

test('member settings and notification inbox reads/writes have bounded waits', () => {
  assert.match(ux, /malBoundedRequest\(window\.sb\.rpc\('update_my_app_settings'/);
  assert.match(ux, /malBoundedRequest\(window\.sb\.rpc\('get_my_app_settings'/);
  assert.match(ux, /malBoundedRequest\(window\.sb\.from\('user_notifications'\)[\s\S]*?15000,'Chargement des notifications'/);
  assert.match(ux, /malRequestResult\(window\.sb\.from\('user_notifications'\)[\s\S]*?8000,'Marquage de la notification'/);
  assert.match(ux, /malRequestResult\(window\.sb\.from\('user_notifications'\)[\s\S]*?8000,'Ouverture de la notification'/);
  assert.match(ux, /malRequestResult\(window\.sb\.from\('user_notifications'\)[\s\S]*?10000,'Marquage des notifications'/);
});

test('notification creation and member announcements are bounded', () => {
  assert.match(ux, /malBoundedRequest\(window\.sb\.rpc\('create_my_action_notification'/);
  assert.match(ux, /malRequestResult\(window\.sb\.from\('user_notifications'\)[\s\S]*?8000,'Lecture de la notification créée'/);
  assert.match(ux, /malBoundedRequest\(window\.sb\.rpc\('publish_user_announcement'/);
  assert.match(ux, /15000,'Publication de l’annonce'/);
});

test('all updated experience assets have cache-busted URLs and a fresh PWA cache', () => {
  const html = readFileSync('index.html', 'utf8');
  const worker = readFileSync('sw.js', 'utf8');
  for (const asset of [
    'malachite-ai.js?v=20261217-ai-notification-finance-timeouts-v1',
    'admin-push.js?v=20261217-avatar-admin-push-timeouts-v1',
    'malachite-user-experience.js?v=20261217-ai-notification-finance-timeouts-v1',
    'malachite-founder-finance.js?v=20261217-ai-notification-finance-timeouts-v1'
  ]) {
    assert.ok(html.includes(asset), 'HTML missing ' + asset);
    assert.ok(worker.includes(asset), 'Service worker missing ' + asset);
  }
  assert.match(worker, /malachite-static-v279/);
});
