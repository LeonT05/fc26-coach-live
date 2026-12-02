// ---------- Coaching (L5 panel mosaic) · QA pass 1 + re-check 1 ----------
// Coach-file content only (v1 and v2 files: short / text / refs), every number through the facts gate with a basis label.
// Tabs: Leon · Peti · Together · Team · Patterns · Findings. Findings = the round-8 list (page-findings.js); the old drill-down
// rule → match → possessions → watch stays reachable for the deep links (#page=findings&rule=…&match=…) from Central / Matches.
(function () {
  const pct = v => isNum(v) ? Math.round(v * 100) + ' %' : '–';
  const pan = (title, body, cls = '') => `<section class="mc-pan ${cls}"><h2 class="cen-kick">${esc(title)}</h2>${body}</section>`;
  const row = (l, sub, v, cls = '', href = '', lead = '') => `<${href ? `a href="${href}"` : 'div'} class="mc-row${href ? ' lnk-row' : ''}"><span>${lead}${esc(l)}${sub ? `<small>${esc(sub)}</small>` : ''}</span>${v != null ? `<b class="${cls}">${esc(v)}</b>` : ''}${href ? '<i class="chev" aria-hidden="true"></i>' : ''}</${href ? 'a' : 'div'}>`;
  const split = t => { const s = String(t || ''), i = s.indexOf(':'); return i > 8 ? [s.slice(0, i), s.slice(i + 1).trim()] : [s, '']; };
  // round 10 copy (BL-146): no internal ids ("(A2, A10)", "Check: not measurable yet …") and LT / RT / xG caps in every visible rule text
  const clean = t => uiWords(String(t == null ? '' : t).replace(/\s*Check:[^.]*(\.|$)/gi, '').replace(/\s*\((?:[A-Z]\d+(?:,\s*)?)+\)/g, '').replace(/\s+([.,;])/g, '$1').trim());
  // the first clause of a blocked reason: "minimap markers too unstable: next session's …" -> "minimap markers too unstable"
  const shortReason = r => plainReason(r).split(/[:;,.]\s/)[0].replace(/[.:;,]$/, '').trim();
  // BL-147 / D8: ONE gate line under the panel title when >= 2 rows share the same blocked reason; those rows keep label + a muted "–"
  const gateLine = r => `<p class="co-gate"><i class="co-gate-dot" aria-hidden="true"></i><b>Not measurable yet</b><span> · ${esc(r)}</span></p>`;
  const sharedReason = rs => { const n = {}; rs.filter(Boolean).forEach(r => { n[r] = (n[r] || 0) + 1; }); const top = Object.keys(n).sort((a, b) => n[b] - n[a])[0]; return top && n[top] >= 2 ? top : ''; };
  // on a player's own tab the target label drops his name ("Leon LT defending" -> "LT defending")
  const noName = t => { const w = uiWords(t).replace(new RegExp(`^(${P1()}|${P2()})\\s+`, 'i'), ''); return w.charAt(0).toUpperCase() + w.slice(1); };
  const items = (c, id) => ((c.sections || []).find(s => s.id === id) || { items: [] }).items;
  // title = short (or the lead clause); sub-line = the evidence after the colon only (QA N-11), never the whole text again
  // round 8 (Leon answer 3): a focus item with a row in the findings list links there (A opens Findings with that row focused)
  const itemRows = list => list.length ? list.map(it => { const [t, d] = split(it.text), fl = typeof findingLink === 'function' ? findingLink(latestWith(coachFor), it.id) : null;
    return row(clean(it.short || t), clean(d || (it.short && it.short !== it.text ? it.text : '')), null, '', fl || ''); }).join('') : '<p class="mc-foot">Nothing from the coach for this one.</p>';
  const L = () => (typeof ledger === 'function' ? ledger() : null) || {};
  const ruleDef = id => (L().rules || []).find(r => r.id === id) || {};
  // QA N-2/N-3: each rule's own format and unit
  const fmtRule = (id, v) => { if (!isNum(v)) return '–'; const d = ruleDef(id); return d.fmt === 'pct' ? pct(v) : d.fmt === 's' ? `${v.toFixed(2)} s` : d.fmt === 'm' ? `${Math.round(v)} m` : fmt(v, 1); };
  const unitOf = id => ruleDef(id).unit || '';
  const lastMatch = () => { const ms = matchList(); return ms[ms.length - 1]; };
  const TARGET_RULE = { rt_defending: 'sprint_chasing', lt_defending: 'jockey_low', loss_reaction: 'loss_reaction_ok', width: 'width_in_poss', tackles_won: null };
  const TL = { rt_defending: 'RT while defending', lt_defending: 'LT while defending', tackles_won: 'Tackles Won', width: 'Width with the ball', loss_reaction: 'Reaction after a loss' };
  // share -> %, ratio -> 1.15×, otherwise keep the decimals the coach wrote (8 s, 1.5 m)
  const tval = (t, v) => t.unit === 'share' ? pct(v) : t.unit === 'ratio' ? (isNum(v) ? fmt(v, 2) + '×' : v)
    : (isNum(v) ? fmt(v, Math.min(2, (String(v).split('.')[1] || '').length)) : v) + (t.unit ? ' ' + t.unit : '');
  // BL-147: the per-match values of a target as Data Cells S (opponent code + value); the matches come from the target's cited facts
  function perMatch(t, was) {
    if (was.length < 2) return '';
    const lc = latestWith(coachFor), F = lc ? factsDay(lc.day) : null, ms = matchList(), at = id => ms.findIndex(m => m.id === id);
    let fs = F ? (F.facts || []).filter(f => (t.refs || []).includes(f.id) && f.match && isNum(f.value) && at(f.match) >= 0) : [];
    const path = sharedReason(fs.map(f => f.path)) || (fs[0] && fs[0].path);
    fs = fs.filter(f => f.path === path).sort((a, b) => at(a.match) - at(b.match));
    const v1 = v => t.unit === 'share' ? pct(v) : isNum(v) ? fmt(v, 2) : '–';
    // the cited facts carry the match: use them when they are exactly the values in `was` (same count, same rounded values)
    const key = vs => vs.map(v => v1(v)).sort().join('|'), byFact = fs.length === was.length && key(fs.map(f => f.value)) === key(was);
    const cellsOf = byFact ? fs.map(f => { const m = ms[at(f.match)]; return { k: m.opp_code || m.opp || '', v: f.value }; }) : was.map((v, i) => ({ k: `#${i + 1}`, v }));
    return `<div class="co-cells" role="list" aria-label="${esc(targetLabel(t))} per match">${cellsOf.map(({ k, v }) => { const ok = isNum(v) ? (t.op === '<=' ? v <= t.value : v >= t.value) : null;
      return `<div class="dcell s" role="listitem"><span class="k">${esc(k)}</span><span class="v ${ok == null ? 'muted' : ok ? 'pos' : 'warn'}">${esc(v1(v))}</span></div>`; }).join('')}</div>`;
  }
  // QA CT-D4 / A11: EVERY target through the facts gate; the big value is the LAST match (labelled), the season values follow
  function targetRows(c, who) {
    const lm = lastMatch(), opp = lm ? teamName(lm.opp || (lm.teams || [])[1]) : '', over = seasonOver(), personal = !who.includes('team');
    const list = (c.next_match_targets || []).filter(t => who.includes(t.who)).map(t => {
      const path = TARGET_RULE[t.id] ? 'ledger:' + TARGET_RULE[t.id] : t.metric && ruleDef(t.metric).id ? 'ledger:' + t.metric : null;
      return { t, f: path && lm ? factOf(lm.id, path) : null };
    });
    const gate = sharedReason(list.map(x => x.f && x.f.trust === 'blocked' ? shortReason(x.f.blocked_because) : ''));
    const rows = list.map(({ t, f }) => {
      const lab = personal ? noName(t.short || TL[t.id] || targetLabel(t)) : uiWords(t.short || TL[t.id] || targetLabel(t));
      const goal = `target ${t.op === '<=' ? '≤' : '≥'} ${tval(t, t.value)}`, was = Array.isArray(t.was) ? t.was : isNum(t.was) ? [t.was] : [], last = was[was.length - 1];
      if (f && f.trust === 'blocked') return gate && shortReason(f.blocked_because) === gate ? row(lab, goal, '–', 'muted') : row(lab, `${goal} · ${plainReason(f.blocked_because)}`, 'not measurable yet', 'muted');
      const ok = isNum(last) ? (t.op === '<=' ? last <= t.value : last >= t.value) : null;
      // after the season (seasonOver): the standing target with its last read value; never "–" only because no next match exists
      const sub = [goal, over ? (t.scope || '') : `last match${opp ? ' (' + opp + ')' : ''}`, f && f.trust === 'rough' && f.words ? f.words : ''].filter(Boolean).join(' · ');
      return row(lab, sub, isNum(last) ? tval(t, last) + estTag(f) : '–', ok == null ? '' : ok ? 'g' : 'o') + perMatch(t, was);
    }).join('');
    return rows ? (gate ? gateLine(gate) : '') + rows : (who.includes('team') ? '<p class="mc-foot">No targets for this one.</p>'
      : (c.next_match_targets || []).some(t => t.who === 'team') ? `<p class="mc-foot">No personal targets this time: the <a href="${sub({ tab: 'team' })}">team targets</a> apply to you both.</p>` : '<p class="mc-foot">No targets for this one.</p>');
  }
  const targetsTitle = () => seasonOver() ? 'TARGETS · NEXT SEASON' : 'TARGETS FOR THE NEXT MATCH';
  // ---------- round 11a signature strip (brief 2026-11-29_r11-signature-strips, Figma Signature Strip 353:7023, page R11 C1) ----------
  // style.js (FC26_STYLE.days[day].humans.p1|p2.metrics, fccoach/style.py): three per-session shares per human; the big value is the
  // last session, the strip the last 3 sessions. A target band only where the coach file sets one for this human (next_match_targets).
  // blocked / context values are "not measured" (hollow dashed dot), never a value. Owns the habit trend (X12).
  const SIG = [['touchline_sprint_share', 'Touchline sprint', 'share of carrying time', null], ['sprint_share_attack', 'RT with the ball', 'share of attacking time', /rt_attack/],
    ['jockey_share_defence', 'LT jockey · defending', 'share of defending time', /lt_defending/]];
  function sigPanel(tab, c) {
    const ST = window.FC26_STYLE; if (!ST || !ST.days) return '';
    const days = Object.keys(ST.days).sort().slice(-3), who = tab === 'p1' ? P1() : P2(), mine = tab === 'p1' ? ['me', 'p1', 'leon'] : ['p2', 'peti', 'friend'];
    const col = tab === 'p1' ? 'p1' : 'p2';
    const val = (d, key) => { const m = ((((ST.days[d] || {}).humans || {})[tab] || {}).metrics || {})[key]; return m && isNum(m.value) && m.trust !== 'blocked' && m.trust !== 'context' ? m : null; };
    let any = false;
    const cells = SIG.map(([key, lab, unit, re]) => {
      const vs = days.map(d => val(d, key)), last = vs[vs.length - 1]; if (vs.some(Boolean)) any = true;
      const t = re ? (c.next_match_targets || []).find(x => re.test(String(x.id)) && mine.includes(String(x.who || '').toLowerCase())) : null;
      const ok = t && last ? (t.op === '<=' ? last.value <= t.value : last.value >= t.value) : null;
      const nums = vs.filter(Boolean).map(m => m.value), top = Math.max(0.05, ...nums, t ? t.value : 0) * 1.25;
      const W = 140, H = 56, X = i => 10 + i * ((W - 20) / Math.max(1, days.length - 1)), Y = v => H - 6 - v / top * (H - 12);
      const band = t ? (t.op === '<=' ? `<rect class="sg-band" x="0" y="${Y(t.value).toFixed(1)}" width="${W}" height="${(H - Y(t.value)).toFixed(1)}"/>` : `<rect class="sg-band" x="0" y="0" width="${W}" height="${Y(t.value).toFixed(1)}"/>`) + `<line class="sg-tl" x1="0" x2="${W}" y1="${Y(t.value).toFixed(1)}" y2="${Y(t.value).toFixed(1)}"/>` : '';
      const pts = vs.map((m, i) => m ? [X(i), Y(m.value)] : null), seg = pts.filter(Boolean);
      const line = seg.length > 1 ? `<path class="sg-l ${col}" d="M${seg.map(p => p.map(n => n.toFixed(1)).join(',')).join('L')}"/>` : '';
      const dots = pts.map((p, i) => p ? `<circle class="sg-d ${col}" cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="4"><title>${esc(shortDate(days[i]))}: ${pct(vs[i].value)}</title></circle>` : `<circle class="sg-d none" cx="${X(i).toFixed(1)}" cy="${H - 10}" r="4"><title>${esc(shortDate(days[i]))}: not measured</title></circle>`).join('');
      const tag = [t ? `target ${t.op === '<=' ? '≤' : '≥'} ${pct(t.value)}` : 'no target', last && last.trust === 'rough' ? 'rough' : 'session'].filter(Boolean).join(' · ');
      return `<div class="sg-cell" role="group" aria-label="${esc(lab)}: ${last ? pct(last.value) : 'not measured'}, ${esc(tag)}"><span class="k">${esc(lab)}</span><b class="v ${ok == null ? '' : ok ? 'g' : 'o'}">${last ? pct(last.value) : '–'}</b><small>${esc(tag)}</small>
        <svg class="sg-strip" viewBox="0 0 ${W} ${H}" aria-hidden="true">${band}${line}${dots}</svg><small class="sg-days">${days.map(d => shortDate(d).replace(/\s.*$/, '')).join(' · ')} ${esc((shortDate(days[days.length - 1]).split(' ')[1]) || '')}</small></div>`;
    }).join('');
    if (!any) return '';
    return `<section class="mc-pan hug sg-pan"><h2 class="cen-kick">SIGNATURE · ${esc(who.toUpperCase())} · LAST ${days.length} SESSIONS</h2><div class="sg-cells">${cells}</div></section>`;
  }
  // per-rule facts across the matches that measured it
  function ruleStats(id) {
    const ms = matchList(), per = ms.map(m => { const fnd = ((L().matches || {})[m.id] || { findings: [] }).findings.find(x => x.rule === id); return { m, fnd, f: factOf(m.id, 'ledger:' + id) }; }).filter(x => x.fnd);
    const counted = per.filter(x => x.fnd.enough_data && !(x.f && x.f.trust === 'blocked')), flagged = counted.filter(x => x.fnd.flagged).length;
    const blocked = per.length && per.every(x => x.f && x.f.trust === 'blocked'), rough = per.find(x => x.f && x.f.trust === 'rough');
    return { per, counted, flagged, blocked, rough, reason: blocked ? plainReason(per[per.length - 1].f.blocked_because) : '' };
  }
  const groupOf = r => r.who === 'me' || r.who === 'p1' ? 'me' : r.who === 'duo' ? 'duo' : 'team';   // QA N-4: by who
  function ledgerRows(filter) {
    const list = (L().season || []).filter(filter).map(r => ({ r, st: ruleStats(r.rule) }));
    const gate = sharedReason(list.map(x => x.st.blocked ? shortReason(x.st.reason) : ''));
    const rows = list.map(({ r, st }) => {
      const href = sub({ tab: 'findings', rule: r.rule, match: null }), title = clean(r.title);
      if (st.blocked) return gate && shortReason(st.reason) === gate ? row(title, '', '–', 'muted', href) : row(title, st.reason, 'not measurable yet', 'muted', href);
      const below = st.per.length - st.counted.length;
      const sample = st.counted.length ? `flagged in ${st.flagged} of ${st.counted.length} match${st.counted.length === 1 ? '' : 'es'}${below ? ` (${below} below the minimum sample)` : ''}` : 'not enough data yet';
      return row(title, [unitOf(r.rule), sample, `${st.per.length} match${st.per.length === 1 ? '' : 'es'} pooled`, st.rough && st.rough.f.words ? st.rough.f.words : ''].filter(Boolean).join(' · '), fmtRule(r.rule, r.value) + estOfAll(st.counted.map(x => x.f)), r.flagged ? 'o' : 'g', href);
    }).join('');
    return rows ? (gate ? gateLine(gate) : '') + rows : '<p class="mc-foot">No ledger rules yet.</p>';
  }
  // QA N-1: the drill-down inside Coaching › Findings: rule → match → possessions → watch
  function ruleDetail(S) {
    const id = S.rule, d = ruleDef(id), st = ruleStats(id), season = (L().season || []).find(r => r.rule === id) || {};
    const head = pan(clean(d.title || season.title || id).toUpperCase(), (st.blocked ? row('Season', st.reason, 'not measurable yet', 'muted') : row('Season', [unitOf(id), `${st.per.length} matches pooled`].join(' · '), fmtRule(id, season.value) + estOfAll(st.counted.map(x => x.f)), season.flagged ? 'o' : 'g'))
      + (d.advice ? `<p class="mc-foot db-note">${esc(clean(d.advice))}</p>` : '') + `<a class="lnk" href="${sub({ rule: null, match: null })}">All rules</a>`, 'hug');
    const mrows = st.per.map(x => { const t = x.f && x.f.trust, h = sub({ match: x.m.id });
      return t === 'blocked' ? row(x.m.title, plainReason(x.f.blocked_because), 'not measurable yet', 'muted', h)
        : row(x.m.title, [x.fnd.enough_data ? (x.fnd.flagged ? 'flagged' : 'on target') : 'below the minimum sample', t === 'rough' && x.f.words ? x.f.words : ''].filter(Boolean).join(' · '), fmtRule(id, x.fnd.value) + estTag(x.f), x.fnd.flagged ? 'o' : 'g', h); }).join('') || '<p class="mc-foot">No match measured this rule.</p>';
    const mid = S.match || (st.per[0] && st.per[0].m.id), poss = ((L().possessions || {})[mid] || []).filter(p => p.rule === id);
    const prow = poss.map(p => `<div class="mc-row"><span>${Math.floor(p.minute)}' · ${esc(p.kind || '')}<small>${esc(p.detail || '')}</small></span><a class="lnk" href="#" data-replay="${esc(mid)}@m${Math.max(0, p.minute - .3).toFixed(1)}">watch</a></div>`).join('');
    return `<div class="mc3 co-flow" data-grid="g2"><div class="mc-col">${head}</div><div class="mc-col">${pan('PER MATCH', mrows, 'hug')}</div>
      <div class="mc-col">${pan(`POSSESSIONS · ${esc((matchList().find(m => m.id === mid) || {}).title || '')}`, st.blocked ? '<p class="mc-foot">Hidden while this rule is not measurable.</p>' : prow || `<p class="mc-foot">No single moments are listed for this rule in this match.</p><a class="lnk" href="${href({ page: 'match', id: mid })}">Open this match in Match Centre</a>`, 'hug')}</div></div>`;
  }
  // QA N-6: Season progress = progress: per-rule values per session (honest with 1 session) + results vs xG per match
  function progressPanel() {
    const ses = L().sessions || {}, days = Object.keys(ses).sort();
    const trend = days.length < 2 ? `<p class="mc-foot db-note">1 session so far: the trend per rule appears from the next session.</p>`
      : (L().season || []).filter(r => !ruleStats(r.rule).blocked).map(r => { const vals = days.map(d => (ses[d].find(x => x.rule === r.rule) || {}).value); return row(clean(r.title), days.map(shortDate).join(' → '), vals.map(v => fmtRule(r.rule, v)).join(' → '), ''); }).join('');
    const res = matchList().map(m => { const md = matchData(m.id) || m, s = md.score_us_them || m.score_us_them || [], away = md.our_side === 'away', of = ((md.official_ft || md.official || {}).FT || {})['Expected Goals'], xg = of && isNum(of[0]) ? of : xgOf(md);
      const h = away ? [s[1], s[0]] : s, hx = xg ? (away ? [xg[1], xg[0]] : xg) : null;
      return row(m.title || '', hx ? `xG ${hx.map(v => fmt(v, 1)).join('–')} (home first)` : 'xG not captured', { W: 'Won', D: 'Drew', L: 'Lost' }[resultOf(md)] || '', resultOf(md) === 'W' ? 'g' : resultOf(md) === 'L' ? 'o' : ''); }).join('');
    return pan('SEASON PROGRESS', row('Results and xG', `${matchList().length} matches`, null) + res + trend, 'hug');
  }
  function matchRules(mid) {   // every rule for ONE match, gated, each row opens the rule detail for that match
    const m = matchList().find(x => x.id === mid) || {}, fnd = ((L().matches || {})[mid] || { findings: [] }).findings;
    const rows = fnd.map(x => { const f = factOf(mid, 'ledger:' + x.rule), h = sub({ rule: x.rule, match: mid });
      return f && f.trust === 'blocked' ? row(clean(x.title), plainReason(f.blocked_because), 'not measurable yet', 'muted', h)
        : row(clean(x.title), [unitOf(x.rule), x.enough_data ? (x.flagged ? 'flagged' : 'on target') : 'below the minimum sample', f && f.trust === 'rough' && f.words ? f.words : ''].filter(Boolean).join(' · '), fmtRule(x.rule, x.value) + estTag(f), x.flagged ? 'o' : 'g', h); }).join('');
    return `<div class="mc3 co-flow" data-grid="g2"><div class="mc-col">${pan(`FINDINGS · ${esc(m.title || mid)}`, (rows || '<p class="mc-foot">No findings for this match.</p>') + `<a class="lnk" href="${sub({ match: null })}">All matches</a>`, 'hug')}</div></div>`;
  }
  function view(tab, c, S) {
    if (tab === 'patterns') return typeof patternsView === 'function' ? patternsView() : '';
    if (tab === 'findings' && S.match && !S.rule) return matchRules(S.match);
    if (tab === 'findings' && !S.rule && typeof findingsView === 'function') return findingsView(latestWith(coachFor), S);   // round 8: the findings list (page-findings.js)
    if (tab === 'findings') return S.rule ? ruleDetail(S) : `<div class="mc3 co-flow" data-grid="g2">${['me', 'team', 'duo'].map(w => `<div class="mc-col">${pan(w === 'me' ? `${P1().toUpperCase()} · RULES` : w === 'duo' ? 'TOGETHER · RULES' : 'TEAM · RULES', ledgerRows(r => groupOf(r) === w), 'hug')}</div>`).join('')}</div>`;
    if (tab === 'p1' || tab === 'p2') {
      const who = tab === 'p1' ? P1() : P2(), list = items(c, tab), gaps = items(c, 'data').filter(it => new RegExp(who, 'i').test(it.text) && !/controller/i.test(it.text));
      if (tab === 'p2' && !list.length) return `<div class="mc3 co-flow" data-grid="g2"><div class="mc-col">${pan(`HABITS · ${who.toUpperCase()}`, row('Controller not logged yet', `Without ${who}’s pad inputs the coach can’t judge his RT/LT habits. What the minimap alone can say about him is in Together.`, null) + (gaps.length ? itemRows(gaps) : ''), 'hug')}</div>
        <div class="mc-col">${pan('WHAT UNLOCKS MORE', row(`${who}’s controller isn’t logged yet`, `Run the small logger on ${who}’s PC, or turn on Input Overlay in the game.`, null) + row('Custom radar colours', 'marker colours that the minimap can tell apart: co-op rules become measurable', null), 'hug')}</div>
        <div class="mc-col">${pan(targetsTitle(), targetRows(c, ['p2', 'peti', 'friend']), 'hug')}${sigPanel('p2', c)}</div></div>`;
      return `<div class="mc3 co-flow" data-grid="g2"><div class="mc-col">${pan(`HABITS · ${who.toUpperCase()}`, itemRows(list), 'hug')}</div>
        <div class="mc-col">${pan(targetsTitle(), targetRows(c, tab === 'p1' ? ['me', 'p1', 'leon'] : ['p2', 'peti', 'friend']), 'hug')}${sigPanel(tab, c)}</div>
        <div class="mc-col">${pan('KEEP DOING', itemRows(items(c, 'keep')), 'hug')}${gaps.length ? pan('DATA GAPS', itemRows(gaps), 'hug') : ''}</div></div>`;
    }
    if (tab === 'duo') {
      const d = c.duo || {}, roles = [d.p1_role && row(P1(), clean(String(d.p1_role).replace(new RegExp('^' + P1() + ':\\s*'), '')), null, '', '', '<i class="dot p1"></i> '), d.p2_role && row(P2(), clean(String(d.p2_role).replace(new RegExp('^' + P2() + ':\\s*'), '')), null, '', '', '<i class="dot p2"></i> ')].filter(Boolean).join('');
      // duo rules read "Losses: …" / "Loose balls: …": the short lead is the title, the rest the sub-line (frame r10_D1)
      const rules = (d.rules || []).map(r => { const s0 = clean(r), i = s0.indexOf(':'), [t, x] = i > 2 && i <= 24 ? [s0.slice(0, i), s0.slice(i + 1).trim()] : split(s0); return row(t, x, null); }).join('');
      const extra = items(c, 'duo').filter(it => !(d.rules || []).some(r => split(r)[0].slice(0, 20) === (it.short || '').slice(0, 20)));
      // round 11b (X8, brief 2026-11-29_r11b-who-wins-it-where): WHO WINS IT WHERE takes column 3; the TOGETHER · RULES panel stays only
      // while one of its rows is measurable (then it moves under WHO DEFENDS), so no panel of "–" rows is left on Together
      const lr = ledgerRows(r => groupOf(r) === 'duo'), nRows = (lr.match(/class="mc-row/g) || []).length, nDash = (lr.match(/<b class="muted">–<\/b>/g) || []).length;
      const who = window.B11 ? B11.whoCard() : '', keepRules = !who || nRows > nDash;
      return `<div class="mc3 co-flow" data-grid="g2"><div class="mc-col">${pan('DUO RULES', rules || '<p class="mc-foot">No duo rules.</p>', 'hug')}</div>
        <div class="mc-col">${pan('WHO DEFENDS', roles || '<p class="mc-foot">No roles in the coach file.</p>', 'hug')}${extra.length ? pan('TOGETHER · COACH', itemRows(extra), 'hug') : ''}${who && keepRules ? pan('TOGETHER · RULES', lr, 'hug') : ''}</div>
        <div class="mc-col">${who || pan('TOGETHER · RULES', lr, 'hug')}</div></div>`;
    }
    return `<div class="mc3 co-flow" data-grid="g2"><div class="mc-col">${pan('TEAM & SHAPE', itemRows(items(c, 'team')), 'hug')}<p class="mc-foot">Settings and instructions: <a class="lnk" href="#page=tactics">Tactics</a></p></div>
      <div class="mc-col">${pan('TEAM TARGETS', targetRows(c, ['team']), 'hug')}${window.B11 ? B11.lpCard() : ''}</div>
      <div class="mc-col">${progressPanel()}</div></div>`;
  }
  const lastDebrief = () => { const m = lastMatch(); return m ? `#page=match&id=${encodeURIComponent(m.id)}&tab=debrief` : '#page=matches'; };
  // Decision 2: "Last match debrief" is the first row of column 1 on the player tabs (A opens Match Centre › Debrief; B returns here)
  function debriefRow() {
    const m = lastMatch(); if (!m) return '';
    return `<section class="mc-pan hug co-deb">${row('Last match debrief', [m.title || '', '5 steps'].filter(Boolean).join(' · '), null, '', lastDebrief())}</section>`;
  }
  REG.findings.title = () => 'Coaching';
  REG.findings.tabs = () => ['p1', 'p2', 'duo', 'team', 'patterns', 'findings'];
  REG.findings.render = function (S) {
    const lc = latestWith(coachFor); if (!lc) return '<div class="tile empty">No coach file yet.</div>';
    const def = (typeof viewer === 'function' && viewer() === 'p2') ? 'p2' : 'p1';
    const tab = S.rule || S.match || S.view === 'ledger' ? 'findings' : ['p1', 'p2', 'duo', 'team', 'patterns', 'findings'].includes(S.tab) ? S.tab : def;
    // grid brief: ONE Sub-tab Bar with the 6 real tabs (LT RT switch only tabs); the session line is the band meta (x 900)
    const meta = tab === 'patterns' ? ((typeof patternsEarly === 'function' && patternsEarly()) || shortDate(lc.day) + ' session')
      : tab === 'findings' && !S.rule && !S.match && typeof findingsMeta === 'function' ? findingsMeta(lc) : `${shortDate(lc.day)} session`;
    const tabs = GRID.stb([['p1', P1()], ['p2', P2()], ['duo', 'Together'], ['team', 'Team'], ['patterns', 'Patterns'], ['findings', 'Findings']].map(([k, l]) => ({ label: l, href: sub({ tab: k === def ? null : k, rule: null, match: null, f: null }), on: tab === k })), { label: 'Coaching tabs', meta: esc(meta) });
    let body = view(tab, lc.v, S);
    if (['p1', 'p2', 'duo', 'team'].includes(tab)) body = body.replace('<div class="mc-col">', `<div class="mc-col gz-col1">${debriefRow()}`);
    return tabs + body;
  };
})();
