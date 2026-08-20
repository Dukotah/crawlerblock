// app.js — thin DOM glue. All logic lives in the pure modules it imports.
// User-provided text (a pasted robots.txt) is only ever inserted via
// textContent, so there is no XSS surface.

import { CRAWLERS, CATEGORIES, LIST_LAST_UPDATED, confidenceOf } from '../data/crawlers.js';
import {
  generateRobotsTxt,
  normalizeSelection,
  categoryState,
  idsInCategory,
  allIds,
  diffSelection,
  encodeState,
  decodeState,
  explainerFor,
} from './generate.js';
import { PRESETS, resolvePreset, categoryChips, companyChips, resolveChip } from './presets.js';
import { enforcementSnippets, otherSignals } from './enforce.js';

const $ = (id) => document.getElementById(id);

const state = {
  selected: new Set(),
  mode: 'disallow',
  path: '/',
  comments: true,
  groupByPurpose: false,
  crawlDelay: null,
  existing: '',
  filter: '', // picker search text
  company: '', // company filter ('' = all)
};

// A bare `#<botId>` deep anchor (e.g. #gptbot) scrolls to a bot's explainer and
// must NOT be parsed as encoded state — that would wipe the selection. Encoded
// state always contains a `=` (URLSearchParams pairs); a bare anchor never does.
function isBareAnchor(hash) {
  const clean = (hash || '').replace(/^#/, '');
  return clean.length > 0 && !clean.includes('=');
}

// ── URL hash (deep-linkable) ──────────────────────────────────────────────────
function readHash() {
  if (isBareAnchor(location.hash)) return; // leave selection untouched
  const { ids, opts } = decodeState(location.hash);
  state.selected = new Set(ids);
  if (opts.mode) state.mode = opts.mode;
  if (opts.path) state.path = opts.path;
  if (opts.comments === false) state.comments = false;
  if (opts.groupByPurpose) state.groupByPurpose = true;
  if (opts.crawlDelay) state.crawlDelay = opts.crawlDelay;
}

function writeHash() {
  // Don't overwrite a bare deep anchor (#gptbot) with encoded state until the
  // user actually changes something — preserves shareable per-bot permalinks.
  if (isBareAnchor(location.hash) && state.selected.size === 0) return;
  const q = encodeState([...state.selected], {
    mode: state.mode,
    path: state.path,
    comments: state.comments,
    groupByPurpose: state.groupByPurpose,
    crawlDelay: state.crawlDelay,
  });
  const url = q ? `#${q}` : location.pathname + location.search;
  history.replaceState(null, '', url || '#');
}

// Scroll to and highlight the bot row a bare #<id> anchor points at.
function focusAnchoredBot() {
  const clean = (location.hash || '').replace(/^#/, '');
  if (!clean || clean.includes('=')) return;
  const row = document.getElementById(clean);
  if (!row || !row.classList.contains('bot')) return;
  row.scrollIntoView({ behavior: 'smooth', block: 'center' });
  row.classList.add('highlight');
  setTimeout(() => row.classList.remove('highlight'), 1800);
}

// ── Rendering ─────────────────────────────────────────────────────────────────
function renderPresets() {
  const wrap = $('presets');
  wrap.textContent = '';
  for (const p of Object.values(PRESETS)) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'preset';
    btn.innerHTML = `<span class="preset-label"></span><span class="preset-blurb"></span>`;
    btn.querySelector('.preset-label').textContent = p.label;
    btn.querySelector('.preset-blurb').textContent = p.blurb;
    btn.addEventListener('click', () => {
      state.selected = new Set(resolvePreset(p.id));
      update();
    });
    wrap.appendChild(btn);
  }
}

// Category + company chips add the selected group to the current selection
// (additive), and — because they resolve against the live list — auto-cover any
// future bot added to that category/company.
function renderChips() {
  const wrap = $('chips');
  if (!wrap) return;
  wrap.textContent = '';
  const add = (chip) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip';
    b.textContent = chip.label;
    b.addEventListener('click', () => {
      resolveChip(chip.id).forEach((id) => state.selected.add(id));
      update();
    });
    wrap.appendChild(b);
  };
  for (const chip of categoryChips()) add(chip);
  for (const chip of companyChips()) add(chip);
}

// Does a crawler match the current search text + company filter?
function crawlerMatches(c) {
  if (state.company && c.company !== state.company) return false;
  const q = state.filter.trim().toLowerCase();
  if (!q) return true;
  return [c.ua, c.name, c.company, c.purpose, c.id]
    .join(' ')
    .toLowerCase()
    .includes(q);
}

function renderCrawlers() {
  const wrap = $('crawlers');
  wrap.textContent = '';
  let shown = 0;
  for (const catId of Object.keys(CATEGORIES)) {
    const cat = CATEGORIES[catId];
    const inCat = idsInCategory(catId).filter((id) =>
      crawlerMatches(CRAWLERS.find((x) => x.id === id))
    );
    if (!inCat.length) continue;
    shown += inCat.length;

    const section = document.createElement('section');
    section.className = 'cat';

    const head = document.createElement('div');
    head.className = 'cat-head';

    const groupCb = document.createElement('input');
    groupCb.type = 'checkbox';
    groupCb.id = `cat-${catId}`;
    groupCb.className = 'cat-toggle';
    groupCb.addEventListener('change', () => {
      const ids = idsInCategory(catId);
      const st = categoryState([...state.selected], catId);
      if (st === 'all') ids.forEach((id) => state.selected.delete(id));
      else ids.forEach((id) => state.selected.add(id));
      update();
    });

    const label = document.createElement('label');
    label.setAttribute('for', `cat-${catId}`);
    label.className = 'cat-label';
    label.textContent = cat.label;

    head.appendChild(groupCb);
    head.appendChild(label);

    const blurb = document.createElement('p');
    blurb.className = 'cat-blurb';
    blurb.textContent = cat.blurb;

    section.appendChild(head);
    section.appendChild(blurb);

    const grid = document.createElement('div');
    grid.className = 'bot-grid';

    for (const id of inCat) {
      const c = CRAWLERS.find((x) => x.id === id);
      const row = document.createElement('div');
      row.className = 'bot';
      row.id = id; // stable #<id> deep anchor ("how to block GPTBot")

      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.id = `bot-${id}`;
      cb.checked = state.selected.has(id);
      cb.addEventListener('change', () => {
        if (cb.checked) state.selected.add(id);
        else state.selected.delete(id);
        update();
      });

      const lbl = document.createElement('label');
      lbl.setAttribute('for', `bot-${id}`);
      lbl.className = 'bot-label';

      const titleRow = document.createElement('span');
      titleRow.className = 'bot-title';
      const strong = document.createElement('strong');
      strong.textContent = c.ua;
      titleRow.appendChild(strong);

      // Provenance badge: verified date or a speculative flag.
      const badge = document.createElement('span');
      if (confidenceOf(c) === 'speculative') {
        badge.className = 'bot-badge speculative';
        badge.textContent = 'speculative';
        badge.title = 'Legacy / seen-in-the-wild token, not clearly in current operator docs.';
      } else {
        badge.className = 'bot-badge verified';
        badge.textContent = `verified ${c.lastVerified}`;
        badge.title = 'Token + docs re-checked against the operator on this date.';
      }
      titleRow.appendChild(badge);

      const comp = document.createElement('span');
      comp.className = 'bot-company';
      comp.textContent = c.company;
      const purpose = document.createElement('span');
      purpose.className = 'bot-purpose';
      purpose.textContent = c.purpose;

      lbl.appendChild(titleRow);
      lbl.appendChild(comp);
      lbl.appendChild(purpose);

      if (c.note) {
        const note = document.createElement('span');
        note.className = 'bot-note';
        note.textContent = `Note: ${c.note}`;
        lbl.appendChild(note);
      }

      const links = document.createElement('span');
      links.className = 'bot-links';

      const anchor = document.createElement('a');
      anchor.href = `#${id}`;
      anchor.className = 'bot-anchor';
      anchor.textContent = 'how to block';
      anchor.title = `Permalink & explainer for ${c.name}`;
      anchor.addEventListener('click', () => {
        row.classList.add('highlight');
        setTimeout(() => row.classList.remove('highlight'), 1600);
      });

      const docs = document.createElement('a');
      docs.href = c.docs;
      docs.target = '_blank';
      docs.rel = 'noopener noreferrer';
      docs.className = 'bot-docs';
      docs.textContent = 'docs';

      links.appendChild(anchor);
      links.appendChild(docs);

      row.appendChild(cb);
      row.appendChild(lbl);
      row.appendChild(links);
      grid.appendChild(row);
    }

    section.appendChild(grid);
    wrap.appendChild(section);
  }

  if (shown === 0) {
    const empty = document.createElement('p');
    empty.className = 'cat-blurb';
    empty.textContent = 'No crawlers match your search or company filter.';
    wrap.appendChild(empty);
  }
}

function syncCheckboxes() {
  for (const c of CRAWLERS) {
    const cb = $(`bot-${c.id}`);
    if (cb) cb.checked = state.selected.has(c.id);
  }
  for (const catId of Object.keys(CATEGORIES)) {
    const cb = $(`cat-${catId}`);
    if (!cb) continue;
    const st = categoryState([...state.selected], catId);
    cb.checked = st === 'all';
    cb.indeterminate = st === 'some';
  }
}

// The output tabs: robots.txt + server/CDN enforcement + other opt-out signals.
// Each tab shares the same selection; content is fully regenerated on change.
let activeTab = 'robots';
const TAB_LABELS = {
  robots: 'robots.txt',
  nginx: 'nginx',
  apache: 'Apache',
  caddy: 'Caddy',
  cloudflare: 'Cloudflare WAF',
  meta: 'meta noai',
  xRobots: 'X-Robots-Tag',
  tdm: 'TDM header',
  aiTxt: 'ai.txt',
};

function currentOutputs() {
  const ids = [...state.selected];
  const robots = generateRobotsTxt(ids, {
    mode: state.mode,
    path: state.path,
    comments: state.comments,
    groupByPurpose: state.groupByPurpose,
    crawlDelay: state.crawlDelay,
  });
  const enf = enforcementSnippets(ids);
  const sig = otherSignals(ids);
  return {
    robots,
    nginx: enf.nginx,
    apache: enf.apache,
    caddy: enf.caddy,
    cloudflare: enf.cloudflare,
    meta: sig.meta,
    xRobots: sig.xRobots,
    tdm: sig.tdm,
    aiTxt: sig.aiTxt,
  };
}

function renderTabs() {
  const wrap = $('output-tabs');
  if (!wrap) return;
  wrap.textContent = '';
  for (const key of Object.keys(TAB_LABELS)) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'tab' + (key === activeTab ? ' active' : '');
    b.textContent = TAB_LABELS[key];
    b.setAttribute('aria-pressed', String(key === activeTab));
    b.addEventListener('click', () => {
      activeTab = key;
      renderTabs();
      renderOutput();
    });
    wrap.appendChild(b);
  }
}

function renderOutput() {
  const outs = currentOutputs();
  const txt = outs[activeTab] != null ? outs[activeTab] : outs.robots;
  $('output').textContent = txt;

  const dl = $('download-btn');
  if (dl) dl.textContent = `Download ${downloadNameFor(activeTab)}`;

  const n = normalizeSelection([...state.selected]).length;
  $('count').textContent = n === 1 ? '1 crawler selected' : `${n} crawlers selected`;
}

function downloadNameFor(tab) {
  switch (tab) {
    case 'robots': return 'robots.txt';
    case 'nginx': return 'ai-bots.nginx.conf';
    case 'apache': return 'ai-bots.htaccess';
    case 'caddy': return 'Caddyfile.snippet';
    case 'cloudflare': return 'cloudflare-waf.txt';
    case 'meta': return 'noai-meta.html';
    case 'xRobots': return 'x-robots-tag.conf';
    case 'tdm': return 'tdm-reservation.conf';
    case 'aiTxt': return 'ai.txt';
    default: return 'output.txt';
  }
}

function renderDiff() {
  const box = $('diff');
  const existing = state.existing.trim();
  if (!existing) {
    box.hidden = true;
    return;
  }
  box.hidden = false;
  const d = diffSelection([...state.selected], existing);
  // Build safely: put names via textContent to avoid injection.
  box.textContent = '';
  const mk = (ids, cls, verb) => {
    if (!ids.length) return;
    const el = document.createElement('div');
    el.className = `diff-line ${cls}`;
    const v = document.createElement('span');
    v.className = 'diff-verb';
    v.textContent = verb;
    const names = document.createElement('span');
    names.className = 'diff-names';
    names.textContent = ids.map((id) => CRAWLERS.find((c) => c.id === id).ua).join(', ');
    el.appendChild(v);
    el.appendChild(names);
    box.appendChild(el);
  };
  mk(d.toAdd, 'add', 'Will add');
  mk(d.alreadyBlocked, 'same', 'Already blocked');
  mk(d.extra, 'extra', 'Blocked in your file but not selected');
  if (!d.toAdd.length && !d.alreadyBlocked.length && !d.extra.length) {
    const el = document.createElement('div');
    el.className = 'diff-line same';
    el.textContent = 'No known AI crawlers detected in the pasted robots.txt.';
    box.appendChild(el);
  }
}

function update() {
  syncCheckboxes();
  renderOutput();
  renderDiff();
  writeHash();
}

// ── Live robots.txt fetch (best-effort; CORS-limited) ──────────────────────────
// Try to pull /robots.txt for a domain the user types so the diff "just works".
// Cross-origin robots.txt is usually blocked by CORS, so we degrade honestly to
// the existing paste box and tell the user what happened. Stays browser-only.
function normalizeSiteUrl(raw) {
  let s = (raw || '').trim();
  if (!s) return null;
  if (!/^https?:\/\//i.test(s)) s = 'https://' + s;
  try {
    const u = new URL(s);
    return `${u.protocol}//${u.host}/robots.txt`;
  } catch {
    return null;
  }
}

async function fetchLiveRobots() {
  const status = $('fetch-status');
  const input = $('site-url');
  if (!status || !input) return;
  const url = normalizeSiteUrl(input.value);
  if (!url) {
    status.textContent = 'Enter a site like yoursite.com';
    return;
  }
  status.textContent = `Fetching ${url} …`;
  try {
    const res = await fetch(url, { redirect: 'follow' });
    if (!res.ok) {
      status.textContent = `Got HTTP ${res.status}. Paste your robots.txt below instead.`;
      return;
    }
    const text = await res.text();
    state.existing = text;
    $('existing').value = text;
    renderDiff();
    status.textContent = `Loaded robots.txt (${text.length} bytes). Diff is below.`;
  } catch {
    // Almost always CORS. Be honest and fall back to the paste box.
    status.textContent =
      'Could not fetch (usually CORS on cross-origin robots.txt). Open ' +
      url +
      ' and paste it below.';
  }
}

// ── Actions ───────────────────────────────────────────────────────────────────
async function copyOutput() {
  const txt = $('output').textContent;
  try {
    await navigator.clipboard.writeText(txt);
    flash($('copy-btn'), 'Copied!');
  } catch {
    flash($('copy-btn'), 'Press Ctrl+C');
  }
}

function downloadOutput() {
  const txt = $('output').textContent;
  const blob = new Blob([txt + '\n'], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = downloadNameFor(activeTab);
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function flash(btn, msg) {
  const orig = btn.dataset.label || btn.textContent;
  btn.dataset.label = orig;
  btn.textContent = msg;
  btn.classList.add('flash');
  setTimeout(() => {
    btn.textContent = orig;
    btn.classList.remove('flash');
  }, 1400);
}

// Populate the company filter <select> and the "list last updated" line.
function renderPickerChrome() {
  const sel = $('company-filter');
  if (sel && !sel.dataset.filled) {
    const opt0 = document.createElement('option');
    opt0.value = '';
    opt0.textContent = 'All companies';
    sel.appendChild(opt0);
    for (const co of [...new Set(CRAWLERS.map((c) => c.company))].sort()) {
      const o = document.createElement('option');
      o.value = co;
      o.textContent = co;
      sel.appendChild(o);
    }
    sel.dataset.filled = '1';
  }
  const upd = $('list-updated');
  if (upd) upd.textContent = `List last updated ${LIST_LAST_UPDATED}`;
}

// ── Wire up ───────────────────────────────────────────────────────────────────
function init() {
  readHash();
  renderPresets();
  renderChips();
  renderPickerChrome();
  renderCrawlers();
  renderTabs();

  const filterInput = $('crawler-filter');
  if (filterInput) {
    filterInput.value = state.filter;
    filterInput.addEventListener('input', (e) => {
      state.filter = e.target.value;
      renderCrawlers();
      syncCheckboxes();
    });
  }
  const companySel = $('company-filter');
  if (companySel) {
    companySel.value = state.company;
    companySel.addEventListener('change', (e) => {
      state.company = e.target.value;
      renderCrawlers();
      syncCheckboxes();
    });
  }

  const fetchBtn = $('fetch-btn');
  if (fetchBtn) fetchBtn.addEventListener('click', fetchLiveRobots);
  const siteUrl = $('site-url');
  if (siteUrl) {
    siteUrl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        fetchLiveRobots();
      }
    });
  }

  $('select-all').addEventListener('click', () => {
    state.selected = new Set(allIds());
    update();
  });
  $('clear-all').addEventListener('click', () => {
    state.selected = new Set();
    update();
  });

  $('mode').value = state.mode;
  $('mode').addEventListener('change', (e) => {
    state.mode = e.target.value === 'allow' ? 'allow' : 'disallow';
    update();
  });

  $('path').value = state.path;
  $('path').addEventListener('input', (e) => {
    state.path = e.target.value.trim() || '/';
    update();
  });

  $('comments').checked = state.comments;
  $('comments').addEventListener('change', (e) => {
    state.comments = e.target.checked;
    update();
  });

  $('group').checked = state.groupByPurpose;
  $('group').addEventListener('change', (e) => {
    state.groupByPurpose = e.target.checked;
    update();
  });

  $('crawl-delay').value = state.crawlDelay ?? '';
  $('crawl-delay').addEventListener('input', (e) => {
    const v = parseInt(e.target.value, 10);
    state.crawlDelay = Number.isInteger(v) && v > 0 ? v : null;
    update();
  });

  $('existing').value = state.existing;
  $('existing').addEventListener('input', (e) => {
    state.existing = e.target.value;
    renderDiff();
  });

  $('copy-btn').addEventListener('click', copyOutput);
  $('download-btn').addEventListener('click', downloadOutput);

  window.addEventListener('hashchange', () => {
    // A bare #<botId> anchor just scrolls; don't rebuild state from it.
    if (isBareAnchor(location.hash)) {
      focusAnchoredBot();
      return;
    }
    readHash();
    renderPresets();
    renderCrawlers();
    $('mode').value = state.mode;
    $('path').value = state.path;
    $('comments').checked = state.comments;
    $('group').checked = state.groupByPurpose;
    $('crawl-delay').value = state.crawlDelay ?? '';
    update();
  });

  update();
  focusAnchoredBot();
}

init();
