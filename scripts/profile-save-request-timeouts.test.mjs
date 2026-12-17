import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync('app-core.js', 'utf8');

function block(startMarker, endMarker) {
  const start = source.indexOf(startMarker);
  const end = source.indexOf(endMarker, start);
  assert.ok(start >= 0 && end > start, 'Missing source block: ' + startMarker);
  return source.slice(start, end);
}

test('signup profile photo upload and profile creation have bounded waits', () => {
  const signup = block('async function ensureSignupProfile', '\\nvar malProfileLoadPromise');
  assert.match(signup, /malBoundedRequest\\(sb\\.storage\\.from\\('profile-photos'\\)\\.upload\\(uploaded,file/);
  assert.match(signup, /20000,'Envoi de la photo initiale'/);
  assert.match(signup, /malBoundedRequest\\(sb\\.rpc\\('save_my_profile'/);
  assert.match(signup, /12000,'Création du profil'/);
  assert.match(signup, /malRequestResult\\(sb\\.storage\\.from\\('profile-photos'\\)\\.remove/);
});

test('profile edits bound username checks, photo uploads and secure saves', () => {
  const save = block('async function save(){', 'var MAL_FAST_HOME_VERSION');
  assert.match(save, /malRequestResult\\(sb\\.functions\\.invoke\\('username-login'/);
  assert.match(save, /10000,'Vérification du nom d’utilisateur'/);
  assert.match(save, /malBoundedRequest\\(sb\\.storage\\.from\\('profile-photos'\\)\\.upload\\(uploadedPath/);
  assert.match(save, /20000,'Envoi de la photo du profil'/);
  assert.match(save, /malBoundedRequest\\(sb\\.rpc\\('save_my_profile'/);
  assert.match(save, /12000,'Enregistrement sécurisé du profil'/);
  assert.match(save, /malRequestResult\\(sb\\.storage\\.from\\('profile-photos'\\)\\.remove/);
});

test('standalone profile photo add, remove and metadata persistence cannot stall', () => {
  const persist = block('async function persistProfilePhotoList', '\\nasync function up(el)');
  const upload = block('async function up(el)', '\\nasync function rm(i)');
  const remove = block('async function rm(i)', '\\nfunction profileSaveFeedback');
  assert.match(persist, /malBoundedRequest\\(sb\\.rpc\\('save_my_profile'/);
  assert.match(upload, /malBoundedRequest\\(sb\\.storage\\.from\\('profile-photos'\\)\\.upload/);
  assert.match(upload, /catch\\(error\\)/);
  assert.match(remove, /malRequestResult\\(sb\\.storage\\.from\\(bucket\\)\\.remove/);
});
