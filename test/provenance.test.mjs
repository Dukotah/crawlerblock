import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  CRAWLERS,
  LIST_LAST_UPDATED,
  confidenceOf,
  anchorFor,
  crawlerById,
} from '../data/crawlers.js';
import { generateRobotsTxt, explainerFor, robotsLineFor } from '../src/generate.js';

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const todayIso = new Date().toISOString().slice(0, 10);

test('LIST_LAST_UPDATED is a valid ISO date, not in the future', () => {
  assert.match(LIST_LAST_UPDATED, ISO);
  assert.ok(LIST_LAST_UPDATED <= todayIso, 'list update date is in the future');
});

test('every crawler has a lastVerified ISO date, not in the future', () => {
  for (const c of CRAWLERS) {
    assert.match(c.lastVerified || '', ISO, `${c.id} lastVerified missing/invalid`);
    assert.ok(c.lastVerified <= todayIso, `${c.id} lastVerified is in the future`);
  }
});

test('every crawler has an added ISO date, not in the future', () => {
  for (const c of CRAWLERS) {
    assert.match(c.added || '', ISO, `${c.id} added missing/invalid`);
    assert.ok(c.added <= todayIso, `${c.id} added is in the future`);
  }
});

test('lastVerified is never earlier than added', () => {
  for (const c of CRAWLERS) {
    assert.ok(c.lastVerified >= c.added, `${c.id} verified before it was added`);
  }
});

test('confidence, when present, is verified or speculative', () => {
  for (const c of CRAWLERS) {
    if (c.confidence !== undefined) {
      assert.ok(['verified', 'speculative'].includes(c.confidence), `${c.id} bad confidence`);
    }
  }
});

test('the flagged speculative tokens are marked speculative with a note', () => {
  for (const id of ['anthropic-ai', 'claude-web']) {
    const c = crawlerById(id);
    assert.equal(confidenceOf(c), 'speculative', `${id} should be speculative`);
    assert.ok(c.note, `${id} should carry a clarifying note`);
  }
});

test('confidenceOf defaults to verified when the field is omitted', () => {
  assert.equal(confidenceOf({ id: 'x' }), 'verified');
  assert.equal(confidenceOf({ confidence: 'speculative' }), 'speculative');
});

test('GoogleOther is no longer categorised as training', () => {
  assert.notEqual(crawlerById('googleother').category, 'training');
  assert.ok(crawlerById('googleother').note, 'GoogleOther should carry a clarifying note');
});

test('docs URLs no longer point at bare company homepages', () => {
  // The nicks the critic flagged: cohere.com / timpi.io / webz.io homepages.
  const bareHomepages = new Set([
    'https://cohere.com',
    'https://timpi.io',
    'https://webz.io',
  ]);
  for (const c of CRAWLERS) {
    assert.ok(!bareHomepages.has(c.docs), `${c.id} still points at a bare homepage: ${c.docs}`);
  }
});

// ── generated-file provenance stamp ────────────────────────────────
test('generated robots.txt with comments carries a Verified stamp', () => {
  const txt = generateRobotsTxt(['gptbot'], { comments: true });
  assert.match(txt, new RegExp(`# Verified: ${LIST_LAST_UPDATED}`));
});

test('Verified stamp is omitted when comments are off', () => {
  const txt = generateRobotsTxt(['gptbot'], { comments: false });
  assert.doesNotMatch(txt, /# Verified:/);
});

// ── anchors + explainers ───────────────────────────────────────────
test('anchorFor returns the stable id for a crawler or a raw id string', () => {
  assert.equal(anchorFor(crawlerById('gptbot')), 'gptbot');
  assert.equal(anchorFor('gptbot'), 'gptbot');
});

test('robotsLineFor gives the two-line block for a bot, empty for unknown', () => {
  assert.equal(robotsLineFor('gptbot'), 'User-agent: GPTBot\nDisallow: /');
  assert.equal(robotsLineFor('nope'), '');
});

test('explainerFor returns per-bot landing content', () => {
  const e = explainerFor('gptbot');
  assert.equal(e.id, 'gptbot');
  assert.equal(e.heading, 'How to block GPTBot');
  assert.match(e.paragraph, /OpenAI/);
  assert.match(e.robotsLine, /User-agent: GPTBot/);
  assert.equal(e.confidence, 'verified');
  assert.match(e.lastVerified, ISO);
});

test('explainerFor flags speculative tokens in its paragraph', () => {
  const e = explainerFor('anthropic-ai');
  assert.equal(e.confidence, 'speculative');
  assert.match(e.paragraph, /legacy|seen-in-the-wild|best-effort/i);
});

test('explainerFor returns null for an unknown id', () => {
  assert.equal(explainerFor('nope'), null);
});

test('every crawler produces a non-null explainer with a unique anchor', () => {
  const anchors = new Set();
  for (const c of CRAWLERS) {
    const e = explainerFor(c.id);
    assert.ok(e, `${c.id} explainer`);
    assert.ok(!anchors.has(anchorFor(c)), `duplicate anchor ${anchorFor(c)}`);
    anchors.add(anchorFor(c));
  }
});
