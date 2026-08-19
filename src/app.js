// app.js — thin DOM glue. All logic lives in the pure modules it imports.
// User-provided text (a pasted robots.txt) is only ever inserted via
// textContent, so there is no XSS surface.

import { CRAWLERS, CATEGORIES } from '../data/crawlers.js';
import {
  generateRobotsTxt,
  normalizeSelection,
  categoryState,
  idsInCategory,
  allIds,
  diffSelection,
  encodeState,
  decodeState,
} from './generate.js';
import { PRESETS, resolvePreset } from './presets.js';

const $ = (id) => document.getElementById(id);

const state = {
  selected: new Set(),
  mode: 'disallow',
  path: '/',
  comments: true,
  groupByPurpose: false,
  crawlDelay: null,
  existing: '',
};

// ── URL hash (deep-linkable) ──────────────────────────────────────────────────
function readHash() {
  const { ids, opts } = decodeState(location.hash);
  state.selected = new Set(ids);
  if (opts.mode) state.mode = opts.mode;
  if (opts.path) state.path = opts.path;
  if (opts.comments === false) state.comments = false;
  if (opts.groupByPurpose) state.groupByPurpose = true;
  if (opts.crawlDelay) state.crawlDelay = opts.crawlDelay;
}

function writeHash() {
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

function renderCrawlers() {
  const wrap = $('crawlers');
  wrap.textContent = '';
  for (const catId of Object.keys(CATEGORIES)) {
    const cat = CATEGORIES[catId];
    const inCat = idsInCategory(catId);
    if (!inCat.length) continue;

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

      const strong = document.createElement('strong');
      strong.textContent = c.ua;
      const comp = document.createElement('span');
      comp.className = 'bot-company';
      comp.textContent = c.company;
      const purpose = document.createElement('span');
      purpose.className = 'bot-purpose';
      purpose.textContent = c.purpose;

      lbl.appendChild(strong);
      lbl.appendChild(comp);
      lbl.appendChild(purpose);

      if (c.note) {
        const note = document.createElement('span');
        note.className = 'bot-note';
        note.textContent = `Note: ${c.note}`;
        lbl.appendChild(note);
      }

      const docs = document.createElement('a');
      docs.href = c.docs;
      docs.target = '_blank';
      docs.rel = 'noopener noreferrer';
      docs.className = 'bot-docs';
      docs.textContent = 'docs';

      row.appendChild(cb);
      row.appendChild(lbl);
      row.appendChild(docs);
      grid.appendChild(row);
    }

    section.appendChild(grid);
    wrap.appendChild(section);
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

function renderOutput() {
  const opts = {
    mode: state.mode,
    path: state.path,
    comments: state.comments,
    groupByPurpose: state.groupByPurpose,
    crawlDelay: state.crawlDelay,
  };
  const txt = generateRobotsTxt([...state.selected], opts);
  $('output').textContent = txt;

  const n = normalizeSelection([...state.selected]).length;
  $('count').textContent = n === 1 ? '1 crawler selected' : `${n} crawlers selected`;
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
  a.download = 'robots.txt';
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

// ── Wire up ───────────────────────────────────────────────────────────────────
function init() {
  readHash();
  renderPresets();
  renderCrawlers();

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
}

init();
