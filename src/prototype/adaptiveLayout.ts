import { LayoutMode, LayoutOverride } from './types';

export const SMARTPHONE_MAX_WIDTH = 639;
export const TABLET_MIN_WIDTH = 1024;
export const NARROW_TABLET_ADAPTATION_WIDTH = 820;

export function normalizeLayoutOverride(value: unknown): LayoutOverride {
  if (value === 'smartphone' || value === 'tablet' || value === 'auto') {
    return value;
  }
  return 'auto';
}

export function isNarrowViewportForTablet(viewportWidth: number): boolean {
  return viewportWidth < NARROW_TABLET_ADAPTATION_WIDTH;
}

export interface LayoutCapabilities {
  mode: LayoutMode;
  hasPersistentSidebar: boolean;
  hasDrawerSidebar: boolean;
  supportsSplitPdf: boolean;
  isTwoColumnCard: boolean;
  usesBottomNav: boolean;
  label: string;
}

export function resolveLayoutMode(
  viewportWidth: number,
  override: LayoutOverride = 'auto'
): LayoutMode {
  if (override === 'smartphone') {
    return 'smartphone';
  }
  if (override === 'tablet') {
    return 'tablet';
  }
  if (viewportWidth < 640) {
    return 'smartphone';
  }
  if (viewportWidth >= TABLET_MIN_WIDTH) {
    return 'tablet';
  }
  return 'intermediate';
}

export function getLayoutCapabilities(mode: LayoutMode): LayoutCapabilities {
  if (mode === 'tablet') {
    return {
      mode,
      hasPersistentSidebar: true,
      hasDrawerSidebar: false,
      supportsSplitPdf: true,
      isTwoColumnCard: true,
      usesBottomNav: false,
      label: 'Планшет',
    };
  }

  if (mode === 'intermediate') {
    return {
      mode,
      hasPersistentSidebar: false,
      hasDrawerSidebar: true,
      supportsSplitPdf: false,
      isTwoColumnCard: true,
      usesBottomNav: true,
      label: 'Средний экран',
    };
  }

  return {
    mode: 'smartphone',
    hasPersistentSidebar: false,
    hasDrawerSidebar: false,
    supportsSplitPdf: false,
    isTwoColumnCard: false,
    usesBottomNav: true,
    label: 'Смартфон',
  };
}
