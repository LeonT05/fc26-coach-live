// ---------- Pre-match glance (L5, approved Figma frames 135:3009 / 135:3040). Second screen, readable at 2 m, <= 6 lines ----------
// Reads window.FC26_NEXT (data/nextmatch.js, written by code during a session) + the latest coach file through the facts gate.
(function () {
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const ord = n => n + (['th', 'st', 'nd', 'rd'][(n % 100 - 20) % 10] || ['th', 'st', 'nd', 'rd'][n % 100] || 'th');
  const dt = s => { const d = parseDate(s); return d ? `${d.getUTCDate()} ${MON[d.getUTCMonth()]}` : ''; };
  const hm = s => { const d = parseDate(s); return d ? `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` : ''; };
  // round 10 (brief 2026-11-29_prematch-season-over, frames r10_B1/B2/B3): the glance is ONE panel of label + value rows
  // (SLOT / LEON / PETI / TARGETS as Data Cells); a stale fixture or a finished season = the empty state with one pill
  const R = (k, text, sub, cls = '') => `<li class="pm-r${cls ? ' ' + cls : ''}"><b>${esc(k)}</b><span>${esc(text)}${sub ? `<small>${esc(sub)}</small>` : ''}</span></li>`;
  const cell = (k, v, tag, tone = '') => `<div class="dcell l"><span class="k">${esc(k)}</span><span class="v${tone ? ' ' + tone : ''}">${esc(v)}${tag ? `<i>${esc(tag)}</i>` : ''}</span></div>`;
  const dayKey = s => { if (/^\d{4}-\d{2}-\d{2}/.test(String(s || ''))) return String(s).slice(0, 10); const d = parseDate(s); return d ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` : ''; };
  // BL-146: "Leon lt defending" reads "LT defending" (the person is the row / the page already)
  const noName = s => { const w = uiWords(s).replace(new RegExp(`^(${P1()}|${P2()})\\s+`, 'i'), ''); return w.charAt(0).toUpperCase() + w.slice(1); };
  const tv = (t, v) => !isNum(v) ? '' : t.unit === 'share' ? Math.round(v * 100) + ' %' : t.unit === 'ratio' ? v + '×' : String(v) + (t.unit && !/per shot/i.test(t.unit) ? ' ' + t.unit : '');
  function coachLines(c) {
    const first = id => ((c.sections || []).find(s => s.id === id) || { items: [] }).items[0];
    const lead = it => it ? uiWords(it.short || String(it.text).split(':')[0]) : '';
    const p1 = first('p1'), p2 = first('p2');
    const mid = (matchList().slice(-1)[0] || {}).id;
    const cells = (c.next_match_targets || []).slice(0, 3).map(t => {
      const f = t.id === 'loss_reaction' ? factOf(mid, 'ledger:loss_reaction_ok') : null; if (f && f.trust === 'blocked') return '';
      const lab = noName({ rt_defending: 'RT defending', lt_defending: 'LT defending', tackles_won: 'Tackles Won', width: 'Width', width_ratio: 'Width ratio' }[t.id] || t.short || targetLabel(t));
      const was = Array.isArray(t.was) ? t.was[t.was.length - 1] : t.was;
      return cell(lab, `${t.op === '<=' ? '≤' : '≥'} ${tv(t, t.value)}`, isNum(was) ? `last ${tv(t, was)}` : '');
    }).filter(Boolean);
    return { p1: lead(p1), p2: lead(p2), cells };
  }
  function emptyState(N) {
    const over = seasonOver(), lm = matchList().slice(-1)[0], fin = over ? seasonFinal() : null, sl = seasonLabel();
    const line = over ? `${sl ? 'Season ' + sl : 'The season'} is over · next: pre-season friendlies`
      : `Last fixture read was played on ${dt(N && N.date) || 'an earlier date'} · open the pre-match screen`;
    const cells = [lm ? cell('Last match', lm.displayTitle || lm.title || '', dt(dayKey(lm.date))) : '',
      fin && isNum(fin.pts) ? cell('Final', [isNum(fin.pos) ? ord(fin.pos) : '', fin.pts + ' pts'].filter(Boolean).join(' · '), fin.trust === 'official' ? 'official' : '') : ''].filter(Boolean).join('');
    return `${GRID.bandTitle('Pre-match · glance', { meta: 'waiting for the pre-match screen' })}<div class="pm pm-empty" data-grid="g6"><h1>NO NEXT FIXTURE READ</h1><p class="pm-warn">${esc(line)}</p>`
      + `${cells ? `<div class="pm-cells">${cells}</div>` : ''}<div class="pm-pills"><a class="btn pri" href="#page=matches&amp;scope=season">Season review</a></div></div>`;
  }
  function renderPrematch() {
    const N = window.FC26_NEXT, lc = latestWith(coachFor), c = lc ? lc.v : {}, cl = coachLines(c), card = N && N.card;
    // stale rule (PM2): the season is over, or the fixture read is not after the last tracked match
    const lm = matchList().slice(-1)[0], nd = dayKey(N && N.date), ld = dayKey(lm && lm.date);
    if (seasonOver() || (nd && ld && nd <= ld)) return emptyState(N);
    const cs = typeof capturedSettings === 'function' ? capturedSettings(c) : null;
    const sync = s => uiWords(cs && typeof syncSlotText === 'function' ? syncSlotText(s, cs) : s);
    const slots = cs && typeof expandCapturedSlots === 'function' ? expandCapturedSlots(cs) : [];
    const s1 = slots.find(x => x.slot === ((cs && cs.active_slot) || 1)) || slots[0];
    const meta = N && N.detected_at ? `detected ${hm(N.detected_at)} from the ${N.source === 'prematch' ? 'pre-match screen' : 'hub NEXT FIXTURE card'}` : 'waiting for the pre-match or hub NEXT FIXTURE screen';
    const people = [cl.p1 ? R(P1(), cl.p1) : '', R(P2(), cl.p2 || 'no habit yet (controller not logged)', '', cl.p2 ? '' : 'dim')];
    const tgt = cl.cells.length ? `<li class="pm-r pm-tg"><b>Targets</b><div class="pm-cells">${cl.cells.join('')}</div></li>` : '';
    if (!N || !card) {
      const t = Object.assign({}, c.tactics || {}, s1 ? { formation: s1.formation || (c.tactics || {}).formation, build_up: s1.build_up || (c.tactics || {}).build_up, defensive_approach: s1.defensive_approach || (c.tactics || {}).defensive_approach, line_height: isNum(s1.line_height) ? s1.line_height : (c.tactics || {}).line_height } : {});
      const def = (N && N.prematch_default) || c.prematch_default;
      const plan = def && def.length ? def.slice(0, 3).map(sync) : [t.formation ? [t.formation, t.build_up, t.defensive_approach, isNum(t.line_height) ? 'Line ' + t.line_height : ''].filter(Boolean).join(', ') : ''].filter(Boolean);
      const duo = uiWords(((c.sections || []).find(s => s.id === 'duo') || { items: [] }).items.map(it => it.short || '')[0] || '');
      const rows = [plan[0] ? R('Plan', plan[0], plan.slice(1).join(' · ')) : '', ...people, duo ? R('Together', duo) : '', tgt].filter(Boolean);
      return `${GRID.bandTitle('Next match · glance', { meta: esc(meta) })}<div class="pm" data-grid="g6"><h1>NEXT MATCH</h1><p class="pm-warn">Opponent not seen yet: open the hub NEXT FIXTURE card in the game</p><ol class="pm-pan">${rows.join('')}</ol></div>`;
    }
    const lp = N.league_pos || {}, us = clubName(), venue = N.venue === 'away' ? 'Away' : 'Home';
    const home = N.venue === 'away' ? N.code : 'COM', away = N.venue === 'away' ? 'COM' : N.code;
    const fmeta = [venue, N.comp, N.matchday ? 'MD ' + N.matchday : '', dt(N.date), N.kickoff, isNum(lp.them) && isNum(lp.us) ? `${N.opponent} ${ord(lp.them)}, we ${ord(lp.us)}` : ''].filter(Boolean).join(' · ');
    const ch = card.changes || [], g = card.glance || [];
    const l1 = sync(g[0] || (ch[0] && ch[0].what) || `Slot ${card.slot}`);
    const l2 = sync(g[1] || (ch[0] && sync(ch[0].what) !== l1 ? ch[0].what : '') || '');
    const l2sub = ch.find(x => sync(x.what) !== l1 && sync(x.what) !== l2);
    const stale = N.stale || (card.date && N.date && card.date !== N.date);
    const rows = [R('Slot', l1, [N.tier ? `tier ${N.tier}: ${N.tier_why || ''}` : '', card.words ? card.words.replace(/^\(|\)$/g, '') : ''].filter(Boolean).join(' · '), stale ? 'dim' : ''),
      l2 ? R('Switch', l2, l2sub ? sync(l2sub.what) : '', stale ? 'dim' : '') : '', ...people, tgt].filter(Boolean);
    return `${GRID.bandTitle(`${N.opponent || 'Next match'} (next match) · glance`, { meta: esc(meta) })}<div class="pm" data-grid="g6"><div class="pm-fix"><span class="cr">${badge(home, home === 'COM')}${badge(away, away === 'COM')}</span><div><h1>${N.venue === 'away' ? esc(N.opponent.toUpperCase()) + ' v ' + esc(us.toUpperCase()) : esc(us.toUpperCase()) + ' v ' + esc(N.opponent.toUpperCase())}</h1><p>${esc(fmeta)}</p></div></div>${window.RIV ? RIV.occasion(N) : ''}
      ${stale ? `<p class="pm-warn">This card is from ${esc(dt(card.date) || 'an earlier session')}: may be out of date</p>` : ''}<ol class="pm-pan">${rows.join('')}</ol></div>`;
  }
  REG.prematch = { title: () => 'Pre-match', render: renderPrematch };
  // prompts (brief §4): empty state "A Open · B Back · Y Search", glance "B Back · Y Search" (deep page, the rows are read-only)
  window.PAD_HOOKS = window.PAD_HOOKS || {};
  window.PAD_HOOKS.prematch = {
    z: 1,
    active: () => typeof S === 'object' && S && S.page === 'prematch' && !!document.querySelector('#main .pm'),
    prompts: () => document.querySelector('#main .pm-empty') ? [['A', 'Open'], ['B', 'Back'], ['Y', 'Search']] : [['B', 'Back'], ['Y', 'Search']],
    press: () => false,
  };
  // QA SH-1: the poll NEVER navigates away from what you are doing.
  // - the first poll after load only records the current detected_at (no action on load);
  // - only a detected_at that is NEW since load and 0 <= age < 10 min counts (a future timestamp = clock skew = ignored);
  // - it shows a corner toast "New pre-match plan · Roma (H) · (A) Open"; it opens by itself only on Central after 30 s idle.
  let last = null, primed = false, lastInput = Date.now();
  ['keydown', 'pointerdown', 'wheel', 'touchstart'].forEach(ev => addEventListener(ev, () => { lastInput = Date.now(); }, { passive: true, capture: true }));
  function toast(N) {
    if (document.querySelector('.rp2, .mc-pop:not([hidden]), .overlay.on')) return;
    let t = document.getElementById('pmToast');
    if (!t) { t = document.createElement('div'); t.id = 'pmToast'; t.className = 'pm-toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    const v = N.venue === 'away' ? 'A' : 'H';
    t.innerHTML = `<b>New pre-match plan</b><span>${esc(N.opponent || '')} (${v})</span><button type="button" class="btn" data-open><span class="gl kc">P</span>Open</button><button type="button" class="pm-x" aria-label="Dismiss"><svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>`;
    t.hidden = false;
    t.querySelector('[data-open]').onclick = () => { t.hidden = true; location.hash = '#page=prematch'; };
    t.querySelector('.pm-x').onclick = () => { t.hidden = true; };
    if (!window.__pmKey) { window.__pmKey = true; addEventListener('keydown', e => { const tt = document.getElementById('pmToast'); if (tt && !tt.hidden && getComputedStyle(tt).display !== 'none' && !document.querySelector('.rp2, .mc-pop:not([hidden]), .overlay.on') && (e.key === 'p' || e.key === 'P') && !/INPUT|TEXTAREA/.test((e.target || {}).tagName || '')) { tt.hidden = true; location.hash = '#page=prematch'; } }); }
  }
  function poll() {
    if (document.hidden) return;
    const onDone = () => {
      const N = window.FC26_NEXT; const at = N && N.detected_at;
      if (!primed) { primed = true; last = at || null; return; }
      if (!at || at === last) return; last = at;
      const age = Date.now() - (parseDate(at) || 0); if (!(age >= 0 && age < 10 * 60 * 1000)) return;
      if (/page=prematch/.test(location.hash)) { if (typeof window.render === 'function') window.render(); return; }
      const busy = document.querySelector('.rp2, .mc-pop:not([hidden]), .overlay.on');
      const onHub = (typeof S === 'object' && S.page === 'hub');
      if (onHub && !busy && Date.now() - lastInput >= 30000) location.hash = '#page=prematch'; else if (!busy) toast(N);
    };
    if (window.FC26_ENCRYPTED && window.FC26_WEB && window.FC26_WEB.loadScript) {
      window.FC26_WEB.loadScript('data/nextmatch.js', { bust: true }).then(onDone, onDone);
      return;
    }
    const s = document.createElement('script'); s.src = 'data/nextmatch.js?t=' + Date.now();
    s.onload = s.onerror = () => { s.remove(); onDone(); };
    document.head.appendChild(s);
  }
  if (!/selftest/.test(location.hash)) { poll(); if (!window.FC26_ENCRYPTED) setInterval(poll, 5000); }
  if (/^#prematch\b/.test(location.hash)) location.hash = '#page=prematch';
})();
