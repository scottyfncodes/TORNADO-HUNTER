// A letter for a fight, and the one thing that would have raised it. Since 2.40 the heaviest part is the damage it prevented. Pure: no DOM, no three.js (tests/grade.test.mjs).
// The weights and targets are GRADE in config.js. A grade is earned by destroying the storm; a wreck has none.
import { GRADE } from './config.js';

const clamp01 = (v) => Math.max(0, Math.min(1, v));
export const LETTERS = GRADE.letters.map(([l]) => l); // best first
export const rankOf = (l) => (l ? LETTERS.indexOf(l) : 99);
export const better = (a, b) => (rankOf(a) <= rankOf(b) ? a : b);

// what a fight was, in the numbers a grade reads (from Mission.result)
export function line(res) {
  const st = res.stats;
  return {
    time: res.time, hull: res.hull, hullMax: res.hullMax,
    acc: st.rounds ? st.fired / st.rounds : 0, rounds: st.rounds, fired: st.fired,
    crits: st.crits, crit: st.rounds ? st.crits / st.rounds : 0, close: st.close, // crit: the share of turret rounds that were critical, whatever the gun's rate of fire
    saved: res.hunt ? res.hunt.share : 1, // 2.40: the share of its potential damage the hunt prevented (a result from before 2.40 has none: it counts as all)
  };
}

// each part 0..1, from the raw number
function parts(L, id) {
  const par = GRADE.par[id], g = GRADE;
  return {
    time: clamp01((par * g.timeZero - L.time) / (par * (g.timeZero - 1))),
    hull: clamp01(L.hull / L.hullMax),
    acc: clamp01((L.acc - g.accZero) / (g.accFull - g.accZero)),
    crits: clamp01(L.crit / g.crit[id]),
    close: clamp01(L.close / g.close),
    saved: clamp01((L.saved - g.savedZero) / (g.savedFull - g.savedZero)),
  };
}
const total = (p) => Object.keys(GRADE.weights).reduce((s, k) => s + GRADE.weights[k] * p[k], 0) * 100;
const letterFor = (score) => GRADE.letters.find(([, min]) => score >= min - 1e-9)[0];

// the cheapest change that reaches the next letter, in the player's own units: "6% more crits for A". One thing if one thing
// can do it (the one that was closest); otherwise the two biggest levers together: "6 s faster and 4% more crits for A".
const UNIT = {
  time: (L, id, want) => { const par = GRADE.par[id], t = par * GRADE.timeZero - want * par * (GRADE.timeZero - 1); return [Math.max(1, Math.ceil(L.time - t)), (n) => `${n} s faster`]; },
  hull: (L, id, want) => [Math.max(1, Math.ceil(want * L.hullMax - L.hull)), (n) => `${n} more hull`],
  acc: (L, id, want) => { const a = GRADE.accZero + want * (GRADE.accFull - GRADE.accZero); return [Math.max(1, Math.ceil((a - L.acc) * 100)), (n) => `${n}% more accuracy`]; },
  crits: (L, id, want) => [Math.max(1, Math.ceil((want * GRADE.crit[id] - L.crit) * 100)), (n) => `${n}% more crits`],
  close: (L, id, want) => [Math.max(1, Math.ceil(want * GRADE.close - L.close)), (n) => `${n} more near miss${n === 1 ? '' : 'es'}`],
  saved: (L, id, want) => { const v = GRADE.savedZero + want * (GRADE.savedFull - GRADE.savedZero); return [Math.max(1, Math.ceil((v - L.saved) * 100)), (n) => `${n}% more damage prevented`]; },
};
function nudge(L, id, score, next) {
  const need = (GRADE.letters.find(([l]) => l === next)[1] - score) / 100, p = parts(L, id), w = GRADE.weights, keys = Object.keys(w);
  // one thing alone
  // the one that asks for the smallest share of what that part still had to give: the most within reach, not the heaviest
  const effort = (k) => need / w[k] / Math.max(1e-6, 1 - p[k]), one = keys.filter((k) => p[k] + need / w[k] <= 1 + 1e-9).sort((a, b) => effort(a) - effort(b));
  if (one.length) {
    const k = one[0], [n, say] = UNIT[k](L, id, p[k] + need / w[k]);
    if (k === 'close') return `${n} near miss${n === 1 ? '' : 'es'} short of ${next}`;
    return `${say(n)} for ${next}`;
  }
  // two together: one part taken all the way, and whatever a second has to make up. Of every pair that reaches it, the one that
  // asks least of the second (2.40: with six parts, the two with the most room are not always a pair that can do it)
  let pick = null;
  for (const k1 of keys) for (const k2 of keys) {
    if (k1 === k2) continue; const rest = need - (1 - p[k1]) * w[k1], second = p[k2] + Math.max(0, rest) / w[k2];
    if (second > 1 + 1e-9) continue; const cost = (1 - p[k1]) + (second - p[k2]); if (!pick || cost < pick.cost) pick = { k1, k2, second, cost };
  }
  if (pick) { const [n1, s1] = UNIT[pick.k1](L, id, 1), [n2, s2] = UNIT[pick.k2](L, id, pick.second); return `${s1(n1)} and ${s2(n2)} for ${next}`; }
  // three: the two with the most room taken all the way, and the third making up the rest
  const room = keys.map((k) => [k, (1 - p[k]) * w[k]]).sort((a, b) => b[1] - a[1]), [[k1, g1], [k2, g2], [k3]] = room, third = p[k3] + Math.max(0, need - g1 - g2) / w[k3];
  if (third > 1 + 1e-9) return `Faster, cleaner and sharper for ${next}`;
  const [n1, s1] = UNIT[k1](L, id, 1), [n2, s2] = UNIT[k2](L, id, 1), [n3, s3] = UNIT[k3](L, id, third);
  return `${s1(n1)}, ${s2(n2)} and ${s3(n3)} for ${next}`;
}

export function grade(res) {
  if (!res.won) return { letter: null, score: 0, hint: 'Destroy the storm to earn a grade' };
  const id = res.storm.id, L = line(res), score = total(parts(L, id)), letter = letterFor(score), i = LETTERS.indexOf(letter);
  return { letter, score: Math.round(score), line: L, hint: i === 0 ? 'Top grade: beat your time' : nudge(L, id, score, LETTERS[i - 1]) };
}
