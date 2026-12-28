// Title, headquarters, results and pause. Plain DOM, built from the tables in config.js.
import { STORMS, RIGS, CREW, GADGETS, UPGRADES, PALETTE, FEEL, rankFor, upgradeFx, efLabel } from './config.js';
import { TOWNS } from './world.js';
import { save, crewOf, tapCrew, CREW_LEADS } from './save.js';
import { dayKey, dailyFor, liveStreak, shareText, clock } from './daily.js';
import { money } from './hunt.js';
import { fightRecord, deviceName } from './playtest.js';

const $ = (id) => document.getElementById(id);
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }

export function stormOpen(def) { const i = STORMS.indexOf(def); return i === 0 || !!save.s.kills[STORMS[i - 1].id]; }
export function nextStorm() { return STORMS.find((s) => stormOpen(s) && !save.s.kills[s.id]) || STORMS[STORMS.length - 1]; }

// 2.43: why you were wrecked, and the one thing to do about it, from where it happened (until 2.43 it still described the
// 2.41 turret: "get inside the danger zone and the turret is yours")
export function wreckAdvice(res) {
  const by = res.dmgBy || { close: 0, far: 0 }, close = by.close > by.far;
  if (res.lostOn === 'gun') return 'On the turret, shoot down the ringed piece before it lands, rockets for cars and tractors. Or tap DRIVE and steer off the magenta circles yourself.';
  switch (res.lostIn) {
    case 'chase': return close ? 'You only need to be near enough to harpoon it: the ring on the ground. Fire as you cross it, and keep off its foot.' : 'Steer off the magenta circles: that is where what it throws comes down. Close in when it slows to tear something up.';
    case 'hold': return 'Take the wide way round to the beacon on its far side, clear of its arms, and harpoon it the moment its arm drops.';
    case 'weaken': return close ? 'Too close. The ring is its reach: inside it, it swipes and slams. Hold FIRE from outside the ring, and give it everything when it is open.' : 'Steer off the magenta circles while you hold FIRE. Outside the ring it can only throw, and every throw leaves it open.';
    case 'dorothy': return 'Keep the bus out of the magenta: that is where its wall will be when it lunges. Then deploy on the green.';
    default: return 'Steer off the magenta circles: that is where it hits.';
  }
}

export class UI {
  constructor(G) {
    this.G = G; this.tab = 'storms';
    this.screens = { title: $('title'), hq: $('hq'), results: $('results'), pause: $('pause') };
    const click = (id, fn) => $(id).addEventListener('click', () => { G.audio.unlock(); G.audio.ui(); fn(); });
    click('btn-start', () => (save.firstRun() ? G.startMission(STORMS[0], { coach: true }) : this.show('hq')));
    click('btn-hq', () => this.show('hq'));
    click('btn-daily', () => G.startDaily('scored')); // spends today's scored attempt, or practice once it is spent
    $('res-share').addEventListener('click', () => { G.audio.unlock(); G.audio.ui(); this.share(); });
    $('res-record').addEventListener('click', () => { G.audio.unlock(); G.audio.ui(); this.record(); });
    click('btn-roll', () => { const def = STORMS.find((s) => s.id === save.s.loadout.storm) || STORMS[0]; G.startMission(def, { rematch: save.s.loadout.rematch && save.s.kills[def.id] ? 1 : 0, coach: !save.s.kills.pete }); });
    click('btn-pause', () => G.setPaused(true));
    click('p-resume', () => G.setPaused(false));
    click('p-restart', () => G.restart());
    click('p-quit', () => G.toHQ());
    // one button, three settings: everything, everything but the music, nothing
    click('p-sound', () => { const st = save.s.settings; if (st.mute) { st.mute = false; st.music = true; } else if (st.music) st.music = false; else st.mute = true; save.write(); G.audio.setMuted(st.mute); G.audio.setMusic(st.music); this.syncSettings(); });
    click('p-calm', () => { save.s.settings.calm = !save.s.settings.calm; save.write(); G.fx.calm = save.s.settings.calm; document.body.classList.toggle('calm', G.fx.calm); this.syncSettings(); });
    for (const t of document.querySelectorAll('.tab')) t.addEventListener('click', () => { G.audio.ui(); this.tab = t.dataset.tab; this.renderHQ(); });
    this.syncSettings();
    const t0 = Date.now(), tape = $('tape'), pad = (n) => String(n).padStart(2, '0'); // the camcorder's clock runs from 16:42:07 while the title is up
    setInterval(() => { if (!document.body.classList.contains('on-title')) return; const s = 60127 + Math.floor((Date.now() - t0) / 1000); tape.textContent = `TAPE 03 · ${pad(Math.floor(s / 3600) % 24)}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`; }, 1000);
  }
  syncSettings() {
    const st = save.s.settings; $('p-sound').textContent = st.mute ? 'Sound off' : st.music ? 'Sound on' : 'Sound on, music off'; $('p-sound').setAttribute('aria-pressed', String(!st.mute));
    $('p-calm').textContent = st.calm ? 'Screen shake off' : 'Screen shake on'; $('p-calm').setAttribute('aria-pressed', String(!st.calm));
  }
  show(name) {
    for (const k in this.screens) this.screens[k].hidden = k !== name;
    document.body.classList.toggle('on-title', name === 'title'); // the camcorder's overlay (2.29)
    if (name === 'title') { const first = save.firstRun(); $('btn-start').textContent = first ? 'Start the chase' : 'Play'; $('btn-hq').hidden = true; $('title-hint').textContent = first ? 'Hold to drive. Slide to steer. It is as fast as you: catch it when it slows to tear something up.' : `${rankFor(save.s.bands)} · ${Math.round(save.s.data)} Data banked`; }
    if (name === 'title') this.renderDaily();
    if (name === 'hq' && this.nextTab) { this.tab = this.nextTab; this.nextTab = null; } // a blueprint just recovered: open where it is built
    if (name === 'hq') { save.s.loadout.crew = crewOf(save.s.loadout.crew, CREW.map((c) => c.id)); if (!stormOpen(STORMS.find((s) => s.id === save.s.loadout.storm) || STORMS[0])) save.s.loadout.storm = 'pete'; this.renderHQ(); }
    this.G.onScreen(name);
    const focus = { title: 'btn-start', hq: 'btn-roll', results: 'res-primary', pause: 'p-resume' }[name]; if (focus && !this.G.input.usingTouch) $(focus).focus({ preventScroll: true });
  }
  hide() { for (const k in this.screens) this.screens[k].hidden = true; document.body.classList.remove('on-title'); }

  // ---- headquarters ----
  renderHQ() {
    const s = save.s, body = $('hq-body'); body.textContent = ''; body.scrollTop = 0;
    for (const t of document.querySelectorAll('.tab')) t.setAttribute('aria-selected', String(t.dataset.tab === this.tab));
    // a dot on a tab with something the data in hand will build (2.25)
    const canRig = RIGS.some((r) => !s.owned[r.id] && (!r.needs || s.kills[r.needs]) && s.data >= r.price), canUp = UPGRADES.some((u) => s.upgrades[u.id] < u.prices.length && s.data >= u.prices[s.upgrades[u.id]]);
    for (const t of document.querySelectorAll('.tab')) { const on = (t.dataset.tab === 'rig' && canRig) || (t.dataset.tab === 'shop' && canUp); t.classList.toggle('dot', on); t.setAttribute('aria-description', on ? 'Something to build' : ''); }
    $('hq-data').textContent = Math.round(s.data); $('hq-rank').textContent = rankFor(s.bands);
    this['tab_' + this.tab](body, s);
    const L = s.loadout, storm = STORMS.find((x) => x.id === L.storm), rig = RIGS.find((x) => x.id === L.rig), lo = $('hq-loadout'); lo.textContent = '';
    const add = (label, val) => { lo.append(label + ' '); lo.appendChild(el('b', '', val)); lo.append('  ·  '); };
    add('Storm', storm.name + (L.rematch && s.kills[storm.id] ? ' +1' : '')); add('Rig', rig.name); add('Crew', L.crew.length ? L.crew.map((c) => CREW.find((x) => x.id === c).name.split(' ')[0]).join(' + ') : 'none leading');
    lo.lastChild && lo.removeChild(lo.lastChild);
  }
  card(title, text, opts = {}) {
    const c = el(opts.static ? 'div' : 'button', 'card' + (opts.sel ? ' sel' : '') + (opts.locked ? ' locked' : '')); if (!opts.static) { c.type = 'button'; c.setAttribute('aria-pressed', String(!!opts.sel)); if (opts.locked) c.setAttribute('aria-disabled', 'true'); }
    const meta = el('div', 'meta'); (opts.tags || []).forEach(([cls, t]) => meta.appendChild(el('span', 'tag ' + cls, t))); if (meta.children.length) c.appendChild(meta);
    c.appendChild(el('h3', '', title)); if (text) c.appendChild(el('p', '', text));
    if (opts.art) { const im = el('img', 'art'); im.alt = ''; im.decoding = 'async'; im.width = 480; im.height = 300; if (typeof opts.art === 'string') im.src = opts.art; else opts.art(im); c.classList.add('has-art'); c.prepend(im); } // 2.47: a picture of what the card is about
    if (opts.sel) c.appendChild(el('span', 'pick', opts.pickLabel || 'Selected'));
    if (opts.onClick && !opts.locked) c.addEventListener('click', () => { if (opts.onClick() === false) { this.G.audio.deny(); return; } this.G.audio.ui(); save.write(); this.renderHQ(); }); // onClick false: refused, nothing changed
    if (opts.locked && !opts.static) c.addEventListener('click', () => this.G.audio.deny());
    return c;
  }
  tab_storms(body, s) {
    const wrap = el('div', 'storm-wrap'), list = el('div', 'storm-list');
    for (const def of STORMS) {
      const open = stormOpen(def), beaten = !!s.kills[def.id], sel = s.loadout.storm === def.id;
      const tags = [['tag-ef', 'EF' + def.ef], ['', def.type], ['', Math.round(def.run * 2.237 / 5) * 5 + ' mph'], ['tag-pay', '+' + def.pay + ' data']]; if (def.night) tags.splice(2, 0, ['tag-night', 'Night']); if (beaten) tags.push(['tag-ok', 'Beaten ×' + s.kills[def.id]]); if (!open) tags.push(['tag-lock', 'Beat ' + STORMS[STORMS.indexOf(def) - 1].name]);
      const c = this.card(def.name, open ? `${def.blurb} ${def.habit}` : 'Not on the radar yet.', { sel, locked: !open, tags, art: `ui/storms/${def.id}.webp`, onClick: () => { s.loadout.storm = def.id; } });
      list.appendChild(c);
      if (sel && beaten) { const r = el('button', 'rematch', s.loadout.rematch ? 'Rematch at ' + efLabel(def.ef + 1) + ': on' : 'Rematch at ' + efLabel(def.ef + 1) + ': off'); r.type = 'button'; r.setAttribute('aria-pressed', String(!!s.loadout.rematch)); r.addEventListener('click', () => { this.G.audio.ui(); s.loadout.rematch = !s.loadout.rematch; save.write(); this.renderHQ(); }); list.appendChild(r); }
    }
    const radar = el('div', 'radar'), cv = el('canvas'); cv.width = cv.height = 384; radar.appendChild(cv); radar.appendChild(el('span', 'lbl', 'Radar')); this.drawRadar(cv, s.loadout.storm);
    wrap.appendChild(list); wrap.appendChild(radar); body.appendChild(wrap);
  }
  drawRadar(cv, stormId) {
    const c = cv.getContext('2d'), map = this.G.world.mapCanvas, S = 384, X = (w) => (w + 1536) / 3072 * S;
    c.drawImage(map, 0, 0, S, S); c.fillStyle = 'rgba(14,27,29,0.62)'; c.fillRect(0, 0, S, S);
    c.strokeStyle = 'rgba(98,245,140,0.22)'; c.lineWidth = 1; for (let r = 48; r < 300; r += 48) { c.beginPath(); c.arc(S / 2, S / 2, r, 0, 6.283); c.stroke(); }
    const def = STORMS.find((s) => s.id === stormId), start = { pete: [808, -770], agnes: [-720, 728], sisters: [216, 720], midnight: [-728, -720] }[stormId], sx = start[0], sz = start[1];
    for (const k in TOWNS) { const tn = TOWNS[k]; c.fillStyle = 'rgba(243,236,216,0.55)'; c.fillRect(X(tn.x) - 4, X(tn.z) - 4, 8, 8); }
    const col = [PALETTE.signal, PALETTE.primary, PALETTE.accent]; [18, 12, 6].forEach((r, i) => { c.fillStyle = col[i]; c.beginPath(); c.arc(X(sx), X(sz), r, 0, 6.283); c.fill(); });
    c.font = '700 15px "Barlow Semi Condensed", sans-serif'; c.fillStyle = PALETTE.text; c.textAlign = 'center'; c.fillText(def.name.toUpperCase(), X(sx), X(sz) - 26);
  }
  // 2.47: a rig's portrait on its card (G.rigPortrait: the real model). Each is rendered once and kept; one a frame, so opening the tab never hitches
  rigArt(id) { return (im) => { const q = this.artQ = this.artQ || []; q.push([im, id]); if (q.length > 1) return; const next = () => { const [i, r] = q[0]; if (i.isConnected && this.G.rigPortrait) i.src = this.G.rigPortrait(r); q.shift(); if (q.length) requestAnimationFrame(next); }; requestAnimationFrame(next); }; }
  tab_rig(body, s) {
    const stat = (c, label, v) => { c.appendChild(el('span', '', label)); const b = el('div', 'bar'), i = el('i'); i.style.width = Math.round(Math.min(1, v) * 100) + '%'; b.appendChild(i); c.appendChild(b); };
    body.appendChild(el('h3', 'section-h', 'Rig'));
    const g = el('div', 'grid-3');
    for (const r of RIGS) {
      const owned = !!s.owned[r.id], blueprint = !r.needs || !!s.kills[r.needs], sel = s.loadout.rig === r.id;
      const tags = owned ? [] : blueprint ? [['tag-pay', r.price + ' data']] : [['tag-lock', 'Blueprint: beat ' + STORMS.find((x) => x.id === r.needs).name]];
      this.freshBp = this.freshBp || new Set(); if (!owned && blueprint && !(s.seenBp || {})[r.id]) { this.freshBp.add(r.id); (s.seenBp = s.seenBp || {})[r.id] = true; save.write(); } // new until the game is next opened
      if (!owned && this.freshBp.has(r.id)) tags.unshift(['tag-ok', 'New blueprint']);
      if (owned) tags.push(['', r.gun.name]);
      const c = this.card(r.name, r.blurb, { sel, static: !owned, locked: !owned && !blueprint, tags, art: this.rigArt(r.id), onClick: owned ? () => { s.loadout.rig = r.id; } : null });
      const bars = el('div', 'bars'); stat(bars, 'Speed', r.speed / 1.15); stat(bars, 'Hull', r.hull / 1.6); stat(bars, 'Grip', r.turn / 1.2); stat(bars, 'Weight', 0.55 / r.resist); c.appendChild(bars);
      g.appendChild(c); if (!owned && blueprint) c.appendChild(this.buyBtn(r.price, () => { s.owned[r.id] = true; s.loadout.rig = r.id; }));
    }
    body.appendChild(g);
    body.appendChild(el('h3', 'section-h', 'Fitted to every rig'));
    const kit = el('div', 'grid-4');
    for (const [n, t] of [['Turret gun', 'Each rig mounts its own. Once the storm is held by two lines, hold FIRE at the wheel and it aims itself, or take it yourself while the truck drives: hit its glowing heart for critical damage (anywhere else on it only glances), and shoot down what it throws.'], ['Rockets', 'A few in the rack, two more each time you tear the storm open. Hold the reticle on a target to lock. One rocket ends a car, a tractor or a satellite twister, and tears a chunk out of the storm.'], ['Shotgun', 'The crew fire it for you: the last-second save on whatever is about to hit, and it clears wrecks off the road.'], ['Four vehicles', 'Jump between them whenever you like. Your rig: the first harpoon and the guns. Winch\'s truck: the second harpoon, from the far side. Doc\'s bus: Dorothy. Sparks\' truck: the rocket that finishes it.']]) kit.appendChild(this.card(n, t, { static: true }));
    body.appendChild(kit);
  }
  buyBtn(price, onBuy) {
    const s = save.s, b = el('button', 'buy', s.data >= price ? 'Build for ' + price : 'Need ' + price + ' data'); b.type = 'button'; if (s.data < price) b.setAttribute('aria-disabled', 'true');
    b.addEventListener('click', (e) => { e.stopPropagation(); if (s.data < price) { this.G.audio.deny(); return; } s.data -= price; onBuy(); save.write(); this.G.audio.ready_(); this.renderHQ(); });
    return b;
  }
  tab_crew(body, s) {
    const L = s.loadout, n = L.crew.length, full = n >= CREW_LEADS;
    body.appendChild(el('h3', 'section-h', `Everyone rolls out, a vehicle each. Two lead, and their perks apply · ${n} of ${CREW_LEADS} leading` + (full ? ': tap one to stand them down' : '')));
    const g = el('div', 'grid-2');
    for (const c of CREW) {
      const sel = L.crew.includes(c.id);
      // a tap toggles: a leader stands down, anyone else steps up while there is room. With two leading it is refused, never a swap
      g.appendChild(this.card(c.name, c.perk, { sel, pickLabel: 'Leading', tags: [['', c.role], ['tag-pay', c.ride]], art: `ui/crew/${c.id}.svg`, onClick: () => { const t = tapCrew(L.crew, c.id); if (t.full) return false; L.crew = t.crew; } }));
    }
    body.appendChild(g);
  }
  // what a level does, as numbers on the rig you have picked: now, and next (2.23)
  upgradeStats(id, lv, rig) {
    const f = upgradeFx({ [id]: lv }), pct = (k) => Math.round(k * 100) + '%';
    if (id === 'winch') return [['Line holds', +(FEEL.hookSeconds + f.hook).toFixed(1) + ' s']];
    if (id === 'cable') return [['Turret damage', pct(f.gun)], ['Rockets', String(FEEL.rocketMax + f.rockets)]];
    if (id === 'plating') return [['Hull', String(Math.round(FEEL.hullBase * rig.hull * f.hull))]];
    return [['Boost', (FEEL.boostSeconds * rig.boost * f.boost).toFixed(1) + ' s']];
  }
  tab_shop(body, s) {
    const rig = RIGS.find((r) => r.id === s.loadout.rig) || RIGS[0];
    body.appendChild(el('h3', 'section-h', `Fitted to every rig · shown for ${rig.name}`));
    const g = el('div', 'grid-4');
    for (const u of UPGRADES) {
      const lv = s.upgrades[u.id], max = lv >= u.prices.length, c = el('div', 'card'); c.appendChild(el('h3', '', u.name)); c.appendChild(el('p', '', u.blurb));
      const now = this.upgradeStats(u.id, lv, rig), next = max ? null : this.upgradeStats(u.id, lv + 1, rig), st = el('dl', 'up-stats');
      now.forEach(([k, v], i) => { st.appendChild(el('dt', '', k)); const d = el('dd', '', v); if (next && next[i][1] !== v) { d.append(' → '); d.appendChild(el('b', '', next[i][1])); } st.appendChild(d); });
      c.appendChild(st);
      const lv_ = el('div', 'levels'); for (let i = 0; i < u.prices.length; i++) lv_.appendChild(el('i', i < lv ? 'on' : '')); c.appendChild(lv_);
      if (max) c.appendChild(el('span', 'tag tag-ok', 'Maxed')); else c.appendChild(this.buyBtn(u.prices[lv], () => { s.upgrades[u.id]++; }));
      g.appendChild(c);
    }
    body.appendChild(g);
  }

  // ---- the Daily Storm on the title: today's storm, whether the scored run is spent, and the streak ----
  renderDaily() {
    const s = save.s, open = !save.firstRun() && Object.keys(s.kills).length > 0; $('title-daily').hidden = !open; $('btn-daily').hidden = !open; if (!open) return;
    const key = dayKey(), D = dailyFor(key), d = s.daily.day === key ? s.daily : { used: false, result: null }, n = liveStreak(s.streak, key);
    $('daily-storm').textContent = D.storm.name;
    $('daily-streak').textContent = n ? `${n}-day streak` : 'No streak yet';
    const r = d.result; $('daily-note').textContent = !d.used ? 'One scored run today' : !r ? 'Practice is free' : r.abandoned ? 'Scored run left early. Practice is free' : r.won ? `Today ${r.letter} in ${clock(r.time)}. Practice is free` : 'Wrecked today. Practice is free';
    $('btn-daily').setAttribute('aria-label', `Daily Storm: ${D.storm.name}. ${$('daily-note').textContent}`);
  }
  // what the pause menu's buttons mean depends on the run: a scored Daily Storm restarts as practice, and quitting spends it
  syncPause(m) { const scored = m && m.daily === 'scored' && !m.result; $('p-restart').textContent = scored ? 'Restart as practice' : 'Restart storm'; $('p-quit').textContent = scored ? 'Quit: run is spent' : 'Headquarters'; }
  // the share text goes to the system share sheet, or the clipboard: it never leaves the device any other way
  share() {
    const r = this.lastRes, s = save.s; if (!r || !r.daily) return;
    this.send(shareText({ day: s.daily.day, storm: r.storm.name, letter: r.grade && r.grade.letter, time: r.time, won: r.won, rows: r.rows, saved: r.hunt ? r.hunt.share : undefined }), $('res-share'), 'Share');
  }
  // 2.46: ?playtest's fight record (src/playtest.js), the same way
  record() {
    const r = this.lastRes, G = this.G; if (!r) return; const q = G.quality || {};
    const rig = RIGS.find((x) => x.id === save.s.loadout.rig);
    this.send(fightRecord(r, r.grade, { rig: rig ? rig.name : save.s.loadout.rig, when: new Date(), device: { w: innerWidth, h: innerHeight, dpr: devicePixelRatio, touch: G.input.usingTouch, low: !!G.low, scale: q.scale, ua: deviceName(navigator.userAgent) } }), $('res-record'), 'Copy record');
  }
  async send(text, b, label) {
    const say = (t) => { b.textContent = t; clearTimeout(this.shareT); this.shareT = setTimeout(() => { b.textContent = label; }, 1800); };
    try { if (navigator.share && (!navigator.canShare || navigator.canShare({ text }))) { await navigator.share({ text }); return; } }
    catch (e) { if (e && e.name === 'AbortError') return; } // the player closed the sheet: nothing to say
    try { await navigator.clipboard.writeText(text); say('Copied'); return; } catch { /* no async clipboard here */ }
    try { const t = document.createElement('textarea'); t.value = text; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select(); const done = document.execCommand('copy'); t.remove(); say(done ? 'Copied' : 'Copy failed'); } catch { say('Copy failed'); }
  }

  // ---- results ----
  results(res, unlockText) {
    const sc = this.screens.results; sc.classList.toggle('won', res.won); sc.classList.toggle('lost', !res.won);
    this.lastRes = res; const st = res.stats, g = res.grade || { letter: null, hint: '' }, daily = res.daily, D = daily ? save.s.daily.day : '';
    const date = D ? new Date(D + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }) : '';
    $('res-eyebrow').textContent = (daily ? `Daily Storm · ${date} · ` : '') + `${res.storm.name} · ${efLabel(res.storm.ef + res.rematch)}` + (daily === 'practice' ? ' · Practice' : '');
    $('res-title').textContent = res.won ? 'Storm destroyed' : 'Rig wrecked';
    $('res-sub').textContent = res.won ? '' : wreckAdvice(res);
    $('res-sub').hidden = res.won;
    // the letter, and the best for this storm: NEW BEST when this one beat it
    const gb = $('res-grade'), best = save.s.grades[res.storm.id], fresh = !!g.letter && (!res.bestBefore || g.letter !== res.bestBefore) && best === g.letter;
    gb.hidden = !g.letter; if (g.letter) { $('res-letter').textContent = g.letter; gb.dataset.l = g.letter; gb.classList.toggle('new', fresh && !!res.bestBefore); $('res-best').textContent = fresh && res.bestBefore ? 'New best' : `Best ${best}`; gb.setAttribute('aria-label', `Grade ${g.letter}, best ${best}`); }
    $('res-hint').textContent = g.letter ? g.hint : '';
    if (g.letter) this.G.audio.grade(g.letter, fresh && !!res.bestBefore); // the letter is heard as it is read
    // 2.40: the measure of the hunt first: what it would have done left alone, what it did, and what that saved
    const H = res.hunt, sv = $('res-saved'); sv.hidden = !H;
    if (H) {
      $('saved-amt').textContent = money(H.prevented); $('saved-pct').textContent = `${Math.round(H.share * 100)}%`;
      const lost = H.potential > 0 ? Math.min(1, H.actual / H.potential) : H.actual > 0 ? 1 : 0; $('saved-lost').style.width = `${(lost * 100).toFixed(1)}%`;
      $('saved-bar').setAttribute('aria-label', `${money(H.actual)} of damage done, of ${money(H.potential)} it would have done unopposed`);
      $('saved-note').textContent = H.potential <= 0 ? 'Nothing stood in its path' : H.actual > H.potential ? `It did ${money(H.actual - H.potential)} more than it would have alone` : H.projected ? `${money(H.actual)} done, counting what it went on to do · ${money(H.potential)} unopposed` : `${money(H.actual)} done · ${money(H.potential)} if nobody had hunted it`;
    }
    // the numbers the grade read, then the data
    const t = $('res-tally'); t.textContent = '';
    const row = (k, v, small) => { t.appendChild(el('dt', '', k)); const d = el('dd', '', v); if (small) d.appendChild(el('small', '', small)); t.appendChild(d); };
    if (H) { // what was in its path and is still standing
      // the structures in its unopposed path that are still standing, and of those the critical sites (a church, a water tower, a
      // grain elevator); lost counts everything it did tear up, in its path or not
      const C = H.critical; row('Structures saved', H.structures.inPath ? `${H.structures.saved}/${H.structures.inPath}` : '-', C.inPath ? `${C.saved}/${C.inPath} critical${C.lost.length ? ` · ${C.lost.length} lost` : ''}` : C.lost.length ? `${C.lost.length} critical lost` : '');
    }
    row('Hunt', clock(res.time)); if (res.won) row('Hull left', Math.round(100 * res.hull / res.hullMax) + '%');
    row('Accuracy', st.rounds ? Math.round(100 * st.fired / st.rounds) + '%' : '-', st.rounds ? `${st.fired}/${st.rounds}` : ''); row('Critical hits', st.rounds ? Math.round(100 * st.crits / st.rounds) + '%' : '-', st.rounds ? `${st.crits}/${st.rounds}` : ''); /* a share of rounds, as the grade reads it */
    row('Driving', `${st.intercepts || 0} cut-off${st.intercepts === 1 ? '' : 's'}`, `${st.turned ? `${st.turned} turned away · ` : ''}${(st.airtime || 0).toFixed(1)} s air · ${st.close} near miss${st.close === 1 ? '' : 'es'}`); // 2.29: how you drove it (2.40: and the towns it gave up because you were in the way)
    t.appendChild(el('dt', 'total', res.won ? 'Data banked' : 'Data salvaged')); t.appendChild(el('dd', 'total', '+' + res.data));
    // what a first win opens (2.25): the blueprint, with the rig itself, and the storm that is next
    const u = $('res-unlock'), un = unlockText; u.hidden = !un; u.textContent = ''; u.classList.toggle('has-rig', !!(un && un.rig)); this.nextTab = null;
    if (un) {
      const r = un.rig && RIGS.find((x) => x.id === un.rig);
      if (r) {
        const pic = this.G.rigPortrait ? this.G.rigPortrait(r.id) : ''; if (pic) { const im = el('img'); im.src = pic; im.alt = r.name; im.width = 224; im.height = 140; u.appendChild(im); }
        const t = el('div', 'bp'); t.appendChild(el('span', 'bp-eyebrow', 'Blueprint recovered')); t.appendChild(el('h3', '', r.name));
        t.appendChild(el('p', '', `${r.gun.name}. Build it at headquarters for ${r.price} data`)); u.appendChild(t); this.nextTab = 'rig';
      }
      u.appendChild(el('p', 'bp-next', un.next ? `${un.next} is on the radar.` : 'Every storm now has a rematch.'));
    }
    const p = $('res-primary'), q = $('res-secondary'), sh = $('res-share');
    const again = () => { this.G.audio.unlock(); this.G.audio.ui(); this.G.restart(); }, hq = () => { this.G.audio.ui(); this.G.toHQ(); };
    sh.hidden = daily !== 'scored'; sh.textContent = 'Share'; const rc = $('res-record'); rc.hidden = !this.G.playtest; rc.textContent = 'Copy record';
    if (daily) { p.textContent = daily === 'scored' ? 'Practise' : 'Practise again'; q.textContent = 'Headquarters'; p.onclick = again; q.onclick = hq; p.className = 'slab ' + (daily === 'scored' ? 'slab-quiet' : 'slab-primary'); }
    else { p.textContent = res.won ? 'Continue' : 'Retry'; q.textContent = res.won ? 'Fight it again' : 'Headquarters'; p.onclick = res.won ? hq : again; q.onclick = res.won ? again : hq; p.className = 'slab slab-primary'; }
    this.show('results');
    if (daily === 'scored' && !this.G.input.usingTouch) sh.focus({ preventScroll: true });
  }
}
