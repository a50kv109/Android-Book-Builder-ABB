import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { readSafeZipBuffer, writeSafeZipBuffer, type WriteZipInput } from './zipReader.ts';
import { sha256Hex } from './crossRefValidator.ts';
import { PRODUCTION_JSON_FILES } from './schemaValidator.ts';

const TEST_DATA_DIR = path.resolve(
  path.dirname(new URL(import.meta.url).pathname),
  '../../test-data'
);

interface EntryMap {
  [rel: string]: { data: Buffer; method: 0 | 8 };
}

function loadZipToMap(filePath: string): EntryMap {
  const entries = readSafeZipBuffer(fs.readFileSync(filePath));
  const out: EntryMap = {};
  for (const e of entries) {
    out[e.path] = { data: Buffer.from(e.data), method: e.method === 0 ? 0 : 8 };
  }
  return out;
}

function rebuildIntegrityJson(map: EntryMap): Buffer {
  const files: Record<string, { sha256: string; size_bytes: number }> = {};
  for (const rel of Object.keys(map).sort()) {
    if (rel === 'package-integrity.json') continue;
    files[rel] = {
      sha256: sha256Hex(map[rel].data),
      size_bytes: map[rel].data.length,
    };
  }
  return Buffer.from(
    JSON.stringify(
      {
        algorithm: 'sha256',
        generated_at: '2026-12-29T00:00:00.000Z',
        files,
      },
      null,
      2
    ),
    'utf8'
  );
}

function writeMapAsBpkg(map: EntryMap, outName: string, skipIntegrityRebuild = false): string {
  const finalMap: EntryMap = { ...map };
  if (!skipIntegrityRebuild) {
    finalMap['package-integrity.json'] = {
      data: rebuildIntegrityJson(finalMap),
      method: 8,
    };
  }
  const inputs: WriteZipInput[] = Object.keys(finalMap)
    .sort()
    .map((rel) => ({
      path: rel,
      data: finalMap[rel].data,
      method: finalMap[rel].method,
    }));
  const outPath = path.join(TEST_DATA_DIR, outName);
  fs.writeFileSync(outPath, writeSafeZipBuffer(inputs));
  return outPath;
}

function setJson(map: EntryMap, rel: string, obj: unknown): void {
  map[rel] = {
    data: Buffer.from(JSON.stringify(obj, null, 2), 'utf8'),
    method: 8,
  };
}

function getJson(map: EntryMap, rel: string): any {
  return JSON.parse(map[rel].data.toString('utf8'));
}

/**
 * Applies strictly the 4 minimal contract transforms from raw BRN Stage 1 (`03def74a`)
 * to BPKG v1.0.0 without fabricating any content or metadata.
 */
function upgradeRawBrnToV100(raw: EntryMap): EntryMap {
  const next: EntryMap = {};
  for (const [k, v] of Object.entries(raw)) {
    next[k] = { data: Buffer.from(v.data), method: v.method };
  }

  // Transform 1: rename format_version -> schema_version in all 6 production JSON files
  for (const rel of PRODUCTION_JSON_FILES) {
    const doc = getJson(next, rel);
    if ('format_version' in doc) {
      doc.schema_version = doc.format_version;
      delete doc.format_version;
    }
    setJson(next, rel, doc);
  }

  // Transform 2: rename anchors[].kind: page|region|text -> page_anchor|region_anchor|text_anchor
  const bookSource = getJson(next, 'content/book-source.json');
  const kindMap: Record<string, string> = {
    page: 'page_anchor',
    region: 'region_anchor',
    text: 'text_anchor',
  };
  for (const blk of bookSource.blocks ?? []) {
    for (const anc of blk.anchors ?? []) {
      if (anc.kind in kindMap) {
        anc.kind = kindMap[anc.kind];
      }
    }
  }
  setJson(next, 'content/book-source.json', bookSource);

  // Transform 3: add missing_fields_policy in passport/metadata.json & primary_source_id in provenance/sources.json
  const passport = getJson(next, 'passport/metadata.json');
  passport.missing_fields_policy = 'preserve_null_never_fabricate';
  setJson(next, 'passport/metadata.json', passport);

  const sources = getJson(next, 'provenance/sources.json');
  const primary = (sources.sources ?? []).find((s: any) => s.role === 'primary_original');
  if (primary?.source_id) {
    sources.primary_source_id = primary.source_id;
  }
  setJson(next, 'provenance/sources.json', sources);

  // Transform 4: remove redundant human_verification_enum from package-meta.json
  const meta = getJson(next, 'package-meta.json');
  delete meta.human_verification_enum;
  setJson(next, 'package-meta.json', meta);

  return next;
}

function buildRuUkEdgeSearchDb(bookId: string, sourceSha256: string, blocks: Array<{ nodeId: string; text: string; pageIndex: number }>): Buffer {
  const tmpPath = path.join(os.tmpdir(), `abb-edge-search-${Date.now()}.db`);
  const db = new DatabaseSync(tmpPath);
  db.exec(`
    PRAGMA journal_mode = DELETE;
    CREATE TABLE metadata (key TEXT PRIMARY KEY, value TEXT NOT NULL);
    CREATE TABLE documents (
      rowid_id INTEGER PRIMARY KEY AUTOINCREMENT,
      node_id TEXT UNIQUE NOT NULL,
      kind TEXT NOT NULL,
      title TEXT NOT NULL,
      section_title TEXT,
      body TEXT NOT NULL,
      search_body TEXT NOT NULL,
      page_index INTEGER NOT NULL,
      printed_page_label TEXT,
      anchor_check TEXT NOT NULL,
      processing_state TEXT NOT NULL,
      human_status TEXT NOT NULL,
      bbox_x0 REAL,
      bbox_y0 REAL,
      bbox_x1 REAL,
      bbox_y1 REAL
    );
    CREATE VIRTUAL TABLE search_fts USING fts5(
      node_id UNINDEXED,
      title,
      section_title,
      body,
      tokenize='unicode61 remove_diacritics 0'
    );
  `);
  const insMeta = db.prepare('INSERT INTO metadata (key, value) VALUES (?, ?)');
  insMeta.run('book_id', bookId);
  insMeta.run('source_sha256', sourceSha256);
  insMeta.run('tokenizer', 'unicode61 remove_diacritics 0');
  insMeta.run('yo_folded', 'true');
  insMeta.run('schema_version', '1.2.0');

  const insDoc = db.prepare(`
    INSERT INTO documents (
      node_id, kind, title, section_title, body, search_body,
      page_index, printed_page_label, anchor_check, processing_state, human_status
    ) VALUES (?, 'paragraph', '', NULL, ?, ?, ?, ?, 'exact', 'processed', 'not_reviewed')
  `);
  const insFts = db.prepare(`
    INSERT INTO search_fts (node_id, title, section_title, body) VALUES (?, '', NULL, ?)
  `);

  for (const b of blocks) {
    // Real BRN searchIndexBuilder.ts folds ё->е ONLY during indexing; unicode61 splits ' and ’ into separate tokens.
    const searchBody = b.text.toLowerCase().replace(/ё/g, 'е');
    insDoc.run(b.nodeId, b.text, searchBody, b.pageIndex, String(b.pageIndex + 1));
    insFts.run(b.nodeId, searchBody);
  }
  db.close();
  const bytes = fs.readFileSync(tmpPath);
  fs.unlinkSync(tmpPath);
  return bytes;
}

function makeMinimalValidBase(bookId = 'book_synthetic_001'): EntryMap {
  const pdfBytes = Buffer.from('%PDF-1.4\n% synthetic minimal fixture for ABB Stage 1 sandbox\n1 0 obj<<>>endobj\n%%EOF\n', 'utf8');
  const pdfSha = sha256Hex(pdfBytes);
  const rawText = 'Тестовый абзац для проверки контракта BPKG v1.0.0.';
  const rawHash = sha256Hex(Buffer.from(rawText, 'utf8'));

  const map: EntryMap = {
    'source.pdf': { data: pdfBytes, method: 0 },
    'relations.json': { data: Buffer.from('[]', 'utf8'), method: 0 },
    'toc.json': { data: Buffer.from('[]', 'utf8'), method: 8 },
  };

  setJson(map, 'package-meta.json', {
    schema_version: '1.0.0',
    book_id: bookId,
    package_kind: 'production',
    package_variant: 'production_lite',
    completeness_tier: 'minimal',
    production_readiness: 'working',
    package_revision: 1,
    created_at: '2026-12-29T00:00:00.000Z',
    source_pdf_included: true,
    source_pdf_sha256: pdfSha,
    search_db_included: false,
    relations_format: 'm02_array',
    quote_hash_policy: 'sha256_exact_utf8_64hex',
    capabilities: ['source_pdf', 'full_text', 'page_map', 'passport', 'provenance', 'readiness_report'],
    producer: { name: 'ABB Sandbox Fixture', version: '1.0.0', extraction_version: '1.0.0' },
  });

  setJson(map, 'content/book-source.json', {
    schema_version: '1.0.0',
    book_id: bookId,
    source_pdf_sha256: pdfSha,
    text_truncation_policy: 'never_truncate',
    quote_hash_policy: 'sha256_exact_utf8_64hex',
    blocks: [
      {
        node_id: 'n_syn_0',
        kind: 'paragraph',
        reading_order: 0,
        page_index: 0,
        printed_page_label: '1',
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
        source_block_ids: ['s0'],
        anchors: [
          {
            kind: 'page_anchor',
            page_index: 0,
            printed_page_label: '1',
            segment_index: 0,
          },
          {
            kind: 'region_anchor',
            page_index: 0,
            printed_page_label: '1',
            coordinate_space: 'display_normalized_top_left',
            bbox: [0.1, 0.1, 0.9, 0.25],
            segment_index: 0,
          },
          {
            kind: 'text_anchor',
            page_index: 0,
            printed_page_label: '1',
            source_block_id: 's0',
            char_start: 0,
            char_end: 8,
            quote_hash: sha256Hex(Buffer.from(rawText.slice(0, 8), 'utf8')),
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
      },
    ],
  });

  setJson(map, 'navigation/page-map.json', {
    schema_version: '1.0.0',
    book_id: bookId,
    page_count: 1,
    pages: [
      {
        page_index: 0,
        printed_page_label: '1',
        width_pt: 595,
        height_pt: 842,
        rotation_deg: 0,
        media_box: null,
        crop_box: [0, 0, 595, 842],
        coordinate_space: 'display_normalized_top_left',
        coverage_class: 'digital_text',
        recommended_action: 'use_native',
        has_text_layer: true,
        has_encoding_warning: false,
        node_ids: ['n_syn_0'],
      },
    ],
    toc_navigation: [],
  });

  setJson(map, 'passport/metadata.json', {
    schema_version: '1.0.0',
    book_id: bookId,
    missing_fields_policy: 'preserve_null_never_fabricate',
    source_pdf_sha256: pdfSha,
    bibliography: {
      title: 'Синтетический тест',
      authors: [],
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
      note: 'Синтетический тестовый пакет без обложки.',
    },
    reconstruction_disclaimer: 'Тестовый пакет песочницы ABB Stage 1.',
  });

  setJson(map, 'provenance/sources.json', {
    schema_version: '1.0.0',
    book_id: bookId,
    primary_source_id: 'src_syn_0',
    sources: [
      {
        source_id: 'src_syn_0',
        role: 'primary_original',
        file_name: 'synthetic.pdf',
        archive_path: 'source.pdf',
        included_in_archive: true,
        sha256: pdfSha,
        size_bytes: pdfBytes.length,
        page_count: 1,
      },
    ],
  });

  setJson(map, 'reports/readiness-report.json', {
    schema_version: '1.0.0',
    book_id: bookId,
    source_pdf_sha256: pdfSha,
    generated_at: '2026-12-29T00:00:00.000Z',
    production_readiness: 'working',
    metrics: {
      source_integrity: {
        source_pdf_included: true,
        source_sha256_verified: true,
        page_count: 1,
      },
      text_coverage: {
        pages_with_text_layer: 1,
        pages_without_text_layer: 0,
        digital_text_pages: 1,
        scanned_pages: 0,
        corrupted_text_layer_pages: 0,
        mixed_pages: 0,
        unknown_pages: 0,
      },
      structural_extraction: {
        total_nodes: 1,
        headings: 0,
        paragraphs: 1,
        tables: 0,
        formulas: 0,
        figures: 0,
        toc_entries: 0,
        toc_ambiguous_entries: 0,
      },
      anchor_geometry: {
        total_anchors: 3,
        passed: 3,
        failed: 0,
        not_checked: 0,
      },
      encoding_quality: {
        blocks_with_encoding_warning: 0,
        pages_with_encoding_warning: 0,
        dehyphenation_edits: 0,
      },
      human_review: {
        not_reviewed: 1,
        confirmed: 0,
        reconstructed: 0,
        uncertain: 0,
        confirmed_lost: 0,
        rejected: 0,
      },
      ocr_status: {
        ocr_engine_executed: false,
        ocr_candidate_pages: 0,
      },
    },
    diagnostics: null,
    warnings: [],
    errors: [],
  });

  return map;
}

export function generateAllFixtures(): string[] {
  const generated: string[] = [];

  // 1) Upgraded real 24-page BRN Stage 1 packages (with & without search.db)
  const rawWithSearch = loadZipToMap(
    path.join(TEST_DATA_DIR, 'book_15d6c47d88431813.raw_brn_stage1.bpkg')
  );
  generated.push(
    writeMapAsBpkg(upgradeRawBrnToV100(rawWithSearch), 'book_15d6c47d88431813.v1_0_0_with_search.bpkg')
  );

  const rawNoSearch = loadZipToMap(
    path.join(TEST_DATA_DIR, 'book_15d6c47d88431813.raw_brn_stage1_no_search.bpkg')
  );
  generated.push(
    writeMapAsBpkg(upgradeRawBrnToV100(rawNoSearch), 'book_15d6c47d88431813.v1_0_0_no_search.bpkg')
  );

  // 2) bad_checksum.bpkg
  {
    const m = makeMinimalValidBase('book_bad_checksum');
    const integrity = JSON.parse(rebuildIntegrityJson(m).toString('utf8'));
    integrity.files['content/book-source.json'].sha256 = '0'.repeat(64);
    m['package-integrity.json'] = { data: Buffer.from(JSON.stringify(integrity, null, 2)), method: 8 };
    generated.push(writeMapAsBpkg(m, 'bad_checksum.bpkg', true));
  }

  // 3) missing_source_pdf.bpkg
  {
    const m = makeMinimalValidBase('book_missing_pdf');
    delete m['source.pdf'];
    generated.push(writeMapAsBpkg(m, 'missing_source_pdf.bpkg'));
  }

  // 4) deflate_source_pdf.bpkg
  {
    const m = makeMinimalValidBase('book_deflate_pdf');
    m['source.pdf'].method = 8;
    generated.push(writeMapAsBpkg(m, 'deflate_source_pdf.bpkg'));
  }

  // 5) major_v2.bpkg
  {
    const m = makeMinimalValidBase('book_major_v2');
    for (const rel of PRODUCTION_JSON_FILES) {
      const doc = getJson(m, rel);
      doc.schema_version = '2.0.0';
      setJson(m, rel, doc);
    }
    generated.push(writeMapAsBpkg(m, 'major_v2.bpkg'));
  }

  // 6) inconsistent_schema_version.bpkg
  {
    const m = makeMinimalValidBase('book_inconsistent_ver');
    const pm = getJson(m, 'navigation/page-map.json');
    pm.schema_version = '2.1.0';
    setJson(m, 'navigation/page-map.json', pm);
    generated.push(writeMapAsBpkg(m, 'inconsistent_schema_version.bpkg'));
  }

  // 7) minor_forward_1_2.bpkg (schema_version 1.2.0 + unknown optional non-x_* field)
  {
    const m = makeMinimalValidBase('book_minor_1_2');
    for (const rel of PRODUCTION_JSON_FILES) {
      const doc = getJson(m, rel);
      doc.schema_version = '1.2.0';
      setJson(m, rel, doc);
    }
    const meta = getJson(m, 'package-meta.json');
    meta.future_optional_note = 'allowed in forward MINOR 1.x';
    setJson(m, 'package-meta.json', meta);
    generated.push(writeMapAsBpkg(m, 'minor_forward_1_2.bpkg'));
  }

  // 8) unknown_non_x_field.bpkg (strict 1.0.0 rejects unknown non-x_* property)
  {
    const m = makeMinimalValidBase('book_unknown_field');
    const meta = getJson(m, 'package-meta.json');
    meta.unauthorized_field = 123;
    setJson(m, 'package-meta.json', meta);
    generated.push(writeMapAsBpkg(m, 'unknown_non_x_field.bpkg'));
  }

  // 9) forbidden_overall_percent.bpkg (A6 prohibition inside readiness-report.json)
  {
    const m = makeMinimalValidBase('book_forbidden_a6');
    const rr = getJson(m, 'reports/readiness-report.json');
    rr.overall_percent = 87;
    setJson(m, 'reports/readiness-report.json', rr);
    generated.push(writeMapAsBpkg(m, 'forbidden_overall_percent.bpkg'));
  }

  // 10) broken_refs.bpkg (dangling parent_node_id + missing cover asset)
  {
    const m = makeMinimalValidBase('book_broken_refs');
    const bs = getJson(m, 'content/book-source.json');
    bs.blocks[0].parent_node_id = 'nonexistent_parent_xyz';
    setJson(m, 'content/book-source.json', bs);
    const pp = getJson(m, 'passport/metadata.json');
    pp.cover = {
      origin: 'ORIGINAL_COVER',
      has_original_pdf_cover: true,
      source_pdf_page: 0,
      asset_path: 'assets/missing_cover.png',
      bbox: [0, 0, 1, 1],
      width: 100,
      height: 100,
      aspect_ratio: 1,
      affects_book_completeness: false,
      note: 'Негативный тест отсутствующего файла обложки.',
    };
    setJson(m, 'passport/metadata.json', pp);
    generated.push(writeMapAsBpkg(m, 'broken_refs.bpkg'));
  }

  // 11) bad_page_index.bpkg (out of range page_index)
  {
    const m = makeMinimalValidBase('book_bad_page_index');
    const bs = getJson(m, 'content/book-source.json');
    bs.blocks[0].page_index = 99;
    setJson(m, 'content/book-source.json', bs);
    generated.push(writeMapAsBpkg(m, 'bad_page_index.bpkg'));
  }

  // 12) invalid_node_id.bpkg (duplicate node_id)
  {
    const m = makeMinimalValidBase('book_dup_node_id');
    const bs = getJson(m, 'content/book-source.json');
    const dup = JSON.parse(JSON.stringify(bs.blocks[0]));
    dup.reading_order = 1;
    bs.blocks.push(dup);
    setJson(m, 'content/book-source.json', bs);
    generated.push(writeMapAsBpkg(m, 'invalid_node_id.bpkg'));
  }

  // 13) human_verification_matrix.bpkg (all 6 statuses + REJECTED distinct from UNCERTAIN)
  {
    const m = makeMinimalValidBase('book_hv_matrix');
    const bs = getJson(m, 'content/book-source.json');
    const tpl = bs.blocks[0];
    const cases = [
      { id: 'hv_confirmed', text: 'Подтверждённый человеком блок.', ps: 'processed', hv: { status: 'confirmed', reviewer: 'qa_human', reviewed_at: '2026-12-29T00:00:00Z' } },
      { id: 'hv_rejected', text: 'Отклонённый блок (не должен попадать в чтение по умолчанию).', ps: 'processed', hv: { status: 'rejected', reviewer: 'qa_human', reviewed_at: '2026-12-29T00:00:00Z' } },
      { id: 'hv_lost', text: 'Утрачено в оригинале.', ps: 'processed', hv: { status: 'confirmed_lost', reviewer: 'qa_human', reviewed_at: '2026-12-29T00:00:00Z' } },
      { id: 'hv_recon', text: 'Восстановленный фрагмент.', ps: 'processed', hv: { status: 'reconstructed', reviewer: 'qa_human', reviewed_at: '2026-12-29T00:00:00Z' } },
      { id: 'hv_uncertain', text: 'Неопределённое чтение OCR.', ps: 'ocr_required', hv: { status: 'uncertain', reviewer: null, reviewed_at: null } },
      { id: 'hv_not_reviewed', text: 'Блок без ручной проверки.', ps: 'processed', hv: { status: 'not_reviewed', reviewer: null, reviewed_at: null } },
    ];
    bs.blocks = cases.map((c, idx) => ({
      ...JSON.parse(JSON.stringify(tpl)),
      node_id: c.id,
      reading_order: idx,
      raw_text: c.text,
      raw_text_hash: sha256Hex(Buffer.from(c.text, 'utf8')),
      anchors: [{ kind: 'page_anchor', page_index: 0, printed_page_label: '1', segment_index: 0 }],
      status: {
        processing_state: c.ps,
        auto_check: {
          geometry: 'passed',
          encoding_warning: false,
          classification_source: 'heuristic',
          notes: [],
        },
        human_verification: { ...c.hv, basis_source_id: null, note: null },
      },
    }));
    setJson(m, 'content/book-source.json', bs);
    const pm = getJson(m, 'navigation/page-map.json');
    pm.pages[0].node_ids = cases.map((c) => c.id);
    setJson(m, 'navigation/page-map.json', pm);
    const rr = getJson(m, 'reports/readiness-report.json');
    rr.metrics.structural_extraction.total_nodes = cases.length;
    setJson(m, 'reports/readiness-report.json', rr);
    generated.push(writeMapAsBpkg(m, 'human_verification_matrix.bpkg'));
  }

  // 14) empty_arrays.bpkg (0 blocks, 0 toc, 0 relations, 0 authors)
  {
    const m = makeMinimalValidBase('book_empty_arrays');
    const bs = getJson(m, 'content/book-source.json');
    bs.blocks = [];
    setJson(m, 'content/book-source.json', bs);
    const pm = getJson(m, 'navigation/page-map.json');
    pm.pages[0].node_ids = [];
    pm.toc_navigation = [];
    setJson(m, 'navigation/page-map.json', pm);
    const rr = getJson(m, 'reports/readiness-report.json');
    rr.metrics.structural_extraction.total_nodes = 0;
    setJson(m, 'reports/readiness-report.json', rr);
    generated.push(writeMapAsBpkg(m, 'empty_arrays.bpkg'));
  }

  // 15) nullable_fields.bpkg (missing subtitle/publisher/year/isbn/printed_page_label stay null)
  {
    const m = makeMinimalValidBase('book_nullable');
    const bs = getJson(m, 'content/book-source.json');
    bs.blocks[0].printed_page_label = null;
    bs.blocks[0].anchors = [{ kind: 'page_anchor', page_index: 0, printed_page_label: null, segment_index: 0 }];
    setJson(m, 'content/book-source.json', bs);
    const pm = getJson(m, 'navigation/page-map.json');
    pm.pages[0].printed_page_label = null;
    setJson(m, 'navigation/page-map.json', pm);
    generated.push(writeMapAsBpkg(m, 'nullable_fields.bpkg'));
  }

  // 16) x_extensions.bpkg (round-trip preservation of x_* across package files)
  {
    const m = makeMinimalValidBase('book_x_ext');
    const meta = getJson(m, 'package-meta.json');
    meta.x_abb_channel = 'sandbox-stage1';
    setJson(m, 'package-meta.json', meta);
    const bs = getJson(m, 'content/book-source.json');
    bs.x_pipeline_tag = 'experimental_import';
    bs.blocks[0].x_note = 'custom extension preserved';
    setJson(m, 'content/book-source.json', bs);
    generated.push(writeMapAsBpkg(m, 'x_extensions.bpkg'));
  }

  // 17) fts5_ru_uk_edge.bpkg (RU ё/е, UK і/ї/є/ґ, ASCII vs typographic apostrophe)
  {
    const m = makeMinimalValidBase('book_fts5_edges');
    const edgeBlocks = [
      { nodeId: 'e_ru_yo', text: 'Расчёт жёсткости и полёт маятника в теории колебаний.', pageIndex: 0 },
      { nodeId: 'e_uk_diac', text: 'Рівняння руху фізичної системи: ґрунтовний аналіз їжака та єдності.', pageIndex: 0 },
      { nodeId: 'e_uk_apos', text: "Програмний об'єкт і пам'ять мають м’який перехід.", pageIndex: 0 },
    ];
    const bs = getJson(m, 'content/book-source.json');
    const tpl = bs.blocks[0];
    bs.blocks = edgeBlocks.map((eb, idx) => ({
      ...JSON.parse(JSON.stringify(tpl)),
      node_id: eb.nodeId,
      reading_order: idx,
      raw_text: eb.text,
      raw_text_hash: sha256Hex(Buffer.from(eb.text, 'utf8')),
      anchors: [{ kind: 'page_anchor', page_index: 0, printed_page_label: '1', segment_index: 0 }],
    }));
    setJson(m, 'content/book-source.json', bs);
    const pm = getJson(m, 'navigation/page-map.json');
    pm.pages[0].node_ids = edgeBlocks.map((b) => b.nodeId);
    setJson(m, 'navigation/page-map.json', pm);
    const rr = getJson(m, 'reports/readiness-report.json');
    rr.metrics.structural_extraction.total_nodes = edgeBlocks.length;
    setJson(m, 'reports/readiness-report.json', rr);
    const meta = getJson(m, 'package-meta.json');
    meta.search_db_included = true;
    meta.capabilities.push('search_db');
    setJson(m, 'package-meta.json', meta);
    m['search.db'] = {
      data: buildRuUkEdgeSearchDb('book_fts5_edges', meta.source_pdf_sha256, edgeBlocks),
      method: 0,
    };
    generated.push(writeMapAsBpkg(m, 'fts5_ru_uk_edge.bpkg'));
  }

  return generated;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const files = generateAllFixtures();
  console.log(`Generated ${files.length} sandbox fixture(s):`);
  for (const f of files) {
    const stat = fs.statSync(f);
    console.log(`  - ${path.basename(f)} (${stat.size} bytes)`);
  }
}
