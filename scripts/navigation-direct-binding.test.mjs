import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const source = readFileSync('app-core.js', 'utf8');
const start = source.indexOf('// Bind the handlers to each freshly rendered tab button.');
const end = source.indexOf('function online(', start);
assert.ok(start >= 0 && end > start, 'direct navigation binder must exist');
const navigationSource = source.slice(start, end);

function createButton(key) {
  const handlers = {};
  return {
    key,
    __malDirectNavigationBound: false,
    getAttribute(name) { return name === 'data-k' ? key : null; },
    addEventListener(name, handler, options) { handlers[name] = { handler, options }; },
    fire(name, props = {}) {
      const event = {
        type: name,
        currentTarget: this,
        pointerType: props.pointerType || 'touch',
        detail: props.detail ?? 1,
        prevented: false,
        stopped: false,
        preventDefault() { this.prevented = true; },
        stopPropagation() { this.stopped = true; }
      };
      handlers[name].handler(event);
      return event;
    },
    handlers
  };
}
function setup(buttons) {
  let now = 1000;
  const calls = [];
  const nav = { querySelectorAll() { return buttons; } };
  const context = {
    $: (id) => id === 'nav' ? nav : null,
    me: { id: 'member' },
    malStartupPending: false,
    goTab: (key) => calls.push(key),
    Date: { now: () => now }
  };
  vm.runInNewContext(navigationSource, context);
  context.malBindStableNavigation();
  return { calls, setNow(value) { now = value; } };
}

test('direct touch/pointer/click handlers activate once per physical tap', () => {
  const button = createButton('match');
  const { calls } = setup([button]);
  assert.deepEqual(Object.keys(button.handlers).sort(), ['click', 'pointerup', 'touchend']);
  assert.equal(button.handlers.touchend.options.passive, false);
  button.fire('pointerup', { pointerType: 'touch' });
  button.fire('touchend');
  button.fire('click', { detail: 1 });
  assert.deepEqual(calls, ['match']);
});

test('touchend fallback and keyboard click work independently', () => {
  const touch = createButton('calls');
  const keyboard = createButton('rdv');
  const { calls, setNow } = setup([touch, keyboard]);
  touch.fire('touchend');
  setNow(2000);
  keyboard.fire('click', { detail: 0 });
  assert.deepEqual(calls, ['calls', 'rdv']);
});

test('newly rendered buttons are rebound and startup taps are ignored', () => {
  const button = createButton('search');
  const { calls } = setup([button]);
  button.__malDirectNavigationBound = false;
  button.handlers = {};
  // A fresh render creates a new button object and invokes the same binder.
  const fresh = createButton('search');
  const { calls: freshCalls } = setup([fresh]);
  fresh.fire('pointerup', { pointerType: 'touch' });
  assert.deepEqual(freshCalls, ['search']);
  assert.deepEqual(calls, []);
});
