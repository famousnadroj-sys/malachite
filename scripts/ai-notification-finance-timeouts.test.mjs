import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const ai = readFileSync('malachite-ai.js', 'utf8');
const finance = readFileSync('malachite-founder-finance.js', 'utf8');
const ux = readFileSync('malachite-user-experience.js', 'utf8');

test('AI manager operations retain explicit finite request deadlines', () => {
  assert.match(ai, /function malAiInvoke\(body, timeoutMs\)/);
  assert.match(ai, /Promise\.race\(\[Promise\.resolve\(request\), timeout\]\)/);
  assert.match(ai, /malAiInvoke\(\{action:"dashboard"\},12000\)/);
  assert.match(ai, /malAiInvoke\(\{action:"chat",message:message,history:conversation\},45000\)/);
  assert.match(ai, /malAiInvoke\(\{action:"operations"\},15000\)/);
  assert.match(ai, /malAiInvoke\(\{action:"review_task",task_id:Number\(taskId\),decision:decision\},15000\)/);
});

test('founder finance overview cannot leave the dashboard waiting indefinitely', () => {
  assert.match(finance, /malBoundedRequest\(window\.sb\.rpc\("founder_business_overview", \{ p_from: from, p_to: to \}\),15000,'Chargement des données financières'\)/);
});

test('account settings writes and reads have finite deadlines and retain local fallback', () => {
  assert.match(ux, /malBoundedRequest\(window\.sb\.rpc\('update_my_app_settings', \{ p_settings: snapshot \}\),10000,'Synchronisation des réglages'\)/);
  assert.match(ux, /malBoundedRequest\(window\.sb\.rpc\('get_my_app_settings'\),10000,'Chargement des réglages'\)/);
  assert.match(ux, /Réglages conservés sur cet appareil/);
});

test('notification creation, opening and read mutations all have finite deadlines', () => {
  assert.match(ux, /malBoundedRequest\(window\.sb\.rpc\('create_my_action_notification'/);
  assert.match(ux, /8000,'Création de la notification'/);
  assert.match(ux, /8000,'Lecture de la notification créée'/);
  assert.match(ux, /8000,'Marquage de la notification'/);
  assert.match(ux, /8000,'Ouverture de la notification'/);
  assert.match(ux, /10000,'Marquage des notifications'/);
  assert.match(ux, /if\(result\.error\)\{\s*row\.read_at\s*=\s*null;/);
});

test('notification inbox refresh and member announcements cannot hang on older browsers', () => {
  const boundedInboxReads = ux.match(/malBoundedRequest\(window\.sb\.from\('user_notifications'\)/g) || [];
  assert.equal(boundedInboxReads.length, 2);
  assert.ok(ux.includes("15000,'Chargement des notifications'"));
  assert.ok(ux.includes("15000,'Comptage des notifications'"));
  assert.doesNotMatch(ux, /AbortSignal\.timeout\(15000\)/);
  assert.match(ux, /malBoundedRequest\(window\.sb\.rpc\('publish_user_announcement'/);
  assert.ok(ux.includes("15000,'Publication de l’annonce'"));
});
