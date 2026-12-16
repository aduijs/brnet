/*
 * site-page.js — fills a static birthright.net page with the text of the wiki
 * page Showcase:<Title>, which any logged-in wiki user can edit.
 *
 * Works for the four page types: domain, region, npc, organization.
 *
 * Which wiki page (explicit, never derived from <title>):
 *   <meta name="showcase-title" content="The Gorgon">   (generic shells)
 *   <meta name="showcase-type"  content="npc">
 *   or, as before: <script src="/site-page.js?v=N" data-showcase="Tuornen" defer>
 * The page marks its empty containers with data-sp-slot="…", the sections that
 * depend on the wiki with data-sp-section, and wrappers that should disappear
 * when their slots stay empty with data-sp-hide-empty="slotA slotB".
 *
 * Preview: ?showcase=Test/Npc renders the wiki page Showcase:Test/Npc in this
 * shell. Only titles under Test/ are accepted.
 *
 * Security: anyone can edit the wiki page, so this script never puts wiki
 * wikitext or wiki HTML into innerHTML. It reads the HTML that MediaWiki has
 * already parsed and sanitised (action=parse), parses it inertly with
 * DOMParser, and then copies only whitelisted tags (and only a checked href
 * attribute) into the page. Short template fields are copied as textContent.
 *
 * Edit links depend on the wiki login (owner, 2026-12-15): a same-origin
 * api.php?action=query&meta=userinfo call (session cookies: path /, host-only,
 * SameSite=Lax) decides. Logged in: "Edit this page" + "History". Anonymous:
 * only "Log in to edit" → Special:UserLogin (Discourse SSO) with
 * returnto=brstatic:<this path>; the wiki interwiki prefix brstatic
 * (https://birthright.net/$1, local) sends the reader back to this page.
 * Until the check answers, all three stay hidden; if it fails, anonymous.
 *
 * GIBIL, 2026-12-15 (Tuornen pilot); 2026-12-16 (all page types, login check).
 */
(function () {
  'use strict';

  function meta(n) { var m = document.querySelector('meta[name="' + n + '"]'); return m ? (m.getAttribute('content') || '').trim() : ''; }
  var script = document.currentScript || document.querySelector('script[data-showcase]') || document.querySelector('script[src*="site-page.js"]');
  var NAME = meta('showcase-title') || (script && script.getAttribute('data-showcase')) || '';
  var TYPE = meta('showcase-type') || (script && script.getAttribute('data-type')) || 'domain';
  try {
    var q = new URLSearchParams(location.search).get('showcase');
    if (q && /^_?Test\//.test(q)) NAME = q.replace(/^_/, '');
  } catch (e) { /* old browser: no preview */ }
  if (!NAME) return;

  var TITLE = 'Showcase:' + NAME;
  var WIKI = '/wiki/index.php';
  var API = '/api.php';
  var LABELS = {
    edit: 'Edit this page',
    history: 'History',
    error: 'The text of this page could not be loaded. You can read it on the wiki: ',
  };
  var FACT_LABELS = {
    domain: [['name', 'Name'], ['race', 'Race / Gender'], ['class', 'Class'],
             ['bloodline', 'Bloodline'], ['alignment', 'Alignment'], ['capital', 'Capital']],
    npc: [['race', 'Race / Gender'], ['class', 'Class / Level'], ['bloodline', 'Bloodline'],
          ['alignment', 'Alignment'], ['domain', 'Domain']],
    organization: [['type', 'Type'], ['leader', 'Leader'], ['alignment', 'Alignment'],
                   ['base', 'Base of Operations'], ['sphere', 'Sphere of Influence']],
  };
  var ENEMY_LABEL = TYPE === 'organization' ? 'Rivals' : 'Enemies';

  /* Wiki title / name → site page. Written by tools/generate_shells.py; keys
     are normalised with key(). Do not edit by hand between the markers. */
  var PAGES = /*PAGES-START*/{"aerenwe":"domains/aerenwe","aeric boeruine":"npcs/aeric-boeruine","aftane":"domains/aftane","alamie":"domains/alamie","anuire":"regions/anuire","archduke aeric boeruine":"npcs/aeric-boeruine","ariya":"domains/ariya","avanil":"domains/avanil","baroness marlae roesone":"npcs/marlae-roesone","baruk azhik":"domains/baruk-azhik","berhagen":"domains/berhagen","binsada":"domains/binsada","blood skull barony":"domains/blood-skull-barony","boeruine":"domains/boeruine","brechtur":"regions/brechtur","brosengae":"domains/brosengae","burrows":"domains/the-burrows","cariele":"domains/cariele","celestial jewel of sarimie":"organizations/celestial-jewel-of-sarimie","chimaera":"npcs/the-chimaera","chimaeron":"domains/chimaeron","coeranys":"domains/coeranys","college of sorcery":"organizations/college-of-sorcery","danigau":"domains/danigau","darien avan":"npcs/darien-avan","dhoesone":"domains/dhoesone","diemed":"domains/diemed","djafra":"domains/djafra","el hadid":"npcs/el-hadid-ilien","el hadid ilien":"npcs/el-hadid-ilien","el hadid of ilien":"npcs/el-hadid-ilien","elinie":"domains/elinie","endier":"domains/endier","essafah el hadid":"npcs/el-hadid-ilien","five peaks":"domains/five-peaks","ghoere":"domains/ghoere","gorgon":"npcs/the-gorgon","gorgons crown":"domains/gorgons-crown","grabentod":"domains/grabentod","grimm graybeard":"npcs/grimm-graybeard","grovnikken steppe":"domains/grovnikken-steppe","hag":"domains/the-hag","hags holding":"domains/the-hag","halskapa":"domains/halskapa","heartlands outfitters":"organizations/heartlands-outfitters","hjolvar":"domains/hjolvar","hogunmark":"domains/hogunmark","ilien":"domains/ilien","imperial city":"domains/imperial-city","impregnable heart of haelyn":"organizations/impregnable-heart-of-haelyn","jankaping":"domains/jankaping","khinasi":"regions/khinasi","khourane":"domains/khourane","kiergard":"domains/kiergard","kozlovnyy":"domains/kozlovnyy","magian":"domains/the-magian","mairada":"domains/mairada","markazor":"domains/markazor","marlae roesone":"npcs/marlae-roesone","massenmarch":"domains/massenmarch","medoere":"domains/medoere","mesire":"domains/mesire","mhoried":"domains/mhoried","mieres":"domains/mieres","molochev":"domains/molochev","muden":"domains/muden","northern imperial temple":"organizations/northern-imperial-temple","orthodox imperial temple":"organizations/orthodox-imperial-temple","osoerde":"domains/osoerde","pipryet":"domains/pipryet","port of call exchange":"organizations/port-of-call-exchange","prince darien avan":"npcs/darien-avan","rheulgard":"domains/rheulgard","rhuobhe":"domains/rhuobhe","rhuobhe manslayer":"npcs/rhuobhe-manslayer","rjurik":"regions/rjurik","rjurik highlands":"regions/rjurik","rjuvik":"domains/rjuvik","roesone":"domains/roesone","rohrmarch":"domains/rohrmarch","ruornils celestial spell":"organizations/ruornils-celestial-spell","rzhlev":"domains/rzhlev","sendoure":"domains/sendoure","shadow world":"regions/shadow-world","sielwode":"domains/sielwode","spider":"npcs/the-spider","spider river traders":"organizations/spider-river-traders","spiderfell":"domains/spiderfell","stjordvik":"domains/stjordvik","straits of aerele shipping":"organizations/straits-of-aerele-shipping","suiriene":"domains/suiriene","svinik":"domains/svinik","taeghas":"domains/taeghas","talinie":"domains/talinie","thurazor":"domains/thurazor","torova temylatin":"domains/torova-temylatin","treucht":"domains/treucht","tuarhievel":"domains/tuarhievel","tuornen":"domains/tuornen","vampires hold":"domains/vampires-hold","vosgaard":"regions/vosgaard","wechselfell":"domains/vampires-hold","wizard of the erebannien":"organizations/wizard-of-the-erebannien","zikala":"domains/zikala"}/*PAGES-END*/;

  var editUrl = WIKI + '?title=' + encodeURIComponent(TITLE) + '&action=edit';
  var historyUrl = WIKI + '?title=' + encodeURIComponent(TITLE) + '&action=history';
  var viewUrl = WIKI + '/' + encodeURIComponent(TITLE).replace(/%3A/g, ':').replace(/%2F/g, '/');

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
  function strip(s) { return s.normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  function key(s) { return strip(s).toLowerCase().replace(/['’]/g, '').replace(/^the\s+/, '').replace(/[^a-z0-9]+/g, ' ').trim(); }
  function slugify(s) { return strip(s).toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
  function pageHref(name) { var p = PAGES[key(name)]; return p ? '../' + p + '.html' : null; }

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
  function boxesIn(nodes, kind) {
    // Template boxes (data-sp=kind) inside a section, in page order.
    var out = [], sel = '[data-sp="' + kind + '"]';
    nodes.forEach(function (n) {
      if (n.matches && n.matches(sel)) out.push(n);
      else if (n.querySelectorAll) n.querySelectorAll(sel).forEach(function (b) { out.push(b); });
    });
    return out.map(fieldsOf);
  }
  function splitList(s) { return s.split(',').map(function (x) { return x.trim(); }).filter(Boolean); }

  /* ---------- renderers (look copied from the original pages) ---------- */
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
    (FACT_LABELS[TYPE] || FACT_LABELS.domain).forEach(function (p) { var v = txt(facts[p[0]]); if (v) el.appendChild(factItem(p[1], v)); });
  }

  function renderRelations(rel) {
    var allies = splitList(txt(rel.allies)), enemies = splitList(txt(rel.enemies));
    var a = slot('allies'), e = slot('enemies');
    if (a) a.textContent = allies.join(', ') || '—';
    if (e) e.textContent = enemies.join(', ') || '—';

    var blocks = slot('relations');
    if (blocks) {
      clear(blocks);
      [['Allies', allies, 'var(--forest)', '01'], [ENEMY_LABEL, enemies, 'var(--accent)', '02']].forEach(function (b) {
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
    var set = function (k, v) { var s = slot(k); if (s) s.textContent = provs.length ? String(v) : ''; };
    set('total-provinces', provs.length); set('total-source', ts); set('total-level', tl);
    return { count: provs.length, level: tl, source: ts };
  }

  function renderParas(name, nodes) {
    var el = slot(name); if (!el) return;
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
  function renderGlance(page, facts, totals, rows) {
    var el = slot('glance'); if (!el) return;
    clear(el);
    var list = [];
    if (TYPE === 'domain') {
      list = [['Region', txt(page.region)], ['Founded', txt(facts.founded)], ['Capital', txt(facts.capital)],
              ['Heraldry', txt(facts.heraldry)],
              ['Provinces', totals && totals.count ? totals.count + ' provinces · level ' + totals.level + ' · source ' + totals.source : '']];
    }
    rows.forEach(function (r) { list.push([txt(r.label), txt(r.value)]); });
    list.forEach(function (r) { if (r[0] && r[1]) el.appendChild(glanceRow(r[0], r[1])); });
  }
  function renderRows(name, rows) {
    var el = slot(name); if (!el) return;
    clear(el);
    rows.forEach(function (r) { if (txt(r.label) && txt(r.value)) el.appendChild(glanceRow(txt(r.label), txt(r.value))); });
  }

  var ICON_PERSON = 'M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z';
  var ICON_ARROW = 'M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3';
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
  var TONES = [['var(--forest-dim)', 'var(--forest)'], ['var(--gold-dim)', 'var(--gold)'], ['var(--accent-dim)', 'var(--accent)']];

  function renderFigures(name, figs) {
    var el = slot(name); if (!el) return;
    clear(el);
    figs.forEach(function (f, i) {
      var t = TONES[i % TONES.length];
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

  // A titled card: SiteCard boxes and bold-headed bullets share this look.
  // opts.number: show 01, 02 … above the title; opts.link: link the title to its site page.
  function card(title, label, bodyNode, i, opts) {
    var t = TONES[i % TONES.length];
    var href = opts.link ? pageHref(title) : null;
    var c = h(href ? 'a' : 'div', 'culture-block block');
    if (href) { c.setAttribute('href', href); c.setAttribute('style', 'text-decoration: none;'); }
    if (opts.number) c.appendChild(h('span', 'typo-label block mb-4', 'color: ' + t[1] + ';', (i < 9 ? '0' : '') + (i + 1)));
    var hd = h('div', 'mb-4');
    hd.appendChild(h('h3', 'font-impact text-xl tracking-[0.08em] uppercase', 'color: var(--text-primary);', title));
    if (label) hd.appendChild(h('span', 'typo-label', 'color: ' + t[1] + '; font-size: 0.7rem;', label));
    c.appendChild(hd);
    var p = h('p', 'font-body text-base', 'color: var(--text-secondary); line-height: 1.7;');
    if (bodyNode) copyClean(bodyNode, p);
    if (p.firstChild && p.firstChild.nodeType === 3) p.firstChild.nodeValue = p.firstChild.nodeValue.replace(/^\s+/, '');
    if (href) { // no links inside a link
      p.querySelectorAll('a').forEach(function (a) { while (a.firstChild) a.parentNode.insertBefore(a.firstChild, a); a.remove(); });
    }
    c.appendChild(p);
    c.appendChild(h('div', 'mt-6 h-px', 'background: linear-gradient(90deg, ' + t[1] + ', transparent);'));
    return c;
  }
  function renderCards(name, cards, opts) {
    var el = slot(name); if (!el) return;
    clear(el);
    cards.filter(function (f) { return txt(f.title); }).forEach(function (f, i) {
      el.appendChild(card(txt(f.title), txt(f.label), f.summary, i, opts || {}));
    });
  }
  function bulletItems(nodes) {
    var items = [];
    nodes.forEach(function (n) { if (n.tagName === 'UL') n.querySelectorAll(':scope > li').forEach(function (li) { items.push(li); }); });
    return items.map(function (li) {
      var clone = li.cloneNode(true);               // inert: belongs to the DOMParser document
      var head = clone.querySelector('b, strong');
      var title = head ? txt(head).replace(/:\s*$/, '') : '';
      if (head) head.parentNode.removeChild(head);
      return { title: title, body: clone };
    });
  }
  function renderBulletCards(name, nodes, opts) {
    var el = slot(name); if (!el) return;
    clear(el);
    bulletItems(nodes).forEach(function (b, i) { el.appendChild(card(b.title, '', b.body, i, opts || {})); });
  }

  function renderHoldings(nodes) {   // domain look (Tuornen pilot), unchanged
    var el = slot('holdings'); if (!el) return;
    clear(el);
    var tones = ['var(--gold)', 'var(--forest)', 'var(--accent)', 'var(--gold)'];
    bulletItems(nodes).forEach(function (b, i) {
      var c = tones[i % tones.length];
      var cardEl = h('div', 'domain-card p-8');
      var top = h('div', 'flex items-center gap-3 mb-5');
      top.appendChild(h('div', 'w-2 h-10', 'background: ' + c + ';'));
      top.appendChild(h('h3', 'font-impact text-xl tracking-[0.08em] uppercase', 'color: var(--text-primary);', b.title));
      cardEl.appendChild(top);
      var p = h('p', 'font-body text-sm', 'color: var(--text-secondary); line-height: 1.6;');
      copyClean(b.body, p);
      if (p.firstChild && p.firstChild.nodeType === 3) p.firstChild.nodeValue = p.firstChild.nodeValue.replace(/^\s+/, '');
      cardEl.appendChild(p);
      cardEl.appendChild(h('div', 'mt-5 h-px', 'background: linear-gradient(90deg, ' + c + ', transparent);'));
      el.appendChild(cardEl);
    });
  }

  function relatedCard(name, label, color) {
    var a = h('a', 'related-link');
    a.setAttribute('data-sp-generated', '');
    var box = h('div', 'w-10 h-10 flex-shrink-0 flex items-center justify-center', 'border: 1px solid ' + color + ';');
    box.appendChild(h('div', 'w-2 h-2', 'background: ' + color + ';'));
    var mid = h('div', 'flex-1');
    mid.appendChild(h('h3', 'font-impact text-lg tracking-[0.1em] uppercase', 'color: var(--text-primary);', name));
    mid.appendChild(h('span', 'font-body text-sm', 'color: ' + color + ';', label));
    a.appendChild(box); a.appendChild(mid);
    var arrow = icon(ICON_ARROW, 'var(--text-muted)');
    arrow.setAttribute('class', 'w-5 h-5 flex-shrink-0');
    a.appendChild(arrow);
    return a;
  }
  function linkIfExists(a, name) {
    // PAGES lists every site page (generated), so a name that is not in it has no page:
    // leave it as a plain card. (The pilot's HEAD probe of a guessed URL is gone: it
    // logged a 404 console error for every ally/enemy without a page.)
    var href = pageHref(name);
    if (href) a.setAttribute('href', href);
  }
  function renderRelated(rel, links) {
    var el = slot('related'); if (!el) return;
    el.querySelectorAll('[data-sp-generated]').forEach(function (n) { n.remove(); });
    var anchor = el.querySelector('[data-sp-keep]');
    var list;
    if (links && links.length) {
      // Explicit {{SiteLink}} list from the wiki replaces the shell's fallback links.
      el.querySelectorAll('[data-sp-fallback]').forEach(function (n) { n.hidden = true; });
      list = links.filter(function (l) { return txt(l.page); }).map(function (l, i) {
        return [txt(l.page), txt(l.label), TONES[i % TONES.length][1], null];
      });
    } else {
      list = rel.allies.map(function (n) { return [n, 'Ally', 'var(--forest)', '../domains/' + slugify(n) + '.html']; })
        .concat(rel.enemies.map(function (n) { return [n, ENEMY_LABEL === 'Rivals' ? 'Rival' : 'Enemy', 'var(--accent)', '../domains/' + slugify(n) + '.html']; }));
      if (TYPE !== 'domain') list = []; // non-domains: allies/enemies are free text, not page names
    }
    list.forEach(function (r) {
      var a = relatedCard(r[0], r[1], r[2]);
      el.insertBefore(a, anchor);
      linkIfExists(a, r[0]);
    });
  }

  function hideEmpty() {
    document.querySelectorAll('[data-sp-hide-empty]').forEach(function (w) {
      var names = w.getAttribute('data-sp-hide-empty').split(/\s+/).filter(Boolean);
      var empty = names.every(function (n) {
        var s = slot(n);
        if (!s) return true;
        for (var c = s.firstElementChild; c; c = c.nextElementSibling) if (!c.hidden) return false;
        return !txt(s);
      });
      if (empty) w.hidden = true;
    });
  }

  function setLinks() {
    document.querySelectorAll('[data-sp-edit]').forEach(function (a) { a.setAttribute('href', editUrl); });
    document.querySelectorAll('[data-sp-history]').forEach(function (a) { a.setAttribute('href', historyUrl); });
    document.querySelectorAll('[data-sp-view]').forEach(function (a) { a.setAttribute('href', viewUrl); });
  }

  /* ---------- login-dependent buttons ---------- */
  function loginUrl() {
    var path = location.pathname.replace(/^\//, '');
    // Only our own static pages are a valid way back; anything else returns to the wiki page.
    var back = /^(?:_staging\/)?(?:domains|regions|npcs|organizations)\/[a-z0-9-]+\.html$/.test(path) ? 'brstatic:' + path : TITLE;
    return WIKI + '?title=Special:UserLogin&returnto=' + encodeURIComponent(back);
  }
  function showEditLinks(loggedIn) {
    document.querySelectorAll('[data-sp-edit], [data-sp-history]').forEach(function (a) { a.hidden = !loggedIn; });
    document.querySelectorAll('[data-sp-login]').forEach(function (a) {
      a.setAttribute('href', loginUrl());
      a.hidden = loggedIn;
    });
    document.documentElement.setAttribute('data-sp-user', loggedIn ? 'in' : 'anon');
  }
  function checkLogin() {
    fetch(API + '?action=query&meta=userinfo&format=json&formatversion=2', { credentials: 'same-origin', cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (d) {
        var u = d && d.query && d.query.userinfo;
        showEditLinks(!!(u && u.id > 0 && !u.anon));
      })
      .catch(function () { showEditLinks(false); });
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
    checkLogin();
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
        var sec = function (id) { return sectionNodes(root, id); };

        renderHero(page);
        renderFacts(facts);
        var rel = renderRelations(relB);
        var totals = renderProvinces(provs, txt(facts.capital));
        renderParas('intro', sec('Intro'));
        renderGlance(page, facts, totals, boxesIn(sec('Glance'), 'glance'));
        renderFigures('figures', figs);
        renderHoldings(sec('Holdings'));                                    // domain
        renderBulletCards('abilities', sec('Abilities'));                   // npc
        renderBulletCards('org-holdings', sec('Holdings'), { link: true }); // organization
        renderCards('relationships', boxesIn(sec('Relationships'), 'card'), { link: true });
        renderCards('domains', boxesIn(sec('Domains'), 'card'), { link: true });
        renderCards('themes', boxesIn(sec('Themes'), 'card'), { number: true });
        renderParas('role', sec('Role'));
        renderRows('notes', boxesIn(sec('Role'), 'glance'));
        renderRelated(rel, boxesIn(sec('Related'), 'link'));
        hideEmpty();
        document.documentElement.setAttribute('data-sp-revid', String(data.parse.revid || ''));
        document.documentElement.classList.add('sp-loaded');
      })
      .catch(fail);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', load);
  else load();
})();
