// generate.js — pure robots.txt generator & selection helpers. No DOM access.
//
// Everything here takes plain values (arrays of crawler ids, option flags) and
// returns strings/objects. That keeps it fully testable under node and means
// index.html is the only file that touches the browser.

import { CRAWLERS, CATEGORIES, crawlerById, LIST_LAST_UPDATED } from '../data/crawlers.js';

/** Directive mode for the generated block. */
export const MODES = {
  disallow: 'Block from the whole site',
  allow: 'Allow (explicit allow-list)',
};

/** Return the ids of every crawler in a category. */
export function idsInCategory(categoryId) {
  return CRAWLERS.filter((c) => c.category === categoryId).map((c) => c.id);
}

/** Return the ids of every crawler operated by a company. */
export function idsForCompany(company) {
  return CRAWLERS.filter((c) => c.company === company).map((c) => c.id);
}

/** All crawler ids. */
export function allIds() {
  return CRAWLERS.map((c) => c.id);
}

/**
 * Normalise a raw selection into a clean, de-duplicated, spec-ordered list of
 * crawler ids. Unknown ids are dropped. Order follows the CRAWLERS list so the
 * generated file is deterministic (great for diffs and git).
 */
export function normalizeSelection(ids) {
  const wanted = new Set(ids || []);
  return CRAWLERS.filter((c) => wanted.has(c.id)).map((c) => c.id);
}

/**
 * Given a selection, is a whole category fully selected? Used to render the
 * group checkboxes as checked / indeterminate / unchecked.
 * Returns 'all' | 'some' | 'none'.
 */
export function categoryState(selectedIds, categoryId) {
  const inCat = idsInCategory(categoryId);
  if (inCat.length === 0) return 'none';
  const sel = new Set(selectedIds || []);
  const hit = inCat.filter((id) => sel.has(id)).length;
  if (hit === 0) return 'none';
  if (hit === inCat.length) return 'all';
  return 'some';
}

/**
 * Sanitise a user-supplied Disallow/Allow path into a single safe token.
 *
 * A robots.txt path is copy-pasted verbatim onto a live site, so it MUST NOT be
 * able to smuggle extra directives. We strip anything that could break out of
 * the single line: CR/LF and other control chars (newline injection reachable
 * via the deep-link URL hash), inline `#` comments, and surrounding whitespace.
 * A path must start with `/`; anything else (or an empty result) falls back to
 * the safe default of blocking the whole site.
 */
export function sanitizePath(raw) {
  if (typeof raw !== 'string') return '/';
  // Cut at the first `#` (inline comment), then strip every whitespace and
  // control character. A valid path token contains none of these; allowing them
  // would let a crafted value (e.g. from the deep-link URL hash) break onto a
  // new line and inject extra robots.txt directives into the copy-pasted file.
  let out = '';
  for (const ch of raw.split('#')[0]) {
    const code = ch.codePointAt(0);
    if (code <= 0x20 || code === 0x7f) continue; // drop controls + spaces
    out += ch;
  }
  if (!out) return '/';
  if (!out.startsWith('/')) return '/' + out;
  return out;
}

const DEFAULT_OPTS = {
  mode: 'disallow', // 'disallow' | 'allow'
  path: '/', // path applied to each Disallow/Allow line
  comments: true, // include a header comment + per-bot company comment
  groupByPurpose: false, // emit one User-agent line per bot vs. group them
  includeTimestamp: false, // add a generated-on date line (off for stable diffs)
  timestamp: null, // ISO string, only used when includeTimestamp is true
  crawlDelay: null, // optional integer Crawl-delay to append to each block
};

function headerComment() {
  return [
    '# robots.txt — AI crawler rules',
    '# Generated with CrawlerBlock (https://dukotah.github.io/crawlerblock/)',
    `# Verified: ${LIST_LAST_UPDATED} — crawler list last reviewed against operator docs.`,
    '# Note: robots.txt is an honor system. Well-behaved bots obey it;',
    '# for hard enforcement, block these user-agents at your server/CDN too.',
  ];
}

/**
 * Build the robots.txt text for a selection.
 *
 * @param {string[]} ids  selected crawler ids
 * @param {object}   opts see DEFAULT_OPTS
 * @returns {string} robots.txt content (no trailing whitespace, single final \n-free)
 */
export function generateRobotsTxt(ids, opts = {}) {
  const o = { ...DEFAULT_OPTS, ...opts };
  const selected = normalizeSelection(ids);
  const directive = o.mode === 'allow' ? 'Allow' : 'Disallow';
  const path = sanitizePath(o.path);
  const lines = [];

  if (o.comments) {
    lines.push(...headerComment());
    if (o.includeTimestamp && o.timestamp) {
      lines.push(`# Generated: ${o.timestamp}`);
    }
    lines.push('');
  }

  if (selected.length === 0) {
    lines.push('# No AI crawlers selected — nothing is blocked.');
    return lines.join('\n');
  }

  if (o.groupByPurpose) {
    // Group selected bots under one User-agent stanza per category, in the
    // canonical category order.
    for (const catId of Object.keys(CATEGORIES)) {
      const catIds = selected.filter((id) => crawlerById(id).category === catId);
      if (catIds.length === 0) continue;
      if (o.comments) lines.push(`# ${CATEGORIES[catId].label}`);
      for (const id of catIds) {
        const c = crawlerById(id);
        lines.push(`User-agent: ${c.ua}`);
      }
      lines.push(`${directive}: ${path}`);
      if (Number.isInteger(o.crawlDelay) && o.crawlDelay > 0) {
        lines.push(`Crawl-delay: ${o.crawlDelay}`);
      }
      lines.push('');
    }
  } else {
    // One clean block per bot (most readable, most common in the wild).
    for (const id of selected) {
      const c = crawlerById(id);
      if (o.comments) lines.push(`# ${c.name} — ${c.company}`);
      lines.push(`User-agent: ${c.ua}`);
      lines.push(`${directive}: ${path}`);
      if (Number.isInteger(o.crawlDelay) && o.crawlDelay > 0) {
        lines.push(`Crawl-delay: ${o.crawlDelay}`);
      }
      lines.push('');
    }
  }

  // Trim the single trailing blank line we always leave after the last block.
  while (lines.length && lines[lines.length - 1] === '') lines.pop();
  return lines.join('\n');
}

/**
 * Extract the set of AI-crawler user-agent tokens that an EXISTING robots.txt
 * already blocks (i.e. has a User-agent line for AND a Disallow: / for). This
 * is used by the diff view. Matching is case-insensitive on the UA token.
 *
 * Returns an array of crawler ids from our known list that are already blocked.
 */
export function parseBlockedCrawlers(robotsText) {
  if (!robotsText || typeof robotsText !== 'string') return [];
  const lines = robotsText.split(/\r?\n/);
  const uaToId = new Map(CRAWLERS.map((c) => [c.ua.toLowerCase(), c.id]));

  // A robots.txt "group" is: one or more consecutive User-agent lines followed
  // by rule lines, until the next User-agent line after a rule appears.
  const blocked = new Set();
  let currentAgents = [];
  let expectingAgents = true; // are we still collecting User-agent lines?

  const flushIfBlocked = (isBlock) => {
    if (isBlock) {
      for (const ua of currentAgents) {
        const id = uaToId.get(ua);
        if (id) blocked.add(id);
      }
    }
  };

  let groupBlocks = false;
  for (const raw of lines) {
    const line = raw.replace(/#.*$/, '').trim();
    if (!line) continue;
    const m = /^([A-Za-z-]+)\s*:\s*(.*)$/.exec(line);
    if (!m) continue;
    const field = m[1].toLowerCase();
    const value = m[2].trim();

    if (field === 'user-agent') {
      if (!expectingAgents) {
        // starting a NEW group — flush the previous one
        flushIfBlocked(groupBlocks);
        currentAgents = [];
        groupBlocks = false;
        expectingAgents = true;
      }
      currentAgents.push(value.toLowerCase());
    } else {
      expectingAgents = false;
      if (field === 'disallow' && (value === '/' || value === '')) {
        // Disallow: /  → full block. (Disallow: <empty> means "allow all",
        // so that does NOT count as a block.)
        if (value === '/') groupBlocks = true;
      }
    }
  }
  flushIfBlocked(groupBlocks);
  return CRAWLERS.filter((c) => blocked.has(c.id)).map((c) => c.id);
}

/**
 * Diff a desired selection against what an existing robots.txt already blocks.
 * @returns {{alreadyBlocked:string[], toAdd:string[], extra:string[]}}
 *   alreadyBlocked — ids in the selection that are already blocked (no change)
 *   toAdd          — ids in the selection not yet blocked (the tool will add)
 *   extra          — ids blocked in the file but NOT in the current selection
 */
export function diffSelection(selectedIds, existingRobotsText) {
  const selected = new Set(normalizeSelection(selectedIds));
  const existing = new Set(parseBlockedCrawlers(existingRobotsText));
  const order = (ids) => CRAWLERS.filter((c) => ids.has(c.id)).map((c) => c.id);
  const alreadyBlocked = new Set([...selected].filter((id) => existing.has(id)));
  const toAdd = new Set([...selected].filter((id) => !existing.has(id)));
  const extra = new Set([...existing].filter((id) => !selected.has(id)));
  return {
    alreadyBlocked: order(alreadyBlocked),
    toAdd: order(toAdd),
    extra: order(extra),
  };
}

/**
 * Build the two-line robots.txt block for a single crawler — the copy-paste
 * answer to "how to block <bot>". Used by the per-crawler explainer cards.
 */
export function robotsLineFor(id) {
  const c = crawlerById(id);
  if (!c) return '';
  return `User-agent: ${c.ua}\nDisallow: /`;
}

/**
 * A short, deterministic "How to block <name>" explainer for a single crawler —
 * the per-bot landing content behind each #<id> deep anchor. Returns plain
 * strings (no HTML) so it is testable and the DOM layer decides how to render.
 *
 * @returns {{ id, ua, name, company, heading, paragraph, robotsLine, confidence,
 *             lastVerified, note, docs } | null}
 */
export function explainerFor(id) {
  const c = crawlerById(id);
  if (!c) return null;
  const conf =
    c.confidence === 'speculative'
      ? 'This token is legacy or seen-in-the-wild rather than clearly current operator documentation, so treat it as best-effort coverage.'
      : 'This is an operator-documented user-agent token verified against its own docs.';
  return {
    id: c.id,
    ua: c.ua,
    name: c.name,
    company: c.company,
    heading: `How to block ${c.name}`,
    paragraph: `${c.name} is run by ${c.company}. ${c.purpose} ${conf}`,
    robotsLine: robotsLineFor(id),
    confidence: c.confidence === 'speculative' ? 'speculative' : 'verified',
    lastVerified: c.lastVerified || null,
    note: c.note || null,
    docs: c.docs,
  };
}

/**
 * Encode a selection + options into a compact, URL-hash-safe string so the tool
 * is deep-linkable ("share your exact blocklist").
 */
export function encodeState(ids, opts = {}) {
  const p = new URLSearchParams();
  const sel = normalizeSelection(ids);
  if (sel.length) p.set('bots', sel.join(','));
  if (opts.mode && opts.mode !== 'disallow') p.set('mode', opts.mode);
  if (opts.path && opts.path !== '/') p.set('path', opts.path);
  if (opts.comments === false) p.set('c', '0');
  if (opts.groupByPurpose) p.set('g', '1');
  if (Number.isInteger(opts.crawlDelay) && opts.crawlDelay > 0) {
    p.set('cd', String(opts.crawlDelay));
  }
  return p.toString();
}

/** Inverse of encodeState. Robust to junk. */
export function decodeState(hash) {
  const clean = (hash || '').replace(/^#/, '');
  const p = new URLSearchParams(clean);
  const ids = (p.get('bots') || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const opts = {};
  if (p.get('mode') === 'allow') opts.mode = 'allow';
  if (p.get('path')) opts.path = p.get('path');
  if (p.get('c') === '0') opts.comments = false;
  if (p.get('g') === '1') opts.groupByPurpose = true;
  const cd = parseInt(p.get('cd'), 10);
  if (Number.isInteger(cd) && cd > 0) opts.crawlDelay = cd;
  return { ids: normalizeSelection(ids), opts };
}
