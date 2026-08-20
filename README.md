# CrawlerBlock

**Pick which AI crawlers to block — GPTBot, ClaudeBot, PerplexityBot, Google-Extended, CCBot and 25+ more — then generate `robots.txt` PLUS real server/CDN enforcement (nginx, Apache, Caddy, Cloudflare WAF) and the wider opt-out signals, all from one selection. No account, no guesswork.**

Live demo: **https://dukotah.github.io/crawlerblock/**

AI scrapers exploded onto the web faster than anyone published their user-agent strings. Blocking them today means hunting through a dozen separate company docs, and the standard `robots.txt` generators still don't include a single AI bot. CrawlerBlock is a focused, zero-friction tool that consolidates the whole curated list, timestamps every entry so you can trust it, explains what each crawler actually does, and hands you not just a correct `robots.txt` but the **actual server/CDN rules that stop bots which ignore it**.

## Features

- **25+ curated AI crawlers, each with a verified date** — OpenAI (GPTBot, OAI-SearchBot, ChatGPT-User), Anthropic (ClaudeBot, Claude-User, Claude-SearchBot), Google (Google-Extended, GoogleOther), Apple (Applebot-Extended), Perplexity, Common Crawl (CCBot), ByteDance (Bytespider), Meta, Amazon, Cohere, Mistral, DuckDuckGo, You.com and more. Every entry carries a **`lastVerified` date** (re-checked against the operator's own docs), and legacy/seen-in-the-wild tokens are marked **`speculative`** instead of being presented with false confidence.
- **Real server / CDN enforcement, not just robots.txt** — from the *same* selection, generate copy/download output for **nginx** (user-agent `map` → `403`), **Apache/.htaccess** (`BrowserMatchNoCase` + `RequireAll`), **Caddy** (`header_regexp` → 403), and a **Cloudflare WAF** custom-rule expression. This is the layer that actually stops a bot that ignores the polite file.
- **The wider opt-out ecosystem** — also emits a `noai`/`noimageai` **meta tag**, an **`X-Robots-Tag`** response header, an EU DSM Art. 4 **TDM reservation header**, and an **`ai.txt`** stub. (A Dec 2025 German ruling, *Kneschke v. LAION*, made machine-readable multi-signal opt-out legally load-bearing in the EU.)
- **Per-crawler deep anchors + explainers** — every bot has a stable `#gptbot`-style permalink with a short "How to block GPTBot" explainer, so "how do I block X" discussions can link straight to it.
- **Machine-readable JSON export** — the whole curated list is published as [`crawlers.json`](crawlers.json), so it's citable and automatable the way a crawler database is.
- **Search, company filter, and category/company quick-add chips** — filter 25+ crawlers by name or company, or add a whole group in one click. Category/company chips **auto-cover any future bot** added to that group.
- **One-click presets** — *Block everything*, *Training only*, *Assistants only*, *Opt out of AI but keep search*, or *Block the big four*.
- **Live robots.txt fetch for the diff** — type your domain and CrawlerBlock tries to pull `/robots.txt` (with an honest CORS fallback to the paste box) and shows exactly what will be added, what's already blocked, and what's blocked that you didn't select.
- **Tunable output** — `Disallow` vs `Allow`, custom path, optional `Crawl-delay`, comments on/off, and one-block-per-bot vs. grouped stanzas.
- **Deep-linkable** — your exact blocklist is encoded in the URL so you can share it.
- **Hardened against injection** — every user-agent token and path is sanitised (CR/LF and control chars stripped, regex metacharacters escaped) so a crafted deep-link can't break out of a robots.txt line or a server-config directive.
- **100% local & private, zero dependencies** — a static page with no backend, no build step. Nothing you select or paste ever leaves your browser. Core logic is pure ES modules under `src/` that run under `node --test`.

## How it works

`robots.txt` is a plain-text file at the root of your site (`https://yoursite.com/robots.txt`) that tells crawlers where they may go. A block is two lines:

```
User-agent: GPTBot
Disallow: /
```

CrawlerBlock keeps the exact user-agent token for every known AI crawler, so you don't have to find them yourself, and assembles a deterministic, well-commented file from your selection.

**Important:** `robots.txt` is an honor system. Well-behaved crawlers obey it; it is not a firewall. That's why CrawlerBlock generates **server and CDN enforcement from the same selection** — an nginx user-agent `map` that returns `403`, an Apache `.htaccess` rule, a Caddy snippet, and a Cloudflare WAF expression — which actually stop bots that ignore the polite file. The curated list lives in [`data/crawlers.js`](data/crawlers.js) with a `lastVerified` date on every entry; PRs adding new bots (with a fresh verified date) are welcome.

## Project layout

- `index.html` — the full tool UI (the only file that touches the DOM).
- `src/generate.js` — pure `robots.txt` generation, parsing, diffing, per-bot explainers, and URL state.
- `src/enforce.js` — pure server/CDN enforcement snippets (nginx, Apache, Caddy, Cloudflare WAF), the wider opt-out signals (noai meta, X-Robots-Tag, TDM header, ai.txt), and the `crawlers.json` export — all from the same selection.
- `src/presets.js` — one-click presets plus category/company quick-add chips that auto-cover future bots.
- `src/app.js` — thin DOM glue that imports the pure modules.
- `data/crawlers.js` — the curated AI crawler list, each entry stamped with `added` / `lastVerified` / `confidence`.
- `crawlers.json` — the machine-readable export (kept in sync with `crawlersJson()`).
- `test/*.test.mjs` — the test suite.

## Run tests locally

```
node --test
```

## What's new in 2.0

CrawlerBlock v1 generated a great `robots.txt` but stopped exactly where its audience's real pain begins. v2 turns it from "nicer robots.txt generator" into "the one place you go to actually lock AI scrapers out":

- **Multi-target enforcement output.** From the same crawler selection, generate nginx / Apache / Caddy / Cloudflare-WAF rules that return `403` — the layer that stops bots which ignore `robots.txt`. (`src/enforce.js`)
- **Visible provenance.** Every crawler now carries `added` / `lastVerified` dates and a `verified`/`speculative` confidence flag, rendered as a per-bot badge and a "list last updated" line, and stamped as a `# Verified:` comment in generated files.
- **Data-quality fixes.** `anthropic-ai` and `Claude-Web` are now flagged `speculative` with a note; `GoogleOther` is re-categorised off *training* to match Google's own "generic crawler" description; docs URLs that pointed at bare company homepages now point at the actual bot docs.
- **The wider opt-out ecosystem.** `noai`/`noimageai` meta tag, `X-Robots-Tag` header, an EU DSM Art. 4 TDM reservation header, and an `ai.txt` stub — generated from the same selection.
- **Per-crawler deep anchors + explainers** (`#gptbot`-style permalinks with a short "How to block X" write-up) and a machine-readable **`crawlers.json`** export + OG image for the backlink/SEO thesis.
- **Search box, company filter, and category/company quick-add chips** so "block just OpenAI and Anthropic" is two clicks, and group chips auto-cover future bots.
- **Live `robots.txt` fetch** for the diff (type your domain; honest CORS fallback to the paste box).

All new logic is pure, DOM-free, injection-hardened ES modules under `src/`, covered by the test suite, with zero new dependencies.

## License

MIT © 2026 Dukotah
