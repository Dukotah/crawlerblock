// enforce.js — pure, DOM-free generators for SERVER/CDN enforcement snippets and
// the broader "opt-out signals" ecosystem, built from the SAME crawler selection
// the robots.txt generator uses.
//
// robots.txt is an honor system; the snippets here are what actually stop a bot
// that ignores it. Every function takes plain crawler ids and returns a string,
// so the whole module is testable under node and never touches the browser.
//
// SECURITY: the user-agent tokens come from the curated list (not user input),
// but a crafted deep-link could in principle carry junk. We still defensively
// sanitise every token that lands inside a config line so nothing can break out
// of the intended context (newline injection into an nginx/Apache config, a
// broken-out regex, an unterminated header value, etc.). This mirrors the
// newline-injection hardening in generate.js's sanitizePath.

import { CRAWLERS, crawlerById } from '../data/crawlers.js';
import { normalizeSelection } from './generate.js';

const SITE = 'https://dukotah.github.io/crawlerblock/';

/**
 * Sanitise a user-agent token for safe embedding in a server config / header.
 * Strips CR/LF and other control chars (so it can never start a new config
 * line) AND the two characters that could break out of a quoted directive
 * value: the double-quote (ends the string in Apache `BrowserMatchNoCase "…"`,
 * Caddy, nginx `add_header`, Cloudflare `contains "…"`) and the backslash (a
 * literal `\` would corrupt the regex we build in escapeRegex, and has no
 * legitimate place in a real UA token). Collapses to a single trimmed token.
 * Returns '' for junk. Real curated tokens never contain these characters, so
 * this is pure defense-in-depth against a crafted deep-link or a future bad PR.
 */
export function sanitizeToken(raw) {
  if (typeof raw !== 'string') return '';
  let out = '';
  for (const ch of raw) {
    const code = ch.codePointAt(0);
    if (code < 0x20 || code === 0x7f) continue; // drop all control chars incl. CR/LF/TAB
    if (ch === '"' || ch === '\\') continue; // drop quote/backslash breakout chars
    out += ch;
  }
  return out.trim();
}

/**
 * Escape a token for use inside a regular expression (nginx map, Apache
 * BrowserMatch, Caddy header_regexp, Cloudflare `contains`/regex). Runs
 * sanitizeToken first.
 */
export function escapeRegex(raw) {
  return sanitizeToken(raw).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** The sanitised, spec-ordered UA tokens for a selection. */
function selectedTokens(ids) {
  return normalizeSelection(ids)
    .map((id) => sanitizeToken(crawlerById(id).ua))
    .filter(Boolean);
}

// ── Server / CDN enforcement ───────────────────────────────────────────────

/**
 * nginx: a `map` on $http_user_agent that flags AI bots, plus the `if` that
 * returns 403. Goes in the http{} block (map) and server/location (if).
 */
export function nginxConfig(ids) {
  const toks = selectedTokens(ids);
  if (!toks.length) return '# No AI crawlers selected — nothing to block.';
  const rows = toks
    .map((t) => `    "~*${escapeRegex(t)}"  1;`)
    .join('\n');
  return [
    '# nginx — return 403 to selected AI crawlers by User-Agent.',
    `# Generated with CrawlerBlock (${SITE})`,
    '# Place the map in the http{} block; the check in server{} or location{}.',
    '',
    'map $http_user_agent $ai_bot {',
    '    default 0;',
    rows,
    '}',
    '',
    'server {',
    '    # ... your existing config ...',
    '    if ($ai_bot) {',
    '        return 403;',
    '    }',
    '}',
  ].join('\n');
}

/**
 * Apache / .htaccess: BrowserMatchNoCase to tag the bot, then deny. Works on
 * Apache 2.4 (Require) and falls back cleanly.
 */
export function apacheConfig(ids) {
  const toks = selectedTokens(ids);
  if (!toks.length) return '# No AI crawlers selected — nothing to block.';
  const matches = toks
    .map((t) => `BrowserMatchNoCase "${escapeRegex(t)}" ai_bot`)
    .join('\n');
  return [
    '# Apache 2.4 (.htaccess or vhost) — 403 selected AI crawlers.',
    `# Generated with CrawlerBlock (${SITE})`,
    '',
    matches,
    '',
    '<RequireAll>',
    '    Require all granted',
    '    Require not env ai_bot',
    '</RequireAll>',
  ].join('\n');
}

/**
 * Caddy (Caddyfile): match the User-Agent header with a regex and respond 403.
 */
export function caddyConfig(ids) {
  const toks = selectedTokens(ids);
  if (!toks.length) return '# No AI crawlers selected — nothing to block.';
  // One alternation regex, case-insensitive.
  const alt = toks.map((t) => escapeRegex(t)).join('|');
  return [
    '# Caddy (Caddyfile) — 403 selected AI crawlers.',
    `# Generated with CrawlerBlock (${SITE})`,
    '',
    'yoursite.com {',
    '\t@ai_bots header_regexp User-Agent (?i)(' + alt + ')',
    '\trespond @ai_bots 403',
    '\t# ... your existing site config ...',
    '}',
  ].join('\n');
}

/**
 * Cloudflare WAF: a firewall/custom-rule expression that matches the selected
 * UA tokens. Paste into a "Block" custom rule expression editor.
 */
export function cloudflareExpression(ids) {
  const toks = selectedTokens(ids);
  if (!toks.length) return '# No AI crawlers selected — nothing to block.';
  const clauses = toks
    .map((t) => `(lower(http.user_agent) contains "${sanitizeToken(t).toLowerCase().replace(/"/g, '')}")`)
    .join(' or ');
  return [
    '# Cloudflare — WAF custom rule expression. Action: Block.',
    `# Generated with CrawlerBlock (${SITE})`,
    '# Dashboard: Security > WAF > Custom rules > Create rule, paste as the expression.',
    '',
    clauses,
  ].join('\n');
}

// ── Broader opt-out signals ────────────────────────────────────────────────
//
// The Dec 2025 Kneschke v. LAION ruling in Germany made machine-readable,
// multi-signal opt-out legally load-bearing in the EU, so a robots.txt-only
// answer now reads as thin. These are short, clearly-labelled, and generated
// deterministically from the same intent.

/**
 * HTML <meta> tags: noai / noimageai (the widely-recognised generative-AI
 * opt-out). `imagesToo` adds noimageai.
 */
export function metaTag({ imagesToo = true } = {}) {
  const content = imagesToo ? 'noai, noimageai' : 'noai';
  return [
    '<!-- Machine-readable AI opt-out. Place in <head>. -->',
    `<meta name="robots" content="${content}">`,
  ].join('\n');
}

/**
 * X-Robots-Tag HTTP response header carrying the same opt-out. Emitted for both
 * nginx (add_header) and Apache (Header set) so it drops straight in.
 */
export function xRobotsTag({ imagesToo = true } = {}) {
  const value = imagesToo ? 'noai, noimageai' : 'noai';
  return [
    '# X-Robots-Tag HTTP header — AI opt-out at the response level.',
    '',
    '# nginx (server/location block):',
    `add_header X-Robots-Tag "${value}";`,
    '',
    '# Apache (.htaccess / vhost):',
    `Header set X-Robots-Tag "${value}"`,
  ].join('\n');
}

/**
 * A TDM (Text & Data Mining) reservation header per the EU DSM Directive Art. 4,
 * the signal the Kneschke v. LAION ruling turned on. `1` reserves rights (opt
 * out of TDM); `0` would grant them.
 */
export function tdmReservation() {
  return [
    '# TDM·AI Reservation Protocol (EU DSM Directive Art. 4 opt-out).',
    '# Send this HTTP response header to reserve text-and-data-mining rights.',
    '',
    '# nginx:',
    'add_header TDM-Reservation "1";',
    '',
    '# Apache:',
    'Header set TDM-Reservation "1"',
  ].join('\n');
}

/**
 * An ai.txt / llms.txt style stub declaring AI-usage preferences. Not a formal
 * standard yet, but requested by several crawlers and by the openshadow-style
 * guides. Lists the selected bots as disallowed.
 */
export function aiTxt(ids) {
  const toks = selectedTokens(ids);
  const lines = [
    '# ai.txt — AI usage preferences for this site.',
    `# Generated with CrawlerBlock (${SITE})`,
    '# Serve at https://yoursite.com/ai.txt (mirrors your robots.txt intent).',
    '',
    'User-Agent: *',
    'Disallow-AI-Training: /',
    'Disallow-AI-Ingestion: /',
  ];
  if (toks.length) {
    lines.push('', '# Explicitly named crawlers:');
    for (const t of toks) lines.push(`User-Agent: ${t}`, 'Disallow: /');
  }
  return lines.join('\n');
}

/**
 * The complete set of "other opt-out signals" as a labelled bundle, for the UI
 * to render as tabs. Deterministic given the same selection/options.
 */
export function otherSignals(ids, opts = {}) {
  const imagesToo = opts.imagesToo !== false;
  return {
    meta: metaTag({ imagesToo }),
    xRobots: xRobotsTag({ imagesToo }),
    tdm: tdmReservation(),
    aiTxt: aiTxt(ids),
  };
}

/**
 * The complete server/CDN enforcement bundle, for the UI to render as tabs.
 */
export function enforcementSnippets(ids) {
  return {
    nginx: nginxConfig(ids),
    apache: apacheConfig(ids),
    caddy: caddyConfig(ids),
    cloudflare: cloudflareExpression(ids),
  };
}

/**
 * The curated list exported as a stable, machine-readable JSON string — the
 * Dark-Visitors-style "the list is the product" export. Pretty-printed and
 * deterministic (spec order) so it is diff-friendly and citable.
 */
export function crawlersJson() {
  const payload = {
    source: SITE,
    generator: 'CrawlerBlock',
    crawlers: CRAWLERS.map((c) => ({
      id: c.id,
      ua: c.ua,
      name: c.name,
      company: c.company,
      category: c.category,
      purpose: c.purpose,
      docs: c.docs,
      added: c.added || null,
      lastVerified: c.lastVerified || null,
      confidence: c.confidence === 'speculative' ? 'speculative' : 'verified',
      note: c.note || null,
    })),
  };
  return JSON.stringify(payload, null, 2);
}
