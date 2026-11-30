import { test } from 'node:test';
import assert from 'node:assert/strict';
import { installMode } from '../web/install-mode.js';

const iphone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)';
const mac = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)';
const android = 'Mozilla/5.0 (Linux; Android 14)';
const mode = (options) => installMode({ installed: false, hasPrompt: false, userAgent: android, maxTouchPoints: 5, ...options });

test('uses the browser prompt when one is offered', () => {
  assert.equal(mode({ hasPrompt: true }), 'prompt');
});

test('shows steps on iPhone and iPad', () => {
  assert.equal(mode({ userAgent: iphone }), 'ios-steps');
  assert.equal(mode({ userAgent: mac, maxTouchPoints: 5 }), 'ios-steps');
});

test('hides when it cannot help', () => {
  assert.equal(mode({}), null);
  assert.equal(mode({ userAgent: mac, maxTouchPoints: 0 }), null);
});

test('hides once installed', () => {
  assert.equal(mode({ installed: true, hasPrompt: true }), null);
  assert.equal(mode({ installed: true, userAgent: iphone }), null);
});
