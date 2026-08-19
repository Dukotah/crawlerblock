# CrawlerBlock

**Pick which AI crawlers to block — GPTBot, ClaudeBot, PerplexityBot, Google-Extended, CCBot and 25+ more — and generate a ready-to-paste `robots.txt` in one click. No account, no guesswork.**

Live demo: **https://dukotah.github.io/crawlerblock/**

AI scrapers exploded onto the web faster than anyone published their user-agent strings. Blocking them today means hunting through a dozen separate company docs, and the standard `robots.txt` generators still don't include a single AI bot. CrawlerBlock is a focused, zero-friction tool that consolidates the whole list, explains what each crawler actually does, and hands you a correct `robots.txt` you can paste straight into your site.

## Features

- **25+ curated AI crawlers** — OpenAI (GPTBot, OAI-SearchBot, ChatGPT-User), Anthropic (ClaudeBot, Claude-User, Claude-SearchBot), Google (Google-Extended, GoogleOther), Apple (Applebot-Extended), Perplexity, Common Crawl (CCBot), ByteDance (Bytespider), Meta, Amazon, Cohere, Mistral, DuckDuckGo, You.com and more — each with company, purpose, and a link to official docs.
- **One-click presets** — *Block everything*, *Training only*, *Assistants only*, *Opt out of AI but keep search*, or *Block the big four*.
- **Grouped, explained checkboxes** — organized by what the crawler is for (training vs. live assistant answers vs. search-control tokens) so you know what you're turning off.
- **Instant `robots.txt`** — copy to clipboard or download the file directly.
- **Diff against your existing file** — paste your current `robots.txt` and see exactly what will be added, what's already blocked, and what's blocked that you didn't select.
- **Tunable output** — `Disallow` vs `Allow`, custom path, optional `Crawl-delay`, comments on/off, and one-block-per-bot vs. grouped stanzas.
- **Deep-linkable** — your exact blocklist is encoded in the URL so you can share it.
- **100% local & private** — a static page with no backend. Nothing you select or paste ever leaves your browser. No account, no tracking, no dependencies.

## How it works

`robots.txt` is a plain-text file at the root of your site (`https://yoursite.com/robots.txt`) that tells crawlers where they may go. A block is two lines:

```
User-agent: GPTBot
Disallow: /
```

CrawlerBlock keeps the exact user-agent token for every known AI crawler, so you don't have to find them yourself, and assembles a deterministic, well-commented file from your selection.

**Important:** `robots.txt` is an honor system. Well-behaved crawlers obey it; it is not a firewall. For hard enforcement, also block these user-agents at your web server or CDN. CrawlerBlock's job is to get the polite-web part exactly right — and to keep the crawler list current (it lives in [`data/crawlers.js`](data/crawlers.js); PRs adding new bots are welcome).

## Project layout

- `index.html` — the full tool UI (the only file that touches the DOM).
- `src/generate.js` — pure `robots.txt` generation, parsing, diffing, and URL state.
- `src/presets.js` — one-click preset definitions.
- `src/app.js` — thin DOM glue that imports the pure modules.
- `data/crawlers.js` — the curated AI crawler list.
- `test/*.test.mjs` — the test suite.

## Run tests locally

```
node --test
```

## License

MIT © 2026 Dukotah
