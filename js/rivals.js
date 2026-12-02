/* UI round 11a · Rivals (brief docs/ui_changes/2026-11-29_r11-rivals.md; Figma Rival Row 351:6897, Rivals Panel 351:6898,
   Occasion Row 351:6972, pages R11 D1-D3). Data: window.FC26_RIVALRIES (data/rivalries.js, docs/schemas/clubhistory.schema.json):
   the hand-set rival list (status_list "proposed" = shown as proposed), our head-to-head since tracking (official FT scores) and
   sourced facts. "At stake" reads FC26_STREAKS (a wins run equal to the club best). Show only what we add: our own record v a
   club, never their league table. Nothing is computed that the files do not carry, except W-D-L for a non-rival from the match list. */
'use strict';
(function () {
  const R = () => window.FC26_RIVALRIES || null;
  const list = () => ((R() || {}).rivals || []).filter(r => r && r.code && r.in_fc26 !== 'no');
  const byCode = c => list().find(r => r.code === c) || null;
  const kindW = k => k === 'derby' ? 'Derby' : k === 'rival' ? 'Rival' : '';
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const dm = s => { const m = String(s || '').match(/^(\d{4})-(\d\d)-(\d\d)/); return m ? `${+m[3]} ${MON[+m[2] - 1]}` : ''; };
  const ord = n => typeof ordinal === 'function' ? ordinal(n) : n + 'th';
  const proposed = () => (R() || {}).status_list === 'proposed';
  // club label: the game's name for the code (FC 26 licences, e.g. Lombardia) + the real name when it differs
  const clubLabel = r => { const g = teamName(r.code); return g && g !== r.code && fold(g) !== fold(r.name) ? `${g} (${r.name})` : (r.name || g); };
  // our record v a club from the match list (official FT scores), for a club that is not in rivalries.js
  function h2hOf(code) {
    const ms = matchList().filter(m => (m.opp_code || m.opp) === code && Array.isArray(m.score_us_them) && isNum(m.score_us_them[0]));
    const o = { p: ms.length, w: 0, d: 0, l: 0, gf: 0, ga: 0 }; let last = null;
    ms.forEach(m => { const [a, b] = m.score_us_them; o.gf += a; o.ga += b; o[a > b ? 'w' : a < b ? 'l' : 'd']++; last = m; });
    return { all: o, last: last ? { date: last.date, venue: last.our_side, score_us_them: last.score_us_them, result: a2r(last.score_us_them), match: last.id } : null };
  }
  const a2r = s => s[0] > s[1] ? 'W' : s[0] < s[1] ? 'L' : 'D';
  const lastTxt = l => l ? `${l.result || a2r(l.score_us_them)} ${l.score_us_them[0]}–${l.score_us_them[1]}` : null;
  const lastTag = l => l ? [dm(l.date) || String(l.date || '').replace(/\s*\d{4}$/, ''), l.venue === 'away' ? 'away' : 'home'].filter(Boolean).join(' · ') : '';
  const resTone = r => r === 'W' ? 'pos' : r === 'L' ? 'neg' : '';
  function fact(r) {
    for (const f of r.facts || []) {
      if (f.kind === 'finished_above_on_equal_points' && f.v && f.v.them && f.v.us) return `took ${ord(f.v.them[0])} on ${f.v.them[1]} pts · we ${ord(f.v.us[0])} on ${f.v.us[1]} · ${f.season}`;
    }
    if (r.in_fc26 === 'if_promoted' && !r.in_save) return 'Serie B derby · if promoted';
    return '';
  }
  // ---------- Matches › Rivals scope strip ----------
  function panel(sel) {
    const rs = list(); if (!rs.length) return '';
    const cov = (R() || {}).coverage || {};
    const rows = rs.map(r => {
      const h = (r.h2h || {}).all || null, l = r.last_meeting, met = h && h.p > 0, out = r.in_save === false;
      const href = sub({ rival: sel === r.code ? null : r.code });
      return `<button type="button" class="rv-row${sel === r.code ? ' sel' : ''}${!met ? ' muted' : ''}" data-scope-href="${esc(href)}" data-rival="${esc(r.code)}" aria-pressed="${sel === r.code}" aria-label="${esc(clubLabel(r))}: ${met ? `${h.w}-${h.d}-${h.l}` : 'not met'} (A filters the matches)">
        <span class="cr">${badge(r.code, false, 'sm')}</span><b class="nm">${esc(clubLabel(r))}</b><span class="kt"><i>${esc(kindW(r.kind))}</i></span>
        <span class="c">${met ? h.p : out ? '–' : '0'}</span><b class="c wdl ${met && h.w > h.l ? 'pos' : ''}">${met ? `${h.w}-${h.d}-${h.l}` : '–'}</b><span class="c">${met ? `${h.gf}–${h.ga}` : '–'}</span>
        <span class="lm">${met && l ? `<b class="${resTone(l.result)}">${esc(lastTxt(l))}</b> · ${esc(lastTag(l))}` : out ? 'not in Serie A this season' : 'first meeting in our save'}</span><span class="fx${fact(r) ? '' : ' none'}">${esc(fact(r) || '–')}</span></button>`;
    }).join('');
    return `<section class="stk-panel rv-panel" aria-label="Rivals"><div class="rv-top"><div class="stk-k"><i aria-hidden="true"></i>RIVALS${proposed() ? ' · PROPOSED LIST' : ''}</div><small>ours, set in rivalries.js · head-to-head since tracking (${esc(cov.n_tracked != null ? cov.n_tracked : '–')} matches) · official results</small></div>
      <div class="rv-head" aria-hidden="true"><span class="nm">Club</span><span class="kt">Kind</span><span class="c">P</span><span class="c">W-D-L</span><span class="c">Goals</span><span class="lm">Last met</span><span class="fx">Fact</span></div>
      <div class="rv-rows">${rows}</div></section>`;
  }
  // small grey tag on a match tile (#10 look)
  const derbyTag = code => { const r = byCode(code); return r && r.in_save !== false && kindW(r.kind) ? `<span class="rv-tag">${esc(kindW(r.kind))}</span>` : ''; };
  // ---------- Pre-match Occasion row (in season, fixture read; not focusable) ----------
  function atStake() {
    const cs = ((window.FC26_STREAKS || {}).club_streaks || {}).wins; const c = cs && cs.current, b = cs && cs.best;
    if (!c || c.status !== 'alive' || !isNum(c.n) || !b || !isNum(b.n) || c.n < b.n || c.open_start || /≥/.test(String(c.label || ''))) return null;
    return { v: '1 more win', tag: `new club best: ${c.n + 1} wins` };
  }
  const cell = (k, v, tag, tone = '') => `<div class="dcell l"><span class="k">${esc(k)}</span><span class="v${tone ? ' ' + tone : ''}">${esc(v)}${tag ? `<i>${esc(tag)}</i>` : ''}</span></div>`;
  function occasion(N) {
    if (!N || !N.code) return '';
    const r = byCode(N.code), h = r && r.h2h ? { all: r.h2h.all, last: r.last_meeting } : h2hOf(N.code), a = h.all || {}, l = h.last, st = atStake();
    const tag = r && kindW(r.kind) ? `<div class="pm-occ-k"><span class="k">Occasion</span><span class="rv-big">${esc(r.kind === 'derby' && r.region ? `${r.region} derby` : kindW(r.kind))}</span>${proposed() ? '<small>proposed list</small>' : ''}</div>` : '';
    const met = a.p > 0;
    const cells = met ? cell('Last met', lastTxt(l), lastTag(l), resTone(l && l.result)) + cell('Our record v them', `${a.w}-${a.d}-${a.l}`, 'W-D-L · since tracking')
      : cell('Last met', '–', 'first meeting in our save', 'muted');
    return `<div class="pm-occ" role="group" aria-label="Occasion">${tag}${cells}${st ? cell('At stake', st.v, st.tag, 'gold') : ''}</div>`;
  }
  window.RIV = { panel, occasion, derbyTag, byCode, list, atStake };
})();
