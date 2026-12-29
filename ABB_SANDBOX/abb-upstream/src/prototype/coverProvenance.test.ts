import test from 'node:test';
import assert from 'node:assert/strict';
import { DEMO_BOOK } from './bookData';
import { computeMaterialStateSignature } from './openingPolicy';
import { getCompletenessUnchangedByCover, resolveCoverPresentation } from './coverProvenance';

test('resolves ORIGINAL_COVER with explicit authentic label and provenance', () => {
  const pres = resolveCoverPresentation(DEMO_BOOK.passport, 'ORIGINAL_COVER');
  assert.equal(pres.origin, 'ORIGINAL_COVER');
  assert.equal(pres.captionLabel, 'Оригинальная обложка');
  assert.equal(pres.affectsBookCompleteness, false);
});

test('resolves GENERATED_COVER with explicit digital-edition disclosure and no imitation', () => {
  const pres = resolveCoverPresentation(DEMO_BOOK.passport, 'GENERATED_COVER');
  assert.equal(pres.origin, 'GENERATED_COVER');
  assert.equal(pres.captionLabel, 'Обложка создана для цифрового издания');
  assert.equal(pres.imitationProhibited, true);
  assert.equal(pres.affectsBookCompleteness, false);
});

test('resolves NO_COVER fallback cleanly and keeps completeness invariant across all cover modes', () => {
  const baseSig = computeMaterialStateSignature(DEMO_BOOK.quality);
  const noCover = resolveCoverPresentation(DEMO_BOOK.passport, 'NO_COVER');
  assert.equal(noCover.origin, 'NO_COVER');
  assert.equal(noCover.affectsBookCompleteness, false);

  assert.equal(getCompletenessUnchangedByCover(DEMO_BOOK.quality, 'ORIGINAL_COVER'), 74);
  assert.equal(getCompletenessUnchangedByCover(DEMO_BOOK.quality, 'GENERATED_COVER'), 74);
  assert.equal(getCompletenessUnchangedByCover(DEMO_BOOK.quality, 'NO_COVER'), 74);
  assert.equal(computeMaterialStateSignature(DEMO_BOOK.quality), baseSig);
});
