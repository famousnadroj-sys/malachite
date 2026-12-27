import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const source = readFileSync('app-core.js', 'utf8');
const start = source.indexOf('function malSyncNavigationState()');
const end = source.indexOf('function online(', start);
assert.ok(start >= 0 && end > start, 'window and nav navigation delegates must exist');
const navigationSource = source.slice(start, end);

function button(key, disabled = false) {
  const listeners = {}; return { disabled, listeners, addEventListener: (type, fn) => { listeners[type] = fn; }, getAttribute: (name) => name === 'data-k' ? key : null };
}
function setup() {
  const handlers = {};
  const calls = [];
  const addHandler = (type, handler, capture) => { (handlers[type] ||= []).push({ handler, capture }); };
  const nav = { listeners: {}, contains: (el) => !!el && el.insideNav, addEventListener(type, fn) { this.listeners[type] = fn; }, querySelectorAll() { return []; } };
  const document = {
    addEventListener(type, handler, capture) { addHandler(type, handler, capture); }
  };
  const window = { __malStableNavigationBound: false, addEventListener(type, handler, capture) { addHandler(type, handler, capture); } };
  const context = {
    document, window, me: { id: 'member' }, malStartupPending: false,
    malMoreMenuOpen: false, malHandleMoreMenuClick() {}, malCloseMoreMenu() {},
    go: (key) => calls.push(key), $: () => nav,
    Date: { now: () => 1000 }
  };
  vm.runInNewContext(navigationSource, context);
  context.malBindStableNavigation();
  return { handlers, calls, context, nav, bind: context.malBindStableNavigation };
}
function event(type, target, extra = {}) {
  return { type, target, pointerType: 'touch', detail: 1, prevented: false, stopped: false,
    preventDefault() { this.prevented = true; }, stopPropagation() { this.stopped = true; }, stopImmediatePropagation() { this.immediateStopped = true; }, ...extra };
}

test('window capture resolves Android SVG/text taps and handles click before nav is recreated', () => {
  const { handlers, calls } = setup();
  assert.deepEqual(Object.keys(handlers), ['click', 'keydown']);
  assert.equal(handlers.click.length, 2);
  assert.equal(handlers.click[0].capture, true);
  assert.equal(handlers.click[1].capture, true);
  const tab = button('match'); tab.insideNav = true;
  const target = { closest: (selector) => selector === 'nav#nav button[data-k]' ? tab : null };
  handlers.click[0].handler(event('click', target, { composedPath: () => [target, tab] }));
  assert.deepEqual(calls, ['match']);
});

test('window listener survives replacement of nav and tab buttons', () => {
  const { handlers, calls, bind } = setup();
  const tab = button('calls'); tab.insideNav = true;
  bind();
  handlers.click[0].handler(event('click', { closest: () => tab }, { detail: 0, composedPath: () => [tab] }));
  assert.deepEqual(calls, ['calls']);
  assert.equal(handlers.click.length, 2);
  assert.equal(handlers.keydown.length, 1);
});

test('live nav has a direct delegated fallback when the host drops window capture', () => {
  const { nav, calls } = setup();
  const tab = button('search'); tab.insideNav = true;
  nav.listeners.click(event('click', { closest: () => tab }, { composedPath: () => [] }));
  assert.deepEqual(calls, ['search']);
});

test('startup, disabled admin and outside clicks are ignored', () => {
  const { handlers, calls, context } = setup();
  const disabled = button('adm', true); disabled.insideNav = true;
  handlers.click[0].handler(event('click', { closest: () => disabled }, { detail: 0, composedPath: () => [disabled] }));
  context.malStartupPending = true;
  const active = button('home'); active.insideNav = true;
  handlers.click[0].handler(event('click', { closest: () => active }, { detail: 0, composedPath: () => [active] }));
  context.malStartupPending = false;
  handlers.click[0].handler(event('click', { closest: () => null }, { detail: 0, composedPath: () => [] }));
  assert.deepEqual(calls, []);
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
    malAuthBooted: false, malAuthRevision: 0, me: null, mode: 'landing', tab: 'home', fresh: false,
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
    malAuthBooted: false, malAuthRevision: 0, me: null, mode: 'loading',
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


test('navigation buttons are reused when switching tabs and rerendering pages', () => {
  const start = source.indexOf('function malRenderNavigation(){');
  const end = source.indexOf('var MAL_VIEW_STATE_KEY', start);
  assert.ok(start >= 0 && end > start, 'navigation renderer must exist');
  let writes = 0;
  const buttons = [];
  const nav = {
    setAttribute() {},
    querySelectorAll() { return buttons; },
    get innerHTML() { return ''; },
    set innerHTML(html) {
      writes++;
      buttons.splice(0, buttons.length);
      for (const match of html.matchAll(/<button[^>]*data-k="([^"]+)"([^>]*)>/g)) {
        const attrs = match[2] || '';
        const classes = new Set(/class="([^"]*)"/.exec(match[0])?.[1].split(/\s+/).filter(Boolean) || []);
        const attributes = { 'data-k': match[1] };
        buttons.push({
          disabled: /\bdisabled(?:\\s|=|$)/.test(attrs),
          getAttribute(name) { return attributes[name] ?? null; },
          setAttribute(name, value) { attributes[name] = value; },
          classList: {
            toggle(name, enabled) { if (enabled) classes.add(name); else classes.delete(name); },
            contains(name) { return classes.has(name); }
          }
        });
      }
    }
  };
  const context = {
    $: () => nav, malStartupPending: false, me: { id: 'member' },
    malAdminAuthorized: false, malHasAdminHint: () => false,
    malMoreMenuOpen: false,
    tab: 'home', ico: () => '<svg></svg>', bdg: () => '',
    malBindStableNavigation() {},
    malSyncNavigationState() {
      for (const button of buttons) {
        const active = button.getAttribute('data-k') === context.tab;
        button.classList.toggle('on', active);
        button.setAttribute('aria-current', active ? 'page' : 'false');
        button.setAttribute('aria-pressed', active ? 'true' : 'false');
      }
    }
  };
  vm.runInNewContext(source.slice(start, end), context);
  context.malRenderNavigation();
  const originalButtons = buttons.slice();
  context.tab = 'match';
  context.malRenderNavigation();
  assert.equal(writes, 1, 'same navigation must not be rebuilt on each page render');
  assert.equal(buttons.length, 6);
  assert.equal(buttons[5].getAttribute('data-k'), 'more');
  assert.ok(buttons.every((button, index) => button === originalButtons[index]), 'button DOM identities must remain stable');
  assert.equal(buttons[0].classList.contains('on'), false);
  assert.equal(buttons[1].classList.contains('on'), true);
  assert.equal(buttons[1].getAttribute('aria-current'), 'page');
});

test('returning to an already-open chat still reaches shared navigation finalization', () => {
  const start = source.indexOf('function go(t,forceRefresh){');
  const end = source.indexOf("\nsb.auth.onAuthStateChange", start);
  assert.ok(start >= 0 && end > start, 'the shared navigation lifecycle must exist');
  const goSource = source.slice(start, end);
  assert.match(goSource, /if\(open\)refreshTask=refreshTask\.catch/);
  assert.doesNotMatch(goSource, /if\(open\)return refreshTask\.catch/);
  assert.match(goSource, /finally\(function\(\)/);
});
