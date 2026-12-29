import { BookOpeningState, BookQualitySummary } from './types';

export const AUTO_EXPAND_MAX_OPENS = 3;

export function computeMaterialStateSignature(quality: BookQualitySummary): string {
  return [
    quality.assessedCompletenessPct,
    quality.thresholdPct,
    quality.processedPages,
    quality.totalExpectedPages,
    quality.physicallyMissingPages,
    quality.damagedOrUnrecognizedPages,
    quality.reconstructedFragmentsCount,
    quality.uncertainFragmentsCount,
  ].join(':');
}

export function createInitialOpeningState(materialStateSignature: string): BookOpeningState {
  return {
    bookOpenCount: 0,
    warningManualExpanded: null,
    materialStateSignature,
  };
}

/**
 * Counts a real book opening (app/book launch).
 * Must NEVER be called for intra-book navigation between Card, Reader, TOC, Search, or PDF.
 * Openings 1..3 start expanded; from the 4th opening onward it auto-collapses into a compact
 * horizontal bar while preserving manual expand/collapse and re-showing if book state changes.
 */
export function applyBookOpen(
  prevState: BookOpeningState,
  currentMaterialSignature: string
): BookOpeningState {
  const nextCount = Math.max(0, prevState.bookOpenCount) + 1;
  const materialChanged =
    Boolean(prevState.materialStateSignature) &&
    prevState.materialStateSignature !== currentMaterialSignature;

  if (materialChanged) {
    return {
      bookOpenCount: nextCount,
      warningManualExpanded: true,
      materialStateSignature: currentMaterialSignature,
    };
  }

  // On transition into a fresh book open (e.g. from open 3 -> 4, or subsequent session),
  // clear transient manual override so default opening policy applies naturally.
  return {
    bookOpenCount: nextCount,
    warningManualExpanded: null,
    materialStateSignature: currentMaterialSignature,
  };
}

export function setWarningManualExpanded(
  prevState: BookOpeningState,
  expanded: boolean
): BookOpeningState {
  return {
    ...prevState,
    warningManualExpanded: expanded,
  };
}

export function resolveWarningExpanded(
  state: BookOpeningState,
  currentMaterialSignature: string
): boolean {
  if (
    Boolean(state.materialStateSignature) &&
    state.materialStateSignature !== currentMaterialSignature
  ) {
    return true;
  }

  if (state.warningManualExpanded !== null) {
    return state.warningManualExpanded;
  }

  const effectiveOpens = Math.max(1, state.bookOpenCount);
  return effectiveOpens <= AUTO_EXPAND_MAX_OPENS;
}

export function isAutoCollapsedByPolicy(state: BookOpeningState): boolean {
  return Math.max(1, state.bookOpenCount) > AUTO_EXPAND_MAX_OPENS;
}
