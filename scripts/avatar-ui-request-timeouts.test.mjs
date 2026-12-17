import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync('malachite-avatar-ui.js', 'utf8');

test('avatar update RPCs stop waiting after a bounded timeout', () => {
  assert.equal((source.match(/malRequestResult\(sb\.rpc\('update_my_avatar'/g) || []).length, 3);
  assert.doesNotMatch(source, /await sb\.rpc\('update_my_avatar'/);
});

test('admin dashboard reads and payment receipt signing cannot hang the page', () => {
  const start = source.indexOf('async function loadAdm(){');
  const end = source.indexOf('\nvar malSupportRows', start);
  assert.ok(start >= 0 && end > start);
  const block = source.slice(start, end);
  assert.match(block, /Promise\.all\(tasks\.map\(function\(task\)\{return malRequestResult\(task,12000,'Chargement du panneau administrateur'\)\}\)\)/);
  assert.match(block, /malRequestResult\(sb\.storage\.from\('payment-receipts'\)\.createSignedUrl\(x\.receipt_path,300\),10000,'Signature du justificatif de paiement'\)/);
  assert.doesNotMatch(block, /await sb\.storage\.from\('payment-receipts'\)\.createSignedUrl/);
});

test('support form actions return a visible error instead of waiting forever', () => {
  assert.match(source, /malRequestResult\(sb\.from\('demandes_support'\)\.insert\([\s\S]*?10000,'Envoi de la demande au support'\)/);
  assert.match(source, /malRequestResult\(sb\.from\('demandes_support'\)\.update\([\s\S]*?10000,'Enregistrement de la réponse au support'\)/);
  assert.doesNotMatch(source, /await sb\.from\('demandes_support'\)\.(?:insert|update)/);
});
