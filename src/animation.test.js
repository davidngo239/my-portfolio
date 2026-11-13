import { test } from 'node:test';
import assert from 'node:assert/strict';
import { blinkScale, windAngle } from './animation.js';
test('eyes close briefly and reopen without negative scale', () => {
  assert.ok(blinkScale(0.09) < 0.1);
  assert.equal(blinkScale(1), 1);
  assert.ok(Math.abs(blinkScale(4.79) - blinkScale(0.09)) < 1e-10);
  for (let t = 0; t < 20; t += 0.01) assert.ok(blinkScale(t) >= 0.06 && blinkScale(t) <= 1);
});
test('wind stays bounded and varies by strand', () => {
  for (let t = 0; t < 20; t += 0.1) assert.ok(Math.abs(windAngle(t)) <= 0.0455);
  assert.notEqual(windAngle(1, 0), windAngle(1, 2));
});
