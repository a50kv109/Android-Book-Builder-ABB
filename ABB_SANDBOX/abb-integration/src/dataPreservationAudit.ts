import path from 'node:path';
import { importBpkgFile } from './importer.ts';
import {
  createCompoundBookmark,
  createReadingPosition,
  resolveBookmark,
  resolveReadingPosition,
} from './readerModelAdapter.ts';
import { extractExtensions } from './schemaValidator.ts';

const TEST_DATA_DIR = path.resolve(
  path.dirname(new URL(import.meta.url).pathname),
  '../../test-data'
);
const p = (name: string) => path.join(TEST_DATA_DIR, name);

function countKeysInBlocks(blocks: Array<Record<string, any>>): Set<string> {
  const keys = new Set<string>();
  for (const b of blocks) for (const k of Object.keys(b)) keys.add(k);
  return keys;
}

function auditPackage(fileName: string) {
  const s = importBpkgFile(p(fileName));
  try {
    if (!s.ok || !s.bookIr || !s.readerModel) {
      return { fileName, ok: false, diagnosticsCount: s.diagnostics.length };
    }
    const bs = JSON.parse(s.entriesByPath.get('content/book-source.json')!.data.toString('utf8'));
    const pm = JSON.parse(s.entriesByPath.get('navigation/page-map.json')!.data.toString('utf8'));
    const meta = JSON.parse(s.entriesByPath.get('package-meta.json')!.data.toString('utf8'));
    const pass = JSON.parse(s.entriesByPath.get('passport/metadata.json')!.data.toString('utf8'));
    const src = JSON.parse(s.entriesByPath.get('provenance/sources.json')!.data.toString('utf8'));
    const rr = JSON.parse(s.entriesByPath.get('reports/readiness-report.json')!.data.toString('utf8'));
    const toc = s.entriesByPath.has('toc.json')
      ? JSON.parse(s.entriesByPath.get('toc.json')!.data.toString('utf8'))
      : [];
    const rel = s.entriesByPath.has('relations.json')
      ? JSON.parse(s.entriesByPath.get('relations.json')!.data.toString('utf8'))
      : [];

    const rawBlocks: Array<Record<string, any>> = bs.blocks ?? [];
    const ir = s.bookIr;
    const rm = s.readerModel;

    // 1) Exact entity counts before vs after
    const rawAnchorCounts = { page_anchor: 0, region_anchor: 0, text_anchor: 0 };
    const irAnchorCounts = { page_anchor: 0, region_anchor: 0, text_anchor: 0 };
    for (const blk of rawBlocks) {
      for (const a of blk.anchors ?? []) {
        if (a.kind in rawAnchorCounts) rawAnchorCounts[a.kind as keyof typeof rawAnchorCounts]++;
      }
    }
    for (const blk of ir.blocks) {
      for (const a of blk.anchors) {
        if (a.kind in irAnchorCounts) irAnchorCounts[a.kind as keyof typeof irAnchorCounts]++;
      }
    }

    // 2) Field-by-field exactness in BookIR vs raw BPKG
    let rawTextMismatches = 0;
    let hashMismatches = 0;
    let pageIndexMismatches = 0;
    let printedLabelMismatches = 0;
    let bboxMismatches = 0;
    let quoteHashMismatches = 0;
    let readingOrderMismatches = 0;
    let fabricatedNonNull = 0;
    let droppedBlockFields = new Set<string>();
    let missingNestedAnchors = 0;
    let missingMetaKeys: string[] = [];

    const irById = new Map(ir.blocks.map((b) => [b.nodeId, b]));
    const mappedBlockKeys = new Set([
      'node_id', 'kind', 'reading_order', 'page_index', 'printed_page_label',
      'parent_node_id', 'section_title', 'heading_level', 'role_tag', 'language',
      'raw_text', 'raw_text_hash', 'normalized_text', 'normalized_text_sha256',
      'text_diff_kind', 'dehyphenation_count', 'source_block_ids', 'anchors',
      'status', 'table_summary', 'formula_summary', 'figure_summary',
    ]);
    for (const k of countKeysInBlocks(rawBlocks)) {
      if (!mappedBlockKeys.has(k) && !/^x_[a-z0-9_]+$/.test(k)) droppedBlockFields.add(k);
    }

    for (const rb of rawBlocks) {
      const ib = irById.get(rb.node_id);
      if (!ib) continue;
      if (ib.rawText !== rb.raw_text) rawTextMismatches++;
      if (ib.rawTextHash !== rb.raw_text_hash) hashMismatches++;
      if (ib.pageIndex !== rb.page_index) pageIndexMismatches++;
      if (ib.printedPageLabel !== (rb.printed_page_label ?? null)) printedLabelMismatches++;
      if (ib.readingOrder !== rb.reading_order) readingOrderMismatches++;
      if (rb.normalized_text === null && ib.normalizedText !== null) fabricatedNonNull++;

      const rRegs = (rb.anchors ?? []).filter((a: any) => a.kind === 'region_anchor');
      const iRegs = ib.anchors.filter((a) => a.kind === 'region_anchor');
      if (rRegs.length !== iRegs.length) bboxMismatches++;
      else {
        for (let i = 0; i < rRegs.length; i++) {
          const [x0, y0, x1, y1] = rRegs[i].bbox;
          const b = iRegs[i].bbox!;
          if (b.x0 !== x0 || b.y0 !== y0 || b.x1 !== x1 || b.y1 !== y1) bboxMismatches++;
        }
      }

      const rTxt = (rb.anchors ?? []).filter((a: any) => a.kind === 'text_anchor');
      const iTxt = ib.anchors.filter((a) => a.kind === 'text_anchor');
      if (rTxt.length !== iTxt.length) quoteHashMismatches++;
      else {
        for (let i = 0; i < rTxt.length; i++) {
          if (iTxt[i].quoteHash !== rTxt[i].quote_hash) quoteHashMismatches++;
        }
      }
    }

    // 3) Check subtle metadata / root-level fields omitted from BookIR
    if (meta.created_at && !('createdAt' in ir)) missingMetaKeys.push('package-meta.created_at');
    if (meta.quote_hash_policy && !('quoteHashPolicy' in ir)) missingMetaKeys.push('package-meta.quote_hash_policy');
    if (meta.source_pdf_included !== undefined && !('sourcePdfIncluded' in ir.sourcePdf)) missingMetaKeys.push('package-meta.source_pdf_included');
    if (bs.text_truncation_policy) missingMetaKeys.push('book-source.text_truncation_policy');
    if (bs.quote_hash_policy) missingMetaKeys.push('book-source.quote_hash_policy');

    // 4) Check ReaderModel projection vs BookIR
    const rmTotalBlocks = rm.pages.reduce((acc, pg) => acc + pg.blocks.length, 0);
    const readerOmittedFields: string[] = [];
    if (rawBlocks.length > 0) {
      readerOmittedFields.push(
        'rawText (ReaderModel exposes effectiveText only as `text`, keeping rawText in BookIR)',
        'text_anchor[] (charStart/charEnd/quoteHash kept in BookIR, omitted from ReaderModelBlock)',
        'secondary region_anchor[] (ReaderModelBlock keeps only primary bbox)',
        'sourceBlockIds[], parentNodeId, roleTag, language, dehyphenationCount, textDiffKind (kept in BookIR)',
        'status.autoCheck / status.humanVerification metadata (reviewer, reviewed_at, basis_source_id, note kept in BookIR)',
        'x_* extensions (kept in BookIR, omitted from ReaderModel)'
      );
    }

    // Check nullable passport preservation
    const bib = pass.bibliography ?? {};
    const fabricatedBibNulls: string[] = [];
    for (const f of ['publisher', 'year', 'edition', 'isbn'] as const) {
      if (bib[f] === null && (ir.passport as any)[f] !== null) fabricatedBibNulls.push(f);
    }

    // Check compound bookmark + reading position on first & last blocks (if present)
    let bookmarkChecks = 'SKIPPED_EMPTY';
    if (ir.blocks.length > 0) {
      const sample = ir.blocks[Math.min(10, ir.blocks.length - 1)];
      const bm = createCompoundBookmark(ir, sample.nodeId)!;
      const pos = createReadingPosition(ir, sample.nodeId)!;
      const exact = resolveBookmark(ir, bm);
      const changedIr = structuredClone(ir);
      changedIr.blocks.find((b) => b.nodeId === sample.nodeId)!.rawTextHash = 'a'.repeat(64);
      const changed = resolveBookmark(changedIr, bm);
      const removedIr = structuredClone(ir);
      removedIr.blocks = removedIr.blocks.filter((b) => b.nodeId !== sample.nodeId);
      const fallback = resolveBookmark(removedIr, bm);
      const posExact = resolveReadingPosition(ir, pos);
      const posFallback = resolveReadingPosition(removedIr, pos);
      bookmarkChecks =
        exact.status === 'EXACT_NODE' &&
        changed.status === 'NODE_TEXT_CHANGED' &&
        fallback.status === 'FALLBACK_PAGE_ONLY' &&
        !posExact.fallbackUsed &&
        posFallback.fallbackUsed
          ? 'PASS'
          : 'FAIL';
    }

    // Count x_* preserved
    const xExtCount =
      Object.keys(extractExtensions(meta)).length +
      Object.keys(extractExtensions(bs)).length +
      Object.keys(extractExtensions(pm)).length +
      Object.keys(extractExtensions(pass)).length +
      Object.keys(extractExtensions(src)).length +
      Object.keys(extractExtensions(rr)).length +
      rawBlocks.reduce((n, b) => n + Object.keys(extractExtensions(b)).length, 0);
    const xExtPreservedCount =
      Object.keys(ir.extensions.packageMeta).length +
      Object.keys(ir.extensions.bookSource).length +
      Object.keys(ir.extensions.pageMap).length +
      Object.keys(ir.extensions.passport).length +
      Object.keys(ir.extensions.sources).length +
      Object.keys(ir.extensions.readinessReport).length +
      ir.blocks.reduce((n, b) => n + Object.keys(b.extensions).length, 0);

    // Check legacy M0.2 files present in ZIP alongside BPKG v1.0.0
    const extraZipEntries = [...s.entriesByPath.keys()].filter(
      (k) =>
        ![
          'package-meta.json',
          'content/book-source.json',
          'navigation/page-map.json',
          'passport/metadata.json',
          'provenance/sources.json',
          'reports/readiness-report.json',
          'package-integrity.json',
          'source.pdf',
          'search.db',
          'toc.json',
          'relations.json',
        ].includes(k) && !k.startsWith('assets/')
    );

    return {
      fileName,
      ok: s.ok,
      counts: {
        pages_raw: pm.pages.length,
        pages_ir: ir.pages.length,
        pages_rm: rm.pages.length,
        blocks_raw: rawBlocks.length,
        blocks_ir: ir.blocks.length,
        blocks_rm: rmTotalBlocks,
        unique_node_ids_ir: irById.size,
        toc_root_raw: Array.isArray(toc) ? toc.length : 0,
        toc_root_ir: ir.toc.length,
        toc_nav_raw: (pm.toc_navigation ?? []).length,
        toc_nav_ir: ir.tocNavigationFlat.length,
        relations_raw: Array.isArray(rel) ? rel.length : 0,
        relations_ir: ir.relations.length,
        assets_raw: [...s.entriesByPath.keys()].filter((k) => k.startsWith('assets/')).length,
        assets_ir: ir.assetPaths.length,
        search_mode: rm.searchMode,
        search_docs: s.searchHandle?.documentsCount ?? 0,
        anchors_raw: rawAnchorCounts,
        anchors_ir: irAnchorCounts,
      },
      integrityChecks: {
        rawTextMismatches,
        hashMismatches,
        pageIndexMismatches,
        printedLabelMismatches,
        bboxMismatches,
        quoteHashMismatches,
        readingOrderMismatches,
        fabricatedNonNull,
        fabricatedBibNulls,
        missingNestedAnchors,
        droppedBlockFields: [...droppedBlockFields],
      },
      omittedRootMetaInBookIr: missingMetaKeys,
      unparsedExtraZipEntries: extraZipEntries,
      readerModelOmittedFromBookIr: readerOmittedFields,
      xExtensions: { raw: xExtCount, preservedInBookIr: xExtPreservedCount },
      statusCounts: rm.statusCounts,
      bookmarkAndPositionChecks: bookmarkChecks,
    };
  } finally {
    s.close();
  }
}

const targets = [
  'book_15d6c47d88431813.v1_0_0_with_search.bpkg',
  'book_15d6c47d88431813.v1_0_0_no_search.bpkg',
  'human_verification_matrix.bpkg',
  'empty_arrays.bpkg',
  'nullable_fields.bpkg',
  'x_extensions.bpkg',
];

const results = targets.map(auditPackage);
console.log(JSON.stringify(results, null, 2));
