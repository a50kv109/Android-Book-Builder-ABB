export type Severity = 'ERROR' | 'WARNING' | 'INFO';

export interface DiagnosticItem {
  code: string;
  severity: Severity;
  stage:
    | 'zip'
    | 'integrity'
    | 'schema'
    | 'semver'
    | 'cross_ref'
    | 'book_ir'
    | 'search_db'
    | 'reader';
  file?: string;
  path?: string;
  message: string;
}

export type AbbReliabilityStatus =
  | 'CONFIRMED'
  | 'REJECTED'
  | 'LOST'
  | 'RECONSTRUCTED'
  | 'UNCERTAIN'
  | 'NOT_REVIEWED';

export interface NormalizedBboxTuple {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export interface BookIrAnchor {
  kind: 'page_anchor' | 'region_anchor' | 'text_anchor';
  pageIndex: number;
  printedPageLabel: string | null;
  coordinateSpace?: string;
  bbox?: NormalizedBboxTuple;
  sourceBlockId?: string | null;
  charStart?: number | null;
  charEnd?: number | null;
  quoteHash?: string;
  quoteHashAlgorithm?: string;
  segmentIndex?: number;
  extensions: Record<string, unknown>;
}

export interface BookIrBlock {
  nodeId: string;
  kind: string;
  readingOrder: number;
  pageIndex: number;
  printedPageLabel: string | null;
  parentNodeId: string | null;
  sectionTitle: string | null;
  headingLevel: number | null;
  roleTag: string | null;
  language: string | null;
  rawText: string;
  rawTextHash: string;
  normalizedText: string | null;
  normalizedTextSha256: string | null;
  effectiveText: string;
  textDiffKind: string | null;
  dehyphenationCount: number;
  sourceBlockIds: string[];
  anchors: BookIrAnchor[];
  status: {
    processingState: string;
    humanStatus: string;
    reliabilityStatus: AbbReliabilityStatus;
    includeInDefaultReading: boolean;
    autoCheck: Record<string, unknown>;
    humanVerification: Record<string, unknown>;
    extensions: Record<string, unknown>;
  };
  tableSummary: Record<string, unknown> | null;
  formulaSummary: Record<string, unknown> | null;
  figureSummary: Record<string, unknown> | null;
  extensions: Record<string, unknown>;
}

export interface BookIrPage {
  pageIndex: number;
  printedPageLabel: string | null;
  widthPt: number;
  heightPt: number;
  rotationDeg: number;
  mediaBox: number[] | null;
  cropBox: number[] | null;
  coordinateSpace: string;
  coverageClass: string;
  recommendedAction: string | null;
  hasTextLayer: boolean | null;
  hasEncodingWarning: boolean | null;
  nodeIds: string[];
  extensions: Record<string, unknown>;
}

export interface BookIrTocItem {
  tocId: string;
  title: string;
  level: number;
  pageIndex: number;
  printedPageLabel: string | null;
  nodeId: string | null;
  targetExists: boolean;
  children: BookIrTocItem[];
}

export interface AbbBookIR {
  contractVersion: string;
  bookId: string;
  packageRevision: number;
  packageKind: string;
  packageVariant: string;
  completenessTier: string;
  productionReadiness: string;
  sourcePdf: {
    archivePath: string;
    sha256: string;
    sizeBytes: number;
    pageCount: number;
    zipMethod: number;
  };
  searchDb: {
    included: boolean;
    archivePath: string | null;
    schemaVersion: string | null;
    metadataOk: boolean;
  };
  capabilities: string[];
  producer: Record<string, unknown>;
  passport: {
    missingFieldsPolicy: string;
    title: string;
    subtitle: string | null;
    authors: string[];
    publisher: string | null;
    year: number | null;
    edition: string | null;
    isbn: string | null;
    language: string;
    languages: string[];
    classification: Record<string, unknown>;
    cover: Record<string, unknown> | null;
    reconstructionDisclaimer: string;
    extensions: Record<string, unknown>;
  };
  sources: Array<Record<string, unknown>>;
  primarySourceId: string;
  readiness: {
    generatedAt: string;
    productionReadiness: string;
    metrics: Record<string, Record<string, unknown>>;
    diagnostics: Record<string, unknown> | null;
    warnings: string[];
    errors: string[];
    extensions: Record<string, unknown>;
  };
  relationsFormat: string;
  relations: Array<Record<string, unknown>>;
  pages: BookIrPage[];
  blocks: BookIrBlock[];
  toc: BookIrTocItem[];
  tocNavigationFlat: Array<Record<string, unknown>>;
  assetPaths: string[];
  extensions: {
    packageMeta: Record<string, unknown>;
    bookSource: Record<string, unknown>;
    pageMap: Record<string, unknown>;
    passport: Record<string, unknown>;
    sources: Record<string, unknown>;
    readinessReport: Record<string, unknown>;
  };
}

export interface CompoundBookmark {
  id: string;
  bookId: string;
  sourcePdfSha256: string;
  packageRevision: number;
  nodeId: string;
  pageIndex: number;
  printedPageLabel: string | null;
  bbox: NormalizedBboxTuple | null;
  rawTextHash: string;
  excerpt: string;
  savedAt: string;
}

export interface BookmarkResolution {
  status: 'EXACT_NODE' | 'NODE_TEXT_CHANGED' | 'FALLBACK_PAGE_ONLY';
  pageIndex: number;
  nodeId: string | null;
  warning: string | null;
}

export interface StageOutcome {
  zipValid: boolean;
  integrityValid: boolean;
  schemaValid: boolean;
  semverValid: boolean;
  crossRefValid: boolean;
  bookIrBuilt: boolean;
  searchDbAttached: boolean;
  searchFallbackReady: boolean;
  readerModelBuilt: boolean;
}

export interface ImportResult {
  ok: boolean;
  sourceFile: string;
  stages: StageOutcome;
  diagnostics: DiagnosticItem[];
  bookIr: AbbBookIR | null;
  rawPackageJson?: Record<string, unknown>;
  entryCount: number;
}
