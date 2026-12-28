import test from 'node:test';
import assert from 'node:assert/strict';
import { DEMO_BOOK } from './bookData';
import {
  applyBookOpen,
  computeMaterialStateSignature,
  createInitialOpeningState,
  isAutoCollapsedByPolicy,
  resolveWarningExpanded,
  setWarningManualExpanded,
} from './openingPolicy';

test('openings 1, 2, 3 auto-expand completeness warning; 4th+ auto-collapses into compact strip', () => {
  const sig = computeMaterialStateSignature(DEMO_BOOK.quality);
  let state = createInitialOpeningState(sig);

  // Opening 1 -> expanded
  state = applyBookOpen(state, sig);
  assert.equal(state.bookOpenCount, 1);
  assert.equal(resolveWarningExpanded(state, sig), true);
  assert.equal(isAutoCollapsedByPolicy(state), false);

  // Opening 2 -> expanded
  state = applyBookOpen(state, sig);
  assert.equal(state.bookOpenCount, 2);
  assert.equal(resolveWarningExpanded(state, sig), true);

  // Opening 3 -> expanded
  state = applyBookOpen(state, sig);
  assert.equal(state.bookOpenCount, 3);
  assert.equal(resolveWarningExpanded(state, sig), true);

  // Opening 4 -> auto-collapsed compact horizontal bar
  state = applyBookOpen(state, sig);
  assert.equal(state.bookOpenCount, 4);
  assert.equal(resolveWarningExpanded(state, sig), false);
  assert.equal(isAutoCollapsedByPolicy(state), true);

  // Opening 5 -> stays collapsed by default
  state = applyBookOpen(state, sig);
  assert.equal(state.bookOpenCount, 5);
  assert.equal(resolveWarningExpanded(state, sig), false);
});

test('user can manually collapse on opening 2 and manually expand on opening 4', () => {
  const sig = computeMaterialStateSignature(DEMO_BOOK.quality);
  let state = createInitialOpeningState(sig);

  state = applyBookOpen(state, sig);
  state = applyBookOpen(state, sig); // Open 2
  assert.equal(resolveWarningExpanded(state, sig), true);

  // User manually collapses on open 2
  state = setWarningManualExpanded(state, false);
  assert.equal(resolveWarningExpanded(state, sig), false);

  // Open 3 -> opens cleanly again (expanded by policy up to 3)
  state = applyBookOpen(state, sig);
  assert.equal(resolveWarningExpanded(state, sig), true);

  // Open 4 -> auto-collapsed, user manually expands it
  state = applyBookOpen(state, sig);
  assert.equal(resolveWarningExpanded(state, sig), false);
  state = setWarningManualExpanded(state, true);
  assert.equal(resolveWarningExpanded(state, sig), true);
});

test('material state change forces warning re-display even after 4+ opens', () => {
  const initialSig = computeMaterialStateSignature(DEMO_BOOK.quality);
  let state = createInitialOpeningState(initialSig);
  for (let i = 0; i < 5; i += 1) {
    state = applyBookOpen(state, initialSig);
  }
  assert.equal(resolveWarningExpanded(state, initialSig), false);

  const updatedSig = computeMaterialStateSignature({
    ...DEMO_BOOK.quality,
    assessedCompletenessPct: 79,
    processedPages: 147,
  });

  // Even before or after book open with new signature, warning is shown again
  assert.equal(resolveWarningExpanded(state, updatedSig), true);
  state = applyBookOpen(state, updatedSig);
  assert.equal(resolveWarningExpanded(state, updatedSig), true);
});
