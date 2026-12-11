// ?playtest's fight record (src/playtest.js): every number a human fight is calibrated from is in it, and it reads a wreck too
import test from 'node:test';
import assert from 'node:assert/strict';
import { fightRecord, deviceName, STEPS } from '../src/playtest.js';
import { grade } from '../src/grade.js';
import { STORMS } from '../src/config.js';

const pete = STORMS.find((s) => s.id === 'pete');
const fight = (over = {}) => ({
  won: true, reason: 'killed', storm: pete, rematch: 0, daily: null, time: 161.24, hull: 52, hullMax: 100,
  stats: { rounds: 640, fired: 90, crits: 11, close: 6, turned: 1, grabs: 2, freed: 1, intercepts: 3, airtime: 2.46 },
  hunt: { share: 0.49 }, rows: { chase: ['y', 'r'], guns: ['r', 'r'], harpoon: ['g'], dorothy: ['g'], kill: ['g'] },
  spent: { chase: 40.04, weaken: 60.2, restrain: 21, dorothy: 10, kill: 30 }, lostIn: 'kill', lostOn: 'gun', ...over,
});
const device = { w: 402, h: 874, dpr: 3, touch: true, low: false, scale: 1.5, ua: 'iPhone iOS 26.1' };

test('a won fight: grade, phase times, the grade\'s numbers, the rows and the phone', () => {
  const res = fight(), g = grade(res), t = fightRecord(res, g, { rig: 'The Mule', when: new Date(Date.UTC(2026, 11, 11, 14, 3)), device });
  assert.match(t, /^TORNADO HUNTER fight record · build \d+\.\d+ · 2026-12-11 14:03 UTC$/m);
  assert.match(t, /^Skinny Pete · The Mule$/m);
  assert.ok(t.includes(`WON in 161.2 s · grade ${g.letter} (${g.score}) · ${g.hint}`));
  assert.match(t, /phases \(s\): chase 40\.0 · weaken 60\.2 · restrain 21\.0 · dorothy 10\.0 · kill 30\.0/);
  assert.match(t, /hull 52% \(52\/100\)/);
  assert.match(t, /accuracy 14% \(90\/640\) · crits 2% \(11\) · near misses 6/);
  assert.match(t, /saved 49% · towns turned 1 · grabbed 2 \(freed 1\) · cut-offs 3 · air 2\.5 s/);
  assert.match(t, /rows: chase yr · guns rr · harpoon g · dorothy g · kill g/);
  assert.match(t, /device: 402x874 @3x · touch · scale 1\.50 · iPhone iOS 26\.1/);
  for (const k of STEPS) assert.ok(t.includes(`${k} `), k);
});

test('a wreck: where it was lost, no grade, nothing missing is invented', () => {
  const res = fight({ won: false, reason: 'wrecked', hull: 0, hunt: null, spent: undefined, rows: undefined, lostIn: 'weaken', lostOn: 'drive', stats: { rounds: 0, fired: 0, crits: 0, close: 0 } });
  const t = fightRecord(res, grade(res), {});
  assert.match(t, /^WRECKED at 161\.2 s · in weaken · at the wheel$/m);
  assert.match(t, /accuracy - \(0\/0\) · crits - \(0\)/);
  assert.match(t, /^saved - · grabbed 0/m);
  assert.match(t, /phases \(s\): chase 0\.0 ·/);
  assert.match(t, /rows: chase - · guns -/);
  assert.match(t, /build [\d.]+ · -$/m);
  assert.doesNotMatch(t, /undefined|NaN/);
});

test('the phone in a few words', () => {
  assert.equal(deviceName('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'), 'iPhone iOS 18.0');
  assert.equal(deviceName('Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/126.0 Mobile/15E148 Safari/604.1'), 'iPhone iOS 17.5 Chrome');
  assert.equal(deviceName('Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36'), 'Android 14');
  assert.equal(deviceName(''), '');
});
