// The fight's words say what to do. "Hold fire" means stop shooting, so no line the player reads tells them to (2.45: the
// run-down, the coach line, the grab and the fire button's own label all said HOLD FIRE or HOLD for keep shooting).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const src = new URL('../src/', import.meta.url);
const strings = (file) => [...readFileSync(new URL(file, src), 'utf8').matchAll(/(['`])((?:\\.|(?!\1).)*)\1/g)].map((m) => m[2]);

test('no line the player reads says HOLD FIRE, or HOLD alone, for keep shooting', () => {
  const bad = [];
  for (const f of readdirSync(src).filter((f) => f.endsWith('.js'))) for (const s of strings(f)) if (/\bHOLD FIRE\b/.test(s) || s === 'HOLD') bad.push(`${f}: ${s}`);
  assert.deepEqual(bad, []);
});
