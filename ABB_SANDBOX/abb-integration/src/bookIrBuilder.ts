import type { SafeZipEntry } from './zipReader.ts';
import type { ProductionJsonFile } from './schemaValidator.ts';
import { extractExtensions } from './schemaValidator.ts';
import { mapHumanVerificationToReliability } from './statusMapper.ts';
import type { AbbBookIR, BookIrAnchor, BookIrBlock, BookIrPage, BookIrTocItem } from './types.ts';

function normalizeTocItems(
  rawToc: Array<Record<string, any>>,
  blockPageById: Map<string, number>,
  level = 1
): BookIrTocItem[] {
  return rawToc.map((item, idx) => {
    const nodeId = typeof item.node_id === 'string' ? item.node_id : null;
    const resolvedPage = nodeId ? blockPageById.get(nodeId) : undefined;
    const children = Array.isArray(item.children)
      ? normalizeTocItems(item.children, blockPageById, level + 1)
      : [];
    return {
      tocId: String(item.toc_id ?? item.id ?? `toc_${level}_${idx}`),
      title: String(item.title ?? ''),
      level: typeof item.level === 'number' ? item.level : level,
      pageIndex:
        typeof item.page_index === 'number'
          ? item.page_index
          : typeof resolvedPage === 'number'
            ? resolvedPage
            : 0,
      printedPageLabel:
        typeof item.printed_page_label === 'string' ? item.printed_page_label : null,
      nodeId,
      targetExists: nodeId ? blockPageById.has(nodeId) : false,
      children,
    };
  });
}

export function buildAbbBookIr(
  byPath: Map<string, SafeZipEntry>,
  docs: Record<ProductionJsonFile, Record<string, any>>,
  tocRaw: Array<Record<string, any>>,
  relationsRaw: Array<Record<string, any>>
): AbbBookIR {
  const meta = docs['package-meta.json'];
  const bookSource = docs['content/book-source.json'];
  const pageMap = docs['navigation/page-map.json'];
  const passport = docs['passport/metadata.json'];
  const sourcesDoc = docs['provenance/sources.json'];
  const readiness = docs['reports/readiness-report.json'];

  const srcPdf = byPath.get('source.pdf')!;

  const blocks: BookIrBlock[] = ((bookSource.blocks as Array<Record<string, any>>) ?? []).map(
    (blk) => {
      const statusRaw = (blk.status ?? {}) as Record<string, any>;
      const hvRaw = (statusRaw.human_verification ?? {}) as Record<string, any>;
      const mapped = mapHumanVerificationToReliability(
        String(statusRaw.processing_state ?? 'processed'),
        {
          status: hvRaw.status,
          reviewer: hvRaw.reviewer,
          reviewed_at: hvRaw.reviewed_at,
        }
      );

      const anchors: BookIrAnchor[] = ((blk.anchors as Array<Record<string, any>>) ?? []).map(
        (a) => {
          const base: BookIrAnchor = {
            kind: a.kind,
            pageIndex: Number(a.page_index ?? blk.page_index),
            printedPageLabel:
              typeof a.printed_page_label === 'string' ? a.printed_page_label : null,
            extensions: extractExtensions(a),
          };
          if (a.kind === 'region_anchor' && Array.isArray(a.bbox)) {
            base.coordinateSpace = a.coordinate_space;
            base.bbox = {
              x0: a.bbox[0],
              y0: a.bbox[1],
              x1: a.bbox[2],
              y1: a.bbox[3],
            };
          } else if (a.kind === 'text_anchor') {
            base.sourceBlockId = a.source_block_id ?? null;
            base.charStart = typeof a.char_start === 'number' ? a.char_start : null;
            base.charEnd = typeof a.char_end === 'number' ? a.char_end : null;
            base.quoteHash = a.quote_hash;
            base.quoteHashAlgorithm = a.quote_hash_algorithm;
            base.segmentIndex = typeof a.segment_index === 'number' ? a.segment_index : 0;
          }
          return base;
        }
      );

      const rawText = String(blk.raw_text ?? '');
      const normalizedText = typeof blk.normalized_text === 'string' ? blk.normalized_text : null;

      return {
        nodeId: blk.node_id,
        kind: blk.kind,
        readingOrder: blk.reading_order,
        pageIndex: blk.page_index,
        printedPageLabel: typeof blk.printed_page_label === 'string' ? blk.printed_page_label : null,
        parentNodeId: blk.parent_node_id ?? null,
        sectionTitle: blk.section_title ?? null,
        headingLevel: typeof blk.heading_level === 'number' ? blk.heading_level : null,
        roleTag: blk.role_tag ?? null,
        language: blk.language ?? null,
        rawText,
        rawTextHash: blk.raw_text_hash,
        normalizedText,
        normalizedTextSha256: blk.normalized_text_sha256 ?? null,
        // Per BPKG_V1_0_0_FIELD_MAPPING.md §2: derive effective_text inside ABB adapter without fabricating data
        effectiveText: normalizedText ?? rawText,
        textDiffKind: blk.text_diff_kind ?? null,
        dehyphenationCount: typeof blk.dehyphenation_count === 'number' ? blk.dehyphenation_count : 0,
        sourceBlockIds: Array.isArray(blk.source_block_ids) ? [...blk.source_block_ids] : [],
        anchors,
        status: {
          processingState: String(statusRaw.processing_state ?? 'processed'),
          humanStatus: String(hvRaw.status ?? 'not_reviewed'),
          reliabilityStatus: mapped.reliabilityStatus,
          includeInDefaultReading: mapped.includeInDefaultReading,
          autoCheck: (statusRaw.auto_check ?? {}) as Record<string, unknown>,
          humanVerification: hvRaw,
          extensions: extractExtensions(statusRaw),
        },
        tableSummary: blk.table_summary ?? null,
        formulaSummary: blk.formula_summary ?? null,
        figureSummary: blk.figure_summary ?? null,
        extensions: extractExtensions(blk),
      };
    }
  );

  const blockPageById = new Map(blocks.map((b) => [b.nodeId, b.pageIndex]));

  const pages: BookIrPage[] = ((pageMap.pages as Array<Record<string, any>>) ?? []).map((pg) => ({
    pageIndex: pg.page_index,
    printedPageLabel: typeof pg.printed_page_label === 'string' ? pg.printed_page_label : null,
    widthPt: pg.width_pt,
    heightPt: pg.height_pt,
    rotationDeg: pg.rotation_deg,
    mediaBox: Array.isArray(pg.media_box) ? [...pg.media_box] : null,
    cropBox: Array.isArray(pg.crop_box) ? [...pg.crop_box] : null,
    coordinateSpace: pg.coordinate_space,
    coverageClass: pg.coverage_class,
    recommendedAction: pg.recommended_action ?? null,
    hasTextLayer: typeof pg.has_text_layer === 'boolean' ? pg.has_text_layer : null,
    hasEncodingWarning:
      typeof pg.has_encoding_warning === 'boolean' ? pg.has_encoding_warning : null,
    nodeIds: Array.isArray(pg.node_ids) ? [...pg.node_ids] : [],
    extensions: extractExtensions(pg),
  }));

  const bib = (passport.bibliography ?? {}) as Record<string, any>;
  const assetPaths = Array.from(byPath.keys())
    .filter((p) => p.startsWith('assets/'))
    .sort();

  const toc = normalizeTocItems(tocRaw, blockPageById);

  return {
    contractVersion: String(meta.schema_version),
    bookId: String(meta.book_id),
    packageRevision: Number(meta.package_revision),
    packageKind: String(meta.package_kind),
    packageVariant: String(meta.package_variant),
    completenessTier: String(meta.completeness_tier),
    productionReadiness: String(meta.production_readiness),
    sourcePdf: {
      archivePath: 'source.pdf',
      sha256: String(meta.source_pdf_sha256),
      sizeBytes: srcPdf.data.length,
      pageCount: Number(pageMap.page_count),
      zipMethod: srcPdf.method,
    },
    searchDb: {
      included: Boolean(meta.search_db_included) && byPath.has('search.db'),
      archivePath: byPath.has('search.db') ? 'search.db' : null,
      schemaVersion: null,
      metadataOk: false,
    },
    capabilities: Array.isArray(meta.capabilities) ? [...meta.capabilities] : [],
    producer: (meta.producer ?? {}) as Record<string, unknown>,
    passport: {
      missingFieldsPolicy: String(passport.missing_fields_policy),
      title: String(bib.title ?? ''),
      subtitle: bib.subtitle ?? null,
      authors: Array.isArray(bib.authors) ? [...bib.authors] : [],
      publisher: bib.publisher ?? null,
      year: typeof bib.year === 'number' ? bib.year : null,
      edition: bib.edition ?? null,
      isbn: bib.isbn ?? null,
      language: String(bib.language ?? 'und'),
      languages: Array.isArray(bib.languages) ? [...bib.languages] : [],
      classification: (passport.classification ?? {}) as Record<string, unknown>,
      cover: (passport.cover ?? null) as Record<string, unknown> | null,
      reconstructionDisclaimer: String(passport.reconstruction_disclaimer ?? ''),
      extensions: extractExtensions(passport),
    },
    sources: Array.isArray(sourcesDoc.sources) ? [...sourcesDoc.sources] : [],
    primarySourceId: String(sourcesDoc.primary_source_id),
    readiness: {
      generatedAt: String(readiness.generated_at),
      productionReadiness: String(readiness.production_readiness),
      metrics: (readiness.metrics ?? {}) as Record<string, Record<string, unknown>>,
      diagnostics: (readiness.diagnostics ?? null) as Record<string, unknown> | null,
      warnings: Array.isArray(readiness.warnings) ? [...readiness.warnings] : [],
      errors: Array.isArray(readiness.errors) ? [...readiness.errors] : [],
      extensions: extractExtensions(readiness),
    },
    relationsFormat: String(meta.relations_format),
    relations: relationsRaw,
    pages,
    blocks,
    toc,
    tocNavigationFlat: Array.isArray(pageMap.toc_navigation) ? [...pageMap.toc_navigation] : [],
    assetPaths,
    extensions: {
      packageMeta: extractExtensions(meta),
      bookSource: extractExtensions(bookSource),
      pageMap: extractExtensions(pageMap),
      passport: extractExtensions(passport),
      sources: extractExtensions(sourcesDoc),
      readinessReport: extractExtensions(readiness),
    },
  };
}
