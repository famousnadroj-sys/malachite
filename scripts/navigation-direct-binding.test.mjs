import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const source = readFileSync('app-core.js', 'utf8');
const start = source.indexOf('// Keep one click listener on the persistent navigation element');
const end = source.indexOf('function online(', start);
assert.ok(start >= 0 && end > start, 'persistent delegated navigation binder must exist');
const navigationSource = source.slice(start, end);

function createButton(key, disabled = false) {
  return {
    key,
    disabled,
    getAttribute(name) { return name === 'data-k' ? key : null; },
    closest(selector) { return selector === 'button[data-k]' ? this : null; }
  };
}
function createNav(buttons) {
  const handlers = {};
  return {
    __malStableNavigationBound: false,
    addEventListener(name, handler, capture) { handlers[name] = { handler, capture }; },
    contains(button) { return buttons.includes(button); },
    replaceButtons(next) { buttons = next; },
    click(button) {
      const event = {
        type: 'click', currentTarget: this, target: button,
        prevented: false, stopped: false,
        preventDefault() { this.prevented = true; },
        stopPropagation() { this.stopped = true; }
      };
      handlers.click.handler(event);
      return event;
    },
    handlers
  };
}
function setup(buttons, startupPending = false) {
  const calls = [];
  const nav = createNav(buttons);
  const context = {
    $: (id) => id === 'nav' ? nav : null,
    me: { id: 'member' },
    malStartupPending: startupPending,
    goTab: (key) => calls.push(key)
  };
  vm.runInNewContext(navigationSource, context);
  context.malBindStableNavigation();
  return { calls, nav, buttons, bind: context.malBindStableNavigation };
}

test('one persistent capture listener activates tabs and accepts child-element clicks', () => {
  const button = createButton('match');
  const { calls, nav } = setup([button]);
  assert.equal(Object.keys(nav.handlers).length, 1);
  assert.equal(nav.handlers.click.capture, true);
  const child = { closest(selector) { return selector === 'button[data-k]' ? button : null; } };
  const event = nav.click(child);
  assert.equal(event.prevented, true);
  assert.deepEqual(calls, ['match']);
});

test('the same listener works after draw replaces every navigation button', () => {
  const oldButton = createButton('home');
  const { calls, nav, bind } = setup([oldButton]);
  const freshButton = createButton('calls');
  nav.replaceButtons([freshButton]);
  bind();
  nav.click(freshButton);
  assert.deepEqual(calls, ['calls']);
  assert.equal(Object.keys(nav.handlers).length, 1);
});

test('startup, disabled admin, and non-navigation targets cannot activate tabs', () => {
  const disabled = createButton('adm', true);
  const ordinary = { closest() { return null; } };
  const first = setup([disabled]);
  first.nav.click(disabled);
  first.nav.click(ordinary);
  assert.deepEqual(first.calls, []);
  const pending = setup([createButton('match')], true);
  pending.nav.click(pending.buttons[0]);
  assert.deepEqual(pending.calls, []);
});
