// 2.46: ?playtest. A fight record for playing on a real phone: the numbers a fight left, as plain text the player sends back from
// the results screen (Copy fight record: the share sheet, else the clipboard; it never leaves the device any other way). With it,
// grades and coach text are calibrated from human fights, not only the scripted ones of tests/fullfight.mjs. Off unless the
// address carries ?playtest; then the results screen shows the button. Pure: no DOM, no three.js (tests/playtest.test.mjs).
// docs/PLAYTEST.md is what to play and what to look for.

export const BUILD = '2.46';
export const STEPS = ['chase', 'weaken', 'restrain', 'dorothy', 'kill']; // the hunt's five phases, as Mission.step names them

const pct = (n, d) => (d ? `${Math.round((100 * n) / d)}%` : '-');
const s1 = (t) => (t || 0).toFixed(1);

// res: Mission.result; g: grade(res); ctx: { rig, when (a Date), device: { w, h, dpr, touch, low, scale, ua } }
export function fightRecord(res, g, ctx = {}) {
  const st = res.stats, d = ctx.device || {}, H = res.hunt, sp = res.spent || {}, R = res.rows || {};
  const when = ctx.when instanceof Date && !isNaN(ctx.when) ? ctx.when.toISOString().slice(0, 16).replace('T', ' ') + ' UTC' : '-';
  const out = [
    `TORNADO HUNTER fight record · build ${BUILD} · ${when}`,
    `${res.storm.name}${res.rematch ? ' (rematch)' : ''} · ${ctx.rig || '-'}${res.daily ? ` · daily ${res.daily}` : ''}`,
    res.won ? `WON in ${s1(res.time)} s · grade ${g && g.letter ? `${g.letter} (${g.score})` : '-'}${g && g.hint ? ` · ${g.hint}` : ''}`
      : `WRECKED at ${s1(res.time)} s · in ${res.lostIn || '-'} · at the ${res.lostOn === 'gun' ? 'gun' : 'wheel'}${res.reason && res.reason !== 'wrecked' ? ` · ${res.reason}` : ''}`,
    `phases (s): ${STEPS.map((k) => `${k} ${s1(sp[k])}`).join(' · ')}`,
    `hull ${pct(res.hull, res.hullMax)} (${Math.round(res.hull)}/${res.hullMax})`,
    `accuracy ${pct(st.fired, st.rounds)} (${st.fired}/${st.rounds}) · crits ${pct(st.crits, st.rounds)} (${st.crits}) · near misses ${st.close}`,
    `saved ${H ? pct(H.share, 1) : '-'}${H ? ` · towns turned ${st.turned || 0}` : ''} · grabbed ${st.grabs || 0} (freed ${st.freed || 0}) · cut-offs ${st.intercepts || 0} · air ${s1(st.airtime)} s`,
    `rows: ${['chase', 'guns', 'harpoon', 'dorothy', 'kill'].map((k) => `${k} ${(R[k] || []).join('') || '-'}`).join(' · ')}`,
    `device: ${d.w || '?'}x${d.h || '?'} @${d.dpr || '?'}x · ${d.touch ? 'touch' : 'keys'}${d.low ? ' · low tier' : ''}${d.scale ? ` · scale ${d.scale.toFixed(2)}` : ''}${d.ua ? ` · ${d.ua}` : ''}`,
  ];
  return out.join('\n');
}

// the phone, in a few words: enough to tell an iPhone 13 mini from a 17 Pro Max with the size, not the whole user agent
export function deviceName(ua = '') {
  const ios = /iPhone|iPad|iPod/.exec(ua), v = /OS (\d+)[_.](\d+)/.exec(ua);
  if (ios) return `${ios[0]} iOS ${v ? `${v[1]}.${v[2]}` : '?'}${/CriOS/.test(ua) ? ' Chrome' : /FxiOS/.test(ua) ? ' Firefox' : ''}`;
  const a = /Android (\d+)/.exec(ua); if (a) return `Android ${a[1]}`;
  return /Mac OS X/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : /Linux/.test(ua) ? 'Linux' : '';
}
