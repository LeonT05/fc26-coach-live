/* Player Profile › Story tab and Academy profile › Story (round 12, brief docs/ui_changes/2026-12-02_player-stories.md;
   Figma section 389:65885, frames R12_P1..P4, components 386:7561). Data: window.FC26_PLAYER_STORIES (data/player_stories.js,
   fccoach/player_stories.py). The view only shows what the file holds: kind "fact" = real and sourced, "save" = our save story
   (the hollow teal Save Marker, one rule everywhere, Q3). Layout in story.css (G4 panel 1620 × 440: section menu · reading pane ·
   Identity). Pad map (brief §4): menu ↑↓ = selection, → / A into the pane; pane ↑↓ item to item, ←→ stop to stop in the Club
   Timeline, ← / B back to the menu; A on a stop = History at that season, A on a link cell = that player's Story. */
'use strict';
(function () {
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const DATA = () => { const d = window.FC26_PLAYER_STORIES; return d && d.players ? d : null; };
  // session memory: the section last read (R ←→ keeps it), a section pinned per profile (link out / back), the stop on show
  const ST = { last: null, pin: {}, carry: false, stop: {}, back: null };
  const ALIAS = { senior: { academy: 'career', threads: 'atcomo' }, youth: { career: 'academy', atcomo: 'academy' } };

  // Save Marker 386:7562: a drawn 12 px hollow diamond (never a Unicode glyph); the words are for screen readers
  const MK = '<svg class="sty-mk" viewBox="0 0 12 12" aria-hidden="true" focusable="false"><path d="M6 1.3 10.7 6 6 10.7 1.3 6Z"/></svg>';
  const sr = t => `<span class="sty-sr">${t}</span>`;
  const SHIELD = '<svg class="sty-sh" viewBox="0 0 40 48" aria-hidden="true" focusable="false"><path d="M20 2 37 8v15c0 11-7.5 19-17 23C10.5 42 3 34 3 23V8Z"/></svg>';
  const CHEV = '<svg class="sty-chev" viewBox="0 0 8 12" aria-hidden="true" focusable="false"><path d="M1.5 1.5 6 6l-4.5 4.5"/></svg>';

  const dayOf = s => { const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(String(s || '')); return m ? `${+m[3]} ${MON[+m[2] - 1]}` : ''; };
  const dateOf = s => { const m = /^(\d{4})(?:-(\d\d)(?:-(\d\d))?)?/.exec(String(s || '')); if (!m) return null; return m[3] ? `${+m[3]} ${MON[+m[2] - 1]} ${m[1]}` : m[2] ? `${MON[+m[2] - 1]} ${m[1]}` : m[1]; };
  const isSave = e => !!e && (e.kind ? e.kind === 'save' : !e.src);
  function host(src) {
    if (!src) return 'source not recorded';
    if (!/^https?:/i.test(src)) return String(src);
    try { const h = new URL(src).hostname.replace(/^www\./, ''); return /(^|\.)wikipedia\.org$/.test(h) ? 'Wikipedia' : h; } catch (_) { return String(src); }
  }

  // ---------- matching a profile to a story (fold helper; index by folded name, id, then the surname) ----------
  function bioKey(names) {
    const d = DATA(); if (!d) return null;
    const I = d.index || {}, P = d.players;
    const hit = f => (f && P[f] ? f : f && I[f] && P[I[f]] ? I[f] : null);
    for (const n of names) { const k = hit(fold(n)) || hit(fold(String(n || '').replace(/'s$/i, ''))); if (k) return k; }
    for (const n of names) { const w = String(n || '').replace(/'s$/i, '').trim().split(/\s+/); if (w.length) { const k = hit(fold(w[w.length - 1])); if (k) return k; } }
    return null;
  }
  const bioOf = k => { const d = DATA(); return d && k ? d.players[k] || null : null; };
  const youthRows = () => ((window.FC26_SQUAD || {}).youth_readiness) || [];
  // where a story id lives on the dashboard: the academy profile for a youth bio in the youth list, else the senior profile
  function targetOf(k) {
    const b = bioOf(k); if (!b) return null;
    if (b.group === 'youth') {
      const r = youthRows().find(x => bioKey([x.name]) === k);
      if (r) return { href: `#page=youth&n=${encodeURIComponent(r.name)}&ytab=story`, key: 'y:' + fold(r.name), r };
    }
    const p = typeof playerById === 'function' ? (playerById(k) || (typeof playerByName === 'function' ? playerByName(b.name) : null)) : null;
    return p && bioKey([p.name, p.id]) === k ? { href: `#page=player&id=${encodeURIComponent(p.id)}&ptab=story`, key: 'p:' + p.id, p } : null;
  }
  const mentorKey = b => b && b.mentor ? bioKey([b.mentor]) : null;

  // ---------- parts ----------
  const srcLine = (e, b) => isSave(e)
    ? `<p class="sty-src sv">Our save · ${esc(b.file || 'player stories')}${dayOf((DATA() || {}).generated) ? ', ' + dayOf(DATA().generated) : ''}</p>`
    : `<p class="sty-src">Real · ${esc(host(e.src))}</p>`;
  // Story Entry 386:7591: gutter (marker if save) + body; the source line shows only on the focused (= hovered) entry
  function entry(e, b, o = {}) {
    if (!e || !String(e.text || '').trim()) return '';
    const sv = isSave(e);
    return `<div class="sty-e${sv ? ' sv' : ''}" tabindex="0" data-sf><span class="sty-g">${sv ? MK + sr('Our save:') : ''}</span><div class="sty-b"><p class="sty-t">${esc(e.text)}</p>${o.nosrc ? '' : srcLine(e, b)}</div></div>`;
  }
  const kicker = t => `<h4 class="sty-k">${esc(t)}</h4>`;
  const title = (t, meta) => `<h3 class="sty-h">${esc(t)}${meta ? `<span>${esc(meta)}</span>` : ''}</h3>`;
  // Quote Box 386:7746: the dark message box + its context line (+ marker)
  function quote(q, b) {
    if (!q || !q.text) return '';
    const sv = isSave(q);
    return `<figure class="sty-q" tabindex="0" data-sf><blockquote>${esc(q.text)}</blockquote><figcaption>${sv ? MK + sr('Our save:') : ''}<span>${esc(q.context || (sv ? 'our save' : ''))}</span></figcaption>${q.src || !sv ? srcLine(q, b) : ''}</figure>`;
  }
  // Story Cell 387:7536: label (+ marker) / value / tag; only link cells focus (Mentor ›, Mentor of ›)
  function cell(label, value, o = {}) {
    const miss = value == null || value === '';
    const tag = o.href ? `a href="${esc(o.href)}" data-sty-go="${esc(o.go || '')}"` : 'div';
    return `<${tag} class="sty-c${o.href ? ' lnk' : ''}${miss ? ' miss' : ''}${o.cls ? ' ' + o.cls : ''}"${o.title ? ` title="${esc(o.title)}"` : ''}>`
      + `<span class="k">${esc(label)}${o.save ? MK + sr('our save') : ''}</span>`
      + `<span class="v">${o.pre || ''}<span class="vt">${miss ? '–' : esc(value)}</span>${o.href ? CHEV : ''}</span>`
      + `${miss ? '<span class="t">not in our data yet</span>' : o.tag ? `<span class="t">${esc(o.tag)}</span>` : ''}</${o.href ? 'a' : 'div'}>`;
  }
  const flagsHtml = fl => (fl || []).filter(f => f && f.src).map(f => `<img class="sty-flag" src="${esc(resolveAsset(f.src))}" alt="${esc(f.name || '')}" title="${esc(f.name || '')}" onerror="this.remove()">`).join('');
  // a nickname is a name plus its story: the name is the value, the explanation the tag
  function nick(n) {
    const t = String((n && n.text) || '').trim(); if (!t) return { v: null, tag: '' };
    const m = /^(.+?)(?:\s+\(([^)]*)\)|[.,:;](?=\s)|$)/.exec(t);
    const v = (m ? m[1] : t).trim(), rest = t.slice(m ? m[0].length : t.length).replace(/^[\s.,:;]+/, '').trim();
    return { v, tag: m && m[2] ? m[2] : rest, full: t };
  }
  // years: "2011 – 16", "2024 – now"; missing years "–" (UX-7)
  function yrs(c) {
    const f = c.from, t = c.to;
    if (f == null && t == null) return '–';
    if (t == null) return `${f ?? '–'} – now`;
    if (f === t) return String(f);
    return `${f ?? '–'} – ${isNum(f) && Math.floor(f / 100) === Math.floor(t / 100) ? String(t).slice(2) : t}`;
  }
  const crest = c => { const s = c.crest && c.crest.src; return `<span class="sty-cr">${s ? `<img src="${esc(resolveAsset(s))}" alt="" loading="lazy" onerror="this.remove()">` : ''}${SHIELD}</span>`; };
  function noteBlock(c, b) {
    if (!c) return '';
    const sv = !c.src;
    return `<div class="sty-note" data-note><h5 class="sty-nh"><b>${esc(c.club)} · ${esc(yrs(c))}</b><span class="${sv ? 'sv' : ''}">${sv ? MK + 'our save' : 'real · ' + esc(host(c.src))}</span></h5>`
      + `${c.note ? entry({ text: c.note, kind: sv ? 'save' : 'fact', src: c.src }, b, { nosrc: true }) : ''}</div>`;
  }
  // Club Timeline: Club Stops oldest → newest on one 2 px hairline; the real crest from clubs[].crest.src (shield as fallback)
  function timeline(b, key, hist) {
    const cs = b.clubs || []; if (!cs.length) return '';
    const n = cs.length, w = Math.max(120, Math.min(156, Math.floor(780 / n)));
    const on = Math.min(n - 1, ST.stop[key] ?? n - 1);
    const stops = cs.map((c, i) => `<button type="button" class="sty-stop${c.to == null ? ' cur' : ''}${i === on ? ' on' : ''}${hist ? ' hist' : ''}" data-stop="${i}" data-club="${esc(c.club)}" data-from="${c.from ?? ''}" data-to="${c.to ?? ''}" title="${esc(c.club)}">`
      + `${crest(c)}<b><span>${esc(c.club)}</span></b><span class="y">${esc(yrs(c))}</span><span class="kd">${esc([c.kind, c.to == null ? 'now' : ''].filter(Boolean).join(' · '))}</span></button>`).join('');
    return `<div class="sty-tl" style="--sw:${w}"><div class="sty-tl-track" style="--n:${n}">${stops}</div></div>${noteBlock(cs[on], b)}`;
  }
  const groupsOf = k => ((DATA() || {}).groups || []).filter(g => (g.member_ids || []).includes(k));
  function groupCells(k) {
    return groupsOf(k).map(g => {
      const ids = g.member_ids || [], others = (g.members || []).filter((m, i) => ids[i] !== k);
      const first = String(g.text || '').split(/(?<=\.)\s/)[0];
      return cell(g.name, others.join(' · '), { save: g.kind !== 'fact', tag: first, title: g.text || '', cls: 'grp' });
    }).join('');
  }
  function ageOf(b) {
    const m = /^(\d{4})-(\d\d)-(\d\d)/.exec((b.born || {}).date || ''), g = /^(\d{4})-(\d\d)-(\d\d)/.exec((DATA() || {}).generated || '');
    if (!m || !g) return null;
    let a = +g[1] - +m[1]; if (+g[2] < +m[2] || (+g[2] === +m[2] && +g[3] < +m[3])) a--; return a;
  }
  function mentorOfCells(k) {
    const d = DATA(); if (!d) return '';
    return Object.entries(d.players).filter(([, y]) => y.group === 'youth' && mentorKey(y) === k).map(([yk, y]) => {
      const t = targetOf(yk), age = (t && t.r && isNum(t.r.age)) ? t.r.age : ageOf(y);
      return cell('Mentor of', y.name, { save: !y.real, href: t ? t.href : null, go: t ? t.key : '', tag: ['academy', [(y.positions || []).join(', '), isNum(age) ? age : ''].filter(x => x !== '').join(', ')].filter(Boolean).join(' · ') });
    }).join('');
  }
  // ---------- Look (round 12b, brief 2026-12-02_story-look.md; Look Row 398:8142): the In-game picks of his card ----------
  const LOOK_GROUP = { Look: 'Hair & face' };
  // which card descriptions can explain a field, and (for shared ones) which sentences are about it
  const LOOK_DESC = { 'Hair': ['hair', 'look'], 'Hair colour': ['hair', 'look'], 'Facial hair': ['hair', 'look'], 'Tattoos': ['tattoos', 'look'], 'Boots': ['boots', 'look'],
    'Shirt': ['kit', 'look'], 'Socks': ['kit', 'extras', 'look'], 'Accessories': ['extras', 'kit'], 'GK gloves': ['kit', 'extras'], 'GK pants': ['kit', 'extras'],
    'Run': ['run'], 'Penalty': ['penalty'], 'Free kick': ['free_kick'], 'Celebration': ['celebration'] };
  const LOOK_RX = { 'Hair': /hair|curl|crop|fade|bun|braid|shav|mullet|fringe|parting/i, 'Hair colour': /blond|dark|black|brown|red|grey|bleach|dye|colou?r/i,
    'Facial hair': /beard|stubble|moustache|goatee|shaven|shaved/i, 'Tattoos': /tattoo|ink|sleeve/i, 'Boots': /boot|stud|puma|nike|adidas|mizuno|new balance|lotto|diadora|umbro|joma/i,
    'Shirt': /shirt|sleeve|tuck|fit/i, 'Socks': /sock|shin|ankle/i, 'Accessories': /tape|band|glasses|goggle|mask|undershirt|wrist|bandage|headband/i,
    'GK gloves': /glove/i, 'GK pants': /\bshorts\b|undershorts|pant|trouser/i };
  const LOOK_OWN = { 'Hair': 'hair', 'Tattoos': 'tattoos', 'Boots': 'boots', 'Run': 'run', 'Penalty': 'penalty', 'Free kick': 'free_kick', 'Celebration': 'celebration' };
  const LOOK_NOT = { 'Accessories': /sock|shin pad/i, 'Socks': /thumb|wrist|glove/i };
  let LOOK_USED = new Set();   // a description sentence shows on one row only (first row that claims it)
  const words = s => String(s || '').toLowerCase().match(/[a-zà-ÿ']{3,}/g) || [];
  // detail line of a focused row: origin (card's own words) · the description sentence that adds most (>= 4 new words) · the tag
  function lookDetail(it, lk) {
    const have = new Set(words(`${it.value} ${it.note || ''}`)), rx = LOOK_RX[it.field];
    let best = '', bestN = 0, origin = null;
    for (const k of LOOK_DESC[it.field] || []) {
      const d = (lk.desc || {})[k]; if (!d) continue;
      if (!origin && d.origin) origin = d.origin;
      const shared = LOOK_OWN[it.field] !== k;   // another field's description: only sentences about this field
      for (const s0 of String(d.text || '').split(/(?<=[.!?;])\s+/)) {
        const s = s0.replace(/^(?:[A-Z][\w ]{0,14}:\s*)+/, '').replace(/;$/, '');   // drop 'Extras: GK set:' labels
        if (LOOK_USED.has(s)) continue;
        if (shared && rx && !rx.test(s)) continue;
        if (LOOK_NOT[it.field] && LOOK_NOT[it.field].test(s)) continue;
        const n = words(s).filter(w => !have.has(w)).length; if (n > bestN) { bestN = n; best = s; }
      }
      if (bestN >= 4) break;
    }
    const tags = it.tags || [], out = [];
    if (origin) out.push(origin);
    if (bestN >= 4) { LOOK_USED.add(best); out.push(best.charAt(0).toUpperCase() + best.slice(1).replace(/[.\s]+$/, '')); }
    if (tags.includes('L')) out.push('Sheet ID, re-check before typing'); else if (tags.includes('C')) out.push('Confirmed option');
    return out.join(' · ');
  }
  function lookRow(it, lk) {
    const det = lookDetail(it, lk), ids = it.ids || [];
    const noId = s => String(s || '').replace(/\s*=\s*(?:\(type[^)]*\)|\d{1,6}\b)/g, '').trim();   // the ID column carries the number
    const v = noId(it.value), n = noId(it.note);
    return `<div class="sty-lr" tabindex="0" data-sf><span class="l">${esc(it.field)}</span><div class="c"><p class="v">${esc(v || '–')}</p>`
      + `${n ? `<p class="n">${esc(n)}</p>` : ''}${det ? `<p class="d">${esc(det)}</p>` : ''}</div>`
      + `<span class="id">${ids.length ? 'ID ' + esc(ids.join(' / ')) : ''}</span></div>`;
  }
  function lookHtml(b) {
    LOOK_USED = new Set();
    const lk = b.look || {}, first = String(lk.legend_note || '').split(/(?<=[.!?])\s+/)[0].replace(/^\((.*)\)\.?$/, '$1.');
    return `<h3 class="sty-h">Look${lk.legend ? `<span>Modelled on ${esc(lk.legend)}</span>` : ''}${MK}${sr('Our save')}</h3>`
      + (lk.legend && first ? `<p class="sty-lg">${esc(first)}</p>` : '')
      + (lk.groups || []).map(g => kicker(LOOK_GROUP[g.name] || g.name) + (g.items || []).map(it => lookRow(it, lk)).join('')).join('');
  }
  const lookOn = b => !!(b.look && (b.look.groups || []).some(g => (g.items || []).length));

  const has = a => Array.isArray(a) ? a.some(e => e && String(e.text || '').trim()) : !!(a && String(a.text || '').trim());
  const list = (a, b) => (a || []).map(e => entry(e, b)).join('');

  // ---------- sections (senior: Origins · Career · Ups & Downs · At Como · Character; youth: Origins · Academy · Ups & Downs · Character · Threads) ----------
  function sections(b, k, o) {
    const youth = b.group === 'youth', city = String((b.born || {}).place || '').split(',')[0].trim();
    const full = b.full_name && fold(b.full_name) !== fold(o.cardName || b.name) ? `<p class="sty-fn"><span>Full name</span>${esc(b.full_name)}</p>` : '';
    const como = (b.clubs || []).find(c => c.to == null && /como/i.test(c.club || ''));
    const cs = b.clubs || [];
    const career = (t, kick) => title(t, cs.length ? `${cs.length} club${cs.length === 1 ? '' : 's'} · ${cs[0].from ?? '–'} – ${cs[cs.length - 1].to == null ? 'now' : cs[cs.length - 1].to}` : '') + timeline(b, o.key, !youth && o.hist) + kick;
    const pathNat = (has(b.path_to_como) ? kicker('Path to Como') + entry(b.path_to_como, b) : '') + (has(b.national_team) ? kicker('National team') + entry(b.national_team, b) : '');
    const ups = () => title('Ups & Downs') + (has(b.struggles) ? kicker('Struggles') + list(b.struggles, b) : '') + (has(b.highs) ? kicker('Highs') + list(b.highs, b) : '');
    const character = () => title('Character') + (has(b.personality) ? kicker('Personality') + list(b.personality, b) : '')
      + ((b.quotes || []).some(q => q && q.text) ? kicker('In his words') + (b.quotes || []).map(q => quote(q, b)).join('') : '') + (has(b.trivia) ? kicker('Trivia') + list(b.trivia, b) : '');
    const S = [{ k: 'origins', label: 'Origins', on: has(b.childhood) || !!full, html: () => title('Origins', city) + full + list(b.childhood, b) }];
    if (!youth) {
      const room = groupCells(k) + mentorOfCells(k);
      S.push({ k: 'career', label: 'Career', on: cs.length > 0 || has(b.path_to_como) || has(b.national_team), html: () => career('Career', pathNat) });
      S.push({ k: 'ups', label: 'Ups & Downs', on: has(b.struggles) || has(b.highs), html: ups });
      S.push({ k: 'atcomo', label: 'At Como', on: has(b.at_como) || has(b.season_goal) || !!room, html: () => title('At Como', como && como.from ? `since ${como.from}` : '') + list(b.at_como, b)
        + (has(b.season_goal) ? kicker('Season goal') + entry(b.season_goal, b) : '') + (room ? kicker('Dressing room') + `<div class="sty-cells">${room}</div>` : '') });
      S.push({ k: 'character', label: 'Character', on: has(b.personality) || has(b.quotes) || has(b.trivia), html: character });
    } else {
      const d = DATA(), th = ((d && d.threads) || []).filter(t => (t.member_ids || []).includes(k)), room = groupCells(k);
      const rest = pathNat + (has(b.at_como) ? kicker('At Como') + list(b.at_como, b) : '') + (has(b.season_goal) ? kicker('Season goal') + entry(b.season_goal, b) : '');
      S.push({ k: 'academy', label: 'Academy', on: cs.length > 0 || !!rest, html: () => career('Academy', rest) });
      S.push({ k: 'ups', label: 'Ups & Downs', on: has(b.struggles) || has(b.highs), html: ups });
      S.push({ k: 'character', label: 'Character', on: has(b.personality) || has(b.quotes) || has(b.trivia), html: character });
      S.push({ k: 'threads', label: 'Threads', on: th.length > 0 || !!room, html: () => title('Threads', th.length ? `${th.length} with him` : '')
        + (room ? kicker('Dressing room') + `<div class="sty-cells">${room}</div>` : '') + th.map(t => kicker(t.title) + entry({ text: t.text, kind: 'save' }, b)).join('') });
    }
    S.push({ k: 'look', label: 'Look', on: lookOn(b), dis: 'no card yet', html: () => lookHtml(b) });
    return S;
  }

  // ---------- Identity column (always visible): Born · Nation · Foot · positions · Nickname (+ Mentor for academy kids) ----------
  function identity(b) {
    const bn = b.born || {}, nk = nick(b.nickname), place = String(bn.place || '').split(',')[0].trim();
    const pos = (b.positions || []).join(', ');
    let out = cell('Born', dateOf(bn.date), { save: bn.kind === 'save', tag: place, title: bn.place || '' })
      + cell('Nation', b.nation, { pre: (b.flags || []).length ? `<span class="sty-flags">${flagsHtml(b.flags)}</span>` : '' })
      + cell('Foot · positions', [b.foot, pos].filter(Boolean).join(' · '))
      + (nk.v ? cell('Nickname', nk.v, { save: isSave(b.nickname), tag: nk.tag, title: nk.full, cls: 'nk' }) : '');
    if (b.group === 'youth' && b.mentor) {
      const mk = mentorKey(b), mb = bioOf(mk), t = mk ? targetOf(mk) : null;
      out += cell('Mentor', b.mentor, { save: !b.real, href: t ? t.href : null, go: t ? t.key : '', tag: mb ? [mb.group === 'youth' ? 'academy' : 'senior', (mb.positions || [])[0]].filter(Boolean).join(' · ') : '' });
    }
    return out;
  }
  // flag for a nation named by the game data (the same flag files the story export uses)
  function flagFor(nation) {
    const d = DATA(), n = fold(nation); if (!d || !n) return '';
    for (const b of Object.values(d.players)) { const f = (b.flags || []).find(x => fold(x.name) === n); if (f) return flagsHtml([f]); }
    return '';
  }
  function gameIdentity(g) {
    return cell('Born', dateOf(g.born), { tag: g.born ? 'game data' : '' })
      + cell('Nation', g.nation, { pre: g.nation ? `<span class="sty-flags">${flagFor(g.nation)}</span>` : '', tag: g.nation ? 'game data' : '' })
      + cell('Foot · positions', [g.foot, (g.positions || []).join(', ')].filter(Boolean).join(' · '), { tag: g.foot || (g.positions || []).length ? 'game data' : '' });
  }

  function pickSec(key, S, group) {
    let s;
    if (ST.carry) { s = ST.last; ST.carry = false; delete ST.pin[key]; } else s = ST.pin[key] || ST.last || 'origins';
    s = (ALIAS[group] || {})[s] || s;
    const hit = S.find(x => x.k === s && x.on) || S.find(x => x.on);
    return hit ? hit.k : null;
  }
  function menu(S, sel) {
    return `<nav class="sty-menu" aria-label="Story sections">${S.map(x => x.on
      ? `<button type="button" class="sty-row${x.k === sel ? ' sel' : ''}" data-sec="${x.k}" aria-pressed="${x.k === sel}"><span>${esc(x.label)}</span></button>`
      : `<div class="sty-row dis" aria-disabled="true"><span>${esc(x.label)}</span><small>${esc(x.dis || 'not written yet')}</small></div>`).join('')}
      <p class="sty-key">${MK}<span>Our save story · unmarked = real, sourced</span></p></nav>`;
  }

  // o: { key ('p:id' | 'y:name'), names[], name (display), cardName, game {born, nation, foot, positions}, hist (History tab exists) }
  function panel(o) {
    const d = DATA();
    if (!d) return `<div class="sty sty-empty" data-sty><div class="sty-void"><p class="empty-note sty-en">Story file could not be read</p><p class="sty-el">The stories file did not load. The rest of the profile works.</p></div><i class="sty-vr r" aria-hidden="true"></i><aside class="sty-id"><h4 class="sty-ih">Identity</h4>${gameIdentity(o.game || {})}</aside></div>`;
    const k = bioKey(o.names || []), b = bioOf(k);
    if (!b) return `<div class="sty sty-empty" data-sty data-key="${esc(o.key)}"><div class="sty-void"><p class="empty-note sty-en">Story not written yet</p><p class="sty-el">Nothing written for ${esc(o.name)} yet. The cells on the right come from the game.</p></div><i class="sty-vr r" aria-hidden="true"></i><aside class="sty-id"><h4 class="sty-ih">Identity</h4>${gameIdentity(o.game || {})}</aside></div>`;
    const S = sections(b, k, o), sel = pickSec(o.key, S, b.group);
    if (sel) ST.pin[o.key] = sel;
    const cur = S.find(x => x.k === sel);
    return `<div class="sty" data-sty data-key="${esc(o.key)}" data-bio="${esc(k)}" data-group="${esc(b.group)}"${o.hist ? ' data-hist="1"' : ''}>${menu(S, sel)}<i class="sty-vr" aria-hidden="true"></i>`
      + `<div class="sty-pane fc-scroll" data-pane>${cur ? cur.html() : ''}</div><i class="sty-vr r" aria-hidden="true"></i>`
      + `<aside class="sty-id"><h4 class="sty-ih">Identity</h4>${identity(b)}</aside></div>`;
  }

  // ---------- live behaviour ----------
  const root = () => document.querySelector('#main .sty');
  const paneEl = () => document.querySelector('#main .sty-pane');
  const reduced = () => document.documentElement.classList.contains('noanim') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  function rebuild(r) {   // the section list for the profile on show (same inputs as the render)
    const k = r.dataset.bio, b = bioOf(k); if (!b) return null;
    const o = { key: r.dataset.key, hist: r.dataset.hist === '1', cardName: (document.querySelector('#main .pf-id .pnm') || {}).textContent || '' };
    const fn = document.querySelector('#main .pf-id .pfn'); if (fn) o.cardName = fn.textContent + ' ' + o.cardName;
    return { k, b, S: sections(b, k, o) };
  }
  function fitPane(p) {
    p = p || paneEl(); if (!p) return;
    const ovf = p.scrollHeight > p.clientHeight + 2;
    p.classList.toggle('ovf', ovf);
    p.classList.toggle('fade-b', ovf && p.scrollTop + p.clientHeight < p.scrollHeight - 2);
  }
  function select(sec, opts = {}) {
    const r = root(); if (!r) return false;
    const btn = r.querySelector(`.sty-row[data-sec="${sec}"]`); if (!btn) return false;
    if (btn.classList.contains('sel') && !opts.force) return true;
    const m = rebuild(r); if (!m) return false;
    const x = m.S.find(s => s.k === sec); if (!x || !x.on) return false;
    r.querySelectorAll('.sty-row[data-sec]').forEach(b => { const on = b === btn; b.classList.toggle('sel', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    ST.last = sec; ST.pin[r.dataset.key] = sec;
    const p = paneEl(); p.innerHTML = x.html(); p.scrollTop = 0;
    if (!reduced()) { p.classList.remove('sw'); void p.offsetWidth; p.classList.add('sw'); }
    if (window.FC_GAMEPAD && FC_GAMEPAD.enhance) FC_GAMEPAD.enhance(p);
    fitPane(p);
    return true;
  }
  function ensureVisible(el) {
    const p = el.closest('.sty-pane'), px = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--px')) || 1, m = 24 * px;
    const tl = el.closest('.sty-tl');
    if (tl) { const r = el.getBoundingClientRect(), t = tl.getBoundingClientRect(); if (r.left < t.left) tl.scrollLeft -= t.left - r.left; else if (r.right > t.right) tl.scrollLeft += r.right - t.right; }
    if (!p) return;
    const r = (el.closest('.sty-tl') || el).getBoundingClientRect(), pr = p.getBoundingClientRect();
    if (r.top < pr.top + m) p.scrollTop -= pr.top + m - r.top;
    else if (r.bottom > pr.bottom - m) p.scrollTop += Math.min(r.bottom - (pr.bottom - m), r.top - (pr.top + m));
    if (el === firstItem() && p.scrollTop < 4 * m) p.scrollTop = 0;   // the first item keeps the section title in view
    fitPane(p);
  }
  function fx(el) {
    if (!el) return true;
    try { el.focus({ preventScroll: true }); } catch (_) { el.focus(); }
    ensureVisible(el);
    if (window.FC_GAMEPAD && FC_GAMEPAD.syncFocus) FC_GAMEPAD.syncFocus();
    if (typeof window.prompts === 'function') window.prompts();
    return true;
  }
  const items = () => { const p = paneEl(); return p ? [...p.querySelectorAll('.sty-stop, [data-sf], a.sty-c')] : []; };
  const firstItem = () => items()[0] || null;
  const selRow = () => document.querySelector('#main .sty-row.sel') || document.querySelector('#main .sty-row[data-sec]');
  const idLinks = () => [...document.querySelectorAll('#main .sty-id a.sty-c')];
  const rows = () => [...document.querySelectorAll('#main .sty-row[data-sec]')];
  function showStop(btn) {
    const r = root(); if (!r || !btn) return;
    const i = +btn.dataset.stop, m = rebuild(r); if (!m) return;
    ST.stop[r.dataset.key] = i;
    btn.parentNode.querySelectorAll('.sty-stop').forEach(s => s.classList.toggle('on', s === btn));
    const n = r.querySelector('[data-note]'), c = (m.b.clubs || [])[i];
    if (n && c) { const t = document.createElement('div'); t.innerHTML = noteBlock(c, m.b); n.replaceWith(t.firstElementChild); }
  }
  // A on a stop: History tab, the season row of that club focused (the closest club name, then the season inside the years)
  function openHistory(btn) {
    const r = root(); if (!r || r.dataset.hist !== '1' || typeof sub !== 'function') return false;
    const club = fold(btn.dataset.club).replace(/(academy|youth|1907)$/g, ''), from = parseInt(btn.dataset.from, 10), to = btn.dataset.to === '' ? 9999 : parseInt(btn.dataset.to, 10);
    ST.back = { key: r.dataset.key, stop: +btn.dataset.stop };
    const h = sub({ ptab: 'history' });
    const go = window.setView ? window.setView(h, { tab: true }) : Promise.resolve((location.hash = h.slice(1)));
    Promise.resolve(go).then(() => {
      const rs = [...document.querySelectorAll('#main tr.pfh-row')]; if (!rs.length) return;
      const sc = tr => {
        const cn = fold((tr.querySelector('.pfh-club b') || {}).textContent || ''), y = parseInt((tr.querySelector('.pfh-se') || {}).textContent, 10);
        const cm = !cn || !club ? 0 : cn === club ? 3 : (cn.includes(club) || club.includes(cn)) ? 2 : 0;   // exact club beats "Real Madrid" inside "Real Madrid Castilla"
        const ym = isNum(y) && isNum(from) && y + 1 >= from && y <= to ? 1 : 0;   // season y/y+1 overlaps the stop's years
        return cm * 10 + ym * 15 + (isNum(y) ? y / 10000 : 0);
      };
      const best = rs.slice().sort((a, b2) => sc(b2) - sc(a))[0];
      if (best && sc(best) >= 20 && typeof pfhFocus === 'function') pfhFocus(best);   // a club History does not list (youth clubs): History opens on its default row
    });
    return true;
  }
  function openLink(a) {
    const r = root(), h = a && a.getAttribute('href'); if (!h) return false;
    if (r) { const s = r.querySelector('.sty-row.sel'); if (s) ST.pin[r.dataset.key] = s.dataset.sec; }
    if (a.dataset.styGo) ST.pin[a.dataset.styGo] = 'origins';
    if (h === location.hash) return true;
    location.hash = h.slice(1);
    return true;
  }
  function stepPlayer(dir) {
    const b = [...document.querySelectorAll('#main .pf-pn')]; if (b.length < 2) return true;
    if (root()) ST.carry = true;
    b[dir < 0 ? 0 : b.length - 1].click();
    return true;
  }
  window.STORY = { panel, bioKey, stepPlayer, fit: fitPane, get state() { return ST; } };

  // mouse: click a row = select it; click a stop = A; link cells are real links (pin the sections first)
  document.addEventListener('click', e => {
    const t = e.target.closest && e.target.closest('#main .sty');
    if (!t) { if (e.target.closest && e.target.closest('#main .pf-pn') && root()) ST.carry = true; return; }
    const row = e.target.closest('.sty-row[data-sec]'); if (row) { e.preventDefault(); select(row.dataset.sec); return; }
    const stop = e.target.closest('.sty-stop'); if (stop) { e.preventDefault(); showStop(stop); openHistory(stop); return; }
    const a = e.target.closest('a.sty-c[href]'); if (a) { e.preventDefault(); openLink(a); }
  });
  document.addEventListener('focusin', e => { const s = e.target && e.target.closest && e.target.closest('#main .sty-stop'); if (s) showStop(s); });
  document.addEventListener('scroll', e => { if (e.target && e.target.classList && e.target.classList.contains('sty-pane')) fitPane(e.target); }, true);
  addEventListener('resize', () => fitPane());
  document.addEventListener('fc:rendered', () => { ST.carry = false; if (paneEl()) requestAnimationFrame(() => fitPane()); });
  // PageUp / PageDown = R ↑↓: scroll the reading pane
  addEventListener('keydown', e => {
    if (!/^Page(Up|Down)$/.test(e.key) || e.ctrlKey || e.altKey || e.metaKey) return;
    const p = paneEl(); if (!p || document.querySelector('.overlay.on, .rp2:not(.out)')) return;
    e.preventDefault(); e.stopPropagation();
    p.scrollTop += (e.key === 'PageDown' ? 1 : -1) * Math.round(p.clientHeight * .8);
    fitPane(p);
  }, true);

  // ---------- pad hook (brief §4) ----------
  window.PAD_HOOKS = window.PAD_HOOKS || {};
  window.PAD_HOOKS.story = {
    z: 2,
    active() {
      if (typeof S !== 'object' || !/^(player|youth)$/.test(S.page) || !document.querySelector('#main [data-sty]')) return false;
      const a = document.activeElement;
      if (a && a.closest && a.closest('#main .sty')) return true;
      return !!document.querySelector('#main .sty-empty') && (!a || a === document.body || !(a.closest && a.closest('#main')));
    },
    prompts() {
      const a = document.activeElement, youth = S.page === 'youth', r = root();
      const tail = [['LTRT', 'Tab'], ...(youth ? [] : [['X', 'Compare']]), ['Y', 'Search'], ['R', 'Player']];
      if (!r || !a || !a.closest || !a.closest('#main .sty')) return [['B', 'Back'], ...tail];
      if (a.matches('.sty-row')) return [['A', 'Read'], ['B', 'Back'], ...tail];
      if (a.matches('.sty-stop')) return [...(r.dataset.hist === '1' ? [['A', 'History']] : []), ['B', 'Sections'], ...tail];
      if (a.matches('a.sty-c')) return [['A', 'Open story'], ['B', 'Sections'], ...tail];
      return [['B', 'Sections'], ...tail];
    },
    press(k) {
      const a = document.activeElement, r = root();
      if (k === 'X') { if (S.page === 'youth') return true; const h = window.PAD_HOOKS.profile; return h && h.press ? h.press('X') : false; }
      if (k === 'R') return stepPlayer(1);
      if (!r || !a || !a.closest || !a.closest('#main .sty')) return false;
      if (a.matches('.sty-row')) {
        const rs = rows(), i = rs.indexOf(a);
        if (k === 'UP' || k === 'DOWN') {
          const j = i + (k === 'UP' ? -1 : 1);
          if (j < 0) return false;                       // above the first row: the header card (as on every profile tab)
          if (j >= rs.length) return true;
          select(rs[j].dataset.sec); return fx(rs[j]);
        }
        if (k === 'A' || k === 'RIGHT') { if (!a.classList.contains('sel')) select(a.dataset.sec); const it = firstItem(); return it ? fx(it) : (idLinks()[0] ? fx(idLinks()[0]) : true); }
        if (k === 'LEFT') return true;
        return false;                                    // B Back, LT RT, Y: the page map
      }
      if (a.closest('.sty-pane')) {
        const its = items(), i = its.indexOf(a), stop = a.matches('.sty-stop');
        if (k === 'B') return fx(selRow());
        if (k === 'A') { if (stop) { openHistory(a); return true; } if (a.matches('a.sty-c')) return openLink(a); return true; }
        if (stop) {
          const ss = [...a.parentNode.querySelectorAll('.sty-stop')], si = ss.indexOf(a);
          if (k === 'LEFT') return fx(si > 0 ? ss[si - 1] : selRow());
          if (k === 'RIGHT') return si < ss.length - 1 ? fx(ss[si + 1]) : (idLinks()[0] ? fx(idLinks()[0]) : true);
          if (k === 'DOWN') { const nx = its.slice(i + 1).find(x => !x.matches('.sty-stop')); return nx ? fx(nx) : true; }
          if (k === 'UP') { const pv = its.slice(0, its.indexOf(ss[0])).pop(); return pv ? fx(pv) : true; }
          return false;
        }
        const sameRow = d => { const rr = a.getBoundingClientRect(); return its.filter(x => x.matches('a.sty-c') && x !== a && Math.abs(x.getBoundingClientRect().top - rr.top) < 4 && (d < 0 ? x.getBoundingClientRect().left < rr.left : x.getBoundingClientRect().left > rr.left)).sort((x, y) => d * (x.getBoundingClientRect().left - y.getBoundingClientRect().left))[0]; };
        if (k === 'DOWN') { const nx = its[i + 1]; if (!nx) return true; return fx(nx); }
        if (k === 'UP') {
          const pv = its[i - 1]; if (!pv) return true;
          if (pv.matches('.sty-stop')) return fx(pv.parentNode.querySelector('.sty-stop.on') || pv);
          return fx(pv);
        }
        if (k === 'LEFT') { const l = a.matches('a.sty-c') ? sameRow(-1) : null; return fx(l || selRow()); }
        if (k === 'RIGHT') { const l = a.matches('a.sty-c') ? sameRow(1) : null; return l ? fx(l) : (idLinks()[0] ? fx(idLinks()[0]) : true); }
        return false;
      }
      if (a.closest('.sty-id')) {
        const ls = idLinks(), i = ls.indexOf(a);
        if (k === 'A') return a.matches('a.sty-c') ? openLink(a) : true;
        if (k === 'B') return fx(selRow());
        if (k === 'UP') return i > 0 ? fx(ls[i - 1]) : true;
        if (k === 'DOWN') return i >= 0 && i < ls.length - 1 ? fx(ls[i + 1]) : true;
        if (k === 'LEFT') return fx(firstItem() || selRow());
        if (k === 'RIGHT') return true;
      }
      return false;
    },
    scrollTarget: () => paneEl(),
  };
})();
