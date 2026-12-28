export type ScreenId =
  | 'card'
  | 'reader'
  | 'toc'
  | 'search'
  | 'pdf'
  | 'bookmarks'
  | 'status';

export type ReaderTheme = 'light' | 'sepia' | 'dark';

export interface BboxRect {
  /** Normalized 0..1 coordinates on original PDF page */
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
}

export interface ReconstructionInfo {
  id: string;
  rawText: string;
  effectiveText: string;
  rationale: string;
  status: 'RECONSTRUCTED' | 'UNCERTAIN';
  pdfPage: number;
  bbox: BboxRect;
  scanSnippetBefore: string;
  scanSnippetDamaged: string;
  scanSnippetAfter: string;
}

export interface TextSpan {
  text: string;
  reconstruction?: ReconstructionInfo;
}

export type BlockKind = 'heading' | 'subheading' | 'paragraph' | 'future_extension_notice' | 'gap_notice';

export interface BookBlock {
  id: string;
  kind: BlockKind;
  spans: TextSpan[];
  gapRange?: string;
  gapReason?: string;
  futureExtensionKind?: 'formula' | 'table' | 'figure';
  futureExtensionCaption?: string;
  bbox?: BboxRect;
}

export interface BookPage {
  printedPage: number;
  pdfPage: number;
  chapterId: string;
  chapterTitle: string;
  sectionTitle: string;
  pageReliability: 'RECOGNIZED' | 'CONTAINS_RECONSTRUCTIONS' | 'DAMAGED_OCR';
  blocks: BookBlock[];
  pdfScanLines: {
    header: string;
    heading?: string;
    paragraphs: string[];
    formulaBox?: string;
    damagedMask?: { topPct: number; label: string };
  };
}

export interface TocEntry {
  id: string;
  level: 1 | 2 | 3;
  title: string;
  printedPage: number;
  pdfPage: number;
  hasMissingGapAfter?: boolean;
  gapNote?: string;
  children?: TocEntry[];
}

export type SearchMatchSource = 'card' | 'toc' | 'chapter' | 'heading' | 'body';

export interface SearchHit {
  id: string;
  source: SearchMatchSource;
  sourceLabel: string;
  chapterTitle: string;
  printedPage: number | null;
  pdfPage: number | null;
  snippet: string;
  matchStart: number;
  matchEnd: number;
  hasReconstruction: boolean;
  reconstructionStatus?: 'RECONSTRUCTED' | 'UNCERTAIN';
  bbox?: BboxRect;
  blockId?: string;
}

export interface BookmarkEntry {
  id: string;
  printedPage: number;
  pdfPage: number;
  chapterTitle: string;
  sectionTitle: string;
  excerpt: string;
  savedAt: string;
}

export interface ReadingHistoryEntry {
  id: string;
  printedPage: number;
  chapterTitle: string;
  visitedAt: string;
  via: string;
}

export interface BookQualitySummary {
  assessedCompletenessPct: number;
  thresholdPct: number;
  isAboveThreshold: boolean;
  methodCalibrationNote: string;
  customerConsent: {
    approvedBy: string;
    actorType: 'Человек (заказчик)' | 'Программный агент';
    confirmedAt: string;
    explicitConsentStatement: string;
    boundPackageVersion?: string;
    diagnosticReportId?: string;
  };
  totalExpectedPages: number;
  processedPages: number;
  physicallyMissingPages: number;
  damagedOrUnrecognizedPages: number;
  reconstructedFragmentsCount: number;
  uncertainFragmentsCount: number;
  missingRanges: Array<{
    range: string;
    chapter: string;
    classification: 'Отсутствует в оригинале';
    impact: string;
  }>;
  damagedPages: Array<{
    page: number;
    chapter: string;
    classification: 'Ошибка распознавания / повреждение скана';
    note: string;
  }>;
  reconstructedList: Array<{
    id: string;
    page: number;
    rawText: string;
    effectiveText: string;
    rationale: string;
  }>;
  semanticWarning: string;
}

export type CoverOrigin = 'ORIGINAL_COVER' | 'GENERATED_COVER' | 'NO_COVER';

export interface CoverArchivalInfo {
  origin: CoverOrigin;
  hasOriginalPdfCover: boolean;
  aspectRatioLabel: string;
  sourcePdfPage: number;
  styleVariant: 'archival_cloth_teal';
  thematicMotif: string;
  provenanceSummary: string;
  fallbackSubtitle: string;
}

export interface BookPassport {
  title: string;
  subtitle: string;
  authors: string;
  year: number;
  edition: string;
  publisher: string;
  city: string;
  bbk: string;
  udk: string;
  pagesTotal: number;
  language: string;
  demoDisclaimer: string;
  sourcePdfName: string;
  sourcePdfHashShort: string;
  cover: CoverArchivalInfo;
}

export interface DemoBook {
  id: string;
  passport: BookPassport;
  quality: BookQualitySummary;
  toc: TocEntry[];
  pages: BookPage[];
}

export type LayoutMode = 'smartphone' | 'intermediate' | 'tablet';
export type LayoutOverride = 'auto' | 'smartphone' | 'tablet';
export type TabletSideTab = 'toc' | 'search' | 'bookmarks';

export interface BookOpeningState {
  bookOpenCount: number;
  warningManualExpanded: boolean | null;
  materialStateSignature: string;
}

export type PreflightCheckOutcome =
  | 'REJECT_TECHNICAL'
  | 'WARNING'
  | 'LIMITATION'
  | 'CONSENT_REQUIRED';

export type PreflightProductionDecision =
  | 'REJECT'
  | 'ADMIT'
  | 'ADMIT_WITH_WARNINGS';
