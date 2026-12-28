import test from 'node:test';
import assert from 'node:assert/strict';
import { getLayoutCapabilities, resolveLayoutMode } from './adaptiveLayout';

test('resolveLayoutMode maps smartphone, intermediate, and tablet widths in auto mode', () => {
  assert.equal(resolveLayoutMode(390, 'auto'), 'smartphone');
  assert.equal(resolveLayoutMode(639, 'auto'), 'smartphone');
  assert.equal(resolveLayoutMode(640, 'auto'), 'intermediate');
  assert.equal(resolveLayoutMode(840, 'auto'), 'intermediate');
  assert.equal(resolveLayoutMode(1023, 'auto'), 'intermediate');
  assert.equal(resolveLayoutMode(1024, 'auto'), 'tablet');
  assert.equal(resolveLayoutMode(1440, 'auto'), 'tablet');
});

test('layout overrides force smartphone or tablet regardless of viewport width', () => {
  assert.equal(resolveLayoutMode(1440, 'smartphone'), 'smartphone');
  assert.equal(resolveLayoutMode(390, 'tablet'), 'tablet');
});

test('capabilities enforce single shared feature set tailored by viewport class', () => {
  const phone = getLayoutCapabilities('smartphone');
  assert.equal(phone.hasPersistentSidebar, false);
  assert.equal(phone.supportsSplitPdf, false);
  assert.equal(phone.isTwoColumnCard, false);
  assert.equal(phone.usesBottomNav, true);

  const mid = getLayoutCapabilities('intermediate');
  assert.equal(mid.hasPersistentSidebar, false);
  assert.equal(mid.hasDrawerSidebar, true);
  assert.equal(mid.isTwoColumnCard, true);
  assert.equal(mid.usesBottomNav, true);

  const tablet = getLayoutCapabilities('tablet');
  assert.equal(tablet.hasPersistentSidebar, true);
  assert.equal(tablet.supportsSplitPdf, true);
  assert.equal(tablet.isTwoColumnCard, true);
  assert.equal(tablet.usesBottomNav, false);
});
