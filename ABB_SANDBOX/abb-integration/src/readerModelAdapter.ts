import type {
  AbbBookIR,
  AbbReliabilityStatus,
  BookIrBlock,
  BookIrTocItem,
  BookmarkResolution,
  CompoundBookmark,
  NormalizedBboxTuple,
} from './types.ts';

/**
 * Reader-facing model aligned with ABB Reader UI Concept 2.1 (7 screens)
 * without mutating working `/src/prototype/*`.
 */
export interface ReaderStatusCounts {
  CONFIRMED: number;
  REJECTED: number;
  LOST: number;
  RECONSTRUCTED: number;
  UNCERTAIN: number;
  NOT_REVIEWED: number;
}

export interface ReaderModelBlock {
  nodeId: string;
  kind: string;
  readingOrder: number;
  pageIndex: number;
  printedPageLabel: string | null;
  sectionTitle: string | null;
  headingLevel: number | null;
  text: string;
  rawTextHash: string;
  reliabilityStatus: AbbReliabilityStatus;
  humanStatus: string;
  processingState: string;
  includeInDefaultReading: boolean;
  bbox: NormalizedBboxTuple | null;
  assetPath: string | null;
  tableSummary: Record<string, unknown> | null;
  formulaSummary: Record<string, unknown> | null;
  figureSummary: Record<string, unknown> | null;
}

export interface ReaderReadingPosition {
  bookId: string;
  sourcePdfSha256: string;
  packageRevision: number;
  nodeId: string;
  pageIndex: number;
  printedPageLabel: string | null;
  savedAt: string;
}

export interface ReaderModel {
  bookId: string;
  title: string;
  subtitle: string | null;
  authors: string[];
  language: string;
  publisher: string | null;
  year: number | null;
  isbn: string | null;
  cover: Record<string, unknown> | null;
  disclaimer: string;
  packageVariant: string;
  productionReadiness: string;
  completenessTier: string;
  pageCount: number;
  totalBlocks: number;
  defaultVisibleBlocks: number;
  rejectedBlocksCount: number;
  statusCounts: ReaderStatusCounts;
  sourcePdf: AbbBookIR['sourcePdf'];
  searchMode: 'SQLITE_FTS5' | 'LOCAL_FALLBACK' | 'UNAVAILABLE';
  pages: Array<{
    pageIndex: number;
    printedPageLabel: string | null;
    coverageClass: string;
    widthPt: number;
    heightPt: number;
    blocks: ReaderModelBlock[];
  }>;
  toc: BookIrTocItem[];
  tocFlatFallback: Array<Record<string, unknown>>;
  assetPaths: string[];
  readinessGroups: Record<string, Record<string, unknown>>;
  readinessWarnings: string[];
  readinessErrors: string[];
}

function getPrimaryRegionBbox(blk: BookIrBlock): NormalizedBboxTuple | null {
  const reg = blk.anchors.find((a) => a.kind === 'region_anchor' && a.bbox);
  return reg?.bbox ?? null;
}

export function buildReaderModel(
  bookIr: AbbBookIR,
  searchMode: ReaderModel['searchMode']
): ReaderModel {
  const statusCounts: ReaderStatusCounts = {
    CONFIRMED: 0,
    REJECTED: 0,
    LOST: 0,
    RECONSTRUCTED: 0,
    UNCERTAIN: 0,
    NOT_REVIEWED: 0,
  };

  const pageBuckets = new Map<number, ReaderModelBlock[]>();
  for (const pg of bookIr.pages) pageBuckets.set(pg.pageIndex, []);

  let defaultVisibleBlocks = 0;

  for (const blk of bookIr.blocks) {
    statusCounts[blk.status.reliabilityStatus] += 1;
    if (blk.status.includeInDefaultReading) defaultVisibleBlocks += 1;

    const figAsset =
      blk.figureSummary && typeof blk.figureSummary.asset_path === 'string'
        ? blk.figureSummary.asset_path
        : null;

    const modelBlock: ReaderModelBlock = {
      nodeId: blk.nodeId,
      kind: blk.kind,
      readingOrder: blk.readingOrder,
      pageIndex: blk.pageIndex,
      printedPageLabel: blk.printedPageLabel,
      sectionTitle: blk.sectionTitle,
      headingLevel: blk.headingLevel,
      text: blk.effectiveText,
      rawTextHash: blk.rawTextHash,
      reliabilityStatus: blk.status.reliabilityStatus,
      humanStatus: blk.status.humanStatus,
      processingState: blk.status.processingState,
      includeInDefaultReading: blk.status.includeInDefaultReading,
      bbox: getPrimaryRegionBbox(blk),
      assetPath: figAsset,
      tableSummary: blk.tableSummary,
      formulaSummary: blk.formulaSummary,
      figureSummary: blk.figureSummary,
    };

    const bucket = pageBuckets.get(blk.pageIndex);
    if (bucket) {
      bucket.push(modelBlock);
    } else {
      pageBuckets.set(blk.pageIndex, [modelBlock]);
    }
  }

  return {
    bookId: bookIr.bookId,
    title: bookIr.passport.title,
    subtitle: bookIr.passport.subtitle,
    authors: [...bookIr.passport.authors],
    language: bookIr.passport.language,
    publisher: bookIr.passport.publisher,
    year: bookIr.passport.year,
    isbn: bookIr.passport.isbn,
    cover: bookIr.passport.cover,
    disclaimer: bookIr.passport.reconstructionDisclaimer,
    packageVariant: bookIr.packageVariant,
    productionReadiness: bookIr.productionReadiness,
    completenessTier: bookIr.completenessTier,
    pageCount: bookIr.pages.length,
    totalBlocks: bookIr.blocks.length,
    defaultVisibleBlocks,
    rejectedBlocksCount: statusCounts.REJECTED,
    statusCounts,
    sourcePdf: { ...bookIr.sourcePdf },
    searchMode,
    pages: bookIr.pages.map((pg) => ({
      pageIndex: pg.pageIndex,
      printedPageLabel: pg.printedPageLabel,
      coverageClass: pg.coverageClass,
      widthPt: pg.widthPt,
      heightPt: pg.heightPt,
      blocks: (pageBuckets.get(pg.pageIndex) ?? []).sort((a, b) => a.readingOrder - b.readingOrder),
    })),
    toc: bookIr.toc,
    tocFlatFallback: bookIr.tocNavigationFlat,
    assetPaths: [...bookIr.assetPaths],
    readinessGroups: bookIr.readiness.metrics,
    readinessWarnings: [...bookIr.readiness.warnings],
    readinessErrors: [...bookIr.readiness.errors],
  };
}

/** Creates a compound bookmark per NODE_ID_POLICY.md (opaque node_id + fallback anchors). */
export function createCompoundBookmark(
  bookIr: AbbBookIR,
  nodeId: string,
  nowIso = new Date().toISOString()
): CompoundBookmark | null {
  const blk = bookIr.blocks.find((b) => b.nodeId === nodeId);
  if (!blk) return null;
  return {
    id: `bm_${blk.nodeId}_${Date.now()}`,
    bookId: bookIr.bookId,
    sourcePdfSha256: bookIr.sourcePdf.sha256,
    packageRevision: bookIr.packageRevision,
    nodeId: blk.nodeId,
    pageIndex: blk.pageIndex,
    printedPageLabel: blk.printedPageLabel,
    bbox: getPrimaryRegionBbox(blk),
    rawTextHash: blk.rawTextHash,
    excerpt: blk.effectiveText.slice(0, 140),
    savedAt: nowIso,
  };
}

/**
 * Resolves a compound bookmark against a current (possibly re-exported) Book IR.
 * Never parses page numbers or block kinds from node_id.
 */
export function resolveBookmark(
  bookIr: AbbBookIR,
  bookmark: CompoundBookmark
): BookmarkResolution {
  const match = bookIr.blocks.find((b) => b.nodeId === bookmark.nodeId);
  if (match) {
    if (match.rawTextHash === bookmark.rawTextHash) {
      return {
        status: 'EXACT_NODE',
        pageIndex: match.pageIndex,
        nodeId: match.nodeId,
        warning: null,
      };
    }
    return {
      status: 'NODE_TEXT_CHANGED',
      pageIndex: match.pageIndex,
      nodeId: match.nodeId,
      warning: `Текст блока изменился после обновления пакета (rev ${bookmark.packageRevision} → ${bookIr.packageRevision}).`,
    };
  }
  const safePage = Math.max(0, Math.min(bookmark.pageIndex, Math.max(0, bookIr.pages.length - 1)));
  return {
    status: 'FALLBACK_PAGE_ONLY',
    pageIndex: safePage,
    nodeId: null,
    warning: `Целевой узел больше не найден в новой ревизии пакета; выполнен переход на страницу ${safePage + 1}.`,
  };
}

export function createReadingPosition(
  bookIr: AbbBookIR,
  nodeId: string,
  nowIso = new Date().toISOString()
): ReaderReadingPosition | null {
  const blk = bookIr.blocks.find((b) => b.nodeId === nodeId);
  if (!blk) return null;
  return {
    bookId: bookIr.bookId,
    sourcePdfSha256: bookIr.sourcePdf.sha256,
    packageRevision: bookIr.packageRevision,
    nodeId: blk.nodeId,
    pageIndex: blk.pageIndex,
    printedPageLabel: blk.printedPageLabel,
    savedAt: nowIso,
  };
}

export function resolveReadingPosition(
  bookIr: AbbBookIR,
  pos: ReaderReadingPosition
): { pageIndex: number; nodeId: string | null; fallbackUsed: boolean } {
  const match = bookIr.blocks.find((b) => b.nodeId === pos.nodeId);
  if (match) {
    return { pageIndex: match.pageIndex, nodeId: match.nodeId, fallbackUsed: false };
  }
  const safePage = Math.max(0, Math.min(pos.pageIndex, Math.max(0, bookIr.pages.length - 1)));
  return { pageIndex: safePage, nodeId: null, fallbackUsed: true };
}
