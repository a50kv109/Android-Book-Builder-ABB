import test from 'node:test';
import assert from 'node:assert/strict';
import { DEMO_BOOK } from './bookData';
import { normalizeCyrillic, searchBookSources } from './bookSearch';

test('normalizeCyrillic normalizes case, whitespace, and ё -> е', () => {
  assert.equal(normalizeCyrillic('  Разветвлённые   цепи  '), 'разветвленные цепи');
});

test('searchBookSources finds hits across TOC/chapters, headings, and body text for "Кирхгоф"', () => {
  const hits = searchBookSources(DEMO_BOOK, 'Кирхгоф');
  const sources = new Set(hits.map((h) => h.source));

  assert.ok(hits.length >= 4, 'Expected at least 4 hits for Кирхгоф');
  assert.ok(sources.has('chapter'), 'Should match chapter title');
  assert.ok(sources.has('toc'), 'Should match TOC subsection');
  assert.ok(sources.has('heading'), 'Should match page heading');
  assert.ok(sources.has('body'), 'Should match body text');
});

test('searchBookSources finds book card metadata hits for publisher and author', () => {
  const pubHits = searchBookSources(DEMO_BOOK, 'Госэнергоиздат');
  assert.equal(pubHits.length, 1);
  assert.equal(pubHits[0].source, 'card');
  assert.equal(pubHits[0].printedPage, null);
});

test('searchBookSources preserves RECONSTRUCTED status when query hits reconstructed span', () => {
  const hits = searchBookSources(DEMO_BOOK, 'алгебраическая сумма');
  const reconstructedHit = hits.find((h) => h.hasReconstruction);

  assert.ok(reconstructedHit, 'Expected hit touching RECONSTRUCTED span');
  assert.equal(reconstructedHit.reconstructionStatus, 'RECONSTRUCTED');
  assert.equal(reconstructedHit.printedPage, 14);
  assert.ok(reconstructedHit.bbox, 'Expected bbox attached for PDF jump');
});

test('searchBookSources excludes future-extension formula/table placeholders in v1', () => {
  const formulaNoticeHits = searchBookSources(DEMO_BOOK, 'Таблица 2.1');
  assert.equal(formulaNoticeHits.length, 0, 'Tables/formulas must stay excluded from v1 search index');
});

test('searchBookSources supports source filtering and empty query safety', () => {
  assert.deepEqual(searchBookSources(DEMO_BOOK, '   '), []);

  const headingOnly = searchBookSources(DEMO_BOOK, 'Кирхгоф', 'heading');
  assert.ok(headingOnly.length > 0);
  assert.ok(headingOnly.every((h) => h.source === 'heading'));
});
