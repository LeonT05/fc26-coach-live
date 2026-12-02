/* UI round 11a shared parts (briefs docs/ui_changes/2026-11-29_r11-*.md; Figma file QeCUkHXbS34AlbGkdoliCJ, components section
   348:6546): Pitch Panel helpers (L2 348:6817: view tabs / dots, gate line, hollow n cell), the per-day viz loader
   (data/<day>.viz.js, FC26_VIZ[day], docs/schemas/matchviz.schema.json, lazy PF-4) and a small info modal for X / Y notes
   (B closes, focus returns to the opener). Nothing here invents a value: a block whose status is not ok or whose trust is
   blocked is reported as missing, and the caller shows its honest empty / gated state. */
'use strict';
(function () {
  const gate = (reason, lead = 'Not measurable yet') => `<p class="co-gate pn-gate"><i class="co-gate-dot" aria-hidden="true"></i><b>${esc(lead)}</b><span> · ${esc(reason)}</span></p>`;
  // R paging dots under a panel (Figma Match Facts Panel 349:6935); n < 2 = no dots (no control without a choice)
  const dots = (n, k, label = 'Switch view (R)') => n > 1 ? `<div class="pn-dots" role="group" aria-label="${esc(label)}"><span class="gl st" aria-hidden="true">R</span>${Array.from({ length: n }, (_, i) => `<button type="button" tabindex="-1" class="d${i === k ? ' on' : ''}" data-pnv="${i}" aria-label="View ${i + 1}"></button>`).join('')}</div>` : '';
  // ---------- viz.js (lazy, one file per day) ----------
  const loading = {}, loaded = {};
  const dayOf = id => String(id || '').split('#')[0];
  function ensureViz(day) { if (!day) return Promise.resolve(false); return loading[day] || (loading[day] = tryLoad(`data/${day}.viz.js`).then(r => { loaded[day] = true; return r; })); }
  const vizReady = day => !!loaded[day];
  function vizFor(matchId) { const [d, k] = String(matchId || '').split('#'); const V = (window.FC26_VIZ || {})[d]; return V && V.matches && V.matches[k] ? V.matches[k] : null; }
  const ok = b => !!(b && b.status === 'ok' && b.trust !== 'blocked');
  // one trust word per panel head (X13): firm -> official / none, rough -> "rough", context -> "context"
  const trustWord = t => t === 'firm' ? '' : t === 'rough' ? 'rough' : t === 'context' ? 'context only' : t === 'blocked' ? 'not measurable' : '';
  // ---------- info modal (X method note / sources) ----------
  let M = null;
  function infoOpen(title, rows, origin, sub) {
    infoClose(true);
    const el = document.createElement('div'); el.className = 'pk-modal pp-modal pn-info'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', title);
    // a row = [title, value, sub, href?, tagHtml?]; a row with href is a link (A opens it, the modal closes on the route change)
    const body = (rows || []).map(r => Array.isArray(r) ? `<${r[3] ? `a href="${esc(r[3])}"` : 'div tabindex="0"'} class="dl-row"><span class="qt"><b>${esc(r[0])}${r[4] || ''}</b>${r[2] ? `<small>${esc(r[2])}</small>` : ''}</span><span class="pk-ov">${esc(r[1] == null ? '' : r[1])}</span></${r[3] ? 'a' : 'div'}>` : `<p class="pp-msub">${esc(r)}</p>`).join('');
    el.innerHTML = `<div class="pk-win pp-win"><h2>${esc(title)}</h2>${sub ? `<p class="pp-msub">${esc(sub)}</p>` : ''}<div class="pk-list fc-scroll">${body}</div><p class="pp-foot">B closes</p></div>`;
    document.body.appendChild(el); M = { el, origin };
    el.addEventListener('click', e => { if (e.target === el) infoClose(); });
    const f = el.querySelector('.dl-row') || el.querySelector('.pk-win'); if (f) { if (!f.classList.contains('dl-row')) f.setAttribute('tabindex', '-1'); f.focus({ preventScroll: true }); if (document.documentElement.dataset.input === 'pad') f.classList.add('gp-focus'); }
    try { prompts(); } catch (e) { /* */ }
  }
  function infoClose(silent) {
    if (!M) return; const { el, origin } = M; el.remove(); M = null;
    if (!silent && origin && origin.isConnected) { origin.focus({ preventScroll: true }); if (window.FC && FC.gamepad) FC.gamepad.syncFocus(); }
    try { prompts(); } catch (e) { /* */ }
  }
  window.PAD_HOOKS = window.PAD_HOOKS || {};
  window.PAD_HOOKS.pnInfo = {
    z: 8, active: () => !!M, prompts: () => [...(M && document.activeElement && document.activeElement.matches && document.activeElement.matches('.pn-info a.dl-row[href]') ? [['A', 'Open']] : []), ['B', 'Close'], ...(M && M.el.querySelectorAll('.dl-row').length > 6 ? [['RS', 'Scroll']] : [])],
    press(k) {
      if (k === 'B' || k === 'X') { infoClose(); return true; }
      if (k === 'A') { const a = document.activeElement; if (a && a.matches && a.matches('.pn-info a.dl-row[href]')) { const h = a.getAttribute('href'); infoClose(true); location.hash = h.replace(/^#/, ''); } return true; }
      if (k === 'UP' || k === 'DOWN') { const rs = [...M.el.querySelectorAll('.dl-row')], i = rs.indexOf(document.activeElement), r = rs[Math.max(0, Math.min(rs.length - 1, (i < 0 ? 0 : i + (k === 'DOWN' ? 1 : -1))))]; if (r) { r.focus({ preventScroll: true }); r.scrollIntoView({ block: 'nearest' }); if (document.documentElement.dataset.input === 'pad') { document.querySelectorAll('.gp-focus').forEach(x => x.classList.remove('gp-focus')); r.classList.add('gp-focus'); } } return true; }
      return true;
    },
    scrollTarget: () => M && M.el.querySelector('.pk-list'),
  };
  addEventListener('hashchange', () => { if (M) infoClose(true); });
  // compact numbers for the panels
  // round 11b (season pooled views: Together, Team, Patterns): every tracked day's viz.js, then one walk over every match block
  const days = () => [...new Set(matchList().map(m => dayOf(m.id)).filter(Boolean))];
  const ensureAllViz = () => Promise.all(days().map(ensureViz));
  const allVizReady = () => days().every(vizReady);
  function eachViz(fn) { matchList().forEach(m => { const v = vizFor(m.id); if (v && v.blocks) fn(v.blocks, m, v); }); }
  const pct1 = v => isNum(v) ? `${(Math.round(v * 1000) / 10).toFixed(1)} %` : '–';
  const pct0 = v => isNum(v) ? `${Math.round(v * 100)} %` : '–';
  window.PN = { gate, dots, dayOf, ensureViz, vizReady, vizFor, ensureAllViz, allVizReady, eachViz, ok, trustWord, infoOpen, infoClose, get infoOpenNow() { return !!M; }, pct1, pct0 };
})();
