import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  generateRobotsTxt,
  normalizeSelection,
  categoryState,
  idsInCategory,
  idsForCompany,
  allIds,
  parseBlockedCrawlers,
  diffSelection,
  encodeState,
  decodeState,
  sanitizePath,
  MODES,
} from '../src/generate.js';
import { CRAWLERS } from '../data/crawlers.js';

test('empty selection produces a clear "nothing blocked" note', () => {
  const txt = generateRobotsTxt([]);
  assert.match(txt, /No AI crawlers selected/);
  assert.doesNotMatch(txt, /Disallow/);
});

test('single crawler produces a valid two-line block', () => {
  const txt = generateRobotsTxt(['gptbot'], { comments: false });
  assert.match(txt, /^User-agent: GPTBot$/m);
  assert.match(txt, /^Disallow: \/$/m);
});

test('generated block for each selected bot has a User-agent line', () => {
  const ids = ['gptbot', 'claudebot', 'ccbot'];
  const txt = generateRobotsTxt(ids, { comments: false });
  for (const id of ids) {
    const ua = CRAWLERS.find((c) => c.id === id).ua;
    assert.match(txt, new RegExp(`^User-agent: ${ua}$`, 'm'));
  }
});

test('comments on: includes the CrawlerBlock header attribution', () => {
  const txt = generateRobotsTxt(['gptbot'], { comments: true });
  assert.match(txt, /CrawlerBlock/);
  assert.match(txt, /honor system/);
});

test('comments off: no # comment lines at all', () => {
  const txt = generateRobotsTxt(['gptbot', 'ccbot'], { comments: false });
  assert.doesNotMatch(txt, /^#/m);
});

test('allow mode emits Allow instead of Disallow', () => {
  const txt = generateRobotsTxt(['gptbot'], { mode: 'allow', comments: false });
  assert.match(txt, /^Allow: \/$/m);
  assert.doesNotMatch(txt, /Disallow/);
});

test('custom path is respected', () => {
  const txt = generateRobotsTxt(['gptbot'], { path: '/private/', comments: false });
  assert.match(txt, /^Disallow: \/private\/$/m);
});

test('empty path falls back to /', () => {
  const txt = generateRobotsTxt(['gptbot'], { path: '', comments: false });
  assert.match(txt, /^Disallow: \/$/m);
});

test('crawl-delay is emitted when a positive integer', () => {
  const txt = generateRobotsTxt(['gptbot'], { crawlDelay: 10, comments: false });
  assert.match(txt, /^Crawl-delay: 10$/m);
});

test('crawl-delay is omitted for zero / negative / non-int', () => {
  for (const cd of [0, -5, 2.5, null, 'x']) {
    const txt = generateRobotsTxt(['gptbot'], { crawlDelay: cd, comments: false });
    assert.doesNotMatch(txt, /Crawl-delay/, `cd=${cd} should not emit`);
  }
});

test('grouped mode puts multiple user-agents under one Disallow', () => {
  const training = idsInCategory('training').slice(0, 3);
  const txt = generateRobotsTxt(training, { groupByPurpose: true, comments: false });
  const uaLines = txt.split('\n').filter((l) => l.startsWith('User-agent:')).length;
  const disallowLines = txt.split('\n').filter((l) => l.startsWith('Disallow:')).length;
  assert.equal(uaLines, training.length);
  assert.equal(disallowLines, 1);
});

test('non-grouped mode gives one Disallow per bot', () => {
  const ids = ['gptbot', 'claudebot', 'ccbot'];
  const txt = generateRobotsTxt(ids, { groupByPurpose: false, comments: false });
  const disallowLines = txt.split('\n').filter((l) => l.startsWith('Disallow:')).length;
  assert.equal(disallowLines, ids.length);
});

test('output has no trailing blank line', () => {
  const txt = generateRobotsTxt(['gptbot', 'ccbot']);
  assert.doesNotMatch(txt, /\n$/);
  assert.notEqual(txt[txt.length - 1], '\n');
});

test('output is deterministic and follows spec order regardless of input order', () => {
  const a = generateRobotsTxt(['ccbot', 'gptbot'], { comments: false });
  const b = generateRobotsTxt(['gptbot', 'ccbot'], { comments: false });
  assert.equal(a, b);
});

test('unknown ids are silently dropped', () => {
  const txt = generateRobotsTxt(['gptbot', 'not-a-bot'], { comments: false });
  assert.match(txt, /GPTBot/);
  assert.doesNotMatch(txt, /not-a-bot/);
});

test('normalizeSelection dedupes and drops unknowns', () => {
  const out = normalizeSelection(['gptbot', 'gptbot', 'ccbot', 'zzz']);
  assert.deepEqual(out.sort(), ['ccbot', 'gptbot'].sort());
});

test('normalizeSelection handles null / undefined', () => {
  assert.deepEqual(normalizeSelection(null), []);
  assert.deepEqual(normalizeSelection(undefined), []);
});

test('idsInCategory returns only that category', () => {
  const ids = idsInCategory('training');
  for (const id of ids) {
    assert.equal(CRAWLERS.find((c) => c.id === id).category, 'training');
  }
});

test('idsForCompany returns only that company', () => {
  const ids = idsForCompany('OpenAI');
  assert.ok(ids.includes('gptbot'));
  for (const id of ids) {
    assert.equal(CRAWLERS.find((c) => c.id === id).company, 'OpenAI');
  }
});

test('allIds returns every crawler id', () => {
  assert.equal(allIds().length, CRAWLERS.length);
});

test('categoryState: none / some / all', () => {
  const training = idsInCategory('training');
  assert.equal(categoryState([], 'training'), 'none');
  assert.equal(categoryState([training[0]], 'training'), 'some');
  assert.equal(categoryState(training, 'training'), 'all');
});

test('MODES exposes disallow and allow labels', () => {
  assert.ok(MODES.disallow);
  assert.ok(MODES.allow);
});

// ── parseBlockedCrawlers ───────────────────────────────────────────
test('parseBlockedCrawlers detects a simple blocked bot', () => {
  const robots = 'User-agent: GPTBot\nDisallow: /';
  assert.deepEqual(parseBlockedCrawlers(robots), ['gptbot']);
});

test('parseBlockedCrawlers is case-insensitive on the token', () => {
  const robots = 'user-agent: gptbot\ndisallow: /';
  assert.deepEqual(parseBlockedCrawlers(robots), ['gptbot']);
});

test('parseBlockedCrawlers ignores Disallow: empty (means allow all)', () => {
  const robots = 'User-agent: GPTBot\nDisallow:';
  assert.deepEqual(parseBlockedCrawlers(robots), []);
});

test('parseBlockedCrawlers ignores partial-path disallow', () => {
  const robots = 'User-agent: GPTBot\nDisallow: /admin';
  assert.deepEqual(parseBlockedCrawlers(robots), []);
});

test('parseBlockedCrawlers handles multiple groups', () => {
  const robots = [
    'User-agent: GPTBot',
    'Disallow: /',
    '',
    'User-agent: CCBot',
    'Disallow: /',
    '',
    'User-agent: Bingbot',
    'Disallow: /admin',
  ].join('\n');
  const out = parseBlockedCrawlers(robots).sort();
  assert.deepEqual(out, ['ccbot', 'gptbot'].sort());
});

test('parseBlockedCrawlers handles shared group (two agents, one disallow)', () => {
  const robots = 'User-agent: GPTBot\nUser-agent: CCBot\nDisallow: /';
  const out = parseBlockedCrawlers(robots).sort();
  assert.deepEqual(out, ['ccbot', 'gptbot'].sort());
});

test('parseBlockedCrawlers ignores comments and blank lines', () => {
  const robots = '# my file\n\nUser-agent: GPTBot # openai\nDisallow: / # block';
  assert.deepEqual(parseBlockedCrawlers(robots), ['gptbot']);
});

test('parseBlockedCrawlers ignores non-AI user-agents', () => {
  const robots = 'User-agent: *\nDisallow: /\n\nUser-agent: Googlebot\nDisallow: /';
  // Googlebot / * are not in our AI list
  assert.deepEqual(parseBlockedCrawlers(robots), []);
});

test('parseBlockedCrawlers handles empty / non-string input', () => {
  assert.deepEqual(parseBlockedCrawlers(''), []);
  assert.deepEqual(parseBlockedCrawlers(null), []);
  assert.deepEqual(parseBlockedCrawlers(undefined), []);
  assert.deepEqual(parseBlockedCrawlers(42), []);
});

test('parseBlockedCrawlers handles CRLF line endings', () => {
  const robots = 'User-agent: GPTBot\r\nDisallow: /\r\n';
  assert.deepEqual(parseBlockedCrawlers(robots), ['gptbot']);
});

test('round-trip: generated file parses back to its own selection', () => {
  const ids = ['gptbot', 'claudebot', 'ccbot', 'perplexitybot'];
  const txt = generateRobotsTxt(ids);
  const parsed = parseBlockedCrawlers(txt).sort();
  assert.deepEqual(parsed, [...ids].sort());
});

// ── diffSelection ──────────────────────────────────────────────────
test('diffSelection: toAdd for bots not yet in file', () => {
  const existing = 'User-agent: GPTBot\nDisallow: /';
  const d = diffSelection(['gptbot', 'ccbot'], existing);
  assert.deepEqual(d.alreadyBlocked, ['gptbot']);
  assert.deepEqual(d.toAdd, ['ccbot']);
  assert.deepEqual(d.extra, []);
});

test('diffSelection: extra flags bots blocked but not selected', () => {
  const existing = 'User-agent: GPTBot\nDisallow: /\n\nUser-agent: CCBot\nDisallow: /';
  const d = diffSelection(['gptbot'], existing);
  assert.deepEqual(d.alreadyBlocked, ['gptbot']);
  assert.deepEqual(d.toAdd, []);
  assert.deepEqual(d.extra, ['ccbot']);
});

test('diffSelection: empty existing means everything is toAdd', () => {
  const d = diffSelection(['gptbot', 'ccbot'], '');
  assert.deepEqual(d.toAdd.sort(), ['ccbot', 'gptbot'].sort());
  assert.deepEqual(d.alreadyBlocked, []);
  assert.deepEqual(d.extra, []);
});

// ── encode / decode ────────────────────────────────────────────────
test('encodeState / decodeState round-trip preserves selection', () => {
  const ids = ['gptbot', 'ccbot', 'perplexitybot'];
  const opts = { mode: 'allow', path: '/x/', comments: false, groupByPurpose: true, crawlDelay: 5 };
  const hash = encodeState(ids, opts);
  const back = decodeState('#' + hash);
  assert.deepEqual(back.ids.sort(), [...ids].sort());
  assert.equal(back.opts.mode, 'allow');
  assert.equal(back.opts.path, '/x/');
  assert.equal(back.opts.comments, false);
  assert.equal(back.opts.groupByPurpose, true);
  assert.equal(back.opts.crawlDelay, 5);
});

test('encodeState omits defaults for a compact URL', () => {
  const hash = encodeState(['gptbot'], { mode: 'disallow', path: '/', comments: true });
  assert.equal(hash, 'bots=gptbot');
});

test('decodeState tolerates junk and empty hash', () => {
  assert.deepEqual(decodeState('').ids, []);
  assert.deepEqual(decodeState('#').ids, []);
  assert.deepEqual(decodeState('#bots=,,zzz,').ids, []);
});

test('decodeState drops unknown bot ids', () => {
  const back = decodeState('#bots=gptbot,fakebot');
  assert.deepEqual(back.ids, ['gptbot']);
});

// ── path sanitisation / injection hardening ────────────────────────
test('sanitizePath keeps a normal path and forces a leading slash', () => {
  assert.equal(sanitizePath('/private/'), '/private/');
  assert.equal(sanitizePath('admin'), '/admin');
});

test('sanitizePath falls back to / for empty / whitespace / non-string', () => {
  for (const v of ['', '   ', null, undefined, 42, {}]) {
    assert.equal(sanitizePath(v), '/');
  }
});

test('sanitizePath strips inline comments and interior whitespace', () => {
  assert.equal(sanitizePath('/x # comment'), '/x');
  assert.equal(sanitizePath('/a b'), '/ab');
});

test('generateRobotsTxt cannot be newline-injected via the path', () => {
  // A crafted path (reachable through the deep-link URL hash) must not be able
  // to smuggle extra directives into the copy-pasted robots.txt.
  const evil = '/\nUser-agent: *\nDisallow: /everything';
  const txt = generateRobotsTxt(['gptbot'], { path: evil, comments: false });
  const lines = txt.split('\n');
  // Exactly one User-agent and one Disallow line — no injected group.
  assert.equal(lines.filter((l) => l.startsWith('User-agent:')).length, 1);
  assert.equal(lines.filter((l) => l.startsWith('Disallow:')).length, 1);
  assert.match(txt, /^User-agent: GPTBot$/m);
  // The smuggled tokens collapse onto the single Disallow line — they never
  // become their own directive lines.
  assert.doesNotMatch(txt, /^User-agent: \*$/m);
  assert.doesNotMatch(txt, /^Disallow: \/everything$/m);
});

test('generateRobotsTxt neutralises CR/LF and NUL in the path', () => {
  for (const evil of ['/a\r\nDisallow: /b', '/a /b', '/a /b']) {
    const txt = generateRobotsTxt(['gptbot'], { path: evil, comments: false });
    assert.equal(txt.split('\n').filter((l) => l.startsWith('Disallow:')).length, 1);
  }
});

test('generateRobotsTxt tolerates a non-string path', () => {
  const txt = generateRobotsTxt(['gptbot'], { path: 12345, comments: false });
  assert.match(txt, /^Disallow: \/$/m);
});

// ── further adversarial parsing ────────────────────────────────────
test('parseBlockedCrawlers ignores Disallow: /* (wildcard, not a full block)', () => {
  const robots = 'User-agent: GPTBot\nDisallow: /*';
  assert.deepEqual(parseBlockedCrawlers(robots), []);
});

test('parseBlockedCrawlers: Allow re-open does not un-count a real block', () => {
  const robots = 'User-agent: GPTBot\nDisallow: /\nAllow: /public';
  assert.deepEqual(parseBlockedCrawlers(robots), ['gptbot']);
});

test('generateRobotsTxt handles a huge duplicated selection quickly', () => {
  const big = Array(200000).fill('gptbot');
  const txt = generateRobotsTxt(big, { comments: false });
  // dedup + normalise => a single block
  assert.equal(txt.split('\n').filter((l) => l.startsWith('User-agent:')).length, 1);
});
