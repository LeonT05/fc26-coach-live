/* UI round 11b (29 Nov, Leon OK in advance: "Yes, start 11b"; briefs docs/ui_changes/2026-11-29_r11b-*.md; Figma QeCUkHXbS34AlbGkdoliCJ
   components section 358:6898 "L1–L3 · Round 11b", pages section "L5 · Pages round 11b").
   - B11: season pools over every tracked day's viz.js (docs/schemas/matchviz.schema.json): duels per human × zone (Together "Who wins
     it where", E1), losses per button / human and what followed (Patterns How E6 / After V7), back line per match + pressing (Team
     "Line & Press", V4 / V8), conceded goals_3d roll-up (Patterns Why, E2; absent until the block lands).
   - ALM: Matches › Almanac scope (FC26_ALMANAC, FC26_PLAYER_HISTORY, docs/schemas/clubhistory.schema.json): seasons ours v real Como,
     honours, record book All / Home / Away, Como Objectives (ours, not EA), Legends on track.
   - PREMIO: Leon's and Peti's Premio Borgonovo picks. A hand-set vote in data/club_history.json (via almanac.js) wins; otherwise the
     pick is kept in THIS browser (localStorage, like the Sign targets) and the cell says so.
   Nothing here invents a value: a block that is missing, not ok or blocked is skipped and counted in the "n of N matches" line. */
'use strict';
(function () {
  const LANES = ['left', 'centre', 'right'], THIRDS = ['att', 'mid', 'def'];   // drawn top (their goal) -> bottom (our goal)
  const third = xm => xm < 35 ? 'def' : xm < 70 ? 'mid' : 'att', lane = ym => ym < 22.7 ? 'left' : ym < 45.3 ? 'centre' : 'right';
  const pct = (a, b) => b ? Math.round(a / b * 100) + ' %' : '–';
  const code = m => m.opp_code || m.opp || (m.title || '').split(' ')[0] || '';
  const covOk = b => { const c = (b.passes || {}).p2_overlay_coverage; return !isNum(c) || c >= 0.8; };   // Peti's pad (Input Overlay) seen >= 80 %
  const HOLLOW = 8;   // brief: n < 8 per human-zone = hollow cell
  const BTN = [['pass', 'Pass · A'], ['through', 'Through · Y'], ['lob_cross', 'Lob / cross · X'], ['long', 'Clearance / long'], ['dribble', 'Dribble']];

  // ---------- pools ----------
  function duels() {
    const Z = { P1: {}, P2: {} }, T = { P1: [0, 0], P2: [0, 0] }, per = []; let n = 0, nP2 = 0, N = 0, trust = null;
    PN.eachViz((b, m) => { N++; const d = b.duels; if (!PN.ok(d)) return; n++; trust = trust || d.trust; const p2 = covOk(b); if (p2) nP2++;
      const row = { m, P1: [0, 0], P2: [0, 0], p2 };
      ['P1', 'P2'].forEach(h => { if (h === 'P2' && !p2) return; const zs = ((d.humans || {})[h] || {}).zones || {};
        Object.entries(zs).forEach(([z, c]) => { const a = Z[h][z] || (Z[h][z] = [0, 0]); a[0] += c.won || 0; a[1] += c.n || 0; T[h][0] += c.won || 0; T[h][1] += c.n || 0; row[h][0] += c.won || 0; row[h][1] += c.n || 0; }); });
      per.push(row); });
    return n ? { Z, T, per, n, nP2, N, trust } : null;
  }
  function losses() {
    const by = { P1: {}, P2: {} }, zones = {}; let n = 0, shot = 0, reg = 0, matches = 0, N = 0, p2off = 0;
    PN.eachViz((b, m) => { N++; const L = b.losses; if (!PN.ok(L)) return; matches++; const cols = L.cols || [], ix = k => cols.indexOf(k), p2 = covOk(b); if (!p2) p2off++;
      (L.rows || []).forEach(r => { const h = r[ix('human')], how = r[ix('how')], x = r[ix('x')], y = r[ix('y')], after = r[ix('after')];
        n++; if (after === 'their_shot') shot++; if (after === 'regained') reg++;
        if (isNum(x) && isNum(y)) { const z = third(x / 10) + '|' + lane(y / 10), a = zones[z] || (zones[z] = { n: 0, shot: 0, reg: 0 }); a.n++; if (after === 'their_shot') a.shot++; if (after === 'regained') a.reg++; }
        if ((h === 'P1' || (h === 'P2' && p2)) && how) { const a = by[h][how] || (by[h][how] = { n: 0, shot: 0, reg: 0 }); a.n++; if (after === 'their_shot') a.shot++; if (after === 'regained') a.reg++; } }); });
    return matches ? { by, zones, n, shot, reg, matches, N, p2off } : null;
  }
  const med = a => { const s = a.filter(isNum).slice().sort((x, y) => x - y); return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : null; };
  function linePress() {
    const line = [], press = []; let N = 0;
    PN.eachViz((b, m) => { N++;
      const R = b.ribbon; if (PN.ok(R)) { const c = R.cols || [], i = c.indexOf('line_in'), o = c.indexOf('line_out'); const li = med((R.rows || []).map(r => r[i])), lo = isNum(R.median_line_out_m) ? R.median_line_out_m : med((R.rows || []).map(r => r[o])); if (isNum(lo)) line.push({ m, in: li, out: lo }); }
      const P = b.pressing; if (PN.ok(P) && isNum(P.ppda_off)) { const bh = P.by_human || {}, nn = (bh.P1 || {}).n + (bh.P2 || {}).n || 0, hi = ((bh.P1 || {}).high || 0) + ((bh.P2 || {}).high || 0); press.push({ m, ppda: P.ppda_off, n: nn, high: hi, share: P.high_press_share, brt: P.official_ball_recovery_s }); } });
    return { line, press, N };
  }
  // goals_3d (pipeline in progress): pooled "why they scored" for Patterns › Why; null = the view is not in the R cycle
  function why() {
    const G = { lost: { P1: 0, P2: 0, ai: 0, none: 0 }, how: {}, oop: 0, unm: 0, n: 0, rows: [] };
    PN.eachViz((b, m) => { const g = b.goals_3d; if (!g || (g.status && g.status !== 'ok') || g.trust === 'blocked') return;
      let rows = Array.isArray(g) ? g : g.against || g.conceded || g.goals_against || g.goals || [];
      if (g.cols && g.rows) rows = g.rows.map(r => Object.fromEntries(g.cols.map((c, i) => [c, r[i]])));
      rows.filter(r => (!r.side || r.side === 'them' || r.team === 'them' || r.kind === 'conceded') && r.measured !== false).forEach(r => { const lb = r.lost_by && typeof r.lost_by === 'object' ? r.lost_by : { human: r.lost_by || r.human, how: r.how };
        G.n++; const h = lb.human === 'P1' || lb.human === 'P2' ? lb.human : r.lost_by == null && !r.human ? 'none' : 'ai'; G.lost[h]++;
        if (lb.how) G.how[lb.how] = (G.how[lb.how] || 0) + 1;
        const oop = isNum(r.out_of_position) ? r.out_of_position : Array.isArray(r.out_of_position) ? r.out_of_position.length : 0, unm = isNum(r.unmarked) ? r.unmarked : isNum(r.unmarked_5m) ? r.unmarked_5m : 0;
        if (oop > 0) G.oop++; if (unm > 0) G.unm++; G.rows.push({ m, min: r.minute ?? r.min ?? r.t, h, how: lb.how, oop, unm }); }); });
    return G.n ? G : null;
  }

  // ---------- shared card shell (Pitch Panel 348:6817 look; .pp-card typography) ----------
  const rowsHtml = rows => `<div class="pp-rows">${rows.map(([l, v]) => `<div><span>${esc(l)}</span><b>${esc(v)}</b></div>`).join('')}</div>`;
  const tabs = (views, k) => views.length > 1 ? `<nav class="pp-views r2tabs" aria-label="Switch view (R)">${views.map((v, i) => `<a class="${i === k ? 'on' : ''}" data-b11v="${i}" tabindex="-1">${esc(v)}</a>`).join('')}</nav>` : '';
  const shell = (id, kick, views, k, head, sub, body, rows, cls = '') => `<article class="mc-pan b11-card ${cls}" tabindex="0" data-b11="${id}" aria-label="${esc(kick)}: ${esc(head)}"><header><h2 class="cen-kick">${esc(kick)}</h2>${tabs(views, k)}</header><h3>${esc(head)}</h3><p class="pp-sub">${esc(sub)}</p>${body}${rows ? rowsHtml(rows) : ''}</article>`;
  const pitch = zones => `<div class="b11-pitch">${typeof pitchSVG === 'function' ? `<div class="pp-pitch" data-nomin>${pitchSVG('', { noArrow: true })}</div>` : ''}<div class="b11-zones">${zones}</div></div>`;

  // ---------- Together: WHO WINS IT WHERE (Who Wins Panel 360:7159) ----------
  function whoCard() {
    const D = duels(); if (!D) return '';
    const cellFor = (h, z) => { const a = D.Z[h][z]; if (h === 'P2' && !D.nP2) return `<span class="hl grey"><i class="dot p2"></i>off</span>`; if (!a || a[1] < HOLLOW) return `<span class="hl hollow"><i class="dot ${h.toLowerCase()}"></i>n ${a ? a[1] : 0}</span>`; return `<span class="hl"><i class="dot ${h.toLowerCase()}"></i>${a[0]}/${a[1]}</span>`; };
    const zones = THIRDS.map(t => LANES.map(l => `<div class="b11-zone" aria-label="${l} ${t}: ${P1()} ${(D.Z.P1[l + '.' + t] || [0, 0]).join(' of ').replace(/^(\d+) of (\d+)$/, '$1 won of $2')}, ${P2()} ${(D.Z.P2[l + '.' + t] || [0, 0]).join(' of ').replace(/^(\d+) of (\d+)$/, '$1 won of $2')}">${cellFor('P1', l + '.' + t)}${cellFor('P2', l + '.' + t)}</div>`).join('')).join('');
    const tot = D.T.P1[1] + D.T.P2[1];
    const sub = [`won of tried · ${P1()} above, ${P2()} below`, PN.trustWord(D.trust)].filter(Boolean).join(' · ');
    return shell('who', 'WHO WINS IT WHERE', [], 0, `${tot} duels · ${D.n} matches`, sub, pitch(zones),
      [[`${P1()} wins`, D.T.P1[1] ? `${D.T.P1[0]} of ${D.T.P1[1]} · ${pct(D.T.P1[0], D.T.P1[1])}` : '–'], [`${P2()} wins${D.nP2 < D.n ? ` · ${D.nP2} of ${D.n} matches` : ''}`, D.T.P2[1] ? `${D.T.P2[0]} of ${D.T.P2[1]} · ${pct(D.T.P2[0], D.T.P2[1])}` : '–']]);
  }
  function whoList(origin) {
    const D = duels(); if (!D) return;
    const rows = D.per.slice().reverse().map(r => [r.m.title || code(r.m), `${P1()} ${r.P1[0]}/${r.P1[1]} · ${P2()} ${r.p2 ? r.P2[0] + '/' + r.P2[1] : 'overlay off'}`, shortDate(r.m.date || ''), `#page=match&id=${encodeURIComponent(r.m.id)}`]);
    PN.infoOpen(`Who wins it where · ${D.n} matches`, rows, origin, 'duels won of tried per match · A opens the match');
  }
  const whoNote = origin => PN.infoOpen('Who wins it where · method', ['A duel = a pad B (standing) or X (slide) press near their carrier; where = the radar ball at the press; won = we have the ball 1.5 s later (a team-mate\'s touch can count).',
    `${P2()}'s pad comes from the Input Overlay at 15 Hz: taps under 67 ms can be missed, and matches with the overlay on less than 80 % of his on-ball time leave him out.`, `A zone with fewer than ${HOLLOW} duels for one of you shows "n k" instead of a value.`], origin, 'trust: rough');

  // ---------- Team: LINE & PRESS · SEASON (Line & Press Panel 361:7124) ----------
  const LP = { k: 0 };
  function lpCard() {
    const X = linePress(); if (!X.line.length && !X.press.length) return '';
    const views = [...(X.line.length ? ['Line'] : []), ...(X.press.length ? ['Press'] : [])]; const k = Math.min(LP.k, views.length - 1), v = views[k];
    if (v === 'Line') {
      const mx = 60, cols = X.line.map(r => `<div class="b11-col" title="${esc(r.m.title || '')}: without ball ${fmt(r.out, 1)} m${isNum(r.in) ? `, with ball ${fmt(r.in, 1)} m` : ''}"><i class="bar" style="height:${Math.min(100, r.out / mx * 100).toFixed(1)}%"></i>${isNum(r.in) ? `<i class="tick" style="bottom:${Math.min(100, r.in / mx * 100).toFixed(1)}%"></i>` : ''}</div>`).join('');
      const labs = X.line.map(r => `<span>${esc(code(r.m))}</span>`).join('');
      return shell('lp', 'LINE & PRESS · SEASON', views, k, `Back line · ${X.line.length} matches`, 'bar without ball · tick with ball · metres from our goal · rough',
        `<div class="b11-cols" role="img" aria-label="Back line per match">${cols}</div><div class="b11-labs">${labs}</div>`,
        [['Without ball · median', `${Math.round(med(X.line.map(r => r.out)))} m`], ['With ball · median', isNum(med(X.line.map(r => r.in))) ? `${Math.round(med(X.line.map(r => r.in)))} m` : '–']], 'b11-lp');
    }
    const mx = Math.max(3, ...X.press.map(r => r.ppda)), cols = X.press.map(r => `<div class="b11-col"><span class="val">${fmt(r.ppda, 1)}</span><i class="bar press" style="height:${(r.ppda / mx * 88).toFixed(1)}%"></i></div>`).join('');
    const nn = X.press.reduce((a, r) => a + (r.n || 0), 0), hi = X.press.reduce((a, r) => a + (r.high || 0), 0), brt = med(X.press.map(r => r.brt));
    return shell('lp', 'LINE & PRESS · SEASON', views, k, `PPDA-off · ${X.press.length} matches`, 'their passes per our defensive action · lower = more pressing · official',
      `<div class="b11-cols" role="img" aria-label="PPDA-off per match">${cols}</div><div class="b11-labs">${X.press.map(r => `<span>${esc(code(r.m))}</span>`).join('')}</div>`,
      [['High-press share · rough', nn ? `${pct(hi, nn)}` : '–'], ['Ball Recovery Time · median', isNum(brt) ? `${fmt(brt, 1)} s` : '–']], 'b11-lp');
  }
  const lpNote = origin => PN.infoOpen('Line & Press · method', ['Back line: the median x of our deepest four outfield players per 45 s on the radar, with and without the ball; one bar per match. Absolute metres are rough (radar scale): compare matches with each other, not with the slot\'s Line Height setting (a 0-100 game value, not metres).',
    'PPDA-off: their passes divided by our tackles + interceptions from the official Match Facts (whole pitch, never compared with pro PPDA). High-press share: our press episodes in their half (rough). Ball Recovery Time: official Match Facts.'], origin, 'Line rough · Press official');

  // ---------- Patterns › Where we lose it: How / After; › Where they score: Why (bodies used by page-insights.js) ----------
  function howBody() {
    const L = losses(); if (!L) return null;
    const mx = Math.max(1, ...BTN.map(([k]) => Math.max((L.by.P1[k] || {}).n || 0, (L.by.P2[k] || {}).n || 0)));
    const bar = (h, k) => { const a = L.by[h][k] || { n: 0, shot: 0 }, hot = a.n && a.shot / a.n >= 0.2;
      return `<div class="bar${h === 'P2' && L.p2off === L.matches ? ' grey' : ''}"><i class="${h.toLowerCase()}" style="width:${(a.n / mx * 100).toFixed(1)}%"></i><b>${a.n}</b><small class="${hot ? 'hot' : ''}">their shot ${a.shot}</small></div>`; };
    const body = `<div class="b11-how" role="list">${BTN.filter(([k]) => (L.by.P1[k] || {}).n || (L.by.P2[k] || {}).n).map(([k, lab]) => `<div class="grp" role="listitem"><span>${esc(lab)}</span>${bar('P1', k)}${bar('P2', k)}</div>`).join('')}</div>`;
    const sum = h => Object.values(L.by[h]).reduce((a, x) => [a[0] + x.shot, a[1] + x.n], [0, 0]), s1 = sum('P1'), s2 = sum('P2');
    return { head: 'Losses by button', sub: `pad press at the losing touch · ${L.matches} matches · rough`, body,
      rows: [[`${P1()} · their shot after`, s1[1] ? `${s1[0]} of ${s1[1]} · ${pct(s1[0], s1[1])}` : '–'], [`${P2()} · their shot after`, s2[1] ? `${s2[0]} of ${s2[1]} · ${pct(s2[0], s2[1])}` : '–']] };
  }
  function afterBody() {
    const L = losses(); if (!L) return null;
    const zones = THIRDS.map(t => LANES.map(l => { const a = L.zones[t + '|' + l] || { n: 0, shot: 0 }; const op = a.n ? Math.min(0.8, 0.12 + a.shot / a.n * 2.4) : 0;
      return `<div class="b11-zone heat" style="background:color-mix(in srgb, var(--color-rating-low) ${(op * 100).toFixed(0)}%, var(--color-surface-panel))" aria-label="${l} ${t}: their shot after ${a.shot} of ${a.n} losses">${a.n < 3 ? `<span class="of">n ${a.n}</span>` : `<span class="big">${a.shot}</span><span class="of">of ${a.n}</span>`}</div>`; }).join('')).join('');
    return { head: 'After we lose it', sub: `their shot ≤ 15 s of n losses · ${L.matches} matches · rough`, body: pitch(zones),
      rows: [['Regained ≤ 5 s', `${L.reg} of ${L.n} · ${pct(L.reg, L.n)}`], ['Their shot ≤ 15 s', `${L.shot} of ${L.n} · ${pct(L.shot, L.n)}`]] };
  }
  function whyBody() {
    const G = why(); if (!G) return null;
    const HOWW = { failed_pass: 'pass', misplaced_pass: 'pass', lost_on_ball: 'on the ball', failed: 'tackled' };
    const top = Object.entries(G.how).sort((a, b) => b[1] - a[1])[0];
    const body = `<div class="b11-how">${[[`Lost by ${P1()}`, G.lost.P1, 'p1'], [`Lost by ${P2()}`, G.lost.P2, 'p2'], ['Lost by an AI mate', G.lost.ai, 'ai'], ['No ball loss of ours before', G.lost.none, 'ai']].map(([l, n, c]) => `<div class="grp"><span>${esc(l)}</span><div class="bar"><i class="${c}" style="width:${(n / G.n * 100).toFixed(1)}%"></i><b>${n}</b><small>of ${G.n}</small></div></div>`).join('')}</div>`;
    return { head: `Why they scored · ${G.n} goals`, sub: `3D view of each conceded goal${top ? ' · most lost: ' + (HOWW[top[0]] || top[0]) : ''} · rough`, body,
      rows: [['Someone out of position', `${G.oop} of ${G.n}`], ['A runner unmarked (≥ 5 m)', `${G.unm} of ${G.n}`]] };
  }

  // ---------- Premio Borgonovo picks ----------
  const PKEY = (season, who) => `fc26.premio.${season}.${who}`;
  const curId = () => ((window.FC26_SEASONS || {}).current || {}).id || '2025/26';
  function vote(who, season = curId()) {
    const A = window.FC26_ALMANAC, pb = A && A.seasons && A.seasons[season] && A.seasons[season].premio_borgonovo, v = pb && pb[who];
    if (v) return { name: typeof v === 'string' ? v : v.pick || v.name, src: 'file' };
    try { const s = localStorage.getItem(PKEY(season, who)); if (s) return { name: s, src: 'browser' }; } catch (e) { /* storage blocked: no pick */ }
    return null;
  }
  function candidates() {
    const P = ((window.FC26_CAREER || {}).players) || {};
    return Object.entries(P).map(([k, p]) => ({ id: p.id || k, ...p, name: p.name || k })).filter(p => p.avg_rating_n >= 3 && isNum((p.rating_shrunk || {}).mean))
      .sort((a, b) => b.rating_shrunk.mean - a.rating_shrunk.mean || (b.avg_rating || 0) - (a.avg_rating || 0));
  }
  let PK = null;
  function pickOpen(who, origin) {
    pickClose(true);
    const season = curId(), mine = vote(who, season), fromFile = mine && mine.src === 'file', real = (((window.FC26_ALMANAC || {}).premio_borgonovo_real_life || {})[season] || {}).winner;
    const el = document.createElement('div'); el.className = 'pk-modal pp-modal pn-info pm-picker'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
    const nm = who === 'leon' ? P1() : P2();
    const rows = candidates().map(p => `<button type="button" class="dl-row pm-pickrow${mine && mine.name === p.name ? ' on' : ''}" data-pick="${esc(p.name)}"${fromFile ? ' disabled' : ''}><span class="qt"><b>${esc(p.name)}</b><small>${esc([isNum(p.avg_rating) ? fmt(p.avg_rating, 1) : '', `${p.avg_rating_n} rated`, isNum(p.goals) && p.goals ? `${p.goals} goal${p.goals === 1 ? '' : 's'}` : ''].filter(Boolean).join(' · '))}</small></span><span class="pk-ov">${mine && mine.name === p.name ? 'your pick' : ''}</span></button>`).join('');
    el.innerHTML = `<div class="pk-win pp-win"><h2>${esc(`Premio Borgonovo ${season} · ${nm}'s pick`)}</h2><p class="pp-msub">${esc([fromFile ? 'voted in data/club_history.json (change it there)' : 'kept in this browser only', real ? `real-life winner: ${real} (ext.)` : ''].filter(Boolean).join(' · '))}</p>
      <div class="pk-list fc-scroll">${rows || '<p class="empty-note">No player with 3 official ratings yet</p>'}</div><p class="pp-foot">${fromFile ? 'B closes' : `A pick${mine ? ' · Y clear my pick' : ''} · B closes`}</p></div>`;
    document.body.appendChild(el); PK = { el, origin, who, season };
    el.addEventListener('click', e => { if (e.target === el) { pickClose(); return; } const b = e.target.closest('[data-pick]'); if (b && !b.disabled) pickSet(b.dataset.pick); });
    const f = el.querySelector('.pm-pickrow.on') || el.querySelector('.pm-pickrow') || el.querySelector('.pk-win'); if (f) { if (!f.matches('.dl-row')) f.setAttribute('tabindex', '-1'); f.focus({ preventScroll: true }); if (document.documentElement.dataset.input === 'pad') f.classList.add('gp-focus'); }
    try { prompts(); } catch (e) { /* */ }
  }
  function pickClose(silent) { if (!PK) return; const { el, origin } = PK; el.remove(); PK = null; if (!silent && origin && origin.isConnected) { origin.focus({ preventScroll: true }); if (window.FC && FC.gamepad) FC.gamepad.syncFocus(); } try { prompts(); } catch (e) { /* */ } }
  function pickSet(name) {
    if (!PK) return; const { who, season } = PK;
    try { if (name) localStorage.setItem(PKEY(season, who), name); else localStorage.removeItem(PKEY(season, who)); } catch (e) { /* storage blocked: the pick is not kept */ }
    pickClose(true); window.__viewRender = true; Promise.resolve(render()).then(() => { window.__viewRender = false; const c = document.querySelector(`#main [data-premio="${who}"]`); if (c) { c.focus({ preventScroll: true }); if (window.FC && FC.gamepad) FC.gamepad.syncFocus(); } });
  }
  // cells for the Matches › Season strip (streaks-ui.js seasonPanel): Data pick · Leon · Peti; `unanimous` when both humans agree
  function officialPick() {
    const s = (((window.FC26_ALMANAC || {}).seasons || {})[curId()] || {}), ai = s.award_inputs || (s.premio_borgonovo || {}).award_inputs, b = ai && ai.best_avg_rating;
    return b && b.name && (b.trust || ai.trust) && /official/.test(b.trust || ai.trust) ? { name: b.name, pid: b.pid, v: b.v ?? b.value, apps: b.apps } : null;
  }
  function premioCells(A, cell) {
    const op = officialPick();
    if (op) A = { ...A, pots: { name: op.name, href: `#page=player&id=${encodeURIComponent(op.pid || fold(op.name))}&ptab=history`, avg: isNum(op.v) ? `avg ${fmt(op.v, 2)}` : '', n: isNum(op.apps) ? op.apps : 'season' }, official: true };
    const dp = A && A.pots ? cell('Data pick', A.pots.name, { size: 'l', tone: 'gold', href: A.pots.href, tag: A.official ? [A.pots.avg, 'season · official'].filter(Boolean).join(' · ') : [A.pots.avg, `${A.pots.n} rated`].filter(Boolean).join(' · '), cls: 'aw' })
      : cell('Data pick', null, { size: 'l', tone: 'muted', tag: 'no player with 3 ratings' });
    const one = who => { const v = vote(who), nm = who === 'leon' ? P1() : P2(), gold = v && A && A.pots && v.name === A.pots.name;
      return `<button type="button" class="dcell l stk-c f pm-pick" data-premio="${who}" aria-label="${esc(`${nm}'s Premio pick: ${v ? v.name : 'not picked'}`)}"><span class="k">${esc(nm)}</span><span class="v ${v ? (gold ? 'gold' : '') : 'muted'}">${esc(v ? v.name : 'not picked')}<i>${esc(v ? (v.src === 'file' ? 'voted' : 'this browser') : 'A to pick')}</i></span></button>`; };
    const l = vote('leon'), p = vote('peti');
    return { cells: [dp, one('leon'), one('peti')], unanimous: !!(l && p && l.name === p.name) };
  }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('#main [data-premio]'); if (b) pickOpen(b.dataset.premio, b); });

  // ---------- Matches › Almanac ----------
  const AL = { hon: false, rb: 0 };   // honours expanded; record book scope 0 All / 1 Home / 2 Away (view state, per visit)
  const OBJ = [   // ours, not EA: thresholds bronze / silver / gold
    { id: 'goals', title: '100 league goals in a season', tiers: [80, 90, 100], kind: 'max' },
    { id: 'top4', title: 'Champions League place', tiers: [6, 4, 1], kind: 'pos' },
    { id: 'unbeaten', title: 'Unbeaten run of 19', tiers: [10, 15, 19], kind: 'max' },
  ];
  const TIER = ['not started', 'Bronze', 'Silver', 'Gold'];
  function objectives(A) {
    const S = Object.values(A.seasons || {}), lg = s => s.league || {}, R = (A.record_book || {}).club || {};
    return OBJ.map(o => {
      if (o.id === 'goals') { const b = S.filter(s => isNum(lg(s).gf)).sort((a, b) => lg(b).gf - lg(a).gf)[0]; const v = b ? lg(b).gf : null; const t = isNum(v) ? o.tiers.filter(x => v >= x).length : 0;
        return { ...o, v, t, val: isNum(v) ? `${v} of 100` : '–', sub: `bronze 80 · silver 90 · gold 100${b ? ' · ' + b.id : ''} · official`, rows: S.map(s => [s.id, isNum(lg(s).gf) ? `${lg(s).gf} league goals` : '–', lg(s).trust || '']) }; }
      if (o.id === 'top4') { const b = S.filter(s => isNum(lg(s).position)).sort((a, b) => lg(a).position - lg(b).position)[0]; const v = b ? lg(b).position : null; const t = isNum(v) ? o.tiers.filter(x => v <= x).length : 0;
        return { ...o, v, t, val: isNum(v) ? ordinal(v) : '–', sub: 'bronze top 6 · silver top 4 · gold the title · official', rows: S.map(s => [s.id, isNum(lg(s).position) ? `${ordinal(lg(s).position)} · ${lg(s).pts} pts` : '–', lg(s).trust || '']) }; }
      const u = (R.longest_runs || {}).unbeaten || {}, v = isNum(u.n) ? u.n : null, t = isNum(v) ? o.tiers.filter(x => v >= x).length : 0;
      const ms = ((((A.seasons || {})[curId()] || {}).best_runs || {}).unbeaten || {}).matches || [];
      return { ...o, v, t, val: u.label || (isNum(v) ? String(v) : '–'), sub: 'bronze 10 · silver 15 · gold 19 · tracked', rows: ms.slice().reverse().map(id => { const m = matchRef(id) || {}; return [m.title || id, shortDate(m.date || ''), '', `#page=match&id=${encodeURIComponent(id)}`]; }) };
    });
  }
  function legends() {
    const H = window.FC26_PLAYER_HISTORY, P = H && H.players; if (!P) return [];
    return Object.entries(P).map(([pid, p]) => { const at = p.all_time || {}, ap = (at.apps || {}).v, gl = (at.goals || {}).v; return { pid, p, ap, gl, apL: (at.apps || {}).label || ap, glL: (at.goals || {}).label || gl, prog: Math.max(isNum(ap) ? ap / 100 : 0, isNum(gl) ? gl / 50 : 0) }; })
      .filter(x => x.p.in_squad !== false && x.prog > 0).sort((a, b) => b.prog - a.prog || (b.gl || 0) - (a.gl || 0)).slice(0, 3);
  }
  function almanacPanel() {
    const A = window.FC26_ALMANAC; if (!A || !A.seasons) return '';
    const cell = window.STRK ? STRK.cell : null; if (!cell) return '';
    const kick = t => `<div class="stk-k"><i aria-hidden="true"></i>${esc(t)}</div>`;
    const ss = Object.values(A.seasons).sort((a, b) => String(b.id).localeCompare(String(a.id)));
    const seasons = ss.map(s => { const L = s.league || {}, ts = (s.top_scorers || [])[0], rl = s.real_life;
      return `<div class="alm-season"><div class="l1"><b>${esc(s.id)}</b>${cell('Finish', isNum(L.position) ? ordinal(L.position) : null, { tag: isNum(L.pts) ? `${L.pts} pts` : '' })}${cell('W-D-L', isNum(L.w) ? `${L.w}-${L.d}-${L.l}` : null, { tone: 'pos' })}${cell('Goals', isNum(L.gf) ? `${L.gf}–${L.ga}` : null)}${ts ? cell('Top scorer', ts.label || ts.v, { tone: 'gold', tag: ts.name, href: `#page=player&id=${encodeURIComponent(ts.pid)}&ptab=history` }) : ''}</div>
        ${rl ? `<span class="real">real Como ${esc([isNum(rl.position) ? ordinal(rl.position) : '', isNum(rl.pts) ? `${rl.pts} pts` : '', isNum(rl.gf) ? `${rl.gf}–${rl.ga}` : '', rl.milestone || ''].filter(Boolean).join(' · '))} · ext.</span>` : ''}</div>`; }).join('');
    const H = A.honours_pre_save || [], hs = H.map(h => `${h.title.replace(/ winners$/, '').replace(/ group$/, '')} ×${(h.seasons || []).length}`);
    const hon = H.length ? `<button type="button" class="alm-hon" data-alm="hon" aria-expanded="${AL.hon}"><span>1907–2025 · honours before our save</span><small>${esc(hs.slice(0, 2).join(' · '))} · ext. ${AL.hon ? '‹' : '›'}</small></button>${AL.hon ? `<div class="alm-hon-list">${H.map(h => `<div><b>${esc(h.title)}</b><span>${esc((h.seasons || []).join(' · '))}</span></div>`).join('')}</div>` : ''}` : '';
    const R = (A.record_book || {}).club || {}, LR = R.longest_runs || {}, nS = (A.record_book || {}).n_seasons || ss.length, bw = (R.biggest_win || {}).all;
    const sc = ['All', 'Home', 'Away'][AL.rb], seg = `<span class="ssn-seg alm-seg" role="group" aria-label="Record book scope">${['All', 'Home', 'Away'].map((l, i) => `<button type="button" data-alm-rb="${i}" class="${i === AL.rb ? 'on' : ''}" aria-pressed="${i === AL.rb}">${l}</button>`).join('')}</span>`;
    const run = (k, l) => { const r = LR[k] || {}; return cell(l, r.label || (isNum(r.n) ? r.n : null), { tag: 'tracked' }); };
    const recs = AL.rb === 0 ? [cell('Most points', (R.most_points || {}).v, { tag: (R.most_points || {}).season }), cell('League goals', (R.most_league_goals || {}).v, { tag: (R.most_league_goals || {}).season }),
      bw ? cell('Biggest win', String(bw.v).replace('-', '–'), { tag: bw.title ? bw.title.replace(/\s*COM\s*$|^COM\s*/, '').replace(/\s*\d.*$/, '') : '', href: `#page=match&id=${encodeURIComponent(bw.match)}` }) : '', run('unbeaten', 'Unbeaten run'), run('wins', 'Wins run')]
      : AL.rb === 1 ? [run('home_wins', 'Home wins run'), run('home_unbeaten', 'Home unbeaten run')] : [run('away_wins', 'Away wins run'), run('away_unbeaten', 'Away unbeaten run')];
    const ob = objectives(A).map((o, i) => `<button type="button" class="alm-obj" data-alm-obj="${i}" aria-label="${esc(`${o.title}: ${TIER[o.t]}, ${o.val}`)}"><span class="h"><b>${esc(o.title)}</b><span class="${o.t === 3 ? 'gold' : o.t ? '' : 'muted'}">${esc(TIER[o.t])}</span></span><span class="alm-tiers">${[0, 1, 2].map(k => `<i class="${k < o.t ? 'on' : ''}"></i>`).join('')}</span><span class="v"><b>${esc(o.val)}</b><small>${esc(o.sub)}</small></span></button>`).join('');
    const lg = legends().map(x => { const w = Math.min(100, x.prog * 100), gl = isNum(x.gl) && x.gl >= 3 ? ` · ${x.glL} of 50 goals` : '';
      return `<a class="alm-leg" href="#page=player&id=${encodeURIComponent(x.pid)}&ptab=history"><span class="h"><b>${esc(x.p.name || x.pid)}</b><span>${esc(`${x.apL} of 100 apps${gl}`)}</span></span><span class="alm-bar"><i style="width:${w.toFixed(1)}%"></i></span></a>`; }).join('');
    return `<section class="stk-panel alm-panel" aria-label="Club almanac"><div class="alm-col">${kick('SEASONS · OURS v REAL COMO')}${seasons}${hon}<div class="alm-rb">${kick(`RECORD BOOK${nS < 2 ? ' · ALL-TIME = SEASON' : ''}${AL.rb ? ' · ' + sc.toUpperCase() : ''}`)}${seg}</div><div class="alm-cells">${recs.join('')}</div></div>
      <div class="alm-col"><div class="alm-k">${kick('COMO OBJECTIVES')}<small>ours, not EA</small></div>${ob}</div>
      <div class="alm-col"><div class="alm-k">${kick('LEGENDS · ON TRACK')}<small>ours</small></div>${lg || '<p class="alm-note">No appearances read yet.</p>'}<p class="alm-note">Legend mark: 100 apps or 50 goals in our save · inductions from season 3, both of you confirm</p></div></section>`;
  }
  function almRedraw(focusSel) {
    const old = document.querySelector('#main .alm-panel'); if (!old) return; const w = document.createElement('div'); w.innerHTML = almanacPanel(); const nu = w.firstElementChild; old.replaceWith(nu);
    const f = focusSel && nu.querySelector(focusSel); if (f) { f.focus({ preventScroll: true }); if (window.FC && FC.gamepad) FC.gamepad.syncFocus(); }
  }
  document.addEventListener('click', e => {
    if (!e.target.closest) return;
    const h = e.target.closest('#main [data-alm="hon"]'); if (h) { AL.hon = !AL.hon; almRedraw('[data-alm="hon"]'); return; }
    const r = e.target.closest('#main [data-alm-rb]'); if (r) { AL.rb = +r.dataset.almRb; almRedraw(`[data-alm-rb="${AL.rb}"]`); return; }
    const o = e.target.closest('#main [data-alm-obj]'); if (o) { const A = window.FC26_ALMANAC, x = A && objectives(A)[+o.dataset.almObj]; if (x) PN.infoOpen(`${x.title} · ${TIER[x.t]}`, [...x.rows, `Ours, not EA: ${x.sub}.`], o, x.val); return; }
    // Together / Team cards: A = details (duel list) for Who; view tabs (mouse) for Line & Press
    const v = e.target.closest('#main .b11-card [data-b11v]'); if (v) { LP.k = +v.dataset.b11v; lpRedraw(); return; }
    const c = e.target.closest('#main .b11-card[data-b11="who"]'); if (c) whoList(c);
  });
  function lpRedraw() { const old = document.querySelector('#main .b11-card[data-b11="lp"]'); if (!old) return; const had = document.activeElement === old, w = document.createElement('div'); w.innerHTML = lpCard(); const nu = w.firstElementChild; if (!nu) return; nu.classList.add('pn-fade'); old.replaceWith(nu); if (had) { nu.focus({ preventScroll: true }); if (window.FC && FC.gamepad) FC.gamepad.syncFocus(); } }

  // ---------- Coaching: load every day's viz.js for Together / Team / Patterns (lazy, PF-4) ----------
  { const n0 = REG.findings.need, r0 = REG.findings.ready, POOL = new Set(['duo', 'team', 'patterns']);
    REG.findings.need = S => { const a = n0 ? n0(S) : null; return POOL.has(S.tab) && window.PN ? Promise.all([a, PN.ensureAllViz()]) : a; };
    REG.findings.ready = S => (!r0 || r0(S)) && (!POOL.has(S.tab) || !window.PN || PN.allVizReady()); }

  // ---------- pad ----------
  window.PAD_HOOKS = window.PAD_HOOKS || {};
  const onCard = () => { const a = document.activeElement; return a && a.closest ? a.closest('#main .b11-card') : null; };
  window.PAD_HOOKS.r11bCards = {
    z: 2,
    active: () => typeof S === 'object' && S && S.page === 'findings' && !PN.infoOpenNow && !!onCard(),
    prompts: () => { const c = onCard(); return c && c.dataset.b11 === 'lp' ? [['LTRT', 'Tab'], ['X', 'More info'], ['Y', 'Search'], ...(c.querySelectorAll('[data-b11v]').length > 1 ? [['R', 'Switch View']] : [])] : [['A', 'Details'], ['LTRT', 'Tab'], ['X', 'More info'], ['Y', 'Search']]; },
    press(k) {
      const c = onCard(); if (!c) return false;
      if (k === 'X') { (c.dataset.b11 === 'lp' ? lpNote : whoNote)(c); return true; }
      if (k === 'R' && c.dataset.b11 === 'lp') { const n = c.querySelectorAll('[data-b11v]').length; if (n > 1) { LP.k = (LP.k + 1) % n; lpRedraw(); } return true; }
      if (k === 'A' && c.dataset.b11 === 'who') { whoList(c); return true; }
      if (k === 'A' && c.dataset.b11 === 'lp') return true;
      return false;
    },
  };
  window.PAD_HOOKS.premioPicker = {
    z: 9, active: () => !!PK,
    prompts: () => [...(PK && !PK.el.querySelector('[data-pick][disabled]') ? [['A', 'Pick']] : []), ...(PK && vote(PK.who, PK.season) && vote(PK.who, PK.season).src === 'browser' ? [['Y', 'Clear my pick']] : []), ['B', 'Close']],
    press(k) {
      const rs = [...PK.el.querySelectorAll('.pm-pickrow')], i = rs.indexOf(document.activeElement);
      if (k === 'B') { pickClose(); return true; }
      if (k === 'A') { const r = rs[i]; if (r && !r.disabled) pickSet(r.dataset.pick); return true; }
      if (k === 'Y') { const v = vote(PK.who, PK.season); if (v && v.src === 'browser') pickSet(null); return true; }
      if (k === 'UP' || k === 'DOWN') { const r = rs[Math.max(0, Math.min(rs.length - 1, (i < 0 ? 0 : i + (k === 'DOWN' ? 1 : -1))))]; if (r) { r.focus({ preventScroll: true }); r.scrollIntoView({ block: 'nearest' }); if (document.documentElement.dataset.input === 'pad') { document.querySelectorAll('.gp-focus').forEach(x => x.classList.remove('gp-focus')); r.classList.add('gp-focus'); } } return true; }
      return true;
    },
    scrollTarget: () => PK && PK.el.querySelector('.pk-list'),
  };
  addEventListener('hashchange', () => { if (PK) pickClose(true); });
  addEventListener('keydown', e => { if (PK && (e.key === 'Escape' || e.key === 'Backspace')) { e.preventDefault(); e.stopImmediatePropagation(); pickClose(); } }, true);

  window.B11 = { duels, losses, linePress, why, whoCard, lpCard, howBody, afterBody, whyBody, get lp() { return LP; } };
  window.ALM = { panel: almanacPanel, objectives, legends, get state() { return AL; } };
  window.PREMIO = { vote, premioCells, open: pickOpen, close: pickClose, set: pickSet, get open_() { return !!PK; } };
})();
