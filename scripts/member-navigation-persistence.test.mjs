import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync('app-core.js', 'utf8');
const start = source.indexOf("var MAL_VIEW_STATE_KEY='malachite:view:v1';");
const end = source.indexOf('function malStartupView(', start);
assert.ok(start >= 0 && end > start, 'persistent member navigation helpers must exist');

function createStorage() {
  const values = new Map();
  return {
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) { values.set(key, String(value)); },
    removeItem(key) { values.delete(key); }
  };
}

function createContext(options = {}) {
  const localStorage = options.localStorage || createStorage();
  const sessionStorage = options.sessionStorage || createStorage();
  const listeners = {};
  const window = {
    addEventListener(name, fn) { listeners[name] = fn; },
    location: {
      search: options.search || '',
      pathname: '/malachite/',
      hash: ''
    },
    history: {
      state: null,
      replaceState() { this.replaced = true; }
    }
  };
  const document = {
    hidden: false,
    addEventListener(name, fn) { listeners['document:' + name] = fn; }
  };
  const context = {
    window, document, localStorage, sessionStorage, listeners,
    URLSearchParams, Date, console: { warn() {} },
    me: { id: options.userId || 'member-a' },
    tab: options.tab || 'home',
    open: options.open || null
  };
  vm.runInNewContext(source.slice(start, end), context);
  return context;
}

test('last space and open conversation survive a browser or PWA restart', () => {
  const localStorage = createStorage();
  const sessionStorage = createStorage();
  const conversationId = '11111111-1111-4111-8111-111111111111';
  const first = createContext({ localStorage, sessionStorage, tab: 'chat', open: conversationId });
  first.persistMalView();

  const saved = JSON.parse(localStorage.getItem('malachite:view:v1'));
  assert.equal(saved.uid, 'member-a');
  assert.equal(saved.tab, 'chat');
  assert.equal(saved.open, conversationId);

  const relaunched = createContext({ localStorage, sessionStorage, tab: 'home' });
  assert.equal(relaunched.restoreMalView(), true);
  assert.equal(relaunched.tab, 'chat');
  assert.equal(relaunched.open, conversationId);
});

test('legacy sessionStorage navigation is migrated to persistent localStorage', () => {
  const localStorage = createStorage();
  const sessionStorage = createStorage();
  const saved = { uid: 'member-a', tab: 'match', open: null, at: 123 };
  sessionStorage.setItem('malachite:view:v1', JSON.stringify(saved));

  const context = createContext({ localStorage, sessionStorage, tab: 'home' });
  assert.equal(context.restoreMalView(), true);
  assert.equal(context.tab, 'match');
  assert.deepEqual(JSON.parse(localStorage.getItem('malachite:view:v1')), saved);
});

test('navigation from another member is never restored into the current account', () => {
  const localStorage = createStorage();
  localStorage.setItem('malachite:view:v1', JSON.stringify({
    uid: 'member-b', tab: 'business', open: null
  }));
  const context = createContext({ localStorage, userId: 'member-a', tab: 'home' });
  assert.equal(context.restoreMalView(), false);
  assert.equal(context.tab, 'home');
  assert.equal(context.open, null);
});

test('Push deep links open the requested conversation and replace the URL', () => {
  const localStorage = createStorage();
  const conversationId = '22222222-2222-4222-8222-222222222222';
  const context = createContext({
    localStorage,
    search: '?open_chat=' + conversationId + '&source=push'
  });
  assert.equal(context.restoreMalView(), true);
  assert.equal(context.tab, 'chat');
  assert.equal(context.open, conversationId);
  assert.equal(context.window.history.replaced, true);
  assert.equal(JSON.parse(localStorage.getItem('malachite:view:v1')).open, conversationId);
});
