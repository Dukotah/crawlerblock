import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CRAWLERS, CATEGORIES, companies, crawlerById } from '../data/crawlers.js';

test('bundles at least 25 AI crawlers (the one-liner promise)', () => {
  assert.ok(CRAWLERS.length >= 25, `expected >=25 crawlers, got ${CRAWLERS.length}`);
});

test('every crawler has all required fields', () => {
  for (const c of CRAWLERS) {
    for (const field of ['id', 'ua', 'name', 'company', 'category', 'purpose', 'docs']) {
      assert.ok(c[field] && typeof c[field] === 'string', `${c.id} missing ${field}`);
    }
  }
});

test('crawler ids are unique', () => {
  const ids = CRAWLERS.map((c) => c.id);
  assert.equal(new Set(ids).size, ids.length);
});

test('crawler user-agent tokens are unique', () => {
  const uas = CRAWLERS.map((c) => c.ua.toLowerCase());
  assert.equal(new Set(uas).size, uas.length);
});

test('every crawler category is a known category', () => {
  const known = new Set(Object.keys(CATEGORIES));
  for (const c of CRAWLERS) {
    assert.ok(known.has(c.category), `${c.id} has unknown category ${c.category}`);
  }
});

test('user-agent tokens contain no spaces or newlines', () => {
  for (const c of CRAWLERS) {
    assert.doesNotMatch(c.ua, /\s/, `${c.id} ua has whitespace`);
  }
});

test('docs urls are https', () => {
  for (const c of CRAWLERS) {
    assert.match(c.docs, /^https:\/\//, `${c.id} docs not https`);
  }
});

test('the headline crawlers are all present', () => {
  const uas = new Set(CRAWLERS.map((c) => c.ua));
  for (const ua of ['GPTBot', 'ClaudeBot', 'PerplexityBot', 'Google-Extended', 'CCBot']) {
    assert.ok(uas.has(ua), `missing headline crawler ${ua}`);
  }
});

test('covers a broad spread of companies', () => {
  const list = companies();
  assert.ok(list.length >= 12, `expected >=12 companies, got ${list.length}`);
  assert.ok(list.includes('OpenAI'));
  assert.ok(list.includes('Anthropic'));
  assert.ok(list.includes('Common Crawl'));
});

test('companies() returns sorted unique list', () => {
  const list = companies();
  assert.deepEqual(list, [...list].sort());
  assert.equal(new Set(list).size, list.length);
});

test('crawlerById finds and misses correctly', () => {
  assert.equal(crawlerById('gptbot').ua, 'GPTBot');
  assert.equal(crawlerById('nope'), null);
});

test('each category has at least one crawler', () => {
  for (const catId of Object.keys(CATEGORIES)) {
    const n = CRAWLERS.filter((c) => c.category === catId).length;
    assert.ok(n >= 1, `category ${catId} is empty`);
  }
});

test('search-control tokens carry a clarifying note', () => {
  for (const id of ['google-extended', 'applebot-extended']) {
    assert.ok(crawlerById(id).note, `${id} should have a note`);
  }
});
