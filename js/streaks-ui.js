/* Club and player streaks and records (brief docs/ui_changes/2026-11-24_streaks-records.md). Figma (QeCUkHXbS34AlbGkdoliCJ)
   L5 section 273:15604: M1 273:15606 Matches header panel · M2 273:16005 Run Drill-down · P6 274:16231 profile RUNS / MILESTONES ·
   C3 274:16441 Central moment under "Last 6"; parts in 273:15429 (Run Row 273:15445, Club Streaks Panel 273:15447, Run Drill-down
   273:15524, Player Streaks Block 274:3314, Data Cell L Focused 273:15424).
   Data: window.FC26_STREAKS (data/streaks.js, fccoach/streaks.py): every number, label ("≥ N" = the run began before the first
   tracked match), date and match list comes from the file; null = not captured ("–"). Nothing here computes a streak.
   Pad: a streak / record cell is a focusable Data Cell; A opens the drill-down (focus on the newest match; A opens Match Centre;
   B closes and returns focus to the cell). B does nothing else on these top screens (Leon 24 Nov, Decision 2). */
'use strict';
(function () {
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const D = () => window.FC26_STREAKS || null;
  const dm = s => { const m = String(s || '').match(/^(\d{4})-(\d\d)-(\d\d)/); return m ? `${+m[3]} ${MON[+m[2] - 1]}` : ''; };
  const mOf = id => ((D() || {}).matches || []).find(m => m.id === id) || null;
  const dash = s => String(s || '').replace(/-/g, '–');
  // one Data Cell; o.focus = a button that opens the drill-down of `o.run` (a list of match ids); o.href = a link (A opens it);
  // o.tip = the full text as a native title (round 10 BL-148: a long tag ellipsises inside its cell, the title keeps it whole)
  function cell(l, v, o = {}) {
    const tag = o.focus ? 'button' : o.href ? 'a' : 'div', at = o.focus ? ` type="button" data-run="${esc(o.run)}"` : o.href ? ` href="${esc(o.href)}"` : '';
    const tip = o.tip ? ` title="${esc(o.tip)}"` : '';
    return `<${tag} class="dcell ${o.size || ''} stk-c${o.focus || o.href ? ' f' : ''}${o.cls ? ' ' + o.cls : ''}"${at}${tip}><span class="k">${esc(l)}</span><span class="v ${o.tone || ''}">${v == null || v === '' ? '–' : esc(String(v))}${o.tag ? `<i>${esc(o.tag)}</i>` : ''}</span></${tag}>`;
  }
  const kick = t => `<div class="stk-k"><i aria-hidden="true"></i>${esc(t)}</div>`;
  // run registry: data-run keys -> { title, matches, label, alive, open_start, from, to }
  const RUNS = {};
  const reg = (key, title, r) => { if (!r || !(r.matches || []).length) return null; RUNS[key] = { title, ...r }; return key; };

  // ---------- M1: Club Streaks Panel (Matches header) ----------
  function clubPanel() {
    const S = D(); if (!S || !S.club_streaks) return '';
    const cs = S.club_streaks, alive = k => cs[k] && cs[k].current && cs[k].current.status === 'alive' && cs[k].current.n > 0 ? cs[k] : null;
    const pick = (a, b) => { const A = alive(a), B = alive(b); if (A && B) return (A.current.n >= B.current.n ? a : b); return A ? a : B ? b : null; };
    // order: unbeaten, scored, away (wins before unbeaten at the same length), home, wins; a losing run is always shown
    const keys = ['unbeaten', 'scored', pick('away_wins', 'away_unbeaten'), pick('home_wins', 'home_unbeaten'), 'wins', 'clean_sheets', 'without_win', 'losses']
      .filter((k, i, a) => k && a.indexOf(k) === i && alive(k));
    const neg = keys.filter(k => /without_win|losses/.test(k)), pos = keys.filter(k => !/without_win|losses/.test(k));
    const runs = [...pos.slice(0, 5 - neg.length), ...neg].map(k => { const c = cs[k].current;
      return cell(cs[k].label, c.label, { size: 'l', tone: /without_win|losses/.test(k) ? 'neg' : 'pos', tag: 'alive', focus: !!reg(`club.${k}`, cs[k].label, c), run: `club.${k}` }); });
    const R = S.records || {}, cov = S.coverage || {}, tt = R.tracked_totals || {}, rec = [];
    const bw = cs.wins && cs.wins.best; if (bw) rec.push(cell('Best wins run', bw.label, { size: 'l', tag: `${dm(bw.from)} – ${dm(bw.to)}`, focus: !!reg('club.wins.best', 'Best wins run', bw), run: 'club.wins.best' }));
    const bwin = R.biggest_win; if (bwin) { const m = mOf((bwin.matches || [])[0]); rec.push(cell('Biggest win', dash(bwin.v), { size: 'l', tag: m ? `${m.venue === 'away' ? 'at' : 'vs'} ${teamName(m.opp)}` : '', focus: !!reg('rec.biggest_win', 'Biggest win', { matches: bwin.matches }), run: 'rec.biggest_win' })); }
    const bdef = R.biggest_defeat; if (bdef) { const m = mOf((bdef.matches || [])[0]); rec.push(cell('Biggest defeat', dash(bdef.v), { size: 'l', tone: 'neg', tag: m ? `${m.venue === 'away' ? 'at' : 'vs'} ${teamName(m.opp)}` : '', focus: !!reg('rec.biggest_defeat', 'Biggest defeat', { matches: bdef.matches }), run: 'rec.biggest_defeat' })); }
    const ms = R.most_goals_scored; if (ms) { const t = (ms.titles || []).map(t => t.replace(/\s*COM\s*$/, '').replace(/^COM\s+(\S+)\s+(\w+)$/, '$2 $1')).join(' · ');
      const opp = t.split(' · ').map(x => x.split(' ')[0]).join(' · ');   // BL-148: the tag names the opponents, the scores sit in the title and the drill-down
      rec.push(cell('Most scored', ms.value, { size: 'l', cls: 'wide', tag: opp, tip: t, focus: !!reg('rec.most_scored', 'Most scored', { matches: ms.matches }), run: 'rec.most_scored' })); }
    const b5 = (R.best_points || {})['5']; if (b5) rec.push(cell('Best 5 matches', `${b5.pts}/${b5.max}`, { size: 'l', tag: 'pts', focus: !!reg('rec.best5', 'Best 5 matches', b5), run: 'rec.best5' }));
    const md = cov.matchdays || [];
    const trk = [cell('Matches', cov.n_tracked, { tag: md.length === 2 ? `MD ${md[0]}–${md[1]}` : '' }), cell('Record', isNum(tt.w) ? `${tt.w}-${tt.d}-${tt.l}` : null, { tag: 'W-D-L' })];   // BL-148: the '≥ N' legend left the strip (the drill-down foot explains it)
    return `<section class="stk-panel stk-runs" aria-label="Club streaks and records"><div class="grp">${kick('CURRENT RUNS')}<div class="cells">${runs.join('') || cell('Runs', null, { tone: 'muted', tag: 'none alive' })}</div></div>
      <div class="grp">${kick('RECORDS')}<div class="cells">${rec.join('')}</div></div><div class="grp">${kick('TRACKED')}<div class="cells">${trk.join('')}</div></div></section>`;
  }

  // ---------- Season review (round 10, brief 2026-11-29_season-over; Figma r10 A1 / A3) ----------
  // Source: window.FC26_SEASONS.seasons[current.id] (data/seasons.js, pipeline): record.table (official final line), record.tracked,
  // league_position, best_runs.wins, coverage.matchdays, leaders. Fallback when seasons.js is missing: FC26_STREAKS + career.js.
  // Leaders read in some matches only are lower bounds: shown as their label ("≥ 5"), the gaps line goes into the cell title.
  // Nothing invented: a missing source gives a muted '–' cell with the reason as its tag.
  function curSeason() { const SN = window.FC26_SEASONS, id = SN && SN.current && SN.current.id; return id && SN.seasons ? SN.seasons[id] || null : null; }
  const lbl = x => x == null ? null : x.lower_bound && x.label ? x.label : isNum(x.v) ? x.v : x.label || null;
  function awards(cur) {
    const P = ((window.FC26_CAREER || {}).players) || {}, L = Object.entries(P).map(([k, p]) => ({ ...p, name: p.name || k }));
    const link = id => `#page=player&id=${encodeURIComponent(id)}&ptab=history`;
    const LD = (cur && cur.leaders) || {}, gap = ((cur && cur.gaps) || []).find(g => /Player Performance|lower bound/i.test(g)) || '';
    // Player of the season: best shrunk mean among players with >= 3 official ratings (career.js); value / n from leaders.avg_rating
    const rated = L.filter(p => p.avg_rating_n >= 3 && isNum((p.rating_shrunk || {}).mean)).sort((a, b) => b.rating_shrunk.mean - a.rating_shrunk.mean || (b.avg_rating || 0) - (a.avg_rating || 0));
    const pots = rated[0], pid = pots && (pots.id || fold(pots.name)), lr = pots && (LD.avg_rating || []).find(x => x.pid === pid);
    const avg = lr && isNum(lr.v) ? lr.v : pots && pots.avg_rating, n = lr && isNum(lr.n) ? lr.n : pots && pots.avg_rating_n;
    // Top scorer: leaders.goals[0] (lower bound label) when seasons.js exists, else career goals
    let top = null;
    const lg = LD.goals || [];
    if (lg.length) { const g = lg[0]; top = { name: g.name, href: link(g.pid || fold(g.name)), goals: lbl(g), tie: lg.filter(x => x.v === g.v).length > 1, lb: !!g.lower_bound }; }
    else if (!cur) { const sc = L.filter(p => isNum(p.goals) && p.goals > 0).sort((a, b) => b.goals - a.goals || (b.avg_rating || 0) - (a.avg_rating || 0)); const t = sc[0];
      if (t) top = { name: t.name, href: link(t.id || fold(t.name)), goals: t.goals, tie: sc.filter(p => p.goals === t.goals).length > 1 }; }
    const gain = L.map(p => { const o = (p.history || []).map(h => h && h.ovr).filter(isNum); return o.length >= 2 ? { p, from: o[0], to: o[o.length - 1], d: o[o.length - 1] - o[0] } : null; })
      .filter(x => x && x.d > 0).sort((a, b) => b.d - a.d);
    const mi = gain[0];
    return {
      gap,
      pots: pots ? { name: pots.name, href: link(pid), avg: isNum(avg) ? avg.toFixed(1) : null, n } : null,
      top,
      mi: mi ? { name: mi.p.name, href: link(mi.p.id || fold(mi.p.name)), d: mi.d, from: mi.from, to: mi.to } : null,
    };
  }
  function season() {
    const F = typeof seasonFinal === 'function' ? seasonFinal() : null; if (!F) return null;
    const cur = curSeason();
    if (cur) {
      const t = (cur.record || {}).tracked || {}, md = (cur.coverage || {}).matchdays || [], bw = (cur.best_runs || {}).wins;
      const pos = cur.league_position && isNum(cur.league_position.v) ? cur.league_position.v : F.pos;
      return { F: { ...F, pos }, asof: dm(F.asof), md: md.length === 2 ? `MD ${md[0]}–${md[1]}` : '', played: isNum(t.played) ? t.played : isNum(cur.n_tracked) ? cur.n_tracked : null,
        rec: isNum(t.w) ? `${t.w}-${t.d}-${t.l}` : null, ids: cur.matches || [], best: bw && bw.n ? bw : null, awards: awards(cur) };
    }
    const S = D() || {}, cov = S.coverage || {}, md = cov.matchdays || [], ms = S.matches || [];
    const n = k => ms.filter(m => m.result === k).length, bw = ((S.club_streaks || {}).wins || {}).best || null;
    return { F, asof: dm(F.asof), md: md.length === 2 ? `MD ${md[0]}–${md[1]}` : '', played: isNum(cov.n_tracked) ? cov.n_tracked : ms.length || null,
      rec: ms.length ? `${n('W')}-${n('D')}-${n('L')}` : null, ids: ms.map(m => m.id), best: bw, awards: awards(null) };
  }
  // award cells (shared by Central card 2 and the Matches strip): links to the player's History tab
  function awardCells(A, o = {}) {
    const sz = o.size || '', short = !!o.short;
    const pots = A.pots ? cell('Player of the season', A.pots.name, { size: sz, tone: 'gold', href: A.pots.href, tag: [A.pots.avg, `${A.pots.n} rated`, short ? '' : 'rough'].filter(Boolean).join(' · '), cls: 'aw', tip: A.gap || '' })
      : cell('Player of the season', null, { size: sz, tone: 'muted', tag: 'no player with 3 ratings' });
    const tip = A.gap || '';
    const top = A.top ? (short ? cell('Top scorer', A.top.goals, { size: sz, tone: 'gold', href: A.top.href, tag: A.top.name, cls: 'aw', tip })
      : cell('Top scorer', `${A.top.name} ${A.top.goals}`, { size: sz, tone: 'gold', href: A.top.href, tag: A.top.tie ? 'tie · rough' : 'rough', cls: 'aw', tip }))
      : cell('Top scorer', null, { size: sz, tone: 'muted', tag: 'no goals read' });
    const mi = A.mi ? cell('Most improved', short ? `+${A.mi.d}` : `${A.mi.name} +${A.mi.d}`, { size: sz, tone: 'gold', href: A.mi.href, tag: short ? A.mi.name : `OVR ${A.mi.from}→${A.mi.to} · rough`, cls: 'aw' })
      : cell('Most improved', null, { size: sz, tone: 'muted', tag: short ? 'no gain read' : 'no OVR gain read' });
    return [pots, top, mi];
  }
  // Matches › Season scope strip (frame r10_A3): FINAL · OFFICIAL | TRACKED · MD a–b | OUR AWARDS · ROUGH.
  // Record and Best run are focusable (A = the run drill-down, as on the Runs strip); awards are links (A = profile › History).
  function seasonPanel() {
    const X = season(); if (!X) return '';
    const F = X.F, nb = v => isNum(v) ? v : null;
    const fin = [cell('Position', isNum(F.pos) ? ordinal(F.pos) : null, { size: 'l', tag: X.asof || F.trust }), cell('Points', nb(F.pts), { size: 'l' }),
      cell('W-D-L', isNum(F.w) ? `${F.w}-${F.d}-${F.l}` : null, { size: 'l', tone: 'pos' }), cell('Goals', isNum(F.gf) ? `${F.gf}–${F.ga}` : null, { size: 'l' })];
    const trk = [cell('Matches', X.played, { size: 'l' }),
      cell('Record', X.rec, { size: 'l', tone: 'pos', tag: 'W-D-L', focus: !!(X.rec && reg('season.tracked', `Tracked · ${X.md || 'season'}`, { matches: X.ids })), run: 'season.tracked' }),
      X.best ? cell('Best run', X.best.label, { size: 'l', tone: 'pos', tag: 'wins', focus: !!reg('club.wins.best', 'Best wins run', X.best), run: 'club.wins.best' }) : cell('Best run', null, { size: 'l', tone: 'muted', tag: 'no run read' })];
    return `<section class="stk-panel ssn-panel" aria-label="Season review"><div class="grp">${kick(`FINAL · ${String(F.trust || 'official').toUpperCase()}`)}<div class="cells">${fin.join('')}</div></div>
      <div class="grp">${kick(`TRACKED${X.md ? ' · ' + X.md : ''}`)}<div class="cells">${trk.join('')}</div></div>
      ${premioGrp(X)}</section>`;
  }

  // round 11b (IM-6, brief 2026-11-29_r11b-premio-picks; Figma Premio Group 361:7210): the awards group becomes PREMIO BORGONOVO · OURS:
  // Data pick (the Player of the season cell) · Leon's pick · Peti's pick (js/round11b.js PREMIO: votes from almanac.js, else this
  // browser). Top scorer moves to the Almanac season row; Most improved stays on the Central Season review card.
  function premioGrp(X) {
    if (!window.PREMIO) return `<div class="grp">${kick('OUR AWARDS · ROUGH')}<div class="cells">${awardCells(X.awards, { size: 'l', short: true }).join('')}</div></div>`;
    const P = PREMIO.premioCells(X.awards, cell);
    return `<div class="grp">${kick('PREMIO BORGONOVO · OURS').replace('</div>', P.unanimous ? '<b class="r11b-un">unanimous</b></div>' : '</div>')}<div class="cells">${P.cells.join('')}</div></div>`;
  }

  // ---------- P6: Player Streaks Block (profile Stats tab) ----------
  function playerBlock(p) {
    const S = D(); if (!S || !S.players || !p) return '';
    const key = Object.keys(S.players).find(k => k === p.id || fold(S.players[k].name) === fold(p.name)); if (!key) return '';
    const P = S.players[key], st = P.streaks || {}, gk = /GK/.test(P.primary_pos || '');
    const RK = [['apps', 'Appearances'], ['scored', 'Scored in'], ['goal_involvement', 'G+A in'], ['potm', 'POTM run']].concat(gk || /CB|B$/.test(P.primary_pos || '') ? [['clean_sheets', 'Clean sheets']] : []);
    const runs = RK.filter(([k]) => st[k]).map(([k, l]) => { const s = st[k], c = s.current || {}, b = s.best;
      if (c.status === 'unknown') return cell(l, null, { tone: 'muted', tag: 'not tracked yet' });   // round 7 P1: muted '–' cell, never '? unknown'
      const al = c.status === 'alive' && c.n > 0, tag = al && (!b || b.n <= c.n) ? 'alive' : b ? `best ${b.label}` : '';
      const r = al ? c : b; return cell(l, al ? c.label : c.label === '-' ? null : c.label, { tone: al ? 'pos' : '', tag, focus: !!reg(`p.${key}.${k}`, `${P.name} · ${l}`, r), run: `p.${key}.${k}` }); });
    const ml = P.milestones || {}, tot = P.totals || {};
    const MK = (gk ? [['clean_sheets', 'Clean sheets']] : [['goals', 'Goals']]).concat([['apps', 'Apps'], ['potm', 'POTM']]);
    const mils = MK.filter(([k]) => ml[k]).map(([k, l]) => cell(l, (tot[k] || {}).label, { tone: 'gold', tag: isNum(ml[k].next) ? `next ${ml[k].next} · ${ml[k].to_go} to go` : '' }));
    return `<div class="stk-player pf3s"><div class="grp"><h4 class="pf3-h">Runs</h4><div class="cells">${runs.join('')}</div></div><div class="grp"><h4 class="pf3-h">Milestones</h4><div class="cells">${mils.join('')}</div></div></div>`;
  }

  // ---------- C3: Central moment (S cells under "Last 6", not focusable) ----------
  function moment(lastId) {
    const S = D(); if (!S || !lastId) return '';
    const cs = S.club_streaks || {}, seen = new Set();
    const ms = (S.moments || []).filter(x => x.scope === 'club' && x.match === lastId).filter(x => { const g = x.key.replace(/_(wins|unbeaten)$/, ''); if (/^(home|away)_/.test(x.key)) { if (seen.has(g)) return false; seen.add(g); } return true; }).slice(0, 3);
    if (!ms.length) return '';
    return `<div class="stk-moment">${ms.map(x => `<span class="dcell s"><span class="v ${x.kind === 'ended' ? '' : 'strong'}">${esc(x.label)}</span><span class="k">${esc(String((cs[x.key] || {}).label || x.key).toLowerCase())}</span><i>${esc(uiWords(x.kind))}</i></span>`).join('')}</div>`;   // BL-146: 'new best' / 'run goes on' / 'ended', never the enum
  }

  // ---------- M2: Run Drill-down (modal host .pk-modal; focus inside, B closes back to the cell) ----------
  const DR = { el: null, origin: null };
  function status(m) { const d = m.data || {}; return d.goals_known ? 'scorers read' : d.ratings_n > 0 || d.potm_known ? 'not fully read' : 'not read'; }
  function openRun(key, origin) {
    const r = RUNS[key], S = D(); if (!r || !S) return; closeRun(true);
    const ids = (r.matches || []).slice(), list = ids.map(mOf).filter(Boolean).sort((a, b) => String(b.date).localeCompare(String(a.date)));
    const w = list.filter(m => m.result === 'W').length, dd = list.filter(m => m.result === 'D').length, l = list.filter(m => m.result === 'L').length;
    const gf = list.reduce((s, m) => s + ((m.score_us_them || [])[0] || 0), 0), ga = list.reduce((s, m) => s + ((m.score_us_them || [])[1] || 0), 0);
    const first = (S.coverage || {}).first || {}, newest = list[0], oldest = list[list.length - 1];
    const cells = [cell('Run', r.label || String(list.length), { size: 'l', tone: r.alive ? 'pos' : '', tag: r.alive ? 'alive' : r.status === 'ended' ? 'ended' : '' }),
      cell('From', dm(r.from || (oldest || {}).date)), cell('To', dm(r.to || (newest || {}).date), { tag: newest && newest.id === ((S.coverage || {}).last || {}).id ? 'latest' : '' }),
      cell('Record', `${w}-${dd}-${l}`, { tag: 'W-D-L' }), cell('Goals', `${gf}–${ga}`)].join('');
    const rows = list.map(m => `<a class="stk-row" href="#page=match&id=${encodeURIComponent(m.id)}" data-mid="${esc(m.id)}"><b class="dt">${esc(dm(m.date))}</b><span class="md">${isNum(m.matchday) ? `MD ${m.matchday} · ` : ''}${m.venue === 'away' ? 'Away' : 'Home'}</span><b class="ti">${esc(m.title)}</b><b class="rs ${m.result}">${esc(m.result || '–')}</b><span class="st">${esc(status(m))}</span></a>`).join('');
    const el = document.createElement('div'); el.className = 'pk-modal stk-modal'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', r.title);
    el.innerHTML = `<div class="stk-win"><h2>${esc(r.title)}</h2><div class="cells">${cells}</div><div class="stk-rows fc-scroll">${rows}</div>${r.open_start ? `<p class="stk-foot"><b>${esc(r.label)}</b> began before ${esc(dm(first.date))}, first tracked match</p>` : ''}</div>`;
    el.addEventListener('click', e => { if (e.target === el) closeRun(); });
    document.body.appendChild(el); DR.el = el; DR.origin = origin || document.activeElement;
    const f = el.querySelector('.stk-row'); if (f) { f.focus(); if (document.documentElement.dataset.input === 'pad') f.classList.add('gp-focus'); if (window.FC && FC.gamepad) FC.gamepad.syncFocus(); }
    try { prompts(); } catch (e) { /* */ }
  }
  function closeRun(silent) {
    if (!DR.el) return; DR.el.remove(); DR.el = null; const o = DR.origin; DR.origin = null;
    if (!silent && o && o.isConnected) { o.focus({ preventScroll: true }); if (window.FC && FC.gamepad) FC.gamepad.syncFocus(); }
    try { prompts(); } catch (e) { /* */ }
  }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('#main button.stk-c[data-run]'); if (b) { e.preventDefault(); openRun(b.dataset.run, b); } });
  addEventListener('hashchange', () => closeRun(true));
  window.PAD_HOOKS = window.PAD_HOOKS || {};
  window.PAD_HOOKS.streakCells = {
    z: 3,
    active: () => !DR.el && !!(document.activeElement && document.activeElement.matches && document.activeElement.matches('#main button.stk-c[data-run]')),
    prompts: () => [['A', 'Show matches'], ['Y', 'Search']],
    press(k) { if (k === 'A') { openRun(document.activeElement.dataset.run, document.activeElement); return true; } if (k === 'B') return true; return false; },
  };
  window.PAD_HOOKS.streakRun = {
    z: 6,
    active: () => !!DR.el,
    prompts: () => [['A', 'Open match'], ['B', 'Close']],
    press(k) {
      const rs = [...DR.el.querySelectorAll('.stk-row')], i = rs.indexOf(document.activeElement);
      if (k === 'UP' || k === 'DOWN') { const r = rs[Math.max(0, Math.min(rs.length - 1, (i < 0 ? 0 : i) + (k === 'DOWN' ? 1 : -1)))]; if (r) { r.focus(); r.scrollIntoView({ block: 'nearest' }); if (document.documentElement.dataset.input === 'pad') { document.querySelectorAll('.gp-focus').forEach(x => x.classList.remove('gp-focus')); r.classList.add('gp-focus'); } } return true; }
      if (k === 'A') { const r = rs[i] || rs[0]; if (r) { const h = r.getAttribute('href'); closeRun(true); location.hash = h; } return true; }
      if (k === 'B') { closeRun(); return true; }
      return true;
    },
  };
  window.STRK = { clubPanel, seasonPanel, season, awardCells, cell, playerBlock, moment, openRun, closeRun, get open() { return !!DR.el; } };
})();
