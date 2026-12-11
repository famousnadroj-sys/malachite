import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const source = readFileSync('app-core.js', 'utf8');
const start = source.indexOf('// Delegate navigation input at document level.');
const end = source.indexOf('function online(', start);
assert.ok(start >= 0 && end > start, 'document-level navigation delegate must exist');
const navigationSource = source.slice(start, end);

function button(key, disabled = false) {
  const listeners = {}; return { disabled, listeners, addEventListener: (type, fn) => { listeners[type] = fn; }, getAttribute: (name) => name === 'data-k' ? key : null };
}
function setup() {
  const handlers = {};
  const calls = [];
  const nav = { contains: (el) => !!el && el.insideNav };
  const document = {
    __malStableNavigationBound: false,
    addEventListener(type, handler, capture) { handlers[type] = { handler, capture }; }
  };
  const context = {
    document, me: { id: 'member' }, malStartupPending: false,
    goTab: (key) => calls.push(key), Date: { now: () => 1000 }
  };
  vm.runInNewContext(navigationSource, context);
  context.malBindStableNavigation();
  return { handlers, calls, context, bind: context.malBindStableNavigation };
}
function event(type, target, extra = {}) {
  return { type, target, pointerType: 'touch', detail: 1, prevented: false, stopped: false,
    preventDefault() { this.prevented = true; }, stopPropagation() { this.stopped = true; }, ...extra };
}

test('document capture handles touch, pointer and click even before nav is created', () => {
  const { handlers, calls } = setup();
  assert.deepEqual(Object.keys(handlers).sort(), ['click', 'pointerup', 'touchend']);
  for (const h of Object.values(handlers)) assert.equal(h.capture, true);
  const tab = button('match'); tab.insideNav = true;
  const target = { closest: (selector) => selector === 'nav#nav button[data-k]' ? tab : null };
  handlers.pointerup.handler(event('pointerup', target));
  assert.deepEqual(calls, ['match']);
});

test('document listener survives replacement of nav and tab buttons', () => {
  const { handlers, calls, bind } = setup();
  const tab = button('calls'); tab.insideNav = true;
  bind();
  handlers.click.handler(event('click', { closest: () => tab }, { detail: 0 }));
  assert.deepEqual(calls, ['calls']);
  assert.equal(Object.keys(handlers).length, 3);
});

test('startup, disabled admin and outside clicks are ignored', () => {
  const { handlers, calls, context } = setup();
  const disabled = button('adm', true); disabled.insideNav = true;
  handlers.click.handler(event('click', { closest: () => disabled }, { detail: 0 }));
  context.malStartupPending = true;
  const active = button('home'); active.insideNav = true;
  handlers.click.handler(event('click', { closest: () => active }, { detail: 0 }));
  context.malStartupPending = false;
  handlers.click.handler(event('click', { closest: () => null }, { detail: 0 }));
  assert.deepEqual(calls, []);
});


test('button-level native click fallback works if document delegation misses the target', () => {
  const { calls, context } = setup();
  const tab = button('match');
  context.malBindNavigationButton(tab);
  tab.listeners.click(event('click', {}, { detail: 1 }));
  assert.deepEqual(calls, ['match']);
});


test('a temporary negative admin check does not erase the presentation hint', () => {
  const values = new Map([['malachite:admin-ui-hint:member', '1']]);
  const localStorage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key)
  };
  const context = { localStorage };
  const start = source.indexOf('function malAdminHintKey(');
  const end = source.indexOf('async function malCheckAdminAccess', start);
  assert.ok(start >= 0 && end > start, 'admin hint helpers must exist');
  vm.runInNewContext(source.slice(start, end), context);
  context.malSetAdminHint('member', false);
  assert.equal(context.malHasAdminHint('member'), true);
  context.malSetAdminHint('member', true);
  assert.equal(context.malHasAdminHint('member'), true);
});


test('INITIAL_SESSION restores authenticated navigation when getSession is delayed or fails', () => {
  const start = source.indexOf('function malRecoverInitialSession(');
  const end = source.indexOf('function malStartupView(', start);
  assert.ok(start >= 0 && end > start, 'initial auth recovery helper must exist');
  const calls = [];
  const deferred = [];
  const context = {
    window: { setTimeout: (fn) => { deferred.push(fn); return deferred.length; } },
    malStartupPending: true, malStartupMessage: 'Connexion non vérifiée.',
    malAuthBooted: false, me: null, mode: 'landing', tab: 'home', fresh: false,
    malUpdateProgressStep: (...args) => calls.push(['progress', ...args]),
    malUpdateProgressComplete: (...args) => calls.push(['complete', ...args]),
    restoreMalView: () => calls.push(['restore']),
    malRenderNavigation: () => calls.push(['navigation']),
    draw: (...args) => calls.push(['draw', ...args]),
    load: () => Promise.resolve(),
    malAttachPendingSignupAvatar: () => Promise.resolve(),
    loadChat: () => Promise.resolve(),
    console: { warn: () => {} }
  };
  vm.runInNewContext(source.slice(start, end), context);
  assert.equal(context.malRecoverInitialSession({ user: { id: 'member' } }), true);
  assert.equal(context.malStartupPending, false);
  assert.equal(context.malAuthBooted, true);
  assert.equal(context.me.id, 'member');
  assert.deepEqual(calls.filter(([name]) => ['restore', 'navigation', 'draw', 'load'].includes(name)), []);
  assert.equal(deferred.length, 1, 'UI and data work must be deferred until after the auth callback');
  deferred[0]();
  assert.ok(calls.some(([name]) => name === 'navigation'));
  assert.equal(context.malRecoverInitialSession({ user: { id: 'member' } }), false);
});

test('INITIAL_SESSION without a user releases startup into the signed-out screen', () => {
  const start = source.indexOf('function malRecoverInitialSession(');
  const end = source.indexOf('function malStartupView(', start);
  const calls = [];
  const deferred = [];
  const context = {
    window: { setTimeout: (fn) => { deferred.push(fn); return deferred.length; } },
    malStartupPending: true, malStartupMessage: 'Connexion non vérifiée.',
    malAuthBooted: false, me: null, mode: 'loading',
    malUpdateProgressStep: () => {}, malUpdateProgressComplete: () => {},
    draw: () => calls.push('draw')
  };
  vm.runInNewContext(source.slice(start, end), context);
  assert.equal(context.malRecoverInitialSession(null), true);
  assert.equal(context.malStartupPending, false);
  assert.equal(context.malAuthBooted, true);
  assert.equal(context.me, null);
  assert.equal(context.mode, 'loading');
  assert.deepEqual(calls, []);
  assert.equal(deferred.length, 1);
  deferred[0]();
  assert.equal(context.mode, 'landing');
  assert.deepEqual(calls, ['draw']);
});
