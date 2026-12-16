/*
 * site-page.js — fills a static birthright.net page with the text of the wiki
 * page Showcase:<Name>, which any logged-in wiki user can edit.
 *
 * Usage: <script src="/site-page.js?v=1" data-showcase="Tuornen" defer></script>
 * The page marks its empty containers with data-sp-slot="…" and the sections
 * that depend on them with data-sp-section.
 *
 * Security: anyone can edit the wiki page, so this script never puts wiki
 * wikitext or wiki HTML into innerHTML. It reads the HTML that MediaWiki has
 * already parsed and sanitised (action=parse), parses it inertly with
 * DOMParser, and then copies only whitelisted tags (and only a checked href
 * attribute) into the page. Short template fields are copied as textContent.
 *
 * GIBIL, 2026-12-15 (Tuornen pilot).
 */
(function () {
  'use strict';

  var script = document.currentScript || document.querySelector('script[data-showcase]');
  var NAME = script && script.getAttribute('data-showcase');
  if (!NAME) return;

  var TITLE = 'Showcase:' + NAME;
  var WIKI = '/wiki/index.php';
  var API = '/api.php';
  var LABELS = {
    edit: 'Bewerk deze pagina',
    history: 'Geschiedenis',
    error: 'The text of this page could not be loaded. You can read it on the wiki: ',
  };
  var FACT_LABELS = [
    ['name', 'Name'], ['race', 'Race / Gender'], ['class', 'Class'],
    ['bloodline', 'Bloodline'], ['alignment', 'Alignment'], ['capital', 'Capital'],
  ];

  var editUrl = WIKI + '?title=' + encodeURIComponent(TITLE) + '&action=edit';
  var historyUrl = WIKI + '?title=' + encodeURIComponent(TITLE) + '&action=history';
  var viewUrl = WIKI + '/' + encodeURIComponent(TITLE).replace(/%3A/g, ':');

  /* ---------- tiny DOM helpers (static strings only) ---------- */
  function h(tag, cls, style, text) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (style) el.setAttribute('style', style);
    if (text != null) el.textContent = text;
    return el;
  }
  function slot(name) { return document.querySelector('[data-sp-slot="' + name + '"]'); }
  function clear(el) { while (el && el.firstChild) el.removeChild(el.firstChild); }
  function txt(node) { return node ? node.textContent.replace(/\s+/g, ' ').trim() : ''; }

  /* ---------- whitelist copy of MediaWiki-parsed HTML ---------- */
  var ALLOWED = { P: 1, A: 1, B: 1, I: 1, STRONG: 1, EM: 1, SPAN: 1, BR: 1, UL: 1, OL: 1, LI: 1, SUP: 1, SUB: 1, SMALL: 1, ABBR: 1 };
  function safeHref(a) {
    if (/\bnew\b/.test(a.className)) return null;            // red link: page does not exist
    var href = a.getAttribute('href') || '';
    if (/^\/wiki\/index\.php\//.test(href) || /^\/wiki\/index\.php\?/.test(href)) return href;
    if (/^https?:\/\//i.test(href)) return href;
    return null;
  }
  function copyClean(src, dest) {
    for (var n = src.firstChild; n; n = n.nextSibling) {
      if (n.nodeType === 3) { dest.appendChild(document.createTextNode(n.nodeValue)); continue; }
      if (n.nodeType !== 1) continue;
      var tag = n.tagName.toUpperCase();
      if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'TEMPLATE') continue;
      if (!ALLOWED[tag]) { copyClean(n, dest); continue; }      // unwrap unknown tags, keep text
      var out = document.createElement(tag.toLowerCase());
      if (tag === 'A') {
        var href = safeHref(n);
        if (!href) { copyClean(n, dest); continue; }
        out.setAttribute('href', href);
        out.setAttribute('style', 'color: var(--gold); text-decoration: underline; text-underline-offset: 3px;');
        if (/^https?:/i.test(href)) { out.setAttribute('rel', 'nofollow noopener'); out.setAttribute('target', '_blank'); }
      }
      copyClean(n, out);
      dest.appendChild(out);
    }
    return dest;
  }

  /* ---------- read the parsed wiki page ---------- */
  function fieldsOf(box) {
    var f = {};
    if (!box) return f;
    box.querySelectorAll('[data-field]').forEach(function (s) {
      var k = s.getAttribute('data-field');
      if (!(k in f)) f[k] = s;
    });
    return f;
  }
  function sectionNodes(root, id) {
    // Nodes between <h2 id=id> and the next <h2>. Handles both MW heading markups.
    var heads = root.querySelectorAll('h2');
    var start = null;
    heads.forEach(function (hd) {
      var hid = hd.id || (hd.querySelector('.mw-headline') || {}).id;
      if (hid === id) start = hd.parentNode.classList && hd.parentNode.classList.contains('mw-heading') ? hd.parentNode : hd;
    });
    var out = [];
    if (!start) return out;
    for (var n = start.nextElementSibling; n; n = n.nextElementSibling) {
      if (n.tagName === 'H2' || (n.classList && n.classList.contains('mw-heading2'))) break;
      out.push(n);
    }
    return out;
  }
  function splitList(s) { return s.split(',').map(function (x) { return x.trim(); }).filter(Boolean); }
  function slugify(s) {
    return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
      .replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  }

  /* ---------- renderers (look copied from the original page) ---------- */
  function renderHero(page) {
    var tag = slot('tagline'), sub = slot('subtitle');
    if (tag) tag.textContent = txt(page.tagline);
    if (sub) sub.textContent = txt(page.subtitle);
    var name = txt(page.name);
    if (name) document.title = name.toUpperCase() + ' — ' + txt(page.tagline).replace(/\.$/, '') + ' | Birthright.net';
  }

  function factItem(label, value) {
    var d = h('div', 'fact-item');
    d.appendChild(h('span', 'typo-label block mb-2', 'color: var(--text-muted);', label));
    d.appendChild(h('span', 'font-display text-base font-semibold', 'color: var(--text-primary);', value));
    return d;
  }
  function renderFacts(facts) {
    var el = slot('facts'); if (!el) return;
    clear(el);
    FACT_LABELS.forEach(function (p) { var v = txt(facts[p[0]]); if (v) el.appendChild(factItem(p[1], v)); });
  }

  function renderRelations(rel) {
    var allies = splitList(txt(rel.allies)), enemies = splitList(txt(rel.enemies));
    var a = slot('allies'), e = slot('enemies');
    if (a) a.textContent = allies.join(', ') || '—';
    if (e) e.textContent = enemies.join(', ') || '—';

    var blocks = slot('relations');
    if (blocks) {
      clear(blocks);
      [['Allies', allies, 'var(--forest)', '01'], ['Enemies', enemies, 'var(--accent)', '02']].forEach(function (b) {
        if (!b[1].length) return;
        var c = h('div', 'culture-block');
        c.appendChild(h('span', 'typo-label block mb-4', 'color: ' + b[2] + ';', b[3]));
        c.appendChild(h('h3', 'font-impact text-3xl tracking-[0.05em] uppercase mb-5', 'color: var(--text-primary);', b[0]));
        var ul = h('ul', 'font-body text-base space-y-2', 'color: var(--text-secondary); line-height: 1.7;');
        b[1].forEach(function (n) { ul.appendChild(h('li', '', '', n)); });
        c.appendChild(ul);
        blocks.appendChild(c);
      });
    }
    return { allies: allies, enemies: enemies };
  }

  function renderProvinces(provs, capitalText) {
    var el = slot('provinces'); if (!el) return;
    clear(el);
    var maxLevel = 1, tl = 0, ts = 0;
    provs.forEach(function (p) { maxLevel = Math.max(maxLevel, p.level); tl += p.level; ts += p.source; });
    provs.forEach(function (p) {
      var row = h('div', 'province-row flex-wrap');
      var left = h('div', 'w-full sm:w-auto sm:flex-1 min-w-0 sm:pr-3');
      left.appendChild(h('span', 'font-display text-base font-semibold', 'color: var(--text-primary);', p.name));
      if (capitalText && capitalText.indexOf(p.name) !== -1) {
        left.appendChild(h('span', 'typo-label ml-3', 'color: var(--gold); font-size: 0.7rem;', 'Capital'));
      }
      var right = h('div', 'flex items-center gap-4 flex-shrink-0 mt-1 sm:mt-0');
      right.appendChild(h('span', 'typo-label', 'color: var(--text-muted); font-size: 0.7rem;', 'Level ' + p.level + ' / Source ' + p.source));
      var bar = h('div', 'province-bar w-24 hidden sm:block', 'background: var(--border);');
      var pct = Math.round(Math.max(0, Math.min(1, p.level / maxLevel)) * 100);
      bar.appendChild(h('div', 'province-bar-fill', 'width: ' + pct + '%; background: linear-gradient(90deg, var(--forest), var(--gold));'));
      right.appendChild(bar);
      row.appendChild(left); row.appendChild(right);
      el.appendChild(row);
    });
    var set = function (k, v) { var s = slot(k); if (s) s.textContent = String(v); };
    set('total-provinces', provs.length); set('total-source', ts); set('total-level', tl);
    return { count: provs.length, level: tl, source: ts };
  }

  function renderIntro(nodes) {
    var el = slot('intro'); if (!el) return;
    clear(el);
    nodes.forEach(function (n) {
      if (n.tagName !== 'P' || !txt(n)) return;
      el.appendChild(copyClean(n, document.createElement('p')));
    });
  }

  function glanceRow(label, value) {
    var row = h('div', 'flex items-start gap-3');
    row.appendChild(h('div', 'w-2 h-2 flex-shrink-0 mt-2', 'background: var(--forest);'));
    var d = h('div');
    d.appendChild(h('span', 'font-display text-sm font-semibold block', 'color: var(--text-primary);', label));
    d.appendChild(h('span', 'font-body text-sm', 'color: var(--text-muted);', value));
    row.appendChild(d);
    return row;
  }
  function renderGlance(page, facts, totals) {
    var el = slot('glance'); if (!el) return;
    clear(el);
    [['Region', txt(page.region)], ['Founded', txt(facts.founded)], ['Capital', txt(facts.capital)],
     ['Heraldry', txt(facts.heraldry)],
     ['Provinces', totals && totals.count ? totals.count + ' provinces · level ' + totals.level + ' · source ' + totals.source : '']]
      .forEach(function (r) { if (r[1]) el.appendChild(glanceRow(r[0], r[1])); });
  }

  var ICON_PERSON = 'M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z';
  function icon(pathD, color) {
    var ns = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('class', 'w-6 h-6'); svg.setAttribute('fill', 'none'); svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '1.5'); svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('style', 'color: ' + color + ';');
    var p = document.createElementNS(ns, 'path');
    p.setAttribute('stroke-linecap', 'round'); p.setAttribute('stroke-linejoin', 'round'); p.setAttribute('d', pathD);
    svg.appendChild(p);
    return svg;
  }
  function renderFigures(figs) {
    var el = slot('figures'); if (!el) return;
    clear(el);
    var tones = [['var(--forest-dim)', 'var(--forest)'], ['var(--gold-dim)', 'var(--gold)'], ['var(--accent-dim)', 'var(--accent)']];
    figs.forEach(function (f, i) {
      var t = tones[i % tones.length];
      var card = h('div', 'npc-card p-8 lg:p-10');
      var head = h('div', 'flex items-center gap-4 mb-6');
      var ib = h('div', 'w-12 h-12 flex-shrink-0 flex items-center justify-center', 'background: ' + t[0] + '; border: 1px solid ' + t[1] + ';');
      ib.appendChild(icon(ICON_PERSON, t[1]));
      var hd = h('div');
      hd.appendChild(h('h3', 'font-impact text-2xl tracking-[0.08em] uppercase', 'color: var(--text-primary);', txt(f.name)));
      hd.appendChild(h('span', 'typo-label', 'color: ' + t[1] + '; font-size: 0.7rem;', txt(f.role)));
      head.appendChild(ib); head.appendChild(hd);
      card.appendChild(head);
      var p = h('p', 'font-body text-base', 'color: var(--text-secondary); line-height: 1.7;');
      if (f.summary) copyClean(f.summary, p);
      card.appendChild(p);
      card.appendChild(h('div', 'mt-6 h-px', 'background: linear-gradient(90deg, ' + t[1] + ', transparent);'));
      el.appendChild(card);
    });
  }

  function renderHoldings(nodes) {
    var el = slot('holdings'); if (!el) return;
    clear(el);
    var tones = ['var(--gold)', 'var(--forest)', 'var(--accent)', 'var(--gold)'];
    var items = [];
    nodes.forEach(function (n) { if (n.tagName === 'UL') n.querySelectorAll(':scope > li').forEach(function (li) { items.push(li); }); });
    items.forEach(function (li, i) {
      var clone = li.cloneNode(true);               // inert: belongs to the DOMParser document
      var head = clone.querySelector('b, strong');
      var title = head ? txt(head).replace(/:\s*$/, '') : '';
      if (head) head.parentNode.removeChild(head);
      var c = tones[i % tones.length];
      var card = h('div', 'domain-card p-8');
      var top = h('div', 'flex items-center gap-3 mb-5');
      top.appendChild(h('div', 'w-2 h-10', 'background: ' + c + ';'));
      top.appendChild(h('h3', 'font-impact text-xl tracking-[0.08em] uppercase', 'color: var(--text-primary);', title));
      card.appendChild(top);
      var p = h('p', 'font-body text-sm', 'color: var(--text-secondary); line-height: 1.6;');
      copyClean(clone, p);
      if (p.firstChild && p.firstChild.nodeType === 3) p.firstChild.nodeValue = p.firstChild.nodeValue.replace(/^\s+/, '');
      card.appendChild(p);
      card.appendChild(h('div', 'mt-5 h-px', 'background: linear-gradient(90deg, ' + c + ', transparent);'));
      el.appendChild(card);
    });
  }

  function renderRelated(rel) {
    var el = slot('related'); if (!el) return;
    el.querySelectorAll('[data-sp-generated]').forEach(function (n) { n.remove(); });
    var anchor = el.querySelector('[data-sp-keep]');
    var list = rel.allies.map(function (n) { return [n, 'Ally', 'var(--forest)']; })
      .concat(rel.enemies.map(function (n) { return [n, 'Enemy', 'var(--accent)']; }));
    list.forEach(function (r) {
      var href = '../domains/' + slugify(r[0]) + '.html';
      var a = h('a', 'related-link');
      a.setAttribute('data-sp-generated', '');
      var box = h('div', 'w-10 h-10 flex-shrink-0 flex items-center justify-center', 'border: 1px solid ' + r[2] + ';');
      box.appendChild(h('div', 'w-2 h-2', 'background: ' + r[2] + ';'));
      var mid = h('div', 'flex-1');
      mid.appendChild(h('h3', 'font-impact text-lg tracking-[0.1em] uppercase', 'color: var(--text-primary);', r[0]));
      mid.appendChild(h('span', 'font-body text-sm', 'color: ' + r[2] + ';', r[1]));
      a.appendChild(box); a.appendChild(mid);
      var arrow = icon('M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3', 'var(--text-muted)');
      arrow.setAttribute('class', 'w-5 h-5 flex-shrink-0');
      a.appendChild(arrow);
      el.insertBefore(a, anchor);
      // Only link to pages that exist; otherwise leave it as a plain card.
      fetch(href, { method: 'HEAD' }).then(function (res) { if (res.ok) a.setAttribute('href', href); }).catch(function () {});
    });
  }

  function setLinks() {
    document.querySelectorAll('[data-sp-edit]').forEach(function (a) { a.setAttribute('href', editUrl); });
    document.querySelectorAll('[data-sp-history]').forEach(function (a) { a.setAttribute('href', historyUrl); });
    document.querySelectorAll('[data-sp-view]').forEach(function (a) { a.setAttribute('href', viewUrl); });
  }

  function fail(err) {
    if (window.console) console.warn('site-page.js: could not load ' + TITLE, err);
    document.querySelectorAll('[data-sp-section]').forEach(function (s) { s.hidden = true; });
    var st = document.querySelector('[data-sp-status]');
    if (st) {
      clear(st);
      st.appendChild(document.createTextNode(LABELS.error));
      var a = h('a', '', 'color: var(--gold); text-decoration: underline;', TITLE);
      a.setAttribute('href', viewUrl);
      st.appendChild(a);
      st.hidden = false;
    }
  }

  function load() {
    setLinks();
    var url = API + '?action=parse&format=json&formatversion=2&redirects=1&prop=text%7Crevid' +
      '&disableeditsection=1&disablelimitreport=1&disabletoc=1&page=' + encodeURIComponent(TITLE);
    fetch(url, { credentials: 'omit', cache: 'no-cache' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (data) {
        if (!data || !data.parse || typeof data.parse.text !== 'string') throw new Error((data && data.error && data.error.code) || 'no parse');
        // Inert document: nothing in it runs or loads.
        var doc = new DOMParser().parseFromString(data.parse.text, 'text/html');
        var root = doc.body;
        var page = fieldsOf(root.querySelector('[data-sp="page"]'));
        var facts = fieldsOf(root.querySelector('[data-sp="facts"]'));
        var relB = fieldsOf(root.querySelector('[data-sp="relations"]'));
        var provs = Array.prototype.map.call(root.querySelectorAll('[data-sp="province"]'), function (b) {
          var f = fieldsOf(b);
          return { name: txt(f.name), level: parseInt(txt(f.level), 10) || 0, source: parseInt(txt(f.source), 10) || 0 };
        }).filter(function (p) { return p.name; });
        var figs = Array.prototype.map.call(root.querySelectorAll('[data-sp="figure"]'), fieldsOf)
          .filter(function (f) { return txt(f.name); });
        if (!txt(page.name)) throw new Error('no {{SitePage}} on ' + TITLE);

        renderHero(page);
        renderFacts(facts);
        var rel = renderRelations(relB);
        var totals = renderProvinces(provs, txt(facts.capital));
        renderIntro(sectionNodes(root, 'Intro'));
        renderGlance(page, facts, totals);
        renderFigures(figs);
        renderHoldings(sectionNodes(root, 'Holdings'));
        renderRelated(rel);
        document.documentElement.setAttribute('data-sp-revid', String(data.parse.revid || ''));
        document.documentElement.classList.add('sp-loaded');
      })
      .catch(fail);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', load);
  else load();
})();
