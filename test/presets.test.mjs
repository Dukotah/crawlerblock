import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  PRESETS,
  resolvePreset,
  categoryChips,
  companyChips,
  resolveChip,
} from '../src/presets.js';
import { CRAWLERS, companies } from '../data/crawlers.js';
import { generateRobotsTxt } from '../src/generate.js';

test('all presets have label, blurb, resolve', () => {
  for (const p of Object.values(PRESETS)) {
    assert.ok(p.label);
    assert.ok(p.blurb);
    assert.equal(typeof p.resolve, 'function');
  }
});

test('block-all selects every crawler', () => {
  assert.equal(resolvePreset('block-all').length, CRAWLERS.length);
});

test('training-only selects only training crawlers', () => {
  for (const id of resolvePreset('training-only')) {
    assert.equal(CRAWLERS.find((c) => c.id === id).category, 'training');
  }
});

test('assistants-only selects only assistant crawlers', () => {
  const ids = resolvePreset('assistants-only');
  assert.ok(ids.length > 0);
  for (const id of ids) {
    assert.equal(CRAWLERS.find((c) => c.id === id).category, 'assistant');
  }
});

test('search-safe selects only search-control tokens', () => {
  const ids = resolvePreset('search-safe');
  assert.ok(ids.length > 0);
  for (const id of ids) {
    assert.equal(CRAWLERS.find((c) => c.id === id).category, 'search');
  }
});

test('big-four includes GPTBot, ClaudeBot, CCBot', () => {
  const ids = resolvePreset('big-four');
  assert.ok(ids.includes('gptbot'));
  assert.ok(ids.includes('claudebot'));
  assert.ok(ids.includes('ccbot'));
});

test('every preset resolves to only known crawler ids', () => {
  const known = new Set(CRAWLERS.map((c) => c.id));
  for (const key of Object.keys(PRESETS)) {
    for (const id of resolvePreset(key)) {
      assert.ok(known.has(id), `preset ${key} produced unknown id ${id}`);
    }
  }
});

test('every preset resolves to a non-empty selection', () => {
  for (const key of Object.keys(PRESETS)) {
    assert.ok(resolvePreset(key).length > 0, `preset ${key} is empty`);
  }
});

test('unknown preset resolves to empty', () => {
  assert.deepEqual(resolvePreset('nope'), []);
});

test('a preset selection generates a valid robots.txt', () => {
  const txt = generateRobotsTxt(resolvePreset('big-four'), { comments: false });
  assert.match(txt, /^User-agent: GPTBot$/m);
  assert.match(txt, /^Disallow: \/$/m);
});

// ── category / company chips ───────────────────────────────────────
test('categoryChips returns one chip per category, each resolving non-empty', () => {
  const chips = categoryChips();
  assert.ok(chips.length >= 3);
  for (const chip of chips) {
    assert.match(chip.id, /^cat:/);
    assert.ok(chip.resolve().length > 0, `${chip.id} empty`);
  }
});

test('companyChips returns one chip per company', () => {
  const chips = companyChips();
  assert.equal(chips.length, companies().length);
  assert.ok(chips.some((c) => c.label.includes('OpenAI')));
});

test('resolveChip resolves a category chip to only that category', () => {
  const ids = resolveChip('cat:training');
  assert.ok(ids.length > 0);
  for (const id of ids) {
    assert.equal(CRAWLERS.find((c) => c.id === id).category, 'training');
  }
});

test('resolveChip resolves a company chip to only that company', () => {
  const ids = resolveChip('co:OpenAI');
  assert.ok(ids.includes('gptbot'));
  for (const id of ids) {
    assert.equal(CRAWLERS.find((c) => c.id === id).company, 'OpenAI');
  }
});

test('resolveChip returns [] for junk / unknown prefixes', () => {
  for (const v of ['', null, 42, 'nope', 'cat:zzz', 'co:Nobody']) {
    assert.deepEqual(resolveChip(v), []);
  }
});

test('company chips cover every crawler across all companies', () => {
  const covered = new Set();
  for (const chip of companyChips()) resolveChip(chip.id).forEach((id) => covered.add(id));
  assert.equal(covered.size, CRAWLERS.length);
});
