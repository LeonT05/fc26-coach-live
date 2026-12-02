/* Squad › Nations (UI round 9, Peti 27 Nov: "what % each nationality is, so when signing we can watch it").
   Brief docs/ui_changes/2026-11-27_squad-nations.md. Figma (file QeCUkHXbS34AlbGkdoliCJ): N1 333:50909 (1920), N2 333:56061
   (1366); parts in section 333:5153: Nation Share Row 333:5223, Nations Header 333:5224, Quota Meter 333:5940, Quota Player Row
   333:5969, Nations Panel 333:48202. G1 frame: the nation table (150-1116) + the quota panel (1146-1770).
   Data, nothing guessed:
   - squad = the first team on the Squad Status list (squadList(): career players + every Squad Hub read), loanees IN counted,
     players out on loan and the academy not; a list name the game never gave an OVR or a position for and the base DB does
     not know (an OCR leftover) is not counted (the panel says how many);
   - nationality = FC 26 base DB (external_players.js), by name; no record = "Unknown";
   - leaving = the latest Director file's summer_plan.leaving (sold, loan ends); after summer = squad - leaving + the ★ targets
     marked on Transfers › Sign (window.SIGN.targetRows(), localStorage, both viewers in this browser);
   - rules = house_rules.js (round 11a, one source: live rules + compliance from the pipeline; the ★ targets are added here),
     fallback squad_rules.js; the side panel is the Rulebook (Figma 351:6722), sources on X. */
'use strict';
(function () {
  const NT = { sort: { k: 'now', dir: 'desc' }, focus: null };
  // ISO codes for the flag files (assets/flags/<iso>.svg; a missing file falls back to xx.svg). A code table, not a guess.
  const ISO = { Italy: 'it', Spain: 'es', Argentina: 'ar', France: 'fr', Croatia: 'hr', Germany: 'de', Brazil: 'br', Senegal: 'sn', Greece: 'gr',
    Kosovo: 'xk', Belgium: 'be', Holland: 'nl', Netherlands: 'nl', Sweden: 'se', England: 'gb-eng', Scotland: 'gb-sct', Portugal: 'pt', Switzerland: 'ch',
    Poland: 'pl', Serbia: 'rs', 'Bosnia and Herzegovina': 'ba', Colombia: 'co', Uruguay: 'uy', Denmark: 'dk', Morocco: 'ma', Nigeria: 'ng', Japan: 'jp',
    'United States': 'us', Albania: 'al', 'Türkiye': 'tr', Turkey: 'tr' };
  const pct = x => isNum(x) ? `${(Math.round(x * 1000) / 10).toFixed(1)} %` : '–';
  const flagImg = (nation, iso) => { const c = String(iso || ISO[nation] || 'xx').toLowerCase().replace(/[^a-z-]/g, '') || 'xx';
    return `<img class="flag" src="assets/flags/${c}.svg" alt="${esc(nation || '')}" onerror="this.onerror=null;this.src='assets/flags/xx.svg'">`; };
  // round 11a (brief 2026-11-29_r11-rulebook): ONE source for the rules = house_rules.js (data/squad_rules.json -> fccoach export,
  // window.FC26_HOUSE_RULES, docs/schemas/clubhistory.schema.json). The live nationality quotas carry threshold.nations + v and
  // compliance now / after summer computed by the pipeline; this page only adds the ★ Sign targets (kept in the browser).
  // squad_rules.js stays the fallback until every install has house_rules.js.
  const HR = () => { const H = window.FC26_HOUSE_RULES; return H && Array.isArray(H.rules) ? H : null; };
  const rules = () => { const H = HR();
    if (H) return H.rules.filter(r => r.status === 'live' && r.threshold && Array.isArray(r.threshold.nations) && r.threshold.nations.length && isNum(r.threshold.v))
      .map(r => ({ id: r.id, label: String(r.title || '').replace(/^Nationality quotas:\s*/i, '') || r.threshold.nations.join(' + '), nations: r.threshold.nations, min_share: r.threshold.v, hr: r }));
    return (((window.FC26_SQUAD_RULES || {}).nationality_quotas) || []).filter(q => q && Array.isArray(q.nations) && q.nations.length && isNum(q.min_share)); };
  function extNation(p) {
    const ps = (window.FC26_EXTERNAL || {}).players || {}, f = fold(p.name), alt = (typeof FOLD_ALIAS === 'object' ? FOLD_ALIAS : {})[f];
    const r = ps[p.name] || Object.entries(ps).find(([k, v]) => fold(k) === f || (v && fold(v.id || '') === fold(p.id || ''))
      || (alt && (fold(k) === alt || (v && fold(v.id || '') === alt))));
    const rec = Array.isArray(r) ? r[1] : r;
    return rec && rec.nationality ? String(rec.nationality) : null;
  }
  const whoName = v => v === 'p2' ? P2() : P1();
  const whoLabel = by => by.length > 1 ? `${P1()} + ${P2()}` : whoName(by[0]);

  function model() {
    const all = typeof squadList === 'function' ? squadList() : playerList();
    const ok = p => !p.youth && (isNum(p.ovr) || (p.natural || p.nat || []).length || !!extNation(p));
    const squad = all.filter(ok), dropped = all.filter(p => !p.youth && !ok(p)).length;
    const dv = typeof directorFor === 'function' ? latestWith(d => { const x = directorFor(d); return x && x.summer_plan ? x : null; }) : null;
    const leaving = new Map();
    for (const l of (((dv || {}).v || {}).summer_plan || {}).leaving || []) {
      const st = /loan/i.test(l.call || '') ? 'loan' : /sold|sell|release|leav/i.test(l.call || '') ? 'sold' : 'out';
      String(l.name || '').split(/\s*,\s*|\s+and\s+/).filter(Boolean).forEach(n => leaving.set(fold(n), st));
    }
    const leaveOf = p => leaving.get(fold(p.name)) || (FOLD_ALIAS && leaving.get(FOLD_ALIAS[fold(p.name)])) || null;
    const people = squad.map(p => ({ name: p.name, pos: p.pos || (p.natural || [])[0] || '', ovr: p.ovr, nation: extNation(p) || 'Unknown', leave: leaveOf(p) }));
    const tg = (window.SIGN && typeof SIGN.targetRows === 'function' ? SIGN.targetRows() : []).filter(t => !t.o.ours && !people.some(q => fold(q.name) === fold(t.o.name)));
    const targets = tg.map(t => ({ name: t.o.name, pos: t.pos, nation: t.o.nationality || 'Unknown', iso: t.o.nationality_iso2, by: t.by, ovr: t.o.ovr }));
    const N = people.length, A = N - people.filter(q => q.leave).length + targets.length;
    const byN = new Map();
    const row = n => { if (!byN.has(n)) byN.set(n, { nation: n, iso: null, now: 0, after: 0, players: [], targets: [] }); return byN.get(n); };
    for (const q of people) { const r = row(q.nation); r.now++; if (!q.leave) r.after++; r.players.push(q); }
    for (const t of targets) { const r = row(t.nation); r.after++; r.targets.push(t); if (t.iso && !r.iso) r.iso = t.iso; }
    const rs = rules(), rows = [...byN.values()];
    rows.forEach(r => { r.nowPct = N ? r.now / N : null; r.afterPct = A ? r.after / A : null; r.rule = rs.find(q => q.nations.includes(r.nation)) || null; });
    const quotas = rs.map(q => {
      const cn = rows.filter(r => q.nations.includes(r.nation)), t = q.min_share, cp = q.hr && q.hr.compliance, hn = cp && cp.now, ha = cp && cp.after_summer;
      // house_rules counts when the pipeline wrote them (+ the ★ targets of this browser), else the table's own counts
      const tIn = targets.filter(x => q.nations.includes(x.nation)).length;
      const useH = !!(hn && isNum(hn.n) && isNum(hn.of) && ha && isNum(ha.n) && isNum(ha.of));
      const c0 = useH ? hn.n : cn.reduce((s, r) => s + r.now, 0), N0 = useH ? hn.of : N, c1 = useH ? ha.n + tIn : cn.reduce((s, r) => s + r.after, 0), A1 = useH ? ha.of + targets.length : A;
      const s0 = N0 ? c0 / N0 : null, s1 = A1 ? c1 / A1 : null, met0 = s0 != null && s0 + 1e-9 >= t, met1 = s1 != null && s1 + 1e-9 >= t;
      const need = met1 || t >= 1 ? 0 : Math.ceil((t * A1 - c1) / (1 - t) - 1e-9);   // quota signings needed after the summer
      const room = met1 ? Math.floor((c1 - t * A1) / t + 1e-9) : 0;                // other signings that still keep the rule
      return { q, c0, c1, N0, A1, s0, s1, met0, met1, need, room, src: useH ? 'house' : 'table', isos: q.nations.map(n => (rows.find(r => r.nation === n) || {}).iso || ISO[n]) };
    });
    rows.forEach(r => { r.quota = r.rule ? quotas.find(x => x.q === r.rule) : null; });
    return { rows, quotas, N, A, leavingN: people.filter(q => q.leave).length, targets, dropped, dv, rulesSet: window.FC26_SQUAD_RULES || null };
  }
  const COLS = [['nation', 'Nation', 'l', 'asc', r => r.nation === 'Unknown' ? null : r.nation], ['now', 'Now', 'c', 'desc', r => r.now], ['share', 'Share now', 'l', null, null],
    ['nowp', 'Now %', 'r', 'desc', r => r.now], ['after', 'After', 'c', 'desc', r => r.after], ['afterp', 'After %', 'r', 'desc', r => r.after]];
  function sorted(M) {
    const c = COLS.find(x => x[0] === NT.sort.k) || COLS[1], g = c[4], dir = NT.sort.dir === 'asc' ? 1 : -1;
    return M.rows.map((r, i) => ({ r, i, v: g ? g(r) : null })).sort((a, b) => {
      const ua = a.r.nation === 'Unknown', ub = b.r.nation === 'Unknown'; if (ua !== ub) return ua ? 1 : -1;   // not known always last
      if (a.v == null || b.v == null) return a.v == null ? 1 : -1;
      const d = typeof a.v === 'string' ? a.v.localeCompare(b.v) : a.v - b.v;
      return d ? d * dir : (b.r.now - a.r.now) || a.r.nation.localeCompare(b.r.nation);
    }).map(x => x.r);
  }
  const tone = (r, after) => !r.quota ? (r.nation === 'Unknown' ? 'muted' : '') : (after ? r.quota.met1 : r.quota.met0) ? 'pos' : 'neg';
  function rowHtml(r) {
    const single = r.quota && r.quota.q.nations.length === 1, bt = r.quota ? (r.quota.met0 ? 'pos' : 'neg') : 'muted';
    return `<a class="nt-row${r.nation === NT.focus ? ' on' : ''}${r.nation === 'Unknown' ? ' unk' : ''}" href="#" data-n="${esc(r.nation)}" aria-label="${esc(r.nation)}: ${r.now} now, ${pct(r.nowPct)}; after summer ${r.after}, ${pct(r.afterPct)}">
      ${r.nation === 'Unknown' ? '' : flagImg(r.nation, r.iso)}<span class="nm">${esc(r.nation)}</span><span class="c now">${r.now}</span>
      <span class="nbar"><i class="${bt}" style="width:${isNum(r.nowPct) ? Math.max(0, Math.min(100, r.nowPct * 100)) : 0}%"></i>${single ? `<b class="tick" style="left:${r.quota.q.min_share * 100}%"></b>` : ''}</span>
      <span class="r npc pn ${tone(r, false)}">${pct(r.nowPct)}</span><span class="c aft">${r.after}</span><span class="r npc pa ${tone(r, true)}">${pct(r.afterPct)}</span></a>`;
  }
  function headHtml() {
    return `<div class="nt-head" role="row">${COLS.map(([k, l, a, d, g]) => { const on = NT.sort.k === k;
      return `<button type="button" class="nth ${a} k-${k}${on ? ' sorted' + (NT.sort.dir === 'asc' ? ' asc' : '') : ''}" data-sort="${k}"${g ? '' : ' disabled'} aria-sort="${on ? (NT.sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}">${esc(l)}${on ? '<i class="arr" aria-hidden="true"></i>' : ''}</button>`; }).join('')}</div>`;
  }
  const dcell = (l, v, o = {}) => `<div class="dcell${o.s ? ' s' : ''}"><span class="k">${l}</span><span class="v ${o.tone || ''}">${v == null || v === '' ? '–' : v}${o.tag ? `<i>${esc(o.tag)}</i>` : ''}</span></div>`;

  const STW = { sold: ['Sold', 'neg'], loan: ['Loan ends', 'warn'], out: ['Leaves', 'neg'] };
  // ---------- Rulebook (round 11a, Figma Rulebook Panel 351:6722, Rule Row 350:6911; replaces "Squad rules" + its footnote, X9) ----------
  const NEW_DAYS = 7;
  const isNew = (d, ref) => { const a = parseDate(d), b = parseDate(ref) || new Date(); return !!(a && b && (b - a) / 864e5 <= NEW_DAYS && (b - a) >= -864e5); };
  const newTag = '<span class="r11-new">New</span>';
  function ruleState(x) {   // status words (never colour alone): Kept / Kept after summer / At risk / Broken
    if (x.met0 && x.met1) return ['Kept', 'pos']; if (!x.met0 && x.met1) return ['Kept after summer', 'pos']; if (x.met0 && !x.met1) return ['At risk after summer', 'warn']; return ['Broken', 'neg'];
  }
  function liveRule(x, H) {
    const t = x.q.min_share, hr = x.q.hr || {}, [w, tone] = ruleState(x);
    const by = hr.set_by ? `set by ${hr.set_by}${hr.set_on ? ' · ' + shortDate(hr.set_on) : ''}${(hr.accepted_by || []).filter(a => a !== hr.set_by).map(a => ` · ${a} ✓`).join('')}` : (M0 && M0.rulesSet && M0.rulesSet.set_by ? `set by ${M0.rulesSet.set_by}` : '');
    const path = x.met1 ? dcell('Room for others', String(x.room), { tag: x.room === 1 ? 'player' : 'players' })
      : dcell('This window', `+${x.need}`, { tone: 'warn', tag: `to reach ${Math.round(t * 100)} %` }) + dcell('Window target', '–', { tone: 'muted', tag: `${hr.owner || hr.set_by || 'owner'} to set` });
    return `<div class="rb-rule live ${tone}"><div class="rb-h"><span class="id">${esc(hr.id || 'R')}</span><span class="fl">${x.q.nations.map((n, i) => flagImg(n, x.isos[i])).join('')}</span><b class="nm" title="at least ${Math.round(t * 100)} %">${esc(x.q.label)} ≥ ${Math.round(t * 100)} %</b>${hr.set_on && isNew(hr.set_on, H && H.generated) ? newTag : ''}<span class="sp"></span><b class="st ${tone}">${esc(w)}</b></div>
      <small class="by">${esc(by)}${by ? ' · ' : ''}first team (Squad Status)</small>
      <span class="nbar" aria-hidden="true"><i class="${x.met1 ? 'pos' : 'neg'}" style="width:${isNum(x.s1) ? Math.max(0, Math.min(100, x.s1 * 100)) : 0}%"></i><b class="tick" style="left:${t * 100}%"></b></span>
      <div class="cells">${dcell('Now', pct(x.s0), { tone: x.met0 ? 'pos' : 'neg', tag: `${x.c0} of ${x.N0}` })}${dcell('After summer', pct(x.s1), { tone: x.met1 ? 'pos' : 'neg', tag: `${x.c1} of ${x.A1}` })}${path}</div></div>`;
  }
  function otherRule(r) {   // proposed / not measurable: one muted line, measured values only (Figma Rule Row Proposed)
    const c = r.compliance || {}, now = c.now || {};
    const val = c.state === 'not_measurable' ? 'not measurable' : isNum(now.v) && now.unit && /share/.test(now.unit) ? `proposed · ${pct(now.v)} now${r.trust === 'est' ? ' · est.' : ''}` : r.status === 'proposed' ? 'proposed · needs Leon + Peti' : String(r.status || '');
    return `<div class="rb-rule other"><div class="rb-h"><span class="id">${esc(r.id)}</span><b class="nm">${esc(String(r.title || '').split(':')[0])}</b><span class="sp"></span><span class="st">${esc(val)}</span></div></div>`;
  }
  function sideHtml(M, r) {
    const H = HR(), others = H ? H.rules.filter(x => x.status !== 'live' || !x.threshold || !Array.isArray(x.threshold.nations)) : [];
    const liveN = M.quotas.length, propN = others.filter(x => x.status === 'proposed').length;
    const ids = new Set((H ? H.rules : []).map(x => x.id));
    const stale = H && H.squad && H.squad.now && isNum(H.squad.now.n) && H.squad.now.n !== M.N;
    const meta = H ? `${ids.size} rules · ${liveN} live${propN ? ` · ${propN} proposed` : ''}` : (M.rulesSet && M.rulesSet.set_by ? `${M.rulesSet.set_by}'s rules` : '');
    const asof = H && H.as_of && H.as_of.game_date ? ` · <span class="asof${stale ? ' warn' : ''}">as of ${esc(shortDate(H.as_of.game_date))}</span>` : '';
    const head = `<header class="nt-top rb-top"><b class="kick">HOUSE RULES</b><small>${esc(meta)}${asof}</small><h3>Rulebook</h3></header>`;
    const live = M.quotas.length ? M.quotas.map(x => liveRule(x, H)).join('') : '<p class="empty-note">No house rules set · data/squad_rules.json</p>';
    const counts = `<div class="nt-counts">${dcell('First team', String(M.N), { s: 1 })}${dcell('Leaving', M.leavingN ? `−${M.leavingN}` : '0', { s: 1, tone: M.leavingN ? 'neg' : '' })}${dcell('<i class="star" aria-hidden="true"></i>Targets', M.targets.length ? `+${M.targets.length}` : '0', { s: 1, tone: M.targets.length ? 'gold' : '' })}${dcell('After summer', String(M.A), { s: 1 })}</div>`;
    let det = '';
    if (r) {
      const ps = r.players.slice().sort((a, b) => (a.leave ? 1 : 0) - (b.leave ? 1 : 0) || (b.ovr || 0) - (a.ovr || 0));
      const li = ps.map(q => { const w = q.leave ? STW[q.leave] : ['Stays', 'stay']; return `<div class="nt-p"><span class="n">${esc(q.name)}</span><span class="p">${esc(q.pos || '–')}</span><b class="${w[1]}">${w[0]}</b></div>`; }).join('')
        + r.targets.map(t => `<div class="nt-p tg"><span class="n"><i class="star" aria-hidden="true"></i>${esc(t.name.replace(/^(\S)\S*\s+/, '$1. '))}</span><span class="p">${esc(t.pos)}</span><b class="gold">Target · ${esc(whoLabel(t.by))}</b></div>`).join('');
      det = `<div class="nt-det"><header>${r.nation === 'Unknown' ? '' : flagImg(r.nation, r.iso)}<b>${esc(r.nation)}</b><small>${r.now} now · ${r.after} after summer</small></header><div class="nt-plist fc-scroll" tabindex="-1">${li || '<p class="empty-note">Nobody</p>'}</div></div>`;
    }
    return `<aside class="nt-side rb-side">${head}<div class="rb-list">${live}${others.map(otherRule).join('')}</div>${counts}${det}</aside>`;
  }
  // X = sources (the old 2-line footnote, now on demand)
  function sources(origin) {
    const M = M0 || model(), H = HR();
    const rows = [['Nationality', 'FC 26 base DB', 'ext.'], ['Leaving', M.dv ? `Director · ${shortDate(M.dv.day)}` : 'Director file not read'], ['★ Targets', `${M.targets.length}`, 'marked on Transfers › Sign in this browser'],
      ...(M.dropped ? [['Not counted', `${M.dropped} unread list ${M.dropped === 1 ? 'name' : 'names'}`]] : []), ['Back from loan', 'not counted'],
      ...(H ? H.rules.map(r => [`${r.id} · ${String(r.title || '').split(':').pop().trim()}`, r.trust || '', r.src || (r.compliance || {}).reason || '']) : []), ...((H && H.gaps) || []).map(g => ['Gap', '', g])];
    PN.infoOpen('Rulebook · sources', rows, origin, H ? `house_rules.js · as of ${shortDate((H.as_of || {}).game_date || H.generated)}` : 'squad_rules.js');
  }
  let M0 = null, RS = [];
  window.nationsView = function () {
    const M = M0 = model();
    if (!M.N) return '<div class="nt-wrap" data-grid="g1"><section class="nt-table"><p class="empty-note">No squad status captured yet</p></section><aside class="nt-side"></aside></div>';
    RS = sorted(M);
    if (!RS.some(r => r.nation === NT.focus)) NT.focus = (RS.find(r => r.quota && !r.quota.met1) || RS[0]).nation;   // entry: the first rule not met
    const cur = RS.find(r => r.nation === NT.focus);
    return `<div class="nt-wrap" data-grid="g1"><section class="nt-table">${headHtml()}<div class="nt-rows fc-scroll" tabindex="-1">${RS.map(rowHtml).join('')}</div></section>${sideHtml(M, cur)}</div>`;
  };
  const root = () => document.querySelector('#main .nt-wrap');
  const rows = () => [...document.querySelectorAll('#main .nt-row')];
  const heads = () => [...document.querySelectorAll('#main .nth:not([disabled])')];
  const sync = () => { if (window.FC && FC.gamepad) FC.gamepad.syncFocus(); try { prompts(); } catch (e) { /* */ } };
  function keepVisible(el) { const box = el && el.closest('.nt-rows'); if (!box) return; const t = el.offsetTop - box.offsetTop, b = t + el.offsetHeight;
    if (t < box.scrollTop) box.scrollTop = t; else if (b > box.scrollTop + box.clientHeight) box.scrollTop = b - box.clientHeight; }
  const fx = el => { if (!el) return true; el.focus({ preventScroll: true }); keepVisible(el); sync(); return true; };
  function markSel() { const w = root(); if (!w) return; const a = document.activeElement; w.classList.toggle('hsel', !!(a && a.closest && a.closest('#main .nt-head')));
    w.querySelectorAll('.nt-row').forEach(r => r.classList.toggle('on', r.dataset.n === NT.focus)); }
  function onRow(el) {
    if (!el || NT.focus === el.dataset.n) { markSel(); return; }
    NT.focus = el.dataset.n; const side = document.querySelector('#main .nt-side'), r = RS.find(x => x.nation === NT.focus);
    if (side && M0 && r) side.outerHTML = sideHtml(M0, r);
    markSel(); try { prompts(); } catch (e) { /* */ }
  }
  function redraw(sel) {
    const w = root(); if (!w) return; const box = w.querySelector('.nt-rows'), st = box ? box.scrollTop : 0;
    const tmp = document.createElement('div'); tmp.innerHTML = window.nationsView(); w.replaceWith(tmp.firstElementChild);
    const nb = document.querySelector('#main .nt-rows'); if (nb) nb.scrollTop = st;
    const el = sel && document.querySelector('#main ' + sel); if (el) fx(el); else sync(); markSel();
  }
  function sortBy(k) { const c = COLS.find(x => x[0] === k); if (!c || !c[4]) return; NT.sort = NT.sort.k === k ? { k, dir: NT.sort.dir === 'asc' ? 'desc' : 'asc' } : { k, dir: c[3] }; redraw(`.nth[data-sort="${k}"]`); }
  const rowSel = () => `.nt-row[data-n="${CSS.escape(NT.focus || '')}"]`;
  document.addEventListener('focusin', e => { const t = e.target; if (!t.closest || !t.closest('#main .nt-wrap')) return; if (t.classList.contains('nt-row')) onRow(t); else markSel(); });
  document.addEventListener('mouseover', e => { const r = e.target.closest && e.target.closest('#main .nt-row'); if (r && document.activeElement !== r) r.focus({ preventScroll: true }); });
  document.addEventListener('click', e => {
    if (!e.target.closest || !e.target.closest('#main .nt-wrap')) return;
    const h = e.target.closest('.nth[data-sort]'); if (h) { e.preventDefault(); sortBy(h.dataset.sort); return; }
    const r = e.target.closest('.nt-row'); if (r) { e.preventDefault(); r.focus(); onRow(r); }
  });
  // Pad map (brief §4): ↑↓ rows (focus = selection, the panel follows), ↑ on row 1 = the header (←→ walk it, A sorts, B / ↓ back
  // to the row on show); LT RT = Squad tab; Y = Search; RS scrolls the nation's player list. The panel carries no stops.
  window.PAD_HOOKS = window.PAD_HOOKS || {};
  window.PAD_HOOKS.nations = {
    z: 2,
    active: () => typeof S === 'object' && S.page === 'squad' && !!document.querySelector('#main .nt-wrap') && !PN.infoOpenNow,
    prompts() { const a = document.activeElement; if (a && a.classList && a.classList.contains('nth')) return [['A', 'Sort'], ['B', 'Back to rows'], ['LTRT', 'Tab'], ['X', 'Sources'], ['Y', 'Search']]; return [['LTRT', 'Tab'], ['X', 'Sources'], ['Y', 'Search']]; },
    press(k) {
      const a = document.activeElement, rs = rows(), i = rs.indexOf(a), inHead = !!(a && a.classList && a.classList.contains('nth'));
      const toRow = () => fx(rs.find(x => x.dataset.n === NT.focus) || rs[0] || null);
      if (k === 'LT' || k === 'RT' || k === 'Y') return false;
      if (k === 'X') { sources(a && a.closest && a.closest('#main .nt-wrap') ? a : null); return true; }
      if (inHead) {
        if (k === 'A') { sortBy(a.dataset.sort); return true; }
        if (k === 'B' || k === 'DOWN') return toRow();
        if (k === 'LEFT' || k === 'RIGHT') { const hs = heads(), n = hs[hs.indexOf(a) + (k === 'RIGHT' ? 1 : -1)]; return n ? fx(n) : true; }
        return true;
      }
      if (i < 0) { if (/^(UP|DOWN|LEFT|RIGHT|A)$/.test(k)) return toRow(); return k !== 'B' ? false : true; }
      if (k === 'UP') return i === 0 ? fx(document.querySelector('#main .nth.sorted') || heads()[0]) : fx(rs[i - 1]);
      if (k === 'DOWN') return i < rs.length - 1 ? fx(rs[i + 1]) : true;
      return /^(A|B|X|R|LEFT|RIGHT)$/.test(k);   // top screen: B does nothing; A / X carry no action here
    },
    scrollTarget: () => document.querySelector('#main .nt-plist') || document.querySelector('#main .nt-rows'),
  };
  window.NATIONS = { get state() { return NT; }, get rows() { return RS; }, model, sources, quotaState: () => model().quotas, reset() { NT.focus = null; NT.sort = { k: 'now', dir: 'desc' }; },
    focusEntry() { const el = document.querySelector('#main ' + rowSel()) || rows()[0]; if (el) fx(el); markSel(); } };
})();
