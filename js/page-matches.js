/* Fixtures list and Match Centre (summary, flow, attacks, players, duo). Replay lives in replay.js */
'use strict';

REG.matches = {
  title: () => 'Matches',
  render() {
    // round 11a: scope = rivals + rival=<code> filters the list to that club (view state, brief 2026-11-29_r11-rivals)
    const riv = S.scope === 'rivals' && window.RIV && S.rival ? S.rival : null;
    const ms = matchList().slice().reverse().filter(m => !riv || (m.opp_code || m.opp) === riv);
    const T = seasonTotals(matchList());
    const rows = ms.map(m => {
      const rawS = m.score_us_them || [], s = [isNum(rawS[0]) ? rawS[0] : '–', isNum(rawS[1]) ? rawS[1] : '–'];
      const home = m.our_side !== 'away', xg = xgOf(m), po = ft(m, 'Possession %'), sh = ft(m, 'Shots');
      const oppLabel = teamName(m.opp);
      const us = `<span class="tmn">${esc(clubName())}</span>${badge(m.ours || 'COM', 1, 'sm')}`, dt = window.RIV ? RIV.derbyTag(m.opp_code || m.opp) : '', th = `${badge(m.opp, 0, 'sm')}<span class="tmn">${esc(oppLabel)}</span>${dt}`, us2 = `${badge(m.ours || 'COM', 1, 'sm')}<span class="tmn">${esc(clubName())}</span>`, th2 = `${dt}<span class="tmn">${esc(oppLabel)}</span>${badge(m.opp, 0, 'sm')}`;
      const sc = home ? `${us}<span>${s[0]}</span><span class="muted">–</span><span>${s[1]}</span>${th}` : `${th2}<span>${s[1]}</span><span class="muted">–</span><span>${s[0]}</span>${us2}`;
      return `<a class="tile hov fx" href="#page=match&id=${encodeURIComponent(m.id)}">
        <div class="when"><b>${esc(shortDate(m.date))}</b>${esc(m.competition || 'Serie A')} · ${home ? 'Home' : 'Away'}</div>
        <div class="row" style="gap:14px"><div class="sc">${sc}</div>${resChip(resultOf(m), 1)}</div>
        <div class="kp"><div><span class="lbl">xG</span><b>${xg ? (home ? [xg[0], xg[1]] : [xg[1], xg[0]]).map(v => fmt(v, 1)).join('–') : '–'}</b></div><div><span class="lbl">Poss</span><b>${po ? (home ? po : [po[1], po[0]]).join('–') : '–'}</b></div>
          <div><span class="lbl">Shots</span><b>${sh ? (home ? sh : [sh[1], sh[0]]).join('–') : '–'}</b></div><div><span class="lbl">POTM</span><b>${esc(m.potm || '–')}</b></div>
          <div class="muted small" style="align-self:center">${esc(m.difficulty || '')}<br>${esc(m.weather || '')}</div></div></a>`;
    }).join('');
    // streaks brief (Figma M1 273:15606): the compact Club Streaks Panel replaces the header; the list stays
    // round 10 (brief 2026-11-29_season-over, frame r10_A3): view-state `scope` = season | runs (default season once the season
    // is over). Season = FINAL · TRACKED · OUR AWARDS strip; Runs = the runs / records strip. The scope segment sits in the band.
    if (window.NAVSTATE && NAVSTATE.VIEW && NAVSTATE.VIEW.add) { NAVSTATE.VIEW.add('scope'); NAVSTATE.VIEW.add('rival'); }   // view state: replaceState, no slide
    const over = seasonOver(), ssn = window.STRK && STRK.seasonPanel ? STRK.seasonPanel() : '';
    const rvp = window.RIV ? RIV.panel(S.rival || null) : '';
    // round 11b (brief 2026-11-29_r11b-almanac): a fourth segment Almanac (seasons ours v real Como, honours, record book, objectives, legends)
    const alp = window.ALM ? ALM.panel() : '';
    const scope = alp && S.scope === 'almanac' ? 'almanac' : rvp && S.scope === 'rivals' ? 'rivals' : ssn && (S.scope === 'season' || (S.scope !== 'runs' && over)) ? 'season' : 'runs';
    const sp = scope === 'almanac' ? alp : scope === 'rivals' ? rvp : scope === 'season' ? ssn : window.STRK ? STRK.clubPanel() : '';
    // the segment = two buttons (not band tabs: LT RT stay unused here); A on either toggles the scope (view state)
    // round 11a: three segments (Season · Runs · Rivals); A on a segment opens that scope, A on the selected one goes back to the default
    const def = ssn && over ? 'season' : 'runs', scHref = k => sub({ scope: k === def ? null : k, rival: null });
    const segs = [...(ssn ? [['season', 'Season']] : []), ['runs', 'Runs'], ...(rvp ? [['rivals', 'Rivals']] : []), ...(alp ? [['almanac', 'Almanac']] : [])];
    const seg = segs.length > 1 ? `<span class="ssn-seg" role="group" aria-label="Strip scope">${segs.map(([k, l]) => `<button type="button" data-scope-href="${esc(scHref(k === scope ? (k === def ? (ssn ? (def === 'season' ? 'runs' : 'season') : 'rivals') : def) : k))}" class="${k === scope ? 'on' : ''}" aria-pressed="${k === scope}">${l}</button>`).join('')}</span>` : '';
    // the segment sits beside the band, not inside it: the band stays a non-stop (↑ from the list reaches the segment, never the bar)
    const rvName = riv ? ((RIV.byCode(riv) || {}).name || teamName(riv)) : '';
    const band0 = GRID.bandTitle('Matches', { meta: esc(`Serie A ${seasonLabel()}${over ? ' · season over' : ''}${riv ? ` · v ${rvName} only` : ''}`) }), band = seg ? `<div class="ssn-band">${band0}${seg}</div>` : band0;
    // grid brief G6: the section title sits in the band (y 140); streaks + tiles scroll inside ONE content zone (y 200-920)
    if (sp) return `${band}<div class="g6z" data-grid="g6">${sp}<div class="stack">${rows || '<div class="tile empty">No matches recorded yet.</div>'}</div></div>`;
    return `<div class="ptitle keep"><h1><small>Serie A ${esc(seasonLabel())}</small>Results</h1><span class="spacer"></span>
      <div class="stats" style="min-width:min(520px,100%)">${statBox(T.p, 'Played')}${statBox(T.pts, 'Points', { cls: 'g' })}${statBox(T.gf, 'Scored', { cls: 'us' })}${statBox(T.ga, 'Conceded', { cls: 'them' })}${statBox(T.xgn ? T.xgf - T.xga : null, 'xG diff', { d: 1 })}</div></div>
      <div class="stack">${rows || '<div class="tile empty">No matches recorded yet.</div>'}</div>`;
  },
  // pad entry (Pad parity 288:28804): the first match tile; B in Match Centre returns to the opened tile (navstate memory)
  after(S, root) {
    root.querySelectorAll('.ssn-seg button[data-scope-href], .rv-row[data-scope-href]').forEach(b => b.addEventListener('click', () => {
      const h = b.dataset.scopeHref; if (window.NAVSTATE && NAVSTATE.isViewChange(h, location.hash) && typeof window.setView === 'function') window.setView(h); else location.hash = h.slice(1);
    }));
  },
};

// ---------------- match centre ----------------
// BL-153 (round 10): Match Centre renders exactly two views of its own, Facts (page-match3.js) and Debrief (page-debrief.js);
// Watch Replay opens the replay popup (tab=replay, replay2.js). The retired analysis tabs (summary, flow, attacks, players, duo)
// and their renderers are gone: page-match3.js sends any other tab value to Facts with history.replaceState (duo -> Coaching ›
// Together), so old bookmarks land on a real view and the URL says which.
const MTABS = [['facts', 'Facts'], ['debrief', 'Debrief']];
const ourCode = m => m.teams ? m.teams[m.our_side === 'home' ? 0 : 1] : 'US';
const oppCode = m => m.teams ? m.teams[m.our_side === 'home' ? 1 : 0] : 'THEM';

REG.match = {
  title: S => { const r = matchRef(S.id); return r ? r.title : 'Match'; },
  tabs: () => MTABS.map(t => t[0]),
  need: S => { const r = matchRef(S.id) || matchList()[matchList().length - 1]; return r ? ensureDay(r.day) : null; },
  ready: S => { const r = matchRef(S.id); return r && dayData(r.day); },
  // base render (page-match3.js replaces it): an unknown tab falls back to the first tab and the URL is corrected
  render(S) {
    const ref = matchRef(S.id) || matchList()[matchList().length - 1];
    if (!ref) return '<div class="tile empty">No matches yet.</div>';
    if (S.tab && S.tab !== 'replay' && !MTABS.some(t => t[0] === S.tab)) { S.tab = null; try { history.replaceState(null, '', location.href.split('#')[0] + href({ page: 'match', id: ref.id })); } catch (e) { /* */ } }
    return `<div class="tile empty">${esc(ref.title)}</div>`;
  },
  after(S, root) { if ((S.tab || '') === 'replay' && typeof Replay === 'object' && Replay.init) { const m = matchData((matchRef(S.id) || {}).id); if (m) Replay.init(m, S); } },
  leave() { if (typeof Replay === 'object' && Replay.stop) Replay.stop(); },
};

// ---- per-match controller lookup (Coaching › Together uses it) ----
function ctlFor(m, marker) {
  const C = m.controllers || {}, A = m.actions || {};
  const slot = Object.keys(C).find(s => C[s] && C[s].marker === marker);
  return slot != null ? { ctl: C[slot], act: A[slot] } : null;
}
