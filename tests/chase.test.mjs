// 2.39: the forecast's materials are kept for the session (src/chase.js forecastMaterial), so their shader programs are not
// released and rebuilt every fight; a fight's changes to them must not reach the next fight. Under Node: node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import { Chase } from '../src/chase.js';

const stubMission = () => ({ G: { scene: { add() {}, remove() {} }, world: { heightAt: () => 0 } } });

test('the forecast materials are kept between fights, and each fight starts them as they were made', () => {
  const a = new Chase(stubMission()), made = [a.fmat, a.bmat].map((m) => JSON.stringify(m.toJSON()));
  let freed = 0; for (const m of [a.fmat, a.bmat]) m.addEventListener('dispose', () => freed++);
  // a fight fades them, and anything else it might touch
  a.fmat.opacity = 0.07; a.bmat.opacity = 0.02; a.fmat.color.set('#00ff00'); a.bmat.transparent = false; a.fmat.depthWrite = true;
  a.dispose(); assert.equal(freed, 0, 'a fight does not free them');
  const b = new Chase(stubMission());
  assert.ok(b.fmat === a.fmat && b.bmat === a.bmat, 'the next fight has the same two materials');
  assert.deepEqual([b.fmat, b.bmat].map((m) => JSON.stringify(m.toJSON())), made, 'and they are as they were made');
  assert.equal(b.fmat.opacity, 0.8); assert.equal(b.bmat.opacity, 0.5);
  assert.notEqual(b.fmat, b.bmat, 'the dashes and the beam keep their own materials');
  b.dispose();
});
