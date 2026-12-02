// ---------- Match Centre v3 A (approved Figma frame 124:2761): a mosaic of panels on the T5 grid ----------
// Left: MATCH (scorebox + menu + footer) over LEON & PETI · THIS MATCH. Middle: MATCH FACTS (6 key facts + All match facts popup).
// Right: KEY MOMENTS over DEBRIEF. Retired tabs (flow, attacks, players, duo) are not rendered: render() sends them to Facts.
// Round 11a: MATCH FACTS pages its views with R (Facts · xG race · Shots · Shape · Without ball, from <day>.viz.js) and LEON & PETI
// becomes a Pitch Panel (Passes · Losses) with one gate line.
(function () {
  const oldRender = REG.match.render, oldAfter = REG.match.after;
  const KEY = ['Possession %', 'Shots', 'Expected Goals', 'Passes', 'Pass Accuracy %', 'Tackles Won'];
  const SKIP = new Set(['Passes Attempted', 'Pass Accuracy']);
  const pct = v => isNum(v) ? Math.round(v * 100) + ' %' : '–';
  const ctrls = m => { const c = m.controllers; return Array.isArray(c) ? c : Object.values(c || {}); };
  const pan = (title, body, cls = '') => `<section class="mc-pan ${cls}"><h2 class="cen-kick">${esc(title)}</h2>${body}</section>`;
  // day-file match objects carry teams[home, away] + our_side; career rows carry ours/opp. Normalise once.
  function norm(m, id) { if (!m.opp && Array.isArray(m.teams)) { const away = m.our_side === 'away'; m.ours = m.teams[away ? 1 : 0]; m.opp = m.teams[away ? 0 : 1]; }
    if (!m.official_ft && m.official) m.official_ft = m.official; if (!m.day && id) m.day = String(id).split('#')[0]; return m; }
  function sides(m) {
    const rawS = m.score_us_them || [], s = [isNum(rawS[0]) ? rawS[0] : '–', isNum(rawS[1]) ? rawS[1] : '–'], away = m.our_side === 'away';
    const H = away ? (m.opp || 'TBC') : (m.ours || 'COM'), A = away ? (m.ours || 'COM') : (m.opp || 'TBC');
    return { away, H, A, hs: away ? s[1] : s[0], as: away ? s[0] : s[1] };
  }
  const ord = (m, v) => !v ? [null, null] : (m.our_side === 'away' ? [v[1], v[0]] : [v[0], v[1]]);   // official arrays are [us, them] -> home first
  const num = v => v == null ? '–' : (Number.isInteger(v) ? v : fmt(v, 1));
  function factRows(m, keys, half = 'FT') {
    const o = (m.official_ft || {})[half] || {}; return keys.filter(k => o[k] && (factOf(m.id, `official.${half}.${k}`) || {}).trust !== 'blocked').map(k => { const [h, a] = ord(m, o[k]); return `<div class="mc-fr"><b class="h">${num(h)}</b><span>${esc(k === 'Ball Recovery Time (Seconds)' ? 'Ball Recovery Time (s)' : k)}</span><b class="a">${num(a)}</b></div>`; }).join('');
  }
  function teamsHead(m) { const { H, A } = sides(m); return `<div class="mc-teams"><span>${badge(H, H === (m.ours || 'COM'))}<b>${esc(H)}</b></span><span><b>${esc(A)}</b>${badge(A, A === (m.ours || 'COM'))}</span></div>`; }
  function leftPanels(m) {
    const { H, A, hs, as, away } = sides(m);
    const sb = `<div class="mc-sb"><b>FT</b><span>${esc(teamName(H))}</span>${badge(H, !away)}<b class="sc">${esc(hs)} - ${esc(as)}</b>${badge(A, away)}<span>${esc(teamName(A))}</span></div>`;
    const menu = `<nav class="mc-menu"><a class="on" href="#">MATCH FACTS</a><a href="#page=match&id=${encodeURIComponent(m.id)}&tab=debrief">DEBRIEF</a><a href="#" ${m.replay_v2 || m.replay ? `data-replay="${esc(m.id)}@m1"` : ''}>WATCH REPLAY</a></nav>`;
    const meta = m.meta || {}; const foot = `<p class="mc-foot">${away ? 'Away' : 'Home'} · Serie A${meta.date ? ' · ' + esc(shortDate(meta.date)) + ' (in-game)' : ''} · recorded ${esc(shortDate(m.day))}</p>`;
    const k = m.kpis || {}, c1 = ctrls(m).find(c => c.marker === 'p1'), c2 = ctrls(m).find(c => c.marker === 'p2');
    const lc = latestWith(coachFor), T = {}; ((lc && lc.v.next_match_targets) || []).forEach(t => T[t.id] = t);
    const row = (l, sub, v, cls = '') => `<div class="mc-row"><span>${esc(l)}${sub ? `<small>${esc(sub)}</small>` : ''}</span><b class="${cls}">${esc(v)}</b></div>`;
    const gate = (path, v, fmtv) => { const f = factOf(m.id, path); if (!f) return { v: fmtv(v), sub: '' }; if (f.trust === 'blocked') return { blocked: true, v: 'not measurable yet', sub: plainReason(f.blocked_because) }; return { v: fmtv(isNum(f.value) ? f.value : v), sub: f.trust === 'rough' ? (f.words || '') : '' }; };
    // round 11a (X3): the "Reaction after a loss … not measurable yet" sentence became the panel's ONE gate line (duoPanel)
    const lr = k.loss_reaction; let rows = ''; const lrg = factOf(m.id, 'ledger:loss_reaction_ok');
    let lrGate = '';
    if (lrg && lrg.trust === 'blocked') lrGate = shortWhy(lrg.blocked_because);
    else if (lr) { if (lr.share == null || !isNum(lr.n)) lrGate = shortWhy(lr.reason); else rows += row('Reaction after a loss', `press ${lr.press_n}/${lr.n} · cover ${lr.cover_n}/${lr.n}`, `${Math.round(lr.share * lr.n)} of ${lr.n} losses`); }
    const tgt = (id, v) => { const t = T[id]; if (!t || !isNum(v)) return ''; const ok = t.op === '<=' ? v <= t.value : v >= t.value; return ok ? 'g' : 'o'; };
    if (c1) { for (const [lab, path, key, tid, op] of [['RT while defending', 'ledger:sprint_chasing', 'sprint_frac_defence', 'rt_defending', '≤']]) {
        const g = gate(path, c1[key], pct); const sub = [T[tid] ? `target ${op} ${pct(T[tid].value)}` : '', g.sub].filter(Boolean).join(' · ');
        rows += row(`${P1()} · ${lab}`, sub, g.v, g.blocked ? 'muted' : tgt(tid, c1[key])); } }
    // round 11a (Figma 350:6826): two habit rows under the pitch, RT while defending per human; Leon's LT trend lives in his signature strip
    rows += c2 ? row(`${P2()} · RT while defending`, '', pct(c2.sprint_frac_defence)) : row(P2(), '', 'controller not logged', 'muted');
    return `<div class="mc-col">${pan('MATCH · FT', sb + menu + foot, 'hug')}${duoPanel(m, rows, lrGate)}</div>`;
  }
  // first clause of a blocked reason, for a gate line ("minimap markers too unstable: next session's …" -> "minimap markers too unstable")
  const shortWhy = r => plainReason(r).split(/[:;]\s|\.\s/)[0].replace(/[.:;,]$/, '').trim();

  // ---------- round 11a: Match Centre pitch pages (brief 2026-11-29_r11-match-pitch-pages; Figma Match Facts Panel 349:6935,
  //            Leon & Peti Panel 350:6826, pages R11 A1-A4 354:60200 / 354:60522 / 354:60827 / 354:61163) ----------
  // Data: FC26_VIZ[day].matches[k] (matchviz.schema.json). A block that is missing, errored or blocked is NOT a view (no control
  // without data); per-side and per-human gates (shots.validation.*.show_map, passes.humans.P2.trust) show their own hollow state.
  const MV = {};   // per match id: { k: facts view index, d: duo view index, out: shape without ball }
  const mv = id => MV[id] || (MV[id] = { k: 0, d: 0, out: false });
  const XY = (x, y) => pitchPt(x / 10, y / 10);   // viz decimetres -> vertical pitch screen point
  const hs = m => m.our_side === 'away' ? 'them' : 'us';   // which viz side is the home team
  const sideCls = (m, side) => side === hs(m) ? 'h' : 'a';
  function factViews(m) {
    const Z = PN.vizFor(m.id), B = (Z && Z.blocks) || {}, of = ((m.official_ft || {}).FT || {})['Expected Goals'];
    const v = [['facts', 'Facts']];
    if ((PN.ok(B.xg_race) && B.xg_race.series) || (of && isNum(of[0]))) v.push(['xg', 'xG race']);
    if (PN.ok(B.shots) && (B.shots.rows || []).length) v.push(['shots', 'Shots']);
    if (PN.ok(B.positions) && B.positions.slots && Object.keys(B.positions.slots.us || {}).length) v.push(['shape', 'Shape']);
    if (PN.ok(B.pressing) || PN.ok(B.transitions)) v.push(['press', 'Without ball']);
    return { v, B };
  }
  const pnRow = (l, v, o = {}) => `<div class="mc-row pn-row"><span>${esc(l)}</span><b class="${o.cls || ''}">${o.tag ? `<i>${esc(o.tag)}</i>` : ''}${esc(v)}</b></div>`;
  const hNum = v => isNum(v) ? fmt(v, 1) : '–';
  function xgBody(m, B) {
    const X0 = B.xg_race, of = ((m.official_ft || {}).FT || {})['Expected Goals'] || [], oh = ((m.official_ft || {}).HT || {})['Expected Goals'];
    const ser = PN.ok(X0) && X0.series ? X0.series : null, H = hs(m), A = H === 'us' ? 'them' : 'us';
    const tot = { us: of[0], them: of[1] }, last = s => (s && s.length ? s[s.length - 1][1] : 0);
    // official only (no timing): flat steps at HT and FT from the official numbers
    const steps = side => ser ? (ser[side] || []).map(r => [r[0], r[1], r[3]]) : [...(oh && isNum(oh[side === 'us' ? 0 : 1]) ? [[45, oh[side === 'us' ? 0 : 1], 0]] : []), ...(isNum(tot[side]) ? [[90, tot[side], 0]] : [])];
    const sH = steps(H), sA = steps(A), endM = Math.max(90, ...sH.map(r => r[0]), ...sA.map(r => r[0]));
    const top = Math.max(1, ...[tot.us, tot.them, last(sH.map(r => [0, r[1]])), last(sA.map(r => [0, r[1]]))].filter(isNum)) * 1.15;
    const W = 472, Hh = 300, L = 30, R = 64, T = 12, Bm = 28, X = mm => L + mm / endM * (W - L - R), Y = v => Hh - Bm - v / top * (Hh - Bm - T);
    const path = s => { let d = `M${X(0)},${Y(0)}`, p = 0; s.forEach(([mm, v]) => { d += `L${X(mm).toFixed(1)},${Y(p).toFixed(1)}L${X(mm).toFixed(1)},${Y(v).toFixed(1)}`; p = v; }); return d + `L${X(endM).toFixed(1)},${Y(p).toFixed(1)}`; };
    const goals = (s, c) => s.filter(r => r[2]).map(([mm, v]) => `<circle class="xg-g ${c}" cx="${X(mm).toFixed(1)}" cy="${Y(v).toFixed(1)}" r="6"/>`).join('');
    const grid = [0, 1, 2, 3, 4, 5, 6].filter(g => g <= top).map(g => `<line class="xg-grid" x1="${L}" x2="${W - R}" y1="${Y(g)}" y2="${Y(g)}"/>`).join('');
    const ov = [0, 1, 2, 3, 4, 5, 6].filter(g => g <= top).map(g => `<span class="xg-yl" style="top:${(Y(g) / Hh * 100).toFixed(1)}%">${g}</span>`).join('')
      + [0, 45, 90].map(mm => `<span class="xg-xl" style="left:${(X(mm) / W * 100).toFixed(1)}%">${mm}'</span>`).join('')
      + [[H, 'h'], [A, 'a']].map(([s, c]) => { const v = isNum(tot[s]) ? tot[s] : last((s === H ? sH : sA).map(r => [0, r[1]])); return `<span class="xg-end ${c}" style="top:${(Y(v) / Hh * 100).toFixed(1)}%">${esc(s === 'us' ? (m.ours || 'COM') : (m.opp || ''))} ${hNum(v)}</span>`; }).join('');
    const svg = `<svg viewBox="0 0 ${W} ${Hh}" preserveAspectRatio="none" role="img" aria-label="Cumulative xG by minute, home and away">${grid}<line class="xg-ht" x1="${X(45)}" x2="${X(45)}" y1="${T}" y2="${Hh - Bm}"/>
      <path class="xg-l h" d="${path(sH)}"/><path class="xg-l a" d="${path(sA)}"/>${goals(sH, 'h')}${goals(sA, 'a')}</svg>`;
    const anch = !ser ? 'official totals only' : X0.anchored === 'HT+FT' ? 'scaled to the official HT and FT' : 'scaled to the official FT total';
    const [h, a] = ord(m, of.length ? of : null);
    const sc = m.score_us_them || [], gl = ord(m, sc);
    return `<div class="xg-chart">${svg}${ov}</div>${pnRow('Expected Goals · official FT', `${hNum(h)} – ${hNum(a)}`)}${pnRow('Shot timing', ser ? 'rough' : 'not read', { tag: anch, cls: 'muted' })}${pnRow('Goals (● on the line)', `${gl[0] ?? '–'} – ${gl[1] ?? '–'}`)}`;
  }
  function shotsBody(m, B) {
    const S0 = B.shots, rows = S0.rows || [], val = S0.validation || {}, H = hs(m);
    const of = ((m.official_ft || {}).FT || {}).Shots || [];
    let svg = '', hid = '';
    for (const side of ['us', 'them']) {
      const vs = val[side] || {}, show = vs.show_map !== false, c = sideCls(m, side);
      if (!show) { const n = isNum(vs.radar) ? vs.radar : rows.filter(r => r[1] === side && isNum(r[2])).length, off = isNum(vs.official) ? vs.official : null;
        hid += `<div class="pn-hollow ${side === 'us' ? 'top' : 'bot'}"><b>${side === 'us' ? 'Our' : 'Their'} spots not reliable</b><small>located ${n}${off != null ? ` · official ${off}` : ''}${isNum(vs.ratio) ? ` (${fmt(vs.ratio, 1)}×)` : ''}</small></div>`; continue; }
      rows.filter(r => r[1] === side && isNum(r[2]) && isNum(r[3])).forEach(r => { const [sx, sy] = XY(r[2], r[3]), g = r[5] === 'goal', rad = (0.9 + Math.min(1, r[4] || 0) * 1.6).toFixed(2);
        svg += `<circle class="sh ${c}${g ? ' g' : ''}${r[6] === 0 ? ' nopad' : ''}" cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="${rad}"><title>${Math.floor(r[0])}' · xG ${fmt(r[4], 2)} · ${esc(r[5] || 'outcome not read')}</title></circle>`; });
    }
    const [h, a] = ord(m, of.length ? of : null), loc = s => isNum((val[s] || {}).radar) ? val[s].radar : rows.filter(r => r[1] === s && isNum(r[2])).length, [lh, la] = H === 'us' ? [loc('us'), loc('them')] : [loc('them'), loc('us')];
    const anyHidden = !!hid;
    return `<div class="pp-pitch pn-pitch" data-nomin>${pitchSVG('', { overlay: svg, noArrow: false })}${hid}</div>
      ${pnRow('Shots · official', `${num(h)} – ${num(a)}`)}${pnRow('Located on the radar', `${lh} – ${la}`, { tag: 'spots rough 1–3 m', cls: '' })}
      ${pnRow(anyHidden ? 'Shot map' : '● goal · ○ shot · size = xG', anyHidden ? 'hidden where located > 1.5× official' : 'dashed = no pad press', { cls: 'muted' })}`;
  }
  function shapeBody(m, B, st) {
    const Pp = B.positions, us = (Pp.slots || {}).us || {}, ph = st.out ? 'out' : 'in', H = hs(m);
    let ov = '';
    Object.entries(us).forEach(([slot, v]) => { const p = v && v[ph]; if (!p || !isNum(p[0])) return; const [sx, sy] = XY(p[0], p[1]);
      ov += `<g class="pos us ${H === 'us' ? 'h' : 'a'}"><circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="3.4"/><text x="${sx.toFixed(1)}" y="${(sy + 1.3).toFixed(1)}" text-anchor="middle">${esc(slot)}</text></g>`; });
    const rb = B.ribbon && PN.ok(B.ribbon) ? B.ribbon.median_line_out_m : null;
    const seg = `<div class="pn-seg" role="group" aria-label="Phase (A)"><button type="button" tabindex="-1" data-pnout="0" class="${st.out ? '' : 'on'}">With ball</button><button type="button" tabindex="-1" data-pnout="1" class="${st.out ? 'on' : ''}">Without ball</button></div>`;
    return `${seg}<div class="pp-pitch pn-pitch" data-nomin>${pitchSVG('', { overlay: ov, noArrow: false })}</div>
      ${pnRow('Back line without ball', isNum(rb) ? `${fmt(rb, 1)} m` : '–', { tag: 'median · rough' })}
      ${pnRow('Shape between halves', isNum(Pp.split_half_shift_m) ? `moved ${fmt(Pp.split_half_shift_m, 0)} m` : '–', { tag: Pp.stable ? 'stable' : 'not stable', cls: Pp.stable ? '' : 'muted' })}`;
  }
  function pressBody(m, B) {
    const Pr = PN.ok(B.pressing) ? B.pressing : null, Tr = PN.ok(B.transitions) ? B.transitions : null, al = (Tr || {}).after_loss || {};
    const brt = ((m.official_ft || {}).FT || {})['Ball Recovery Time (Seconds)'], [bh, ba] = ord(m, brt || null);
    const p2off = ((((B.passes || {}).humans || {}).P2) || {}).trust === 'blocked';
    const bar = (who, cls, r, grey) => { const n = r && isNum(r.n) ? r.n : null, hi = r && isNum(r.high) ? r.high : null, mx = Math.max(1, ...Object.values((Pr || {}).by_human || {}).map(x => x.n || 0));
      return `<div class="pn-bar${grey ? ' grey' : ''}"><span>${esc(who)}</span><i class="tr"><i class="${cls} lo" style="width:${n != null ? n / mx * 100 : 0}%"></i><i class="${cls}" style="width:${hi != null ? hi / mx * 100 : 0}%"></i></i><b>${grey || n == null ? '– overlay off' : `${n} · ${hi} high`}</b></div>`; };
    const ring = Pr && isNum(Pr.ppda_off) ? `<div class="pn-ring"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52"/></svg><b>${fmt(Pr.ppda_off, 2)}</b><small>PPDA-off · official</small></div>` : '';
    const cell = (k, n, of, tone) => `<div class="dcell l"><span class="k">${esc(k)}</span><span class="v ${tone}">${isNum(n) && of ? `${n} of ${of}` : '–'}<i>rough</i></span></div>`;
    return `<div class="pn-press">${ring}<div class="pn-cells">${cell('Regained ≤ 5 s after a loss', al.regain_5s, al.measurable, 'pos')}${cell('Their shot ≤ 15 s after a loss', al.their_shot_15s, al.measurable, 'neg')}</div></div>
      ${Pr && Pr.by_human ? `<p class="pn-cap">Presses by who (pad) · bright = in their half</p>${bar(P1(), 'p1', Pr.by_human.P1)}${bar(P2(), 'p2', Pr.by_human.P2, p2off)}` : ''}
      ${Pr ? pnRow('High press share', PN.pct0(Pr.high_press_share), { tag: 'rough' }) : ''}${brt ? pnRow('Ball Recovery Time · official', `${num(bh)} s – ${num(ba)} s`) : ''}${Tr ? pnRow('Losses with a gap-free window', `${al.measurable ?? '–'} of ${al.n ?? '–'}`, { cls: 'muted' }) : ''}`;
  }
  function factsPanel(m) {
    const { v, B } = factViews(m), st = mv(m.id), k = Math.min(st.k, v.length - 1), key = v[k][0];
    const body = key === 'xg' ? xgBody(m, B) : key === 'shots' ? shotsBody(m, B) : key === 'shape' ? shapeBody(m, B, st) : key === 'press' ? pressBody(m, B)
      : `<div class="mc-facts">${factRows(m, KEY)}</div><button class="btn mc-all" type="button">All match facts</button>`;
    return `<section class="mc-pan facts pn-facts v-${key}" tabindex="0" data-pn="facts" aria-label="Match facts: ${esc(v[k][1])} (R switches view)"><h2 class="cen-kick">${esc(key === 'facts' ? 'MATCH FACTS · FT' : 'MATCH FACTS · ' + v[k][1].toUpperCase())}</h2>${teamsHead(m)}<div class="pn-body">${body}</div>${PN.dots(v.length, k)}</section>`;
  }
  // Leon & Peti · this match (Figma 350:6826): R views Passes / Losses on a horizontal pitch (attack left -> right, UX-4)
  function duoViews(B) { const v = []; if (PN.ok(B.passes) && B.passes.humans) v.push(['passes', 'Passes']); if (PN.ok(B.losses) && (B.losses.rows || []).length) v.push(['losses', 'Losses']); return v; }
  function duoPanel(m, rows, lrGate) {
    const Z = PN.vizFor(m.id), B = (Z && Z.blocks) || {}, v = duoViews(B), st = mv(m.id), k = Math.min(st.d, Math.max(0, v.length - 1));
    const title = `${P1().toUpperCase()} & ${P2().toUpperCase()} · THIS MATCH`, hu = (B.passes || {}).humans || {}, p2 = hu.P2 || {}, grey = p2.trust === 'blocked';
    const cov = (B.passes || {}).p2_overlay_coverage, gate = grey ? PN.gate(`${P2()}: Input Overlay ${isNum(cov) ? 'on ' + PN.pct0(cov) + ' of his time on the ball' : 'off'}`) : lrGate ? PN.gate(`loss reaction · ${lrGate.replace(/^minimap\s+/i, '')}`) : '';
    if (!v.length) return pan(title, gate + rows, 'grow');
    const key = v[k][0], H = pt => [pt[0] / 10, pt[1] / 10];
    let ov = '', cells = '';
    const hc = h => h === 'P1' ? 'p1' : h === 'P2' ? 'p2' : 'un', gr = h => h === 'P2' && grey ? ' grey' : '';
    if (key === 'passes') {
      (B.passes.rows || []).filter(r => isNum(r[3]) && isNum(r[5]) && r[5] - r[3] >= 100).forEach(r => { const [x0, y0] = H([r[3], r[4]]), [x1, y1] = H([r[5], r[6]]);
        ov += `<line class="pa ${hc(r[1])}${r[7] ? '' : ' lost'}${gr(r[1])}" x1="${x0.toFixed(1)}" y1="${y0.toFixed(1)}" x2="${x1.toFixed(1)}" y2="${y1.toFixed(1)}" marker-end="url(#pnArr-${hc(r[1])})"/>`; });
      const kc = (h, lab) => { const x = hu[h] || {}; return h === 'P2' && grey ? `<div class="dcell"><span class="k">${esc(lab)} kept</span><span class="v muted">–<i>overlay off</i></span></div>` : `<div class="dcell"><span class="k">${esc(lab)} kept</span><span class="v">${isNum(x.kept) ? `${x.kept} of ${x.n}` : '–'}<i>${x.trust === 'rough' ? 'rough' : isNum(x.kept_share) ? PN.pct0(x.kept_share) : ''}</i></span></div>`; };
      cells = kc('P1', P1()) + kc('P2', P2()) + `<div class="dcell"><span class="k">To each other</span><span class="v">${isNum((hu.P1 || {}).to_partner) ? hu.P1.to_partner : '–'} · ${grey ? '–' : isNum(p2.to_partner) ? p2.to_partner : '–'}<i>${esc(P1().charAt(0))}→${esc(P2().charAt(0))} · ${esc(P2().charAt(0))}→${esc(P1().charAt(0))}</i></span></div><p class="pn-leg">lines = forward passes ≥ 10 m · faded = lost</p>`;
    } else {
      const L0 = B.losses, by = L0.by_human || {}, tot = h => Object.values(by[h] || {}).reduce((a, x) => a + (x.n || 0), 0), sh = h => Object.values(by[h] || {}).reduce((a, x) => a + (x.their_shot || 0), 0);
      (L0.rows || []).filter(r => isNum(r[3])).forEach(r => { const [x, y] = H([r[3], r[4]]), a = r[5];
        ov += `<circle class="lo ${hc(r[1])} ${a === 'their_shot' ? 'shot' : a === 'regained' ? 'reg' : ''}${gr(r[1])}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${a === 'their_shot' ? 1.7 : 1.2}"/>`; });
      const lc = (h, lab, tone) => h === 'P2' && grey ? `<div class="dcell"><span class="k">${esc(lab)} lost</span><span class="v muted">–<i>overlay off</i></span></div>` : `<div class="dcell"><span class="k">${esc(lab)} lost</span><span class="v ${tone}">${tot(h)}<i>${sh(h)} → their shot</i></span></div>`;
      cells = lc('P1', P1(), '') + lc('P2', P2(), sh('P2') > sh('P1') ? 'neg' : '') + `<p class="pn-leg">● ring = their shot ≤ 15 s · ○ = regained</p>`;
    }
    const defs = `<defs>${['p1', 'p2', 'un'].map(c => `<marker id="pnArr-${c}" viewBox="0 0 6 6" refX="5" refY="3" markerWidth="4" markerHeight="4" orient="auto"><path d="M0,0 L6,3 L0,6 Z" class="ar ${c}"/></marker>`).join('')}</defs>`;
    const tabs = `<nav class="pp-views r2tabs pn-tabs" aria-label="Switch view (R)">${v.map(([, l], i) => `<a class="${i === k ? 'on' : ''}" data-pnd="${i}" tabindex="-1">${esc(l)}</a>`).join('')}</nav>`;
    return `<section class="mc-pan grow pn-duo v-${key}" tabindex="0" data-pn="duo" aria-label="${esc(title)}: ${esc(v[k][1])} (R switches view)"><header class="pn-head"><h2 class="cen-kick">${esc(title)}</h2>${tabs}</header>${gate}
      <div class="pn-duo-body"><div class="pn-hpitch">${pitchSVG(defs + ov, { horizontal: true, noArrow: true })}</div><div class="pn-dcells">${cells}</div></div>${rows}</section>`;
  }
  function redrawPanel(which) {
    const S0 = parseHash(), m = matchData(S0.id); if (!m) return;
    const old = document.querySelector(`#main [data-pn="${which}"]`); if (!old) return; const had = document.activeElement === old || old.contains(document.activeElement);
    const w = document.createElement('div'); w.innerHTML = which === 'facts' ? factsPanel(norm(m, S0.id)) : (() => { const col = document.createElement('div'); col.innerHTML = leftPanels(norm(m, S0.id)); return col.querySelector('[data-pn="duo"]').outerHTML; })();
    const nu = w.firstElementChild; old.replaceWith(nu); nu.classList.add('pn-fade');
    if (had) { nu.focus({ preventScroll: true }); if (window.FC && FC.gamepad) FC.gamepad.syncFocus(); }
    try { prompts(); } catch (e) { /* */ }
  }
  function stepView(which, d = 1) {
    const S0 = parseHash(), m = matchData(S0.id); if (!m) return false; norm(m, S0.id); const st = mv(m.id);
    if (which === 'facts') { const n = factViews(m).v.length; if (n < 2) return false; st.k = (Math.min(st.k, n - 1) + d + n) % n; }
    else { const n = duoViews((PN.vizFor(m.id) || {}).blocks || {}).length; if (n < 2) return false; st.d = (Math.min(st.d, n - 1) + d + n) % n; }
    redrawPanel(which); return true;
  }
  function panelNote(which, origin) {
    const S0 = parseHash(), m = matchData(S0.id); if (!m) return; norm(m, S0.id);
    const Z = PN.vizFor(m.id), B = (Z && Z.blocks) || {};
    if (which === 'facts') { const { v } = factViews(m), key = v[Math.min(mv(m.id).k, v.length - 1)][0], b = { xg: B.xg_race, shots: B.shots, shape: B.positions, press: B.pressing }[key];
      if (!b) return PN.infoOpen('Match facts · method', ['Official numbers from the game\'s Match Facts screen.'], origin);
      return PN.infoOpen(`${v.find(x => x[0] === key)[1]} · method`, [b.src || '', b.note_trust || '', key === 'press' && B.transitions ? (B.transitions.note_trust || '') : ''].filter(Boolean), origin, `trust: ${b.trust}${PN.trustWord(b.trust) ? ' (' + PN.trustWord(b.trust) + ')' : ''}`); }
    const b = mv(m.id).d === 1 ? B.losses : B.passes; if (!b) return;
    PN.infoOpen(`${P1()} & ${P2()} · method`, [b.src || '', b.note_trust || '', ((b.validation || {}).verdict ? `pad passes v official: ${b.validation.verdict} (ratio ${b.validation.ratio})` : '')].filter(Boolean), origin, `trust: ${b.trust}`);
  }
  window.MC_VIEWS = { stepView, get state() { return MV; }, factViews: id => { const m = matchData(id); return m ? factViews(norm(m, id)).v.map(x => x[0]) : []; } };
  // ---- KEY MOMENTS (round 11b, brief 2026-11-29_r11b-key-moments; Figma Key Moment Row 359:7067, panel 359:7068) ----
  // One goal = one row of label/value cells: minute + score on the left, then Build-up (seen · s / hidden · s), Started (third ·
  // lane) for a seen build-up, and for a conceded goal the "why they scored" cells from viz.js goals_3d (Lost by · Out of pos. ·
  // Unmarked) or "3D view · not run". No subline can wrap into the next row (the old 1366 overlap). A on a seen row = watch.
  const THIRD = { def: 'own third', mid: 'midfield', att: 'their third' };
  const HUM = h => h === 'P1' ? P1() : h === 'P2' ? P2() : h ? 'AI mate' : null;
  const HOW = { failed_pass: 'pass', misplaced_pass: 'pass', lost_on_ball: 'on the ball', failed: 'tackled', pass: 'pass', through: 'through', lob_cross: 'lob / cross', long: 'long ball', dribble: 'dribble' };
  // goals_3d may arrive as {status, trust, against[], for[]} / {rows, cols} / a plain list (docs/ux_round11_plan.md §6): normalise once
  function goals3d(m) {
    const v = PN.vizFor(m.id), b = v && v.blocks ? v.blocks.goals_3d : null; if (!b || (b.status && b.status !== 'ok') || b.trust === 'blocked') return { ok: false, rows: [], b };
    let rows = Array.isArray(b) ? b : b.against || b.conceded || b.goals_against || b.goals || [];
    if (b.cols && b.rows) rows = b.rows.map(r => Object.fromEntries(b.cols.map((c, i) => [c, r[i]])));
    rows = rows.filter(r => !r.side || r.side === 'them' || r.team === 'them' || r.kind === 'conceded').map(r => {
      const lb = r.lost_by && typeof r.lost_by === 'object' ? r.lost_by : { human: r.lost_by || r.human, how: r.how, pad: r.button };
      return { min: isNum(r.minute) ? r.minute : isNum(r.min) ? r.min : null, human: lb.human || null, none: r.lost_by === null || r.no_loss === true, measured: r.measured !== false, how: lb.how || r.how || null, button: lb.pad || r.button || null,
        oop: isNum(r.out_of_position) ? r.out_of_position : Array.isArray(r.out_of_position) ? r.out_of_position.length : null,
        unm: isNum(r.unmarked) ? r.unmarked : isNum(r.unmarked_5m) ? r.unmarked_5m : null, cov: isNum(r.coverage) ? r.coverage : null, trust: r.trust || b.trust }; });
    return { ok: true, rows, b };
  }
  const kmCell = (k, v, tag, tone = '') => `<span class="dcell km-c"><span class="k">${esc(k)}</span><span class="v ${tone}">${esc(v == null || v === '' ? '–' : String(v))}${tag ? `<i>${esc(tag)}</i>` : ''}</span></span>`;
  function momentCells(m, x, i, G) {
    const fg = factOf(m.id, `goal_moments[${i}]`), blocked = fg && fg.trust === 'blocked';
    const seen = !blocked && (fg ? fg.trust !== 'missing' : (x.moment_observed || x.observed));
    const why = blocked ? plainReason(fg.blocked_because) : '', hid = ((x.note || '').match(/hidden (?:for )?(\d+(?:\.\d+)?) s/) || why.match(/hidden (?:for )?(\d+(?:\.\d+)?) s/) || [])[1];
    const c = [];
    if (blocked) c.push(/hidden|not seen/i.test(why) ? kmCell('Build-up', 'hidden', hid ? `${Math.round(+hid)} s` : '', 'muted') : kmCell('Build-up', 'not measurable', '', 'muted'));
    else if (seen) { const bu = x.build_up || {}; c.push(kmCell('Build-up', isNum(bu.dur) ? `${fmt(bu.dur, 1)} s` : 'seen', isNum(bu.dur) ? 'seen' : ''));
      if (bu.start_third) c.push(kmCell('Started', THIRD[bu.start_third] || bu.start_third, bu.lane || '')); }
    else c.push(kmCell('Build-up', 'hidden', hid ? `${Math.round(+hid)} s` : '', 'muted'));
    if (x.team !== 'us') {
      const g = G.ok ? G.rows.find(r => isNum(r.min) && Math.abs(r.min - x.minute) <= 1.5) || null : null;
      if (g && g.measured) { const who = g.none ? 'no loss' : HUM(g.human) || 'AI mate';
        c.length = 0;   // the three 3D cells say why they scored; the build-up stays one A press away (watch) when it was seen
        c.push(kmCell('Lost by', who, g.none ? '' : (HOW[g.how] || g.how || '')), kmCell('Out of pos.', g.oop), kmCell('Unmarked', g.unm, isNum(g.unm) ? '≥ 5 m' : '')); }
      else c.push(kmCell('3D view', g ? 'not measured' : 'not run', '', 'muted'));
    }
    return { cells: c.slice(0, 3).join(''), seen };
  }
  function moments(m) {
    const g = m.goal_moments || m.goals || [], G = goals3d(m);
    const li = g.map((x, i) => { const team = x.team === 'us' ? (m.ours || 'COM') : m.opp, { cells, seen } = momentCells(m, x, i, G);
      const sc = String(x.score || '').replace('-', '–'), lab = `${Math.floor(x.minute)}' · ${teamName(team)} ${sc}`;
      return `<li class="km-row${seen ? ' seen' : ''}"${seen ? ` data-replay="${esc(m.id)}@g${i}" aria-label="${esc(lab)}: watch the build-up"` : ` aria-label="${esc(lab)}"`}><span class="km-when"><b>${Math.floor(x.minute)}'</b><small>${esc(team)} ${esc(sc)}</small></span><span class="km-cells">${cells}</span><i class="km-go" aria-hidden="true">${seen ? '›' : ''}</i></li>`; }).join('');
    const tw = G.ok ? PN.trustWord(G.b.trust) : '';
    return pan(`KEY MOMENTS · ${g.length} GOAL${g.length === 1 ? '' : 'S'}${tw ? ' · ' + tw.toUpperCase() : ''}`, g.length ? `<ul class="mc-mom km fc-scroll">${li}</ul>` : '<p class="mc-foot">No goals in this match.</p>', 'kmom');
  }
  function debrief(m) {
    const { hs, as, away } = sides(m), r = resultOf(m), us = away ? as : hs, them = away ? hs : as;
    const c1 = ctrls(m).find(c => c.marker === 'p1'), o = (m.official_ft || {}).FT || {}, tw = o['Tackles Won'], tk = o['Tackles'];
    const pc = m.plan_check; const steps = [['1 · Result', `${teamName(m.ours || 'COM')} ${({ W: 'won', D: 'drew', L: 'lost' })[r] || ''} ${us}–${them} ${away ? 'away' : 'at home'}`], ['2 · Plan check', pc ? `${pc.kept || 0} of ${pc.n || 0} kept` : 'no plan yet'],
      ['3 · Habits', c1 ? `${P1()}: RT ${pct(c1.sprint_frac_defence)}` : 'not logged'], ['4 · Together', tw && tk && tk[0] ? `Tackles Won ${Math.round(tw[0] / tk[0] * 100)} %` : '–'], ['5 · Next plan', ((latestWith(coachFor) || {}).v || {}).tactics ? latestWith(coachFor).v.tactics.formation : '–']];
    return pan('DEBRIEF · 5 STEPS', `<ol class="mc-steps">${steps.map(([a, b]) => `<li><b>${esc(a)}</b><span>${esc(b)}</span></li>`).join('')}</ol><a class="btn pri" href="#page=match&id=${encodeURIComponent(m.id)}&tab=debrief">Start Debrief</a>`, 'deb');
  }
  // grid brief: Facts and Debrief are the two tabs of ONE Sub-tab Bar (view state, no slide); the band meta names the match
  window.mcBar = function (m, S) {
    norm(m, S.id); const { H, A, hs, as } = sides(m), meta = m.meta || {}, d = meta.date || m.date;
    const title = `${teamName(H)} ${hs}–${as} ${teamName(A)}${d ? ' · ' + shortDate(d) : ''}`;
    return GRID.stb([{ label: 'Facts', href: href({ page: 'match', id: S.id }), on: S.tab !== 'debrief' }, { label: 'Debrief', href: href({ page: 'match', id: S.id, tab: 'debrief' }), on: S.tab === 'debrief' }], { label: 'Match Centre tabs', meta: esc(title) });
  };
  function popup(m) {
    const o = m.official_ft || {}, halves = ['FT', 'HT'].filter(h => o[h]);
    const all = h => Object.keys(o[h] || {}).filter(k => !SKIP.has(k));
    return `<div class="mc-pop" hidden role="dialog" aria-label="All match facts"><div class="mc-dim" data-close></div><div class="mc-card"><button type="button" class="mc-x" data-close aria-label="Close (B)">×</button>
      <header>${teamsHead(m)}<div class="mc-ttl"><b>ALL MATCH FACTS</b><span class="mc-half">${halves.map((h, i) => `<button data-half="${h}" class="${i ? '' : 'on'}">${h === 'FT' ? 'Full Time' : 'Half Time'}</button>`).join('')}</span></div></header>
      ${halves.map((h, i) => { const ks = all(h), mid = Math.ceil(ks.length / 2); return `<div class="mc-cols" data-h="${h}" ${i ? 'hidden' : ''}><div>${factRows(m, ks.slice(0, mid), h)}</div><div>${factRows(m, ks.slice(mid), h)}</div></div>`; }).join('')}
      <p class="mc-foot">Official numbers from the game's Match Facts screen (${esc(shortDate(m.day))} session). B or Esc closes.</p></div></div>`;
  }
  REG.match.render = function (S) {
    if (S.tab && !['facts', 'debrief', 'replay'].includes(S.tab)) {   // QA O3/MC7/MC11: Summary/Flow/Attacks/Players/Duo are retired
      const to = S.tab === 'duo' ? '#page=findings&tab=duo' : href({ page: 'match', id: S.id });
      try { history.replaceState(null, '', location.href.split('#')[0] + to); } catch (e) { /* */ }
      if (S.tab === 'duo') { setTimeout(render, 0); return ''; }
      S = parseHash(); }
    if (!S.id) { const ms = matchList(); if (ms.length) { S.id = ms[ms.length - 1].id; try { history.replaceState(null, '', location.href.split('#')[0] + href({ ...S })); } catch (e) { /* */ } } }
    const m0 = matchData(S.id); if (!m0) return `<div class="mc-pan hug" style="max-width:calc(700 * var(--px))"><h2 class="cen-kick">MATCH NOT FOUND</h2><p class="mc-foot">This link points to a match that isn’t in the data.</p><a class="btn pri" href="#page=matches">All matches</a></div>`; const m = norm(m0, S.id);
    // round 11b (X7): #page=match&id=…&view=shots opens MATCH FACTS on that view (profile "Shots on the pitch"); the param is view state, dropped once read
    if (S.view) { const i = factViews(m).v.findIndex(x => x[0] === S.view); if (i >= 0) mv(m.id).k = i; const p = new URLSearchParams(location.hash.slice(1)); p.delete('view'); delete S.view; try { history.replaceState(history.state, '', location.href.split('#')[0] + '#' + p.toString()); } catch (e) { /* */ } }
    const facts = factsPanel(m);
    return `${window.mcBar(m, S)}<div class="mc3" data-grid="g2">${leftPanels(m)}${facts}<div class="mc-col">${moments(m)}${debrief(m)}</div></div>${popup(m)}`;
  };
  REG.match.tabs = () => ['facts', 'debrief'];   // Z/C never drop into the retired analysis tabs
  // round 11a: the day's viz.js loads with the day file (lazy, PF-4); a missing file = the panels keep their official-only views
  { const n0 = REG.match.need, r0 = REG.match.ready;
    REG.match.need = S => { const r = matchRef(S.id) || matchList()[matchList().length - 1], d = r ? r.day : null; return Promise.all([n0 ? n0(S) : null, PN.ensureViz(d)]); };
    REG.match.ready = S => { const r = matchRef(S.id); return !!(r0 ? r0(S) : true) && (!r || PN.vizReady(r.day)); }; }
  REG.match.after = function (S, root) {
    if (S.tab === 'replay' && typeof RP2 === 'object' && !document.querySelector('.rp2')) { const m = matchData(S.id); if (m) setTimeout(() => RP2.open(m, isNum(+S.t) && S.t !== undefined ? 'm' + (+S.t) : 0, null), 0); }
    if (oldAfter) try { oldAfter.call(this, S, root); } catch (e) { /* old tab hooks */ }
    const pop = root.querySelector('.mc-pop'); if (!pop) return; const allBtn = () => document.querySelector('#main .mc-all');
    // round 11a: panel views (mouse): dots / view tabs / phase segment; the All match facts button is re-created by a view change
    root.addEventListener('click', e => {
      const t = e.target; if (!t.closest) return;
      const d = t.closest('[data-pnv]'); if (d) { const m = matchData(S.id); if (m) { mv(m.id).k = +d.dataset.pnv; redrawPanel('facts'); } return; }
      const dd = t.closest('[data-pnd]'); if (dd) { const m = matchData(S.id); if (m) { mv(m.id).d = +dd.dataset.pnd; redrawPanel('duo'); } return; }
      const o = t.closest('[data-pnout]'); if (o) { const m = matchData(S.id); if (m) { mv(m.id).out = o.dataset.pnout === '1'; redrawPanel('facts'); } return; }
      if (t.closest('.mc-all')) openAll();
    });
    const stripAllParam = () => {
      const raw = location.hash.replace(/^#/, '');
      if (!/(?:^|&)all=/.test(raw)) return;
      const p = new URLSearchParams(raw);
      p.delete('all');
      delete S.all;
      const nextHash = '#' + p.toString();
      try { history.replaceState(history.state, '', location.href.split('#')[0] + nextHash); } catch (e) { /* */ }
    };
    const setAllParam = () => {
      const p = new URLSearchParams(location.hash.replace(/^#/, ''));
      p.set('all', '1');
      S.all = '1';
      try { history.replaceState(history.state, '', location.href.split('#')[0] + '#' + p.toString()); } catch (e) { /* */ }
    };
    const close = () => {
      pop.hidden = true;
      stripAllParam();
      { const b = allBtn(); b && b.focus(); }
      try { prompts(); } catch (e) { /* */ }
    };
    if (pop.parentNode !== document.body) { document.querySelectorAll('body > .mc-pop').forEach(x => x.remove()); document.body.appendChild(pop); }
    function openAll() { pop.hidden = false; setAllParam(); setTimeout(() => { try { prompts(); } catch (e) { /* */ } }, 0); const f = pop.querySelector('[data-half].on'); f && f.focus(); }
    pop.addEventListener('click', e => { if (e.target.closest('[data-close]')) close(); const h = e.target.closest('[data-half]'); if (h) { pop.querySelectorAll('[data-half]').forEach(x => x.classList.toggle('on', x === h)); pop.querySelectorAll('.mc-cols').forEach(c => c.hidden = c.dataset.h !== h.dataset.half); } });
    if (window.__mcKey) removeEventListener('keydown', window.__mcKey, true);
    window.__mcKey = e => { if (!pop.hidden && (e.key === 'Escape' || e.key === 'b' || e.key === 'B' || e.key === 'Backspace')) { e.preventDefault(); e.stopImmediatePropagation(); close(); } };
    addEventListener('keydown', window.__mcKey, true);
    if (S.all) { pop.hidden = false; setTimeout(() => { try { prompts(); } catch (e) { /* */ } }, 0); }
    root.querySelectorAll('.mc-menu a[href="#"]:not([data-replay])').forEach(a => a.addEventListener('click', e => e.preventDefault()));
  };
  // Pad map (brief r11-match-pitch-pages §4): R = next view of the focused panel (Leon & Peti when it has focus, else MATCH FACTS);
  // A on MATCH FACTS · Shape = with / without ball; X = method note of the focused panel; B Back, LT RT tabs and Y Search stay global.
  window.PAD_HOOKS = window.PAD_HOOKS || {};
  const onPanel = () => { const a = document.activeElement; return a && a.closest ? a.closest('#main [data-pn]') : null; };
  window.PAD_HOOKS.matchViews = {
    z: 1,
    active: () => typeof S === 'object' && S && S.page === 'match' && (S.tab || 'facts') === 'facts' && !!document.querySelector('#main [data-pn="facts"]') && !PN.infoOpenNow,
    prompts() {
      const p = onPanel(), m = matchData(parseHash().id), st = m ? mv(m.id) : { k: 0 };
      const shape = p && p.dataset.pn === 'facts' && p.classList.contains('v-shape');
      return [['A', shape ? (st.out ? 'With ball' : 'Without ball') : 'Select'], ['B', 'Back'], ['LTRT', 'Tab'], ...(p ? [['X', 'More info']] : []), ['Y', 'Search'], ['R', 'Switch View']];
    },
    press(k) {
      const p = onPanel();
      if (k === 'R') return stepView(p && p.dataset.pn === 'duo' ? 'duo' : 'facts') || true;
      if (k === 'X' && p) { panelNote(p.dataset.pn, p); return true; }
      if (k === 'A' && p && p.dataset.pn === 'facts' && p.classList.contains('v-shape') && document.activeElement === p) { const m = matchData(parseHash().id); if (m) { mv(m.id).out = !mv(m.id).out; redrawPanel('facts'); } return true; }
      return false;
    },
  };
})();
