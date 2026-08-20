// crawlers.js — the curated list of AI crawler user-agents. Pure data, no DOM.
//
// This bundled list is CrawlerBlock's core asset. Each entry:
//   id           — stable slug, used in URLs, tests, and the on-disk category files.
//   ua           — the EXACT user-agent token you put after `User-agent:` in robots.txt.
//   name         — human-facing name.
//   company      — who operates the crawler.
//   category     — one of the CATEGORIES ids below (drives the grouped checkboxes).
//   purpose      — what the crawler is used for (training / search answers / etc.).
//   docs         — official documentation URL for the crawler (verifiability).
//   added        — ISO date (YYYY-MM-DD) the entry first landed in the list.
//   lastVerified — ISO date (YYYY-MM-DD) the token + docs were last re-checked
//                  against the operator's own documentation. Rendered as a badge
//                  and emitted as a `# Verified:` comment so a skeptical reader
//                  can trust this list over an undated copy-paste.
//   confidence   — 'verified' (operator-documented token) or 'speculative'
//                  (legacy / seen-in-the-wild token that is NOT clearly current
//                  operator documentation). Defaults to 'verified' when omitted.
//   note         — optional caveat (e.g. "opt-out only", "honors Google-Extended").
//
// Provenance dates are what make the list credible: Cloudflare and Dark Visitors
// both win trust by timestamping/live-verifying their crawler lists, and the
// field forces a re-check on every PR. Keep LIST_LAST_UPDATED in sync.
//
// Categories are deliberately coarse so a non-expert can pick a sane group and
// still understand what they just blocked.

// The date the curated list as a whole was last reviewed. Shown in the UI as
// "list last updated" and emitted into generated files.
export const LIST_LAST_UPDATED = '2026-08-19';

export const CATEGORIES = {
  training: {
    id: 'training',
    label: 'AI training crawlers',
    blurb:
      'Bots that scrape your pages to build datasets for training large language models. Blocking these is the classic "opt out of AI training" move.',
  },
  assistant: {
    id: 'assistant',
    label: 'AI assistants & answer engines',
    blurb:
      'Bots that fetch your content live to answer a user\'s question in a chatbot or "AI answer" box. Blocking these removes your site from those answers.',
  },
  search: {
    id: 'search',
    label: 'Search-linked AI controls',
    blurb:
      'Special user-agents that let you keep normal search indexing while opting OUT of the AI/generative features of a search engine (e.g. Google-Extended, Applebot-Extended).',
  },
};

// The crawler list. Kept alphabetical-ish by company for easy PR review.
const V = '2026-08-19'; // shared last-verified stamp for this review pass
export const CRAWLERS = [
  {
    id: 'gptbot',
    ua: 'GPTBot',
    name: 'GPTBot',
    company: 'OpenAI',
    category: 'training',
    purpose: 'Crawls the web to gather training data for OpenAI foundation models.',
    docs: 'https://platform.openai.com/docs/gptbot',
    added: '2026-08-19',
    lastVerified: V,
    confidence: 'verified',
  },
  {
    id: 'oai-searchbot',
    ua: 'OAI-SearchBot',
    name: 'OAI-SearchBot',
    company: 'OpenAI',
    category: 'assistant',
    purpose: 'Surfaces sites in ChatGPT search results. Not used for model training.',
    docs: 'https://platform.openai.com/docs/bots',
    added: '2026-08-19',
    lastVerified: V,
    confidence: 'verified',
  },
  {
    id: 'chatgpt-user',
    ua: 'ChatGPT-User',
    name: 'ChatGPT-User',
    company: 'OpenAI',
    category: 'assistant',
    purpose: 'Fetches a page live when a ChatGPT user asks about a specific URL or does browsing.',
    docs: 'https://platform.openai.com/docs/bots',
    added: '2026-08-19',
    lastVerified: V,
    confidence: 'verified',
  },
  {
    id: 'claudebot',
    ua: 'ClaudeBot',
    name: 'ClaudeBot',
    company: 'Anthropic',
    category: 'training',
    purpose: 'Crawls the web to gather training data for Anthropic\'s Claude models.',
    docs: 'https://support.anthropic.com/en/articles/8896518',
    added: '2026-08-19',
    lastVerified: V,
    confidence: 'verified',
  },
  {
    id: 'claude-web',
    ua: 'Claude-Web',
    name: 'Claude-Web',
    company: 'Anthropic',
    category: 'assistant',
    purpose: 'Historically used for user-initiated fetches inside Claude.',
    docs: 'https://support.anthropic.com/en/articles/8896518',
    added: '2026-08-19',
    lastVerified: V,
    confidence: 'speculative',
    note: 'Legacy token — not in Anthropic\'s current crawler docs. Included for completeness; blocking it is harmless.',
  },
  {
    id: 'claude-user',
    ua: 'Claude-User',
    name: 'Claude-User',
    company: 'Anthropic',
    category: 'assistant',
    purpose: 'Fetches a page live when a Claude user\'s request references it.',
    docs: 'https://support.anthropic.com/en/articles/8896518',
    added: '2026-08-19',
    lastVerified: V,
    confidence: 'verified',
  },
  {
    id: 'claude-searchbot',
    ua: 'Claude-SearchBot',
    name: 'Claude-SearchBot',
    company: 'Anthropic',
    category: 'assistant',
    purpose: 'Indexes sites to improve search results shown inside Claude.',
    docs: 'https://support.anthropic.com/en/articles/8896518',
    added: '2026-08-19',
    lastVerified: V,
    confidence: 'verified',
  },
  {
    id: 'anthropic-ai',
    ua: 'anthropic-ai',
    name: 'anthropic-ai',
    company: 'Anthropic',
    category: 'training',
    purpose: 'Legacy Anthropic crawler token seen in the wild; block for completeness.',
    docs: 'https://support.anthropic.com/en/articles/8896518',
    added: '2026-08-19',
    lastVerified: V,
    confidence: 'speculative',
    note: 'Legacy/observed token — not in Anthropic\'s current crawler docs. Kept for coverage; the active token is ClaudeBot.',
  },
  {
    id: 'google-extended',
    ua: 'Google-Extended',
    name: 'Google-Extended',
    company: 'Google',
    category: 'search',
    purpose:
      'Opt out of having your content used to train Gemini and improve Google\'s generative AI, WITHOUT affecting normal Google Search ranking.',
    docs: 'https://developers.google.com/search/docs/crawling-indexing/google-extended',
    added: '2026-08-19',
    lastVerified: V,
    confidence: 'verified',
    note: 'Not a real crawler — a control token. Googlebot still indexes you for Search.',
  },
  {
    id: 'googleother',
    ua: 'GoogleOther',
    name: 'GoogleOther',
    company: 'Google',
    category: 'assistant',
    purpose:
      'Generic Google crawler used by internal teams for one-off research & development fetches. Not a dedicated AI-training token — use Google-Extended to opt out of Gemini training.',
    docs: 'https://developers.google.com/search/docs/crawling-indexing/google-common-crawlers',
    added: '2026-08-19',
    lastVerified: V,
    confidence: 'verified',
    note: 'Google documents this as a generic crawler, not an AI-training bot. To opt out of AI training, block Google-Extended instead.',
  },
  {
    id: 'applebot-extended',
    ua: 'Applebot-Extended',
    name: 'Applebot-Extended',
    company: 'Apple',
    category: 'search',
    purpose:
      'Opt out of having your content used to train Apple\'s generative models, without blocking Siri/Spotlight indexing.',
    docs: 'https://support.apple.com/en-us/119829',
    added: '2026-08-19',
    lastVerified: V,
    confidence: 'verified',
    note: 'Control token. Regular Applebot still crawls for Siri & Spotlight.',
  },
  {
    id: 'applebot',
    ua: 'Applebot',
    name: 'Applebot',
    company: 'Apple',
    category: 'assistant',
    purpose: 'Powers Siri and Spotlight suggestions. Also underpins Applebot-Extended AI use.',
    docs: 'https://support.apple.com/en-us/119829',
    added: '2026-08-19',
    lastVerified: V,
    confidence: 'verified',
  },
  {
    id: 'ccbot',
    ua: 'CCBot',
    name: 'CCBot',
    company: 'Common Crawl',
    category: 'training',
    purpose:
      'Builds the open Common Crawl corpus, which is a primary training source for nearly every LLM.',
    docs: 'https://commoncrawl.org/ccbot',
    added: '2026-08-19',
    lastVerified: V,
    confidence: 'verified',
  },
  {
    id: 'perplexitybot',
    ua: 'PerplexityBot',
    name: 'PerplexityBot',
    company: 'Perplexity',
    category: 'assistant',
    purpose: 'Indexes sites so they can be cited in Perplexity\'s AI answer engine.',
    docs: 'https://docs.perplexity.ai/guides/bots',
    added: '2026-08-19',
    lastVerified: V,
    confidence: 'verified',
    note: 'Reported to sometimes fetch pages from undisclosed agents; robots.txt compliance has been questioned.',
  },
  {
    id: 'perplexity-user',
    ua: 'Perplexity-User',
    name: 'Perplexity-User',
    company: 'Perplexity',
    category: 'assistant',
    purpose: 'Fetches a page live in response to a specific Perplexity user request.',
    docs: 'https://docs.perplexity.ai/guides/bots',
    added: '2026-08-19',
    lastVerified: V,
    confidence: 'verified',
  },
  {
    id: 'amazonbot',
    ua: 'Amazonbot',
    name: 'Amazonbot',
    company: 'Amazon',
    category: 'assistant',
    purpose: 'Crawls to improve Alexa answers and Amazon products; used for AI features.',
    docs: 'https://developer.amazon.com/en/amazonbot',
    added: '2026-08-19',
    lastVerified: V,
    confidence: 'verified',
  },
  {
    id: 'bytespider',
    ua: 'Bytespider',
    name: 'Bytespider',
    company: 'ByteDance',
    category: 'training',
    purpose: 'ByteDance (TikTok) crawler that gathers data for AI/LLM training.',
    docs: 'https://developer.bytedance.com',
    added: '2026-08-19',
    lastVerified: V,
    confidence: 'verified',
    note: 'Aggressive; widely reported to sometimes ignore robots.txt. Consider server/CDN enforcement.',
  },
  {
    id: 'meta-externalagent',
    ua: 'meta-externalagent',
    name: 'meta-externalagent',
    company: 'Meta',
    category: 'training',
    purpose: 'Meta\'s crawler for gathering data to train its AI (Llama family) products.',
    docs: 'https://developers.facebook.com/docs/sharing/webmasters/web-crawlers/',
    added: '2026-08-19',
    lastVerified: V,
    confidence: 'verified',
  },
  {
    id: 'meta-externalfetcher',
    ua: 'meta-externalfetcher',
    name: 'meta-externalfetcher',
    company: 'Meta',
    category: 'assistant',
    purpose: 'Fetches individual pages on demand for Meta AI assistant features.',
    docs: 'https://developers.facebook.com/docs/sharing/webmasters/web-crawlers/',
    added: '2026-08-19',
    lastVerified: V,
    confidence: 'verified',
  },
  {
    id: 'facebookbot',
    ua: 'FacebookBot',
    name: 'FacebookBot',
    company: 'Meta',
    category: 'training',
    purpose: 'Meta crawler historically associated with language-model training data.',
    docs: 'https://developers.facebook.com/docs/sharing/webmasters/web-crawlers/',
    added: '2026-08-19',
    lastVerified: V,
    confidence: 'verified',
  },
  {
    id: 'cohere-ai',
    ua: 'cohere-ai',
    name: 'cohere-ai',
    company: 'Cohere',
    category: 'training',
    purpose: 'Cohere crawler used to gather data for its enterprise LLMs.',
    docs: 'https://docs.cohere.com/docs/crawling-and-content',
    added: '2026-08-19',
    lastVerified: V,
    confidence: 'verified',
  },
  {
    id: 'cohere-training-data-crawler',
    ua: 'cohere-training-data-crawler',
    name: 'cohere-training-data-crawler',
    company: 'Cohere',
    category: 'training',
    purpose: 'Explicit Cohere crawler for collecting model training data.',
    docs: 'https://docs.cohere.com/docs/crawling-and-content',
    added: '2026-08-19',
    lastVerified: V,
    confidence: 'verified',
  },
  {
    id: 'diffbot',
    ua: 'Diffbot',
    name: 'Diffbot',
    company: 'Diffbot',
    category: 'training',
    purpose: 'Builds a structured "knowledge graph" of the web that is licensed for AI use.',
    docs: 'https://docs.diffbot.com/docs/en/guides-diffbot-crawler',
    added: '2026-08-19',
    lastVerified: V,
    confidence: 'verified',
  },
  {
    id: 'omgili',
    ua: 'Omgili',
    name: 'Omgili / Webz.io',
    company: 'Webz.io',
    category: 'training',
    purpose: 'Aggregates web content into datasets that are resold, including for AI training.',
    docs: 'https://webz.io/blog/web-data/omgili-crawler-and-how-to-block-it/',
    added: '2026-08-19',
    lastVerified: V,
    confidence: 'verified',
  },
  {
    id: 'omgilibot',
    ua: 'Omgilibot',
    name: 'Omgilibot',
    company: 'Webz.io',
    category: 'training',
    purpose: 'The crawler behind the Omgili/Webz.io dataset business.',
    docs: 'https://webz.io/blog/web-data/omgili-crawler-and-how-to-block-it/',
    added: '2026-08-19',
    lastVerified: V,
    confidence: 'verified',
  },
  {
    id: 'timpibot',
    ua: 'Timpibot',
    name: 'Timpibot',
    company: 'Timpi',
    category: 'training',
    purpose: 'Decentralized search/crawl project whose index feeds AI products.',
    docs: 'https://timpi.io/timpibot',
    added: '2026-08-19',
    lastVerified: V,
    confidence: 'speculative',
    note: 'Small/emerging crawler; documentation is thin. Token confirmed from third-party bot databases.',
  },
  {
    id: 'youbot',
    ua: 'YouBot',
    name: 'YouBot',
    company: 'You.com',
    category: 'assistant',
    purpose: 'Crawls the web to power You.com\'s AI search and chat answers.',
    docs: 'https://about.you.com/youbot/',
    added: '2026-08-19',
    lastVerified: V,
    confidence: 'verified',
  },
  {
    id: 'duckassistbot',
    ua: 'DuckAssistBot',
    name: 'DuckAssistBot',
    company: 'DuckDuckGo',
    category: 'assistant',
    purpose: 'Fetches content for DuckDuckGo\'s DuckAssist AI answer feature.',
    docs: 'https://duckduckgo.com/duckduckgo-help-pages/duckassist/',
    added: '2026-08-19',
    lastVerified: V,
    confidence: 'verified',
  },
  {
    id: 'mistralai-user',
    ua: 'MistralAI-User',
    name: 'MistralAI-User',
    company: 'Mistral AI',
    category: 'assistant',
    purpose: 'Fetches pages live for Mistral\'s Le Chat assistant in response to user prompts.',
    docs: 'https://docs.mistral.ai/robots',
    added: '2026-08-19',
    lastVerified: V,
    confidence: 'verified',
  },
  {
    id: 'ai2bot',
    ua: 'AI2Bot',
    name: 'AI2Bot',
    company: 'Allen Institute for AI',
    category: 'training',
    purpose: 'Gathers open web data for AI2\'s open research models and datasets.',
    docs: 'https://allenai.org/crawler',
    added: '2026-08-19',
    lastVerified: V,
    confidence: 'verified',
  },
  {
    id: 'imagesiftbot',
    ua: 'ImagesiftBot',
    name: 'ImagesiftBot',
    company: 'ImageSift / The Hive',
    category: 'training',
    purpose: 'Crawls images across the web; associated with datasets used for AI.',
    docs: 'https://imagesift.com/about',
    added: '2026-08-19',
    lastVerified: V,
    confidence: 'verified',
  },
  {
    id: 'petalbot',
    ua: 'PetalBot',
    name: 'PetalBot',
    company: 'Huawei',
    category: 'assistant',
    purpose: 'Huawei crawler powering Petal Search and its AI features.',
    docs: 'https://aspiegel.com/petalbot',
    added: '2026-08-19',
    lastVerified: V,
    confidence: 'verified',
  },
];

/** All distinct company names, for the UI filter. */
export function companies() {
  return [...new Set(CRAWLERS.map((c) => c.company))].sort();
}

/** Look up a crawler by id. */
export function crawlerById(id) {
  return CRAWLERS.find((c) => c.id === id) || null;
}

/**
 * The confidence of an entry, defaulting to 'verified' when the field is
 * omitted. 'speculative' means a legacy / seen-in-the-wild token that is not
 * clearly current operator documentation.
 */
export function confidenceOf(crawler) {
  return crawler && crawler.confidence === 'speculative' ? 'speculative' : 'verified';
}

/**
 * The stable, deep-linkable DOM anchor for a crawler's explainer card, e.g.
 * `gptbot`. Used for `#gptbot`-style backlinks ("how to block GPTBot").
 */
export function anchorFor(crawler) {
  return typeof crawler === 'string' ? crawler : crawler.id;
}
