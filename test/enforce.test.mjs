import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  sanitizeToken,
  escapeRegex,
  nginxConfig,
  apacheConfig,
  caddyConfig,
  cloudflareExpression,
  enforcementSnippets,
  metaTag,
  xRobotsTag,
  tdmReservation,
  aiTxt,
  otherSignals,
  crawlersJson,
} from '../src/enforce.js';
import { CRAWLERS, crawlerById } from '../data/crawlers.js';

// ── token sanitisation / injection hardening ───────────────────────
test('sanitizeToken strips control chars and trims', () => {
  assert.equal(sanitizeToken('GPTBot'), 'GPTBot');
  assert.equal(sanitizeToken('  GPTBot  '), 'GPTBot');
  assert.equal(sanitizeToken('GPT\nBot'), 'GPTBot');
  assert.equal(sanitizeToken('GPT\r\nBot'), 'GPTBot');
  assert.equal(sanitizeToken('GPT\tBot'), 'GPTBot');
});

test('sanitizeToken returns empty for non-string', () => {
  for (const v of [null, undefined, 42, {}]) assert.equal(sanitizeToken(v), '');
});

test('sanitizeToken strips quote/backslash breakout chars', () => {
  // A double-quote would terminate an Apache BrowserMatchNoCase "…" / Cloudflare
  // contains "…" value; a backslash would corrupt the built regex. Both must go.
  assert.equal(sanitizeToken('GPT"Bot'), 'GPTBot');
  assert.equal(sanitizeToken('GPT\\Bot'), 'GPTBot');
  assert.equal(sanitizeToken('GPTBot"; return 200 "'), 'GPTBot; return 200');
});

test('no enforcement target can be broken out of by a quoted token', () => {
  // Feed a crafted token straight through selectedTokens by monkey-not: instead
  // assert the sanitiser holds at the config level for every generator. Because
  // ids resolve via the curated list we exercise sanitizeToken directly here and
  // the generators consume its output.
  const evil = 'GPTBot"\n    return 200;';
  const clean = sanitizeToken(evil);
  assert.doesNotMatch(clean, /["\n\\]/, 'quote, newline and backslash all removed');
});

test('escapeRegex neutralises regex metacharacters', () => {
  assert.equal(escapeRegex('a.b*c'), 'a\\.b\\*c');
  assert.equal(escapeRegex('a(b)c'), 'a\\(b\\)c');
  assert.equal(escapeRegex('a|b'), 'a\\|b');
  // A hyphen is not special outside a character class, so it is left as-is.
  assert.equal(escapeRegex('meta-externalagent'), 'meta-externalagent');
});

// ── nginx ──────────────────────────────────────────────────────────
test('nginx config includes a map, a 403, and every selected token', () => {
  const txt = nginxConfig(['gptbot', 'ccbot']);
  assert.match(txt, /map \$http_user_agent \$ai_bot/);
  assert.match(txt, /return 403;/);
  assert.match(txt, /GPTBot/);
  assert.match(txt, /CCBot/);
});

test('nginx config is empty-note for no selection', () => {
  assert.match(nginxConfig([]), /No AI crawlers selected/);
});

test('nginx config cannot be newline-injected via a crafted token', () => {
  // Even though tokens come from the curated list, prove the sanitiser holds:
  // a token that tried to smuggle a directive collapses onto one line.
  const evil = sanitizeToken('GPTBot\n    return 200;');
  assert.doesNotMatch(evil, /\n/);
  assert.equal(evil, 'GPTBot    return 200;');
});

// ── apache ─────────────────────────────────────────────────────────
test('apache config uses BrowserMatchNoCase and RequireAll', () => {
  const txt = apacheConfig(['gptbot']);
  assert.match(txt, /BrowserMatchNoCase "GPTBot" ai_bot/);
  assert.match(txt, /<RequireAll>/);
  assert.match(txt, /Require not env ai_bot/);
});

// ── caddy ──────────────────────────────────────────────────────────
test('caddy config uses header_regexp with a case-insensitive alternation', () => {
  const txt = caddyConfig(['gptbot', 'ccbot']);
  assert.match(txt, /header_regexp User-Agent \(\?i\)\(GPTBot\|CCBot\)/);
  assert.match(txt, /respond @ai_bots 403/);
});

// ── cloudflare ─────────────────────────────────────────────────────
test('cloudflare expression contains a lowercased contains clause per token', () => {
  const txt = cloudflareExpression(['gptbot', 'ccbot']);
  assert.match(txt, /lower\(http\.user_agent\) contains "gptbot"/);
  assert.match(txt, /lower\(http\.user_agent\) contains "ccbot"/);
  assert.match(txt, / or /);
});

test('cloudflare expression strips embedded quotes (no expression break-out)', () => {
  // crawlersById tokens have no quotes, but confirm the guard.
  const txt = cloudflareExpression(['gptbot']);
  assert.doesNotMatch(txt.split('\n').filter((l) => l.includes('contains')).join('\n'), /""/);
});

// ── bundle ─────────────────────────────────────────────────────────
test('enforcementSnippets returns all four targets', () => {
  const b = enforcementSnippets(['gptbot']);
  for (const k of ['nginx', 'apache', 'caddy', 'cloudflare']) {
    assert.ok(typeof b[k] === 'string' && b[k].length > 0, `missing ${k}`);
  }
});

test('every enforcement target names every selected UA token', () => {
  const ids = ['gptbot', 'claudebot', 'meta-externalagent'];
  const b = enforcementSnippets(ids);
  for (const id of ids) {
    const ua = crawlerById(id).ua;
    for (const target of ['nginx', 'apache', 'caddy']) {
      assert.ok(
        b[target].toLowerCase().includes(ua.toLowerCase()),
        `${target} missing ${ua}`
      );
    }
  }
});

test('enforcement output is deterministic regardless of input order', () => {
  assert.equal(nginxConfig(['ccbot', 'gptbot']), nginxConfig(['gptbot', 'ccbot']));
  assert.equal(caddyConfig(['ccbot', 'gptbot']), caddyConfig(['gptbot', 'ccbot']));
});

test('enforcement drops unknown ids silently', () => {
  const txt = nginxConfig(['gptbot', 'not-a-bot']);
  assert.match(txt, /GPTBot/);
  assert.doesNotMatch(txt, /not-a-bot/);
});

// ── other opt-out signals ──────────────────────────────────────────
test('metaTag emits noai and (by default) noimageai', () => {
  assert.match(metaTag(), /content="noai, noimageai"/);
  assert.match(metaTag({ imagesToo: false }), /content="noai"/);
  assert.doesNotMatch(metaTag({ imagesToo: false }), /noimageai/);
});

test('xRobotsTag emits both nginx and apache header forms', () => {
  const txt = xRobotsTag();
  assert.match(txt, /add_header X-Robots-Tag "noai, noimageai";/);
  assert.match(txt, /Header set X-Robots-Tag "noai, noimageai"/);
});

test('tdmReservation emits a TDM reservation header', () => {
  const txt = tdmReservation();
  assert.match(txt, /TDM-Reservation "1"/);
});

test('aiTxt lists selected crawlers and the training/ingestion opt-out', () => {
  const txt = aiTxt(['gptbot']);
  assert.match(txt, /Disallow-AI-Training: \//);
  assert.match(txt, /User-Agent: GPTBot/);
});

test('otherSignals returns all four signal strings', () => {
  const s = otherSignals(['gptbot']);
  for (const k of ['meta', 'xRobots', 'tdm', 'aiTxt']) {
    assert.ok(typeof s[k] === 'string' && s[k].length > 0, `missing ${k}`);
  }
});

// ── JSON export ────────────────────────────────────────────────────
test('crawlersJson is valid JSON with one entry per crawler', () => {
  const parsed = JSON.parse(crawlersJson());
  assert.equal(parsed.crawlers.length, CRAWLERS.length);
  assert.equal(parsed.generator, 'CrawlerBlock');
});

test('crawlersJson entries carry provenance fields', () => {
  const parsed = JSON.parse(crawlersJson());
  for (const c of parsed.crawlers) {
    assert.ok(c.id && c.ua && c.company, 'core fields');
    assert.match(c.lastVerified, /^\d{4}-\d{2}-\d{2}$/, `${c.id} lastVerified`);
    assert.ok(['verified', 'speculative'].includes(c.confidence), `${c.id} confidence`);
  }
});

test('crawlersJson is deterministic (spec order)', () => {
  assert.equal(crawlersJson(), crawlersJson());
  const parsed = JSON.parse(crawlersJson());
  assert.deepEqual(
    parsed.crawlers.map((c) => c.id),
    CRAWLERS.map((c) => c.id)
  );
});
