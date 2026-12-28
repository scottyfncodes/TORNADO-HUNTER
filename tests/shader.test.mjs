// Shaders ask nothing the language does not answer (2.48.1): pow() of a negative is undefined in GLSL. The machine that runs the
// tests gives a number, an iPhone's GPU gives NaN: a black wall at the foot of every funnel, from 2.47. Every pow() in a shader has a
// base that cannot be negative, in sight. (tests/strict.mjs looks at the picture itself, with the rest of what is undefined.)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const SRC = new URL('../src/', import.meta.url), files = fs.readdirSync(SRC).filter((f) => f.endsWith('.js'));
const base = (s, i) => { let d = 0, j = i; for (; j < s.length; j++) { const c = s[j]; if (c === '(') d++; else if (c === ')') d--; else if (c === ',' && d === 0) break; } return s.slice(i, j).trim(); };
const SAFE = [/^max\(.*,\s*0\.0\)$/, /^max\(0\.0,.*\)$/, /^(aT|h)$/ /* attributes that run 0 to 1 */, /^1\.0-rim$/ /* rim is one minus a clamp */];
export const bare = (s) => [...s.matchAll(/(?<![\w.])pow\(/g)].map((m) => base(s, m.index + 4)).filter((b) => !SAFE.some((r) => r.test(b)));
test('no shader raises what may be negative to a power', () => {
  let n = 0; for (const f of files) { const s = fs.readFileSync(new URL(f, SRC), 'utf8'); n += [...s.matchAll(/(?<![\w.])pow\(/g)].length; assert.deepEqual(bare(s), [], f); }
  assert.ok(n >= 5, `only ${n} found: is it still reading the shaders?`);
});
test('and it would have caught the ones that shipped', () => { assert.deepEqual(bare('pow(v,uPow) + pow((q.y-0.2)/0.3,2.0) + pow(max(v,0.0),uPow) + Math.pow(a, 2)'), ['v', '(q.y-0.2)/0.3']); });
