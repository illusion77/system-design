(() => {
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], root = document.documentElement, body = document.body, up = body.dataset.up;
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e };
root.classList.add('js');

// Opened from disk: GitHub Pages finds whatsapp.html under /whatsapp, a browser alone does not
const local = u => { if (location.protocol !== 'file:') return u; const [p, h] = u.split(/(?=#)/); return !p || p[0] === '#' ? u : (p.endsWith('/') ? p + 'index' : p) + '.html' + (h || '') };
if (location.protocol === 'file:') $$('a[href]').forEach(a => { const h = a.getAttribute('href'); if (!/^(https?:|#)/.test(h)) a.setAttribute('href', local(h)) });

// Header
const top = $('#top'), onScroll = () => top.classList.toggle('on', scrollY > 8); onScroll(); addEventListener('scroll', onScroll, { passive: true });
const mac = /Mac|iPhone|iPad/.test(navigator.platform); $('.find kbd').textContent = mac ? '⌘K' : 'Ctrl K';
const theme = () => { const now = root.dataset.theme || 'system'; $$('.theme button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === now)) };
document.addEventListener('click', e => {
  const b = e.target.closest('.theme button'); if (!b) return; const k = b.dataset.m;
  k === 'system' ? delete root.dataset.theme : root.dataset.theme = k; try { k === 'system' ? localStorage.removeItem('sd-theme') : localStorage.setItem('sd-theme', k) } catch (e) {} theme();
});

// Menu on small screens: site pages, theme, contents of the article
const menu = $('.menu'); let sheet;
const setMenu = o => {
  if (o && !sheet) { sheet = el('div'); sheet.id = 'sheet'; sheet.append($('.bar .nav').cloneNode(true), $('.bar .theme').cloneNode(true)); const t = $('#toc .toc'); if (t) sheet.append(t.cloneNode(true)); body.append(sheet); theme(); sheet.addEventListener('click', e => e.target.closest('a') && setMenu(false)) }
  if (sheet) sheet.hidden = !o; menu.setAttribute('aria-expanded', o); body.style.overflow = o ? 'hidden' : ''; if (o) spy(true);
};
menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
matchMedia('(min-width:1001px)').addEventListener('change', e => e.matches && setMenu(false));

// Contents: mark the current section
const heads = $$('.prose h2[id], .prose h3[id]').filter(() => $('#toc')); let active = null;
function spy(force) {
  if (!heads.length) return; let h = null; for (const x of heads) { if (x.getBoundingClientRect().top > 130) break; h = x }
  if (innerHeight + scrollY > root.scrollHeight - 4 && scrollY > 0) h = h || heads[0];
  const id = h ? h.id : ''; if (id === active && !force) return; active = id;
  for (const t of $$('.toc')) {
    if (t.parentElement.closest('.toc')) continue;
    $$('.cur', t).forEach(a => { a.classList.remove('cur'); a.removeAttribute('aria-current') });
    const a = id && $$('a', t).find(a => a.getAttribute('href') === '#' + id); if (!a) continue;
    a.classList.add('cur'); a.setAttribute('aria-current', 'true'); const p = a.closest('li').parentElement.closest('li'); if (p) p.firstElementChild.classList.add('cur');
    const box = t.closest('.in, #sheet'), r = a.getBoundingClientRect(), b = box.getBoundingClientRect(); if (r.height && (r.top < b.top + 40 || r.bottom > b.bottom - 60)) box.scrollTop += r.top - b.top - b.height / 3;
  }
}
let q = 0; addEventListener('scroll', () => { q || (q = requestAnimationFrame(() => { q = 0; spy() })) }, { passive: true }); spy(true);

// Cards: the source of a citation, or the explanation of an underlined figure, appears next to it
let pop, timer; const hide = () => { pop?.remove(); pop = null };
// The link to a source opens at the passage that supports this sentence (data-q), where one is known
const aim = (li, n) => { const l = n.dataset.q && $('a[href^="http"]', li); if (l) l.href = n.dataset.q; return li };
const show = a => {
  hide(); pop = el('div'); pop.id = 'pop';
  if (a.dataset.x) { const p = el('p'); a.dataset.x.split(/(Section \d+(?:\.\d+)?)/).forEach((s, i) => { if (i % 2) { const l = el('a', '', s); l.href = '#' + s.slice(8); p.append(l) } else p.append(s) }); pop.append(p) }
  else for (const n of $$('a', a.closest('sup'))) { const li = document.getElementById(n.getAttribute('href').slice(1)); if (!li) continue; const p = el('p'); p.append(el('b', '', n.textContent.replace(/[[\]]/g, '')), ...[...aim(li.cloneNode(true), n).childNodes].filter(x => !x.classList?.contains('rec'))); pop.append(p) }
  body.append(pop); const r = a.getClientRects()[0], w = pop.offsetWidth, h = pop.offsetHeight;
  pop.style.left = Math.max(16, Math.min(innerWidth - w - 16, r.left - 24)) + scrollX + 'px'; pop.style.top = (r.bottom + h + 16 > innerHeight && r.top - h > 70 ? r.top - h - 10 : r.bottom + 10) + scrollY + 'px';
  pop.addEventListener('pointerenter', () => clearTimeout(timer)); pop.addEventListener('pointerleave', () => { timer = setTimeout(hide, 200) });
};
const mouse = matchMedia('(hover:hover)').matches;
$$('.prose sup a[data-q]').forEach(a => a.addEventListener('click', () => { const li = document.getElementById(a.getAttribute('href').slice(1)); if (li) aim(li, a) }));
$$('.prose .ex').forEach(a => { a.tabIndex = 0; a.addEventListener('focus', () => show(a)); a.addEventListener('blur', () => hide()) });
$$('.prose sup a, .prose .ex').forEach(a => {
  if (mouse) { a.addEventListener('pointerenter', () => { clearTimeout(timer); timer = setTimeout(() => show(a), 120) }); a.addEventListener('pointerleave', () => { clearTimeout(timer); timer = setTimeout(hide, 250) }) }
  else a.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); show(a) });
});
document.addEventListener('click', e => { if (pop && !e.target.closest('#pop')) hide() });

// Addresses: tabs on the home and comparison pages, references, and questions that have no article yet
const tabs = $$('.tabs a'), secs = $$('.lists section');
const pick = k => { if (!tabs.some(t => t.dataset.k === k)) return false; tabs.forEach(t => { const on = t.dataset.k === k; t.classList.toggle('cur', on); on ? t.setAttribute('aria-current', 'true') : t.removeAttribute('aria-current') }); secs.forEach(s => s.hidden = s.dataset.k !== k); return true };
const go = first => {
  const id = decodeURIComponent(location.hash.slice(1)); $$('.hit').forEach(x => x.classList.remove('hit')); if (!id) return;
  if (tabs.length && pick(id)) { if (first) (body.classList.contains('cmp') ? $('#points') : $('#questions')).scrollIntoView(); return }
  const t = document.getElementById(id); if (!t) return;
  const s = t.closest('.lists section'); if (s) pick(s.dataset.k); const d = t.closest('details'); if (d) d.open = true;
  if (t.tagName === 'LI') { t.classList.add('hit'); t.scrollIntoView({ block: 'center' }) } else if (first) t.scrollIntoView();
};
if (tabs.length) pick(tabs[0].dataset.k);
tabs.forEach(t => t.addEventListener('click', e => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); pick(t.dataset.k); history.replaceState(null, '', '#' + t.dataset.k); t.scrollIntoView({ block: 'nearest', inline: 'center' }); const l = $('.lists').getBoundingClientRect().top; if (l < 0) scrollTo({ top: scrollY + l - 90, behavior: 'instant' }) }));
$$('.ct tbody a').forEach(a => a.addEventListener('click', e => { e.preventDefault(); history.pushState(null, '', a.getAttribute('href')); go(true) }));
addEventListener('hashchange', () => go(false)); addEventListener('load', () => { root.style.scrollBehavior = 'auto'; go(true); root.style.scrollBehavior = ''; spy(true) });
$$('.seg button').forEach(b => b.addEventListener('click', () => { $$('.seg button').forEach(x => x.setAttribute('aria-pressed', x === b)); $$('.ov .t').forEach(t => t.hidden = t.dataset.t !== b.dataset.t) }));

// Search: titles, section headings and text; the index is loaded on first use
let dlg, input, list, sel = 0;
const load = () => window.SEARCH ? Promise.resolve() : new Promise(r => { const s = el('script'); s.src = up + 'assets/search.js'; s.onload = r; body.append(s) });
// "retry" also finds "retries", "sharding" also "shard"; a few common terms also find the plain words used in the articles
const ALSO = { retry: ['repeat', 'again'], retries: ['repeat', 'again'], dedup: ['duplicate', 'twice'], deduplication: ['duplicate', 'twice'], sharding: ['partition'], shard: ['partition'], failover: ['fails', 'takes over'], websocket: ['connection'] };
const stem = w => { const b = w.replace(/(ies|y)$/, ''), c = w.length > 4 ? w.replace(/(ing|ed|es|s)$/, '') : w; return [w, ...(b !== w && b.length > 2 ? [b + 'y', b + 'ies', b + 'ied'] : []), ...(c !== w && c.length > 3 ? [c] : [])] };
const find = raw => {
  const words = raw.toLowerCase().split(/[^\p{L}\p{N}_]+/u).filter(Boolean); if (!words.length) return SEARCH.filter(x => x.k === 'a');
  const esc = f => f.map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), at = (f, end) => f.length ? new RegExp('(?<![\\p{L}\\p{N}])(?:' + esc(f) + ')' + (end ? '(?![\\p{L}\\p{N}])' : ''), 'giu') : null;
  const forms = words.map(w => ({ w, own: at(stem(w)), also: at((ALSO[w] || []).flatMap(stem), true) })), n = (s, r) => r ? (s.match(r) || []).length : 0;
  return SEARCH.map(x => { const p = x.p || '', s = x.s || x.x || ''; let v = 0;
    for (const f of forms) { const c = n(x.t, f.own) ? 12 : x.t.toLowerCase().includes(f.w) ? 5 : n(x.t, f.also) ? 4 : n(p, f.own) ? 3 : Math.min(n(s, f.own), 5) * .5 || Math.min(n(s, f.also), 5) * .2; if (!c) return null; v += c }
    return { x, v: v + (x.k === 'a' ? 9 : x.k === 'q' ? x.h : x.k === 'p' ? .5 : x.n.includes('.') ? 0 : 1) } }).filter(Boolean).sort((a, b) => b.v - a.v).slice(0, 24).map(r => r.x);
};
const mark = (node, text, words) => { if (!words.length) return node.append(text); const re = new RegExp('((?<![\\p{L}\\p{N}])(?:' + words.map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + '))', 'giu'); text.split(re).forEach((s, i) => s && node.append(i % 2 ? el('mark', '', s) : s)) };
const draw = () => {
  const raw = input.value.trim(), words = raw.toLowerCase().split(/\s+/).filter(Boolean).flatMap(w => [...stem(w), ...(ALSO[w] || [])]), res = find(raw); list.replaceChildren(); sel = 0;
  res.forEach((x, i) => {
    const li = el('li'), a = el('a'), b = el('b'); a.href = local(up + x.u) || './'; mark(b, x.t, words); a.append(b); a.append(el('small', '', x.k === 's' || x.k === 'p' ? x.p + ' ' + x.n : x.k === 'q' ? 'Not written yet' : 'Article'));
    let t = x.s || x.x || ''; if (x.x) { const at = Math.max(0, words.map(w => t.toLowerCase().indexOf(w)).find(i => i >= 0) || 0); if (at > 60) t = '…' + t.slice(t.indexOf(' ', at - 60) + 1); t = t.slice(0, 220) } if (t) { const p = el('p'); mark(p, t, words); a.append(p) }
    a.setAttribute('role', 'option'); a.setAttribute('aria-selected', i === 0); a.addEventListener('pointermove', () => choose(i)); a.addEventListener('click', () => dlg.close()); li.append(a); list.append(li);
  });
  if (!res.length) list.append(el('li', 'none', 'No results'));
};
const choose = i => { const L = $$('a', list); if (!L.length || i === sel) return; L[sel]?.setAttribute('aria-selected', false); sel = (i + L.length) % L.length; L[sel].setAttribute('aria-selected', true) };
const openFind = async () => {
  if (!dlg) {
    dlg = el('dialog'); dlg.id = 'find'; const l = el('label'); l.append($('.find .i').cloneNode(true)); input = el('input'); input.type = 'search'; input.placeholder = 'Search articles and questions'; input.setAttribute('aria-label', 'Search'); input.autocomplete = 'off'; input.spellcheck = false; l.append(input); list = el('ul'); list.setAttribute('role', 'listbox'); dlg.append(l, list); body.append(dlg);
    dlg.addEventListener('click', e => e.target === dlg && dlg.close()); input.addEventListener('input', () => window.SEARCH && draw());
    dlg.addEventListener('keydown', e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); choose(sel + (e.key === 'ArrowDown' ? 1 : -1)); $$('a', list)[sel]?.scrollIntoView({ block: 'nearest' }) } else if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); $$('a', list)[sel]?.click() } });
  }
  if (dlg.open) return; setMenu(false); dlg.showModal(); input.select(); await load(); draw();
};
$('.find').addEventListener('click', openFind);
addEventListener('keydown', e => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k' || e.key === '/' && !/INPUT|TEXTAREA/.test(document.activeElement.tagName) && !e.metaKey && !e.ctrlKey) { e.preventDefault(); openFind() }
  else if (e.key === 'Escape') { hide(); if (menu.getAttribute('aria-expanded') === 'true') setMenu(false) }
});
theme();

// Visitor statistics (GoatCounter: no cookies, no personal data), only on the published site
if (location.hostname === 'illusion77.github.io') { const s = el('script'); s.async = true; s.src = 'https://gc.zgo.at/count.js'; s.dataset.goatcounter = 'https://illusion77.goatcounter.com/count'; body.append(s); }

// Views of an article and the map of readers; the numbers are renewed every few hours by the workflow in .github
const V = window.VISITORS, num = n => n.toLocaleString('en'), many = (n, one, more) => num(n) + ' ' + (n === 1 ? one : more);
const stats = $('.meta.stats'), seen = V && stats && V.pages[new URL($('link[rel=canonical]').href).pathname]; if (seen) stats.append(el('span', '', many(seen, 'view', 'views')));
const map = $('.map svg');
if (V?.countries.length && map) {
  const box = map.parentElement, tip = el('div', 'tip'), k = box.clientWidth / map.viewBox.baseVal.width, base = Math.max(4.8, 3.4 / k); tip.hidden = true; box.append(tip);
  $('#readers small').textContent = many(V.countries.reduce((s, c) => s + c[2], 0), 'visit', 'visits') + ' from ' + many(V.countries.length, 'country', 'countries and regions');
  const dot = (x, y, r, c) => { const o = document.createElementNS(map.namespaceURI, 'circle'); o.setAttribute('cx', x); o.setAttribute('cy', y); o.setAttribute('r', r); o.setAttribute('class', c); map.append(o); return o };
  for (const [name, n, x, y] of V.points || []) {      // the largest first, so that small ones stay visible
    const r = base + 1.7 * Math.log2(n); dot(x, y, r, 'pt');
    const area = dot(x, y, Math.max(r + 4, 11 / k), 'area');
    area.addEventListener('pointerenter', () => { const s = box.clientWidth / map.viewBox.baseVal.width; tip.replaceChildren(el('b', '', name), many(n, 'visit', 'visits')); tip.hidden = false; const w = tip.offsetWidth / 2; tip.style.left = Math.max(w, Math.min(box.clientWidth - w, x * s)) + 'px'; tip.style.top = (y - r) * s + 'px' });
    area.addEventListener('pointerleave', () => { tip.hidden = true });
  }
  $('.tops').append(...V.countries.slice(0, 8).map(([, name, n]) => { const s = el('span', '', name + ' '); s.append(el('b', '', num(n))); return s }));
}

// Opened from disk: show what has not been committed yet (the file exists only on the author's computer)
if (location.protocol === 'file:') { const s = el('script'); s.src = up + 'assets/diff.js'; body.append(s) }
})();
