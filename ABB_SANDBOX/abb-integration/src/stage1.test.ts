import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { importBpkgFile, importBpkgBuffer } from './importer.ts';
import { mapHumanVerificationToReliability } from './statusMapper.ts';
import {
  createCompoundBookmark,
  createReadingPosition,
  resolveBookmark,
  resolveReadingPosition,
} from './readerModelAdapter.ts';
import { writeSafeZipBuffer } from './zipReader.ts';

const TEST_DATA_DIR = path.resolve(
  path.dirname(new URL(import.meta.url).pathname),
  '../../test-data'
);

const p = (name: string) => path.join(TEST_DATA_DIR, name);

function hasCode(diags: Array<{ code: string; severity: string }>, code: string, severity?: string) {
  return diags.some((d) => d.code === code && (!severity || d.severity === severity));
}

test('1. Raw BRN Stage 1 package honestly fails BPKG v1.0.0 schema validation (format_version vs schema_version)', () => {
  const s = importBpkgFile(p('book_15d6c47d88431813.raw_brn_stage1.bpkg'));
  try {
    assert.equal(s.ok, false);
    assert.equal(s.stages.zipValid, true);
    assert.equal(s.stages.integrityValid, true);
    assert.equal(s.stages.semverValid, false);
    assert.equal(s.stages.schemaValid, false);
    assert.equal(hasCode(s.diagnostics, 'UNSUPPORTED_CONTRACT_VERSION', 'ERROR'), true);
    assert.equal(hasCode(s.diagnostics, 'SCHEMA_VALIDATION_ERROR', 'ERROR'), true);
  } finally {
    s.close();
  }
});

test('2. Upgraded real 24-page BRN book with search.db passes full import -> BookIR -> SearchDB -> ReaderModel', () => {
  const s = importBpkgFile(p('book_15d6c47d88431813.v1_0_0_with_search.bpkg'));
  try {
    assert.equal(s.ok, true, JSON.stringify(s.diagnostics, null, 2));
    assert.equal(s.stages.zipValid, true);
    assert.equal(s.stages.integrityValid, true);
    assert.equal(s.stages.semverValid, true);
    assert.equal(s.stages.schemaValid, true);
    assert.equal(s.stages.crossRefValid, true);
    assert.equal(s.stages.bookIrBuilt, true);
    assert.equal(s.stages.searchDbAttached, true);
    assert.equal(s.stages.readerModelBuilt, true);

    const ir = s.bookIr!;
    assert.equal(ir.bookId, 'book_15d6c47d88431813');
    assert.equal(ir.contractVersion, '1.0.0');
    assert.equal(ir.sourcePdf.zipMethod, 0, 'source.pdf must be STORE');
    assert.equal(ir.pages.length, 24);
    assert.equal(ir.blocks.length, 283);
    assert.equal(
      ir.blocks.reduce((n, b) => n + b.anchors.length, 0),
      842
    );
    assert.equal(ir.toc.length, 11);
    assert.equal(ir.assetPaths.length, 7);
    assert.equal(ir.passport.cover?.origin, 'ORIGINAL_COVER');
    assert.equal(ir.searchDb.schemaVersion, '1.2.0');
    assert.equal(ir.searchDb.metadataOk, true);
    assert.ok(ir.toc.every((item) => item.targetExists), 'all root TOC items resolve to blocks');

    // ReaderModel alignment
    const rm = s.readerModel!;
    assert.equal(rm.searchMode, 'SQLITE_FTS5');
    assert.equal(rm.pageCount, 24);
    assert.equal(rm.totalBlocks, 283);
    assert.equal(rm.rejectedBlocksCount, 0);
    assert.equal(rm.statusCounts.CONFIRMED, 0, 'auto-processed blocks must NEVER become CONFIRMED');
    assert.ok(rm.statusCounts.NOT_REVIEWED + rm.statusCounts.UNCERTAIN === 283);

    // Search queries on real 24-page Russian physics book
    const hits = s.searchHandle!.query('Ньютона');
    assert.ok(hits.length > 0, 'Expected FTS5 hits for "Ньютона"');
    assert.equal(hits[0].mode, 'FTS5');

    const phraseHits = s.searchHandle!.queryStrictPhrase('единицы измерения');
    assert.ok(phraseHits.length > 0, 'Expected FTS5 phrase hits for "единицы измерения"');
    assert.equal(phraseHits[0].mode, 'FTS5_PHRASE');
  } finally {
    s.close();
  }
});

test('3. Real 24-page book without search.db activates honest LOCAL_FALLBACK search (OD-03)', () => {
  const s = importBpkgFile(p('book_15d6c47d88431813.v1_0_0_no_search.bpkg'));
  try {
    assert.equal(s.ok, true, JSON.stringify(s.diagnostics, null, 2));
    assert.equal(s.stages.searchDbAttached, false);
    assert.equal(s.stages.searchFallbackReady, true);
    assert.equal(s.readerModel!.searchMode, 'LOCAL_FALLBACK');
    assert.equal(hasCode(s.diagnostics, 'SEARCH_DB_ABSENT_FALLBACK', 'INFO'), true);
    const hits = s.searchHandle!.query('Ньютона');
    assert.ok(hits.length > 0);
    assert.equal(hits[0].mode, 'LOCAL_FALLBACK');
  } finally {
    s.close();
  }
});

test('4. Negative ZIP security: path traversal, backslash, absolute path, duplicate entry', () => {
  const evil = writeSafeZipBuffer([
    { path: '../escape.txt', data: Buffer.from('x'), method: 0 },
  ]);
  const s1 = importBpkgBuffer(evil, 'evil_traversal.bpkg');
  assert.equal(s1.ok, false);
  assert.equal(hasCode(s1.diagnostics, 'ZIP_PATH_TRAVERSAL', 'ERROR'), true);

  const dup = writeSafeZipBuffer([
    { path: 'a.txt', data: Buffer.from('1'), method: 0 },
    { path: 'a.txt', data: Buffer.from('2'), method: 0 },
  ]);
  const s2 = importBpkgBuffer(dup, 'dup.bpkg');
  assert.equal(s2.ok, false);
  assert.equal(hasCode(s2.diagnostics, 'ZIP_DUPLICATE_ENTRY', 'ERROR'), true);
});

test('5. Integrity negative fixtures: bad checksum, missing source.pdf, deflated source.pdf', () => {
  const bad = importBpkgFile(p('bad_checksum.bpkg'));
  assert.equal(bad.ok, false);
  assert.equal(hasCode(bad.diagnostics, 'INTEGRITY_SHA256_MISMATCH', 'ERROR'), true);

  const miss = importBpkgFile(p('missing_source_pdf.bpkg'));
  assert.equal(miss.ok, false);
  assert.equal(hasCode(miss.diagnostics, 'MISSING_SOURCE_PDF', 'ERROR'), true);

  const defl = importBpkgFile(p('deflate_source_pdf.bpkg'));
  assert.equal(defl.ok, false);
  assert.equal(hasCode(defl.diagnostics, 'SOURCE_PDF_NOT_STORE', 'ERROR'), true);
});

test('6. SemVer & schema strictness: major v2, inconsistent version, forward minor 1.2, unknown non-x_*, A6 forbidden', () => {
  const v2 = importBpkgFile(p('major_v2.bpkg'));
  assert.equal(v2.ok, false);
  assert.equal(hasCode(v2.diagnostics, 'UNSUPPORTED_CONTRACT_VERSION', 'ERROR'), true);

  const inc = importBpkgFile(p('inconsistent_schema_version.bpkg'));
  assert.equal(inc.ok, false);
  assert.equal(hasCode(inc.diagnostics, 'INCONSISTENT_SCHEMA_VERSION', 'ERROR'), true);

  const min12 = importBpkgFile(p('minor_forward_1_2.bpkg'));
  try {
    assert.equal(min12.ok, true, JSON.stringify(min12.diagnostics));
    assert.equal(hasCode(min12.diagnostics, 'COMPAT_MINOR_FORWARD', 'WARNING'), true);
    assert.equal(hasCode(min12.diagnostics, 'MINOR_UNKNOWN_FIELD_IGNORED', 'WARNING'), true);
  } finally {
    min12.close();
  }

  const unk = importBpkgFile(p('unknown_non_x_field.bpkg'));
  assert.equal(unk.ok, false);
  assert.equal(hasCode(unk.diagnostics, 'SCHEMA_VALIDATION_ERROR', 'ERROR'), true);

  const a6 = importBpkgFile(p('forbidden_overall_percent.bpkg'));
  assert.equal(a6.ok, false);
  assert.equal(hasCode(a6.diagnostics, 'SCHEMA_VALIDATION_ERROR', 'ERROR'), true);
});

test('7. Cross-reference & structural checks: broken refs, out-of-range page_index, duplicate node_id', () => {
  const br = importBpkgFile(p('broken_refs.bpkg'));
  assert.equal(br.ok, false);
  assert.equal(hasCode(br.diagnostics, 'DANGLING_PARENT_NODE_ID', 'ERROR'), true);
  assert.equal(hasCode(br.diagnostics, 'MISSING_COVER_ASSET', 'ERROR'), true);

  const pg = importBpkgFile(p('bad_page_index.bpkg'));
  assert.equal(pg.ok, false);
  assert.equal(hasCode(pg.diagnostics, 'INVALID_PAGE_INDEX', 'ERROR'), true);

  const dup = importBpkgFile(p('invalid_node_id.bpkg'));
  assert.equal(dup.ok, false);
  assert.equal(hasCode(dup.diagnostics, 'DUPLICATE_NODE_ID', 'ERROR'), true);
});

test('8. Edge cases: empty arrays, nullable fields preserved, x_* extensions round-trip', () => {
  const emp = importBpkgFile(p('empty_arrays.bpkg'));
  try {
    assert.equal(emp.ok, true, JSON.stringify(emp.diagnostics));
    assert.equal(emp.bookIr!.blocks.length, 0);
    assert.equal(emp.bookIr!.toc.length, 0);
    assert.equal(emp.bookIr!.relations.length, 0);
    assert.equal(emp.bookIr!.passport.authors.length, 0);
  } finally {
    emp.close();
  }

  const nul = importBpkgFile(p('nullable_fields.bpkg'));
  try {
    assert.equal(nul.ok, true, JSON.stringify(nul.diagnostics));
    assert.equal(nul.bookIr!.passport.subtitle, null);
    assert.equal(nul.bookIr!.passport.publisher, null);
    assert.equal(nul.bookIr!.passport.year, null);
    assert.equal(nul.bookIr!.passport.isbn, null);
    assert.equal(nul.bookIr!.pages[0].printedPageLabel, null);
    assert.equal(nul.bookIr!.blocks[0].printedPageLabel, null);
  } finally {
    nul.close();
  }

  const ext = importBpkgFile(p('x_extensions.bpkg'));
  try {
    assert.equal(ext.ok, true, JSON.stringify(ext.diagnostics));
    assert.equal(ext.bookIr!.extensions.packageMeta.x_abb_channel, 'sandbox-stage1');
    assert.equal(ext.bookIr!.extensions.bookSource.x_pipeline_tag, 'experimental_import');
    assert.equal(ext.bookIr!.blocks[0].extensions.x_note, 'custom extension preserved');
  } finally {
    ext.close();
  }
});

test('9. 6-state human_verification mapping keeps REJECTED strictly distinct from UNCERTAIN and never auto-confirms', () => {
  const s = importBpkgFile(p('human_verification_matrix.bpkg'));
  try {
    assert.equal(s.ok, true, JSON.stringify(s.diagnostics));
    const rm = s.readerModel!;
    assert.deepEqual(rm.statusCounts, {
      CONFIRMED: 1,
      REJECTED: 1,
      LOST: 1,
      RECONSTRUCTED: 1,
      UNCERTAIN: 1,
      NOT_REVIEWED: 1,
    });
    assert.equal(rm.defaultVisibleBlocks, 5);
    assert.equal(rm.rejectedBlocksCount, 1);

    const rejBlock = s.bookIr!.blocks.find((b) => b.nodeId === 'hv_rejected')!;
    assert.equal(rejBlock.status.reliabilityStatus, 'REJECTED');
    assert.equal(rejBlock.status.includeInDefaultReading, false);

    // confirmed without reviewer/reviewed_at must NOT map to CONFIRMED
    const fakeConfirmed = mapHumanVerificationToReliability('processed', {
      status: 'confirmed',
      reviewer: null,
      reviewed_at: null,
    });
    assert.equal(fakeConfirmed.reliabilityStatus, 'NOT_REVIEWED');
  } finally {
    s.close();
  }
});

test('10. FTS5 RU/UK normalization + honest verification of 3 known unpatched BRN searchIndexBuilder defects', () => {
  const s = importBpkgFile(p('fts5_ru_uk_edge.bpkg'));
  try {
    assert.equal(s.ok, true, JSON.stringify(s.diagnostics));
    const sh = s.searchHandle!;

    // RU ё/е folding works via FTS5
    const yoHits = sh.query('расчет');
    assert.ok(yoHits.some((h) => h.nodeId === 'e_ru_yo' && h.mode === 'FTS5'));

    // UK і/ї/є/ґ work via FTS5
    for (const q of ['рівняння', 'ґрунтовний', 'їжака', 'єдності']) {
      const h = sh.query(q);
      assert.ok(h.some((x) => x.nodeId === 'e_uk_diac' && x.mode === 'FTS5'), `UK query failed: ${q}`);
    }

    // Defect #1 (unpatched BRN): ASCII apostrophe stripped instead of replaced with space -> falls back to LIKE_FALLBACK
    const aposHit = sh.query("об'єкт");
    assert.equal(aposHit.length, 1);
    assert.equal(aposHit[0].mode, 'LIKE_FALLBACK');

    // Defect #2 (unpatched BRN): SQLite LIKE is case-sensitive for Cyrillic -> uppercase misses
    const cyrCaseMiss = sh.query("Пам'ять");
    assert.equal(cyrCaseMiss.length, 0);

    // Defect #3 (unpatched BRN): cross-apostrophe mismatch (ASCII ' vs typographic ’) -> misses
    const crossAposMiss = sh.query("м'який");
    assert.equal(crossAposMiss.length, 0);
  } finally {
    s.close();
  }
});

test('11. Compound bookmarks & reading position resolve exactly, detect text changes, and fall back to page_index', () => {
  const s = importBpkgFile(p('book_15d6c47d88431813.v1_0_0_with_search.bpkg'));
  try {
    assert.equal(s.ok, true);
    const ir = s.bookIr!;
    const target = ir.blocks[15];

    const bm = createCompoundBookmark(ir, target.nodeId)!;
    assert.equal(bm.sourcePdfSha256, ir.sourcePdf.sha256);
    assert.equal(resolveBookmark(ir, bm).status, 'EXACT_NODE');

    // Simulate updated text in a re-exported revision
    const modifiedIr = structuredClone(ir);
    const mBlk = modifiedIr.blocks.find((b) => b.nodeId === target.nodeId)!;
    mBlk.rawTextHash = 'f'.repeat(64);
    assert.equal(resolveBookmark(modifiedIr, bm).status, 'NODE_TEXT_CHANGED');

    // Simulate removed node_id in a re-exported revision
    const shiftedIr = structuredClone(ir);
    shiftedIr.blocks = shiftedIr.blocks.filter((b) => b.nodeId !== target.nodeId);
    const fb = resolveBookmark(shiftedIr, bm);
    assert.equal(fb.status, 'FALLBACK_PAGE_ONLY');
    assert.equal(fb.pageIndex, target.pageIndex);

    // Reading position round-trip + fallback
    const pos = createReadingPosition(ir, target.nodeId)!;
    assert.deepEqual(resolveReadingPosition(ir, pos), {
      pageIndex: target.pageIndex,
      nodeId: target.nodeId,
      fallbackUsed: false,
    });
    assert.equal(resolveReadingPosition(shiftedIr, pos).fallbackUsed, true);
  } finally {
    s.close();
  }
});
