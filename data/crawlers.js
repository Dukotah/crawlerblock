// crawlers.js — the curated list of AI crawler user-agents. Pure data, no DOM.
//
// This bundled list is CrawlerBlock's core asset. Each entry:
//   id       — stable slug, used in URLs, tests, and the on-disk category files.
//   ua       — the EXACT user-agent token you put after `User-agent:` in robots.txt.
//   name     — human-facing name.
//   company  — who operates the crawler.
//   category — one of the CATEGORIES ids below (drives the grouped checkboxes).
//   purpose  — what the crawler is used for (training / search answers / etc.).
//   docs     — official documentation URL for the crawler (verifiability).
//   note     — optional caveat (e.g. "opt-out only", "honors Google-Extended").
//
// Categories are deliberately coarse so a non-expert can pick a sane group and
// still understand what they just blocked.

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
export const CRAWLERS = [
  {
    id: 'gptbot',
    ua: 'GPTBot',
    name: 'GPTBot',
    company: 'OpenAI',
    category: 'training',
    purpose: 'Crawls the web to gather training data for OpenAI foundation models.',
    docs: 'https://platform.openai.com/docs/gptbot',
  },
  {
    id: 'oai-searchbot',
    ua: 'OAI-SearchBot',
    name: 'OAI-SearchBot',
    company: 'OpenAI',
    category: 'assistant',
    purpose: 'Surfaces sites in ChatGPT search results. Not used for model training.',
    docs: 'https://platform.openai.com/docs/bots',
  },
  {
    id: 'chatgpt-user',
    ua: 'ChatGPT-User',
    name: 'ChatGPT-User',
    company: 'OpenAI',
    category: 'assistant',
    purpose: 'Fetches a page live when a ChatGPT user asks about a specific URL or does browsing.',
    docs: 'https://platform.openai.com/docs/bots',
  },
  {
    id: 'claudebot',
    ua: 'ClaudeBot',
    name: 'ClaudeBot',
    company: 'Anthropic',
    category: 'training',
    purpose: 'Crawls the web to gather training data for Anthropic\'s Claude models.',
    docs: 'https://support.anthropic.com/en/articles/8896518',
  },
  {
    id: 'claude-web',
    ua: 'Claude-Web',
    name: 'Claude-Web',
    company: 'Anthropic',
    category: 'assistant',
    purpose: 'Historically used for user-initiated fetches inside Claude.',
    docs: 'https://support.anthropic.com/en/articles/8896518',
  },
  {
    id: 'claude-user',
    ua: 'Claude-User',
    name: 'Claude-User',
    company: 'Anthropic',
    category: 'assistant',
    purpose: 'Fetches a page live when a Claude user\'s request references it.',
    docs: 'https://support.anthropic.com/en/articles/8896518',
  },
  {
    id: 'claude-searchbot',
    ua: 'Claude-SearchBot',
    name: 'Claude-SearchBot',
    company: 'Anthropic',
    category: 'assistant',
    purpose: 'Indexes sites to improve search results shown inside Claude.',
    docs: 'https://support.anthropic.com/en/articles/8896518',
  },
  {
    id: 'anthropic-ai',
    ua: 'anthropic-ai',
    name: 'anthropic-ai',
    company: 'Anthropic',
    category: 'training',
    purpose: 'Legacy Anthropic crawler token seen in the wild; block for completeness.',
    docs: 'https://support.anthropic.com/en/articles/8896518',
  },
  {
    id: 'google-extended',
    ua: 'Google-Extended',
    name: 'Google-Extended',
    company: 'Google',
    category: 'search',
    purpose:
      'Opt out of having your content used to train Gemini and improve Google\'s generative AI, WITHOUT affecting normal Google Search ranking.',
    docs: 'https://developers.google.com/search/docs/crawling-indexing/overview-google-crawlers',
    note: 'Not a real crawler — a control token. Googlebot still indexes you for Search.',
  },
  {
    id: 'googleother',
    ua: 'GoogleOther',
    name: 'GoogleOther',
    company: 'Google',
    category: 'training',
    purpose: 'Generic Google crawler used for research and development fetches.',
    docs: 'https://developers.google.com/search/docs/crawling-indexing/google-common-crawlers',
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
  },
  {
    id: 'perplexitybot',
    ua: 'PerplexityBot',
    name: 'PerplexityBot',
    company: 'Perplexity',
    category: 'assistant',
    purpose: 'Indexes sites so they can be cited in Perplexity\'s AI answer engine.',
    docs: 'https://docs.perplexity.ai/guides/bots',
  },
  {
    id: 'perplexity-user',
    ua: 'Perplexity-User',
    name: 'Perplexity-User',
    company: 'Perplexity',
    category: 'assistant',
    purpose: 'Fetches a page live in response to a specific Perplexity user request.',
    docs: 'https://docs.perplexity.ai/guides/bots',
  },
  {
    id: 'amazonbot',
    ua: 'Amazonbot',
    name: 'Amazonbot',
    company: 'Amazon',
    category: 'assistant',
    purpose: 'Crawls to improve Alexa answers and Amazon products; used for AI features.',
    docs: 'https://developer.amazon.com/amazonbot',
  },
  {
    id: 'bytespider',
    ua: 'Bytespider',
    name: 'Bytespider',
    company: 'ByteDance',
    category: 'training',
    purpose: 'ByteDance (TikTok) crawler that gathers data for AI/LLM training.',
    docs: 'https://developer.bytedance.com',
    note: 'Aggressive; widely reported to sometimes ignore robots.txt.',
  },
  {
    id: 'meta-externalagent',
    ua: 'meta-externalagent',
    name: 'meta-externalagent',
    company: 'Meta',
    category: 'training',
    purpose: 'Meta\'s crawler for gathering data to train its AI (Llama family) products.',
    docs: 'https://developers.facebook.com/docs/sharing/webmasters/web-crawlers/',
  },
  {
    id: 'meta-externalfetcher',
    ua: 'meta-externalfetcher',
    name: 'meta-externalfetcher',
    company: 'Meta',
    category: 'assistant',
    purpose: 'Fetches individual pages on demand for Meta AI assistant features.',
    docs: 'https://developers.facebook.com/docs/sharing/webmasters/web-crawlers/',
  },
  {
    id: 'facebookbot',
    ua: 'FacebookBot',
    name: 'FacebookBot',
    company: 'Meta',
    category: 'training',
    purpose: 'Meta crawler historically associated with language-model training data.',
    docs: 'https://developers.facebook.com/docs/sharing/webmasters/web-crawlers/',
  },
  {
    id: 'cohere-ai',
    ua: 'cohere-ai',
    name: 'cohere-ai',
    company: 'Cohere',
    category: 'training',
    purpose: 'Cohere crawler used to gather data for its enterprise LLMs.',
    docs: 'https://cohere.com',
  },
  {
    id: 'cohere-training-data-crawler',
    ua: 'cohere-training-data-crawler',
    name: 'cohere-training-data-crawler',
    company: 'Cohere',
    category: 'training',
    purpose: 'Explicit Cohere crawler for collecting model training data.',
    docs: 'https://cohere.com',
  },
  {
    id: 'diffbot',
    ua: 'Diffbot',
    name: 'Diffbot',
    company: 'Diffbot',
    category: 'training',
    purpose: 'Builds a structured "knowledge graph" of the web that is licensed for AI use.',
    docs: 'https://docs.diffbot.com',
  },
  {
    id: 'omgili',
    ua: 'Omgili',
    name: 'Omgili / Webz.io',
    company: 'Webz.io',
    category: 'training',
    purpose: 'Aggregates web content into datasets that are resold, including for AI training.',
    docs: 'https://webz.io',
  },
  {
    id: 'omgilibot',
    ua: 'Omgilibot',
    name: 'Omgilibot',
    company: 'Webz.io',
    category: 'training',
    purpose: 'The crawler behind the Omgili/Webz.io dataset business.',
    docs: 'https://webz.io',
  },
  {
    id: 'timpibot',
    ua: 'Timpibot',
    name: 'Timpibot',
    company: 'Timpi',
    category: 'training',
    purpose: 'Decentralized search/crawl project whose index feeds AI products.',
    docs: 'https://timpi.io',
  },
  {
    id: 'youbot',
    ua: 'YouBot',
    name: 'YouBot',
    company: 'You.com',
    category: 'assistant',
    purpose: 'Crawls the web to power You.com\'s AI search and chat answers.',
    docs: 'https://about.you.com',
  },
  {
    id: 'duckassistbot',
    ua: 'DuckAssistBot',
    name: 'DuckAssistBot',
    company: 'DuckDuckGo',
    category: 'assistant',
    purpose: 'Fetches content for DuckDuckGo\'s DuckAssist AI answer feature.',
    docs: 'https://duckduckgo.com/duckduckgo-help-pages/duckassist/',
  },
  {
    id: 'mistralai-user',
    ua: 'MistralAI-User',
    name: 'MistralAI-User',
    company: 'Mistral AI',
    category: 'assistant',
    purpose: 'Fetches pages live for Mistral\'s Le Chat assistant in response to user prompts.',
    docs: 'https://docs.mistral.ai/robots',
  },
  {
    id: 'ai2bot',
    ua: 'AI2Bot',
    name: 'AI2Bot',
    company: 'Allen Institute for AI',
    category: 'training',
    purpose: 'Gathers open web data for AI2\'s open research models and datasets.',
    docs: 'https://allenai.org/crawler',
  },
  {
    id: 'imagesiftbot',
    ua: 'ImagesiftBot',
    name: 'ImagesiftBot',
    company: 'ImageSift / The Hive',
    category: 'training',
    purpose: 'Crawls images across the web; associated with datasets used for AI.',
    docs: 'https://imagesift.com',
  },
  {
    id: 'petalbot',
    ua: 'PetalBot',
    name: 'PetalBot',
    company: 'Huawei',
    category: 'assistant',
    purpose: 'Huawei crawler powering Petal Search and its AI features.',
    docs: 'https://aspiegel.com/petalbot',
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
