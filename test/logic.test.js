import test from 'node:test';
import assert from 'node:assert/strict';
import { TIERS, draw, serial } from '../src/tiers.js';
import { DURATION, crossings, ease, timeAt } from '../src/motion.js';
import { code39 } from '../src/barcode.js';

test('las probabilidades suman 100 y cada número cae en su nivel', () => {
  assert.equal(TIERS.reduce((s, t) => s + t.weight, 0), 100);
  const count = {};
  for (let i = 0; i < 100; i++) count[draw(i).id] = (count[draw(i).id] ?? 0) + 1;
  for (const t of TIERS) assert.equal(count[t.id], t.weight);
});

test('el sorteo real respeta las probabilidades', () => {
  const n = 100_000, count = {};
  for (let i = 0; i < n; i++) { const { id } = draw(); count[id] = (count[id] ?? 0) + 1; }
  for (const t of TIERS) assert.ok(Math.abs(count[t.id] / n - t.weight / 100) < 0.01, t.id);
});

test('timeAt es la inversa de ease y los ticks van en orden', () => {
  for (const x of [0.1, 0.3, 0.5, 0.8]) assert.ok(Math.abs(timeAt(ease(x)) - x) < 1e-4);
  const times = crossings(6.5, 51.4);
  assert.equal(times.length, 45);
  times.forEach((t, i) => assert.ok(t > (times[i - 1] ?? 0) && t < DURATION));
});

test('serie con formato fijo y codificable en Code 39', () => {
  const s = serial();
  assert.match(s, /^LC-[2-9A-HJ-NP-Z]{6}$/);
  assert.equal(code39(s).bars.length, 11 * 5);
});
