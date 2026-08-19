// presets.js — one-click starting points. Pure data + resolver. No DOM access.
//
// A preset resolves (against the live crawler list) to a set of crawler ids, so
// adding a new crawler to data/crawlers.js automatically flows into the right
// presets without editing this file.

import { CRAWLERS } from '../data/crawlers.js';

export const PRESETS = {
  'block-all': {
    id: 'block-all',
    label: 'Block every AI crawler',
    blurb: 'The nuclear option — every bot in the list.',
    resolve: () => CRAWLERS.map((c) => c.id),
  },
  'training-only': {
    id: 'training-only',
    label: 'Block AI training only',
    blurb: 'Stop scraping for model training but stay in AI search/answer results.',
    resolve: () => CRAWLERS.filter((c) => c.category === 'training').map((c) => c.id),
  },
  'assistants-only': {
    id: 'assistants-only',
    label: 'Block AI assistants & answers',
    blurb: 'Keep out of chatbot answer boxes and live-fetch assistants.',
    resolve: () => CRAWLERS.filter((c) => c.category === 'assistant').map((c) => c.id),
  },
  'search-safe': {
    id: 'search-safe',
    label: 'Opt out of AI, keep search',
    blurb:
      'Just the control tokens (Google-Extended, Applebot-Extended). Normal search indexing untouched.',
    resolve: () => CRAWLERS.filter((c) => c.category === 'search').map((c) => c.id),
  },
  'big-four': {
    id: 'big-four',
    label: 'Block the big four',
    blurb: 'OpenAI, Anthropic, Google training, and Common Crawl — covers most real traffic.',
    resolve: () =>
      CRAWLERS.filter((c) =>
        ['gptbot', 'claudebot', 'anthropic-ai', 'google-extended', 'ccbot'].includes(c.id)
      ).map((c) => c.id),
  },
};

/** Resolve a preset id to a normalised, existing set of crawler ids. */
export function resolvePreset(presetId) {
  const p = PRESETS[presetId];
  if (!p) return [];
  const known = new Set(CRAWLERS.map((c) => c.id));
  return p.resolve().filter((id) => known.has(id));
}
