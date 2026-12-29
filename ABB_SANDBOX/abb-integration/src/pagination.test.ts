import test from 'node:test';
import assert from 'node:assert/strict';
import { readSafeZipBuffer, writeSafeZipBuffer, type WriteZipInput } from './zipReader.ts';
import { sha256Hex } from './crossRefValidator.ts';
import { importBpkgBuffer } from './importer.ts';
import { createCompoundBookmark, createReadingPosition, resolveBookmark, resolveReadingPosition } from './readerModelAdapter.ts';

function buildPaginationFixture(pagesDef: Array<{ pageIndex: number; printedLabel: string | null; text?: string; coverageClass?: string }>) {
  const pdfBytes = Buffer.from('%PDF-1.4\n% pagination test\n%%EOF\n', 'utf8');
  const pdfSha = sha256Hex(pdfBytes);
  const bookId = 'book_pagination_test';

  const blocks: Array<Record<string, any>> = [];
  const pages: Array<Record<string, any>> = [];

  let readingOrder = 0;
  for (const p of pagesDef) {
    const nodeIds: string[] = [];
    if (p.text !== undefined && p.text !== '') {
      const nid = `node_p${p.pageIndex}_b0`;
      nodeIds.push(nid);
      const rawText = p.text;
      const rawHash = sha256Hex(Buffer.from(rawText, 'utf8'));
      blocks.push({
        node_id: nid,
        kind: 'paragraph',
        reading_order: readingOrder++,
        page_index: p.pageIndex,
        printed_page_label: p.printedLabel,
        parent_node_id: null,
        section_title: null,
        heading_level: null,
        role_tag: null,
        language: 'ru',
        raw_text: rawText,
        raw_text_hash: rawHash,
        normalized_text: null,
        normalized_text_sha256: null,
        text_diff_kind: 'none',
        dehyphenation_count: 0,
        source_block_ids: [`src_blk_${p.pageIndex}`],
        anchors: [
          {
            kind: 'page_anchor',
            page_index: p.pageIndex,
            printed_page_label: p.printedLabel,
            segment_index: 0,
          },
          {
            kind: 'region_anchor',
            page_index: p.pageIndex,
            printed_page_label: p.printedLabel,
            coordinate_space: 'display_normalized_top_left',
            bbox: [0.1, 0.1, 0.9, 0.3],
            segment_index: 0,
          },
          {
            kind: 'text_anchor',
            page_index: p.pageIndex,
            printed_page_label: p.printedLabel,
            source_block_id: `src_blk_${p.pageIndex}`,
            char_start: 0,
            char_end: rawText.length,
            quote_hash: sha256Hex(Buffer.from(rawText, 'utf8')),
            quote_hash_algorithm: 'sha256_exact_utf8',
            segment_index: 0,
          },
        ],
        status: {
          processing_state: 'processed',
          auto_check: {
            geometry: 'passed',
            encoding_warning: false,
            classification_source: 'heuristic',
            notes: [],
          },
          human_verification: {
            status: 'not_reviewed',
            reviewer: null,
            reviewed_at: null,
            basis_source_id: null,
            note: null,
          },
        },
      });
    }

    pages.push({
      page_index: p.pageIndex,
      printed_page_label: p.printedLabel,
      width_pt: 595.28,
      height_pt: 841.89,
      rotation_deg: 0,
      media_box: null,
      crop_box: [0, 0, 595.28, 841.89],
      coordinate_space: 'display_normalized_top_left',
      coverage_class: p.coverageClass ?? (p.text ? 'digital_text' : 'blank'),
      recommended_action: 'use_native',
      has_text_layer: Boolean(p.text),
      has_encoding_warning: false,
      node_ids: nodeIds,
    });
  }

  const packageMeta = {
    schema_version: '1.0.0',
    book_id: bookId,
    package_kind: 'production',
    package_variant: 'production_lite',
    completeness_tier: 'minimal',
    production_readiness: 'working',
    package_revision: 1,
    created_at: '2026-12-29T12:00:00.000Z',
    source_pdf_included: true,
    source_pdf_sha256: pdfSha,
    search_db_included: false,
    relations_format: 'm02_array',
    quote_hash_policy: 'sha256_exact_utf8_64hex',
    capabilities: ['source_pdf', 'full_text', 'page_map', 'passport', 'provenance', 'readiness_report'],
    producer: { name: 'ABB Pagination Test', version: '1.0.0', extraction_version: '1.0.0' },
  };

  const bookSource = {
    schema_version: '1.0.0',
    book_id: bookId,
    source_pdf_sha256: pdfSha,
    text_truncation_policy: 'never_truncate',
    quote_hash_policy: 'sha256_exact_utf8_64hex',
    blocks,
  };

  const pageMap = {
    schema_version: '1.0.0',
    book_id: bookId,
    page_count: pages.length,
    pages,
    toc_navigation: [
      {
        node_id: blocks[0]?.node_id ?? null,
        title: 'Титульная часть',
        level: 1,
        page_index: 0,
        printed_page_label: pages[0]?.printed_page_label ?? null,
        parent_node_id: null,
        ambiguous: false,
        sources: ['pdf_outline'],
      },
    ],
  };

  const passport = {
    schema_version: '1.0.0',
    book_id: bookId,
    missing_fields_policy: 'preserve_null_never_fabricate',
    source_pdf_sha256: pdfSha,
    bibliography: {
      title: 'Тест пагинации',
      authors: ['Тестовый автор'],
      publisher: null,
      year: null,
      edition: null,
      isbn: null,
      language: 'ru',
      languages: ['ru'],
    },
    classification: {
      publication_types: [],
      subject_domains: [],
      topics: [],
      bibliographic_classifications: [],
    },
    cover: {
      origin: 'NO_COVER',
      has_original_pdf_cover: false,
      source_pdf_page: null,
      asset_path: null,
      bbox: null,
      width: null,
      height: null,
      aspect_ratio: null,
      affects_book_completeness: false,
      note: 'Без обложки',
    },
    reconstruction_disclaimer: 'Тест пагинации',
  };

  const sources = {
    schema_version: '1.0.0',
    book_id: bookId,
    primary_source_id: 'src_orig',
    sources: [
      {
        source_id: 'src_orig',
        role: 'primary_original',
        file_name: 'test.pdf',
        archive_path: 'source.pdf',
        included_in_archive: true,
        sha256: pdfSha,
        size_bytes: pdfBytes.length,
        page_count: pages.length,
      },
    ],
  };

  const readiness = {
    schema_version: '1.0.0',
    book_id: bookId,
    source_pdf_sha256: pdfSha,
    generated_at: '2026-12-29T12:00:00.000Z',
    production_readiness: 'working',
    metrics: {
      source_integrity: { source_pdf_included: true, source_sha256_verified: true, page_count: pages.length },
      text_coverage: {
        pages_with_text_layer: pages.filter((p) => p.has_text_layer).length,
        pages_without_text_layer: pages.filter((p) => !p.has_text_layer).length,
        digital_text_pages: pages.filter((p) => p.coverage_class === 'digital_text').length,
        scanned_pages: 0,
        corrupted_text_layer_pages: 0,
        mixed_pages: 0,
        unknown_pages: 0,
      },
      structural_extraction: {
        total_nodes: blocks.length,
        headings: 0,
        paragraphs: blocks.length,
        tables: 0,
        formulas: 0,
        figures: 0,
        toc_entries: 1,
        toc_ambiguous_entries: 0,
      },
      anchor_geometry: {
        total_anchors: blocks.length * 3,
        passed: blocks.length * 3,
        failed: 0,
        not_checked: 0,
      },
      encoding_quality: { blocks_with_encoding_warning: 0, pages_with_encoding_warning: 0, dehyphenation_edits: 0 },
      human_review: {
        not_reviewed: blocks.length,
        confirmed: 0,
        reconstructed: 0,
        uncertain: 0,
        confirmed_lost: 0,
        rejected: 0,
      },
      ocr_status: { ocr_engine_executed: false, ocr_candidate_pages: 0 },
    },
    diagnostics: null,
    warnings: [],
    errors: [],
  };

  const fileMap: Record<string, { data: Buffer; method: 0 | 8 }> = {
    'package-meta.json': { data: Buffer.from(JSON.stringify(packageMeta, null, 2)), method: 8 },
    'content/book-source.json': { data: Buffer.from(JSON.stringify(bookSource, null, 2)), method: 8 },
    'navigation/page-map.json': { data: Buffer.from(JSON.stringify(pageMap, null, 2)), method: 8 },
    'passport/metadata.json': { data: Buffer.from(JSON.stringify(passport, null, 2)), method: 8 },
    'provenance/sources.json': { data: Buffer.from(JSON.stringify(sources, null, 2)), method: 8 },
    'reports/readiness-report.json': { data: Buffer.from(JSON.stringify(readiness, null, 2)), method: 8 },
    'source.pdf': { data: pdfBytes, method: 0 },
    'relations.json': { data: Buffer.from('[]'), method: 0 },
    'toc.json': { data: Buffer.from('[]'), method: 8 },
  };

  const integrityFiles: Record<string, { sha256: string; size_bytes: number }> = {};
  for (const [k, v] of Object.entries(fileMap)) {
    integrityFiles[k] = { sha256: sha256Hex(v.data), size_bytes: v.data.length };
  }
  fileMap['package-integrity.json'] = {
    data: Buffer.from(JSON.stringify({ algorithm: 'sha256', generated_at: '2026-12-29T12:00:00Z', files: integrityFiles }, null, 2)),
    method: 8,
  };

  const zipInputs: WriteZipInput[] = Object.keys(fileMap)
    .sort()
    .map((k) => ({ path: k, data: fileMap[k].data, method: fileMap[k].method }));

  return writeSafeZipBuffer(zipInputs);
}

test('S1: First two pages without printed numbers (blind folios) are both preserved in BookIR and ReaderModel', () => {
  const zip = buildPaginationFixture([
    { pageIndex: 0, printedLabel: null, text: 'Титульный лист книги: Автор, Название.' },
    { pageIndex: 1, printedLabel: null, text: 'Оборот титула: УДК, ББК, ISBN, Аннотация.' },
    { pageIndex: 2, printedLabel: '3', text: 'Глава 1. Начало основного текста на стр. 3.' },
  ]);

  const session = importBpkgBuffer(zip, 'blind_folios.bpkg');
  try {
    assert.equal(session.ok, true, JSON.stringify(session.diagnostics));
    assert.equal(session.bookIr!.pages.length, 3);
    assert.equal(session.bookIr!.pages[0].pageIndex, 0);
    assert.equal(session.bookIr!.pages[0].printedPageLabel, null);
    assert.equal(session.bookIr!.pages[1].pageIndex, 1);
    assert.equal(session.bookIr!.pages[1].printedPageLabel, null);

    // ReaderModel also preserves all 3 pages and null printed labels without error
    const rm = session.readerModel!;
    assert.equal(rm.pages.length, 3);
    assert.equal(rm.pages[0].pageIndex, 0);
    assert.equal(rm.pages[0].printedPageLabel, null);
    assert.equal(rm.pages[1].pageIndex, 1);
    assert.equal(rm.pages[1].printedPageLabel, null);
  } finally {
    session.close();
  }
});

test('S2: Third page has printed number 3; label "3" is preserved separately from index 2', () => {
  const zip = buildPaginationFixture([
    { pageIndex: 0, printedLabel: null, text: 'Титул' },
    { pageIndex: 1, printedLabel: null, text: 'Оборот' },
    { pageIndex: 2, printedLabel: '3', text: 'Текст третьей страницы' },
  ]);

  const session = importBpkgBuffer(zip, 'page_three.bpkg');
  try {
    assert.equal(session.ok, true);
    const pg2 = session.bookIr!.pages[2];
    assert.equal(pg2.pageIndex, 2);
    assert.equal(pg2.printedPageLabel, '3');
    assert.notEqual(pg2.pageIndex, Number(pg2.printedPageLabel));

    const blk = session.bookIr!.blocks.find((b) => b.pageIndex === 2)!;
    assert.equal(blk.pageIndex, 2);
    assert.equal(blk.printedPageLabel, '3');
  } finally {
    session.close();
  }
});

test('S3: Roman numerals (i, ii, iii, iv) are preserved as text string labels without coerced numbers', () => {
  const zip = buildPaginationFixture([
    { pageIndex: 0, printedLabel: null, text: 'Титул' },
    { pageIndex: 1, printedLabel: 'i', text: 'Введение. Страница i' },
    { pageIndex: 2, printedLabel: 'ii', text: 'Введение. Страница ii' },
    { pageIndex: 3, printedLabel: 'iii', text: 'Введение. Страница iii' },
    { pageIndex: 4, printedLabel: 'iv', text: 'Введение. Страница iv' },
    { pageIndex: 5, printedLabel: '1', text: 'Глава 1. Страница 1' },
  ]);

  const session = importBpkgBuffer(zip, 'roman_numerals.bpkg');
  try {
    assert.equal(session.ok, true);
    assert.equal(session.bookIr!.pages[1].printedPageLabel, 'i');
    assert.equal(session.bookIr!.pages[2].printedPageLabel, 'ii');
    assert.equal(session.bookIr!.pages[3].printedPageLabel, 'iii');
    assert.equal(session.bookIr!.pages[4].printedPageLabel, 'iv');
    assert.equal(session.bookIr!.pages[5].printedPageLabel, '1');
  } finally {
    session.close();
  }
});

test('S4: Pages without printed number do not trigger validation error or processing failure', () => {
  const zip = buildPaginationFixture([
    { pageIndex: 0, printedLabel: null, text: 'Страница без номера 1' },
    { pageIndex: 1, printedLabel: null, text: 'Страница без номера 2' },
    { pageIndex: 2, printedLabel: null, text: 'Страница без номера 3' },
  ]);

  const session = importBpkgBuffer(zip, 'all_unnumbered.bpkg');
  try {
    assert.equal(session.ok, true);
    assert.equal(session.stages.schemaValid, true);
    assert.equal(session.stages.crossRefValid, true);
    assert.equal(session.bookIr!.pages.every((p) => p.printedPageLabel === null), true);
  } finally {
    session.close();
  }
});

test('S5: Unrecognized OCR page number remains null without fabricated synthetic digits', () => {
  const zip = buildPaginationFixture([
    { pageIndex: 0, printedLabel: null, text: 'Страница со смазанным колонтитулом' },
  ]);

  const session = importBpkgBuffer(zip, 'unrecognized_ocr.bpkg');
  try {
    assert.equal(session.ok, true);
    assert.equal(session.bookIr!.pages[0].printedPageLabel, null);
    assert.equal(session.bookIr!.blocks[0].printedPageLabel, null);
    assert.equal(session.readerModel!.pages[0].printedPageLabel, null);
  } finally {
    session.close();
  }
});

test('S6: Blank page in book block is preserved as a physical page with coverage_class "blank"', () => {
  const zip = buildPaginationFixture([
    { pageIndex: 0, printedLabel: null, text: 'Титульный лист' },
    { pageIndex: 1, printedLabel: null, text: '' /* пустая страница */, coverageClass: 'blank' },
    { pageIndex: 2, printedLabel: '1', text: 'Текст после пустой страницы' },
  ]);

  const session = importBpkgBuffer(zip, 'blank_page.bpkg');
  try {
    assert.equal(session.ok, true);
    assert.equal(session.bookIr!.pages.length, 3);
    assert.equal(session.bookIr!.pages[1].coverageClass, 'blank');
    assert.equal(session.bookIr!.pages[1].nodeIds.length, 0);
    // ReaderModel also contains the blank page
    assert.equal(session.readerModel!.pages[1].blocks.length, 0);
    assert.equal(session.readerModel!.pages[1].coverageClass, 'blank');
  } finally {
    session.close();
  }
});

test('S7: Main numbering starts with "1" after preliminary section (offset pagination)', () => {
  const zip = buildPaginationFixture([
    { pageIndex: 0, printedLabel: null, text: 'Титул' },
    { pageIndex: 1, printedLabel: null, text: 'Оборот' },
    { pageIndex: 2, printedLabel: 'i', text: 'Предисловие i' },
    { pageIndex: 3, printedLabel: 'ii', text: 'Предисловие ii' },
    { pageIndex: 4, printedLabel: '1', text: 'Глава 1: Основной текст' },
    { pageIndex: 5, printedLabel: '2', text: 'Глава 1: Продолжение' },
  ]);

  const session = importBpkgBuffer(zip, 'offset_numbering.bpkg');
  try {
    assert.equal(session.ok, true);
    // Physical index 4 has printed label "1"
    const p4 = session.bookIr!.pages[4];
    assert.equal(p4.pageIndex, 4);
    assert.equal(p4.printedPageLabel, '1');

    // PDF navigation target must be pageIndex 4 (5th sheet of PDF)
    const pos = createReadingPosition(session.bookIr!, session.bookIr!.blocks.find((b) => b.pageIndex === 4)!.nodeId)!;
    assert.equal(pos.pageIndex, 4);
    assert.equal(pos.printedPageLabel, '1');
    const resolved = resolveReadingPosition(session.bookIr!, pos);
    assert.equal(resolved.pageIndex, 4);
  } finally {
    session.close();
  }
});

test('S8: Printed number mismatch with PDF index: both values stored and used independently', () => {
  const zip = buildPaginationFixture([
    { pageIndex: 0, printedLabel: '100', text: 'Книга из сборника: стр. 100 на первом листе' },
    { pageIndex: 1, printedLabel: '101', text: 'стр. 101 на втором листе' },
  ]);

  const session = importBpkgBuffer(zip, 'disjoint_pagination.bpkg');
  try {
    assert.equal(session.ok, true);
    const p0 = session.bookIr!.pages[0];
    assert.equal(p0.pageIndex, 0);
    assert.equal(p0.printedPageLabel, '100');

    // Bookmark stores both pageIndex and printedPageLabel
    const bm = createCompoundBookmark(session.bookIr!, session.bookIr!.blocks[0].nodeId)!;
    assert.equal(bm.pageIndex, 0);
    assert.equal(bm.printedPageLabel, '100');

    const res = resolveBookmark(session.bookIr!, bm);
    assert.equal(res.status, 'EXACT_NODE');
    assert.equal(res.pageIndex, 0); // Open page 0 in PDF viewer, not page 100!
  } finally {
    session.close();
  }
});
