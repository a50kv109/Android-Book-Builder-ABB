import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookMarked,
  BookOpen,
  Columns2,
  FileText,
  Home,
  ListTree,
  Monitor,
  PanelLeft,
  Play,
  PlusCircle,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  Smartphone,
  X,
} from 'lucide-react';
import { DEMO_BOOK, INITIAL_BOOKMARKS, INITIAL_HISTORY } from './prototype/bookData';
import {
  BboxRect,
  BookOpeningState,
  BookmarkEntry,
  BookPage,
  CoverOrigin,
  LayoutOverride,
  ReaderTheme,
  ReadingHistoryEntry,
  ReconstructionInfo,
  ScreenId,
  SearchMatchSource,
  TabletSideTab,
} from './prototype/types';
import {
  applyBookOpen,
  computeMaterialStateSignature,
  createInitialOpeningState,
  resolveWarningExpanded,
  setWarningManualExpanded,
} from './prototype/openingPolicy';
import {
  getLayoutCapabilities,
  isNarrowViewportForTablet,
  normalizeLayoutOverride,
  resolveLayoutMode,
} from './prototype/adaptiveLayout';
import { Screen1BookCard } from './components/Screen1BookCard';
import { Screen2Reader } from './components/Screen2Reader';
import { Screen3Toc } from './components/Screen3Toc';
import { Screen4Search } from './components/Screen4Search';
import { Screen5PdfViewer } from './components/Screen5PdfViewer';
import { Screen6Bookmarks } from './components/Screen6Bookmarks';
import { Screen7BookStatus } from './components/Screen7BookStatus';
import { DemoCompanionPanel } from './components/DemoCompanionPanel';
import { LayoutModeSwitcher } from './components/LayoutModeSwitcher';

const STORAGE_KEY = 'abb-reader-concept-v2';
const MATERIAL_SIGNATURE = computeMaterialStateSignature(DEMO_BOOK.quality);

interface PersistedReaderState {
  activeScreen: ScreenId;
  currentPrintedPage: number;
  currentPdfPage: number;
  fontSizePx: number;
  readerTheme: ReaderTheme;
  bookmarks: BookmarkEntry[];
  history: ReadingHistoryEntry[];
  lastPosition: {
    printedPage: number;
    chapterTitle: string;
    sectionTitle: string;
    updatedAt: string;
  };
  openingState: BookOpeningState;
  layoutOverride: LayoutOverride;
  coverOrigin: CoverOrigin;
  simulatedMaterialUpdated: boolean;
  tabletSideTab: TabletSideTab;
  tabletSidebarOpen: boolean;
  tabletSplitPdf: boolean;
}

const DEFAULT_LAST_POSITION = {
  printedPage: 14,
  chapterTitle: 'Глава 2. Разветвлённые цепи и законы Кирхгофа',
  sectionTitle: '2.1. Первый и второй законы Кирхгофа',
  updatedAt: '28.12.2026, 16:05',
};

function formatNowRu(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(now.getDate())}.${pad(now.getMonth() + 1)}.${now.getFullYear()}, ${pad(
    now.getHours()
  )}:${pad(now.getMinutes())}`;
}

/**
 * Guarantees a single book-opening increment per JS document launch (immune to React 19 StrictMode
 * double-invocations) and NEVER increments on intra-book screen transitions.
 */
let hasBootedDocumentSession = false;
let cachedBootSessionState: PersistedReaderState | null = null;

function loadInitialStateAndBootSession(): PersistedReaderState {
  if (hasBootedDocumentSession && cachedBootSessionState) {
    return cachedBootSessionState;
  }

  let baseState: PersistedReaderState = {
    activeScreen: 'card',
    currentPrintedPage: 14,
    currentPdfPage: 16,
    fontSizePx: 16,
    readerTheme: 'light',
    bookmarks: INITIAL_BOOKMARKS,
    history: INITIAL_HISTORY,
    lastPosition: DEFAULT_LAST_POSITION,
    openingState: createInitialOpeningState(MATERIAL_SIGNATURE),
    layoutOverride: 'auto',
    coverOrigin: 'ORIGINAL_COVER',
    simulatedMaterialUpdated: false,
    tabletSideTab: 'toc',
    tabletSidebarOpen: true,
    tabletSplitPdf: false,
  };

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedReaderState>;
      const safeCoverOrigin: CoverOrigin =
        parsed.coverOrigin === 'GENERATED_COVER' ||
        parsed.coverOrigin === 'NO_COVER' ||
        parsed.coverOrigin === 'ORIGINAL_COVER'
          ? parsed.coverOrigin
          : 'ORIGINAL_COVER';
      baseState = {
        activeScreen: parsed.activeScreen ?? 'card',
        currentPrintedPage: parsed.currentPrintedPage ?? 14,
        currentPdfPage: parsed.currentPdfPage ?? 16,
        fontSizePx: parsed.fontSizePx ?? 16,
        readerTheme: parsed.readerTheme ?? 'light',
        bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : INITIAL_BOOKMARKS,
        history: Array.isArray(parsed.history) ? parsed.history : INITIAL_HISTORY,
        lastPosition: parsed.lastPosition ?? DEFAULT_LAST_POSITION,
        openingState: parsed.openingState ?? createInitialOpeningState(MATERIAL_SIGNATURE),
        layoutOverride: normalizeLayoutOverride(parsed.layoutOverride),
        coverOrigin: safeCoverOrigin,
        simulatedMaterialUpdated: Boolean(parsed.simulatedMaterialUpdated),
        tabletSideTab: parsed.tabletSideTab ?? 'toc',
        tabletSidebarOpen: parsed.tabletSidebarOpen ?? true,
        tabletSplitPdf: parsed.tabletSplitPdf ?? false,
      };
    }
  } catch {
    // Fallback to clean initial state if storage is unavailable
  }

  const effectiveQuality = baseState.simulatedMaterialUpdated
    ? { ...DEMO_BOOK.quality, assessedCompletenessPct: 79, processedPages: 147, physicallyMissingPages: 27 }
    : DEMO_BOOK.quality;
  const effectiveSig = computeMaterialStateSignature(effectiveQuality);
  const bootedOpeningState = applyBookOpen(baseState.openingState, effectiveSig);
  const resolved: PersistedReaderState = {
    ...baseState,
    openingState: bootedOpeningState,
  };

  hasBootedDocumentSession = true;
  cachedBootSessionState = resolved;

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(resolved));
  } catch {
    // Ignore storage quota restrictions
  }

  return resolved;
}

const SCREEN_TITLES: Record<ScreenId, string> = {
  card: 'Основы электротехники',
  reader: 'Чтение книги',
  toc: 'Оглавление',
  search: 'Поиск по книге',
  pdf: 'Оригинал PDF',
  bookmarks: 'Закладки и история',
  status: 'Состояние книги · 74%',
};

export default function App() {
  const initial = useMemo(() => loadInitialStateAndBootSession(), []);

  const [viewportWidth, setViewportWidth] = useState<number>(() =>
    typeof window !== 'undefined' ? window.innerWidth : 1280
  );

  const [activeScreen, setActiveScreen] = useState<ScreenId>(initial.activeScreen);
  const [screenHistory, setScreenHistory] = useState<ScreenId[]>([]);
  const [currentPrintedPage, setCurrentPrintedPage] = useState<number>(initial.currentPrintedPage);
  const [currentPdfPage, setCurrentPdfPage] = useState<number>(initial.currentPdfPage);
  const [highlightBbox, setHighlightBbox] = useState<BboxRect | undefined>(undefined);
  const [fontSizePx, setFontSizePx] = useState<number>(initial.fontSizePx);
  const [readerTheme, setReaderTheme] = useState<ReaderTheme>(initial.readerTheme);
  const [bookmarks, setBookmarks] = useState<BookmarkEntry[]>(initial.bookmarks);
  const [history, setHistory] = useState<ReadingHistoryEntry[]>(initial.history);
  const [lastPosition, setLastPosition] = useState(initial.lastPosition);

  const [openingState, setOpeningState] = useState<BookOpeningState>(initial.openingState);
  const [layoutOverride, setLayoutOverride] = useState<LayoutOverride>(initial.layoutOverride);
  const [coverOrigin, setCoverOrigin] = useState<CoverOrigin>(initial.coverOrigin);
  const [simulatedMaterialUpdated, setSimulatedMaterialUpdated] = useState<boolean>(
    initial.simulatedMaterialUpdated
  );
  const [tabletSideTab, setTabletSideTab] = useState<TabletSideTab>(initial.tabletSideTab);
  const [tabletSidebarOpen, setTabletSidebarOpen] = useState<boolean>(initial.tabletSidebarOpen);
  const [narrowTabletDrawerOpen, setNarrowTabletDrawerOpen] = useState<boolean>(false);
  const [tabletSplitPdf, setTabletSplitPdf] = useState<boolean>(initial.tabletSplitPdf);
  const [intermediateDrawerOpen, setIntermediateDrawerOpen] = useState<boolean>(false);

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searchSourceFilter, setSearchSourceFilter] = useState<SearchMatchSource | 'all'>('all');
  const [pendingReconstruction, setPendingReconstruction] = useState<ReconstructionInfo | null>(
    null
  );
  const [mobileScenarioDrawerOpen, setMobileScenarioDrawerOpen] = useState(false);
  const [tabletScenarioPopoverOpen, setTabletScenarioPopoverOpen] = useState(false);

  useEffect(() => {
    const handleViewportUpdate = () => {
      setViewportWidth(window.innerWidth);
    };
    window.addEventListener('resize', handleViewportUpdate);
    window.addEventListener('orientationchange', handleViewportUpdate);
    return () => {
      window.removeEventListener('resize', handleViewportUpdate);
      window.removeEventListener('orientationchange', handleViewportUpdate);
    };
  }, []);

  useEffect(() => {
    try {
      const payload: PersistedReaderState = {
        activeScreen,
        currentPrintedPage,
        currentPdfPage,
        fontSizePx,
        readerTheme,
        bookmarks,
        history,
        lastPosition,
        openingState,
        layoutOverride,
        coverOrigin,
        simulatedMaterialUpdated,
        tabletSideTab,
        tabletSidebarOpen,
        tabletSplitPdf,
      };
      cachedBootSessionState = payload;
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors in restricted frames
    }
  }, [
    activeScreen,
    currentPrintedPage,
    currentPdfPage,
    fontSizePx,
    readerTheme,
    bookmarks,
    history,
    lastPosition,
    openingState,
    layoutOverride,
    coverOrigin,
    simulatedMaterialUpdated,
    tabletSideTab,
    tabletSidebarOpen,
    tabletSplitPdf,
  ]);

  const activeQuality = useMemo(() => {
    if (!simulatedMaterialUpdated) {
      return DEMO_BOOK.quality;
    }
    return {
      ...DEMO_BOOK.quality,
      assessedCompletenessPct: 79,
      processedPages: 147,
      physicallyMissingPages: 27,
      methodCalibrationNote:
        'Обновлённое издание пакета (79% ≤ 80% по G0-03): добавлено 9 ранее утраченных страниц. Из-за изменения состояния материала предупреждение автоматически раскрыто снова (ABB-D10).',
    };
  }, [simulatedMaterialUpdated]);

  const activeBook = useMemo(
    () => ({
      ...DEMO_BOOK,
      quality: activeQuality,
    }),
    [activeQuality]
  );

  const activeMaterialSignature = useMemo(
    () => computeMaterialStateSignature(activeQuality),
    [activeQuality]
  );

  const layoutMode = useMemo(
    () => resolveLayoutMode(viewportWidth, layoutOverride),
    [viewportWidth, layoutOverride]
  );
  const capabilities = useMemo(() => getLayoutCapabilities(layoutMode), [layoutMode]);
  const isNarrowTablet = isNarrowViewportForTablet(viewportWidth);

  const isWarningExpanded = useMemo(
    () => resolveWarningExpanded(openingState, activeMaterialSignature),
    [openingState, activeMaterialSignature]
  );

  const currentPageObj: BookPage = useMemo(() => {
    return (
      DEMO_BOOK.pages.find((p) => p.printedPage === currentPrintedPage) ??
      DEMO_BOOK.pages[2]
    );
  }, [currentPrintedPage]);

  const isCurrentPageBookmarked = useMemo(
    () => bookmarks.some((bm) => bm.printedPage === currentPageObj.printedPage),
    [bookmarks, currentPageObj.printedPage]
  );

  const navigateToScreen = (next: ScreenId) => {
    if (capabilities.hasPersistentSidebar && (next === 'toc' || next === 'search' || next === 'bookmarks')) {
      setTabletSideTab(next);
      if (isNarrowTablet) {
        setNarrowTabletDrawerOpen(true);
      } else {
        setTabletSidebarOpen(true);
      }
      setTabletScenarioPopoverOpen(false);
      // Keep main reading area focused on book if coming from TOC/Search/Bookmarks
      if (activeScreen === 'card') {
        setActiveScreen('reader');
      }
      return;
    }

    setActiveScreen((prev) => {
      if (prev !== next) {
        setScreenHistory((stack) => [...stack.slice(-9), prev]);
      }
      return next;
    });
    setMobileScenarioDrawerOpen(false);
    setTabletScenarioPopoverOpen(false);
    setIntermediateDrawerOpen(false);
  };

  const handleBack = () => {
    if (screenHistory.length > 0) {
      const previous = screenHistory[screenHistory.length - 1];
      setScreenHistory((stack) => stack.slice(0, -1));
      setActiveScreen(previous);
      return;
    }
    setActiveScreen('card');
  };

  const openReaderPage = (printedPage: number, via: string) => {
    const targetPage =
      DEMO_BOOK.pages.find((p) => p.printedPage === printedPage) ?? DEMO_BOOK.pages[2];
    const timestamp = formatNowRu();

    setCurrentPrintedPage(targetPage.printedPage);
    setCurrentPdfPage(targetPage.pdfPage);
    setHighlightBbox(undefined);
    setLastPosition({
      printedPage: targetPage.printedPage,
      chapterTitle: targetPage.chapterTitle,
      sectionTitle: targetPage.sectionTitle,
      updatedAt: timestamp,
    });
    setHistory((prev) => {
      const newEntry: ReadingHistoryEntry = {
        id: `hist-${Date.now()}`,
        printedPage: targetPage.printedPage,
        chapterTitle: targetPage.sectionTitle,
        visitedAt: timestamp,
        via,
      };
      return [newEntry, ...prev.slice(0, 11)];
    });
    setActiveScreen('reader');
    setMobileScenarioDrawerOpen(false);
    setIntermediateDrawerOpen(false);
  };

  const openPdfPage = (pdfPage: number, bbox?: BboxRect) => {
    setCurrentPdfPage(pdfPage);
    setHighlightBbox(bbox);
    setMobileScenarioDrawerOpen(false);
    setIntermediateDrawerOpen(false);

    if (capabilities.supportsSplitPdf) {
      setTabletSplitPdf(true);
      setActiveScreen('reader');
      return;
    }
    navigateToScreen('pdf');
  };

  const handleToggleSplitPdf = () => {
    if (tabletSplitPdf) {
      setTabletSplitPdf(false);
      return;
    }
    setTabletSplitPdf(true);
    setCurrentPdfPage(currentPageObj.pdfPage);
    setActiveScreen('reader');
  };

  const handleToggleWarningExpanded = () => {
    setOpeningState((prev) => setWarningManualExpanded(prev, !isWarningExpanded));
  };

  const handleSimulateNextBookOpen = () => {
    setOpeningState((prev) => applyBookOpen(prev, activeMaterialSignature));
    setActiveScreen('card');
    setMobileScenarioDrawerOpen(false);
    setTabletScenarioPopoverOpen(false);
  };

  const handleToggleSimulatedMaterialUpdate = () => {
    setSimulatedMaterialUpdated((prev) => !prev);
    setActiveScreen('card');
    setMobileScenarioDrawerOpen(false);
    setTabletScenarioPopoverOpen(false);
  };

  const handleToggleBookmark = (page: BookPage) => {
    setBookmarks((prev) => {
      const existing = prev.find((bm) => bm.printedPage === page.printedPage);
      if (existing) {
        return prev.filter((bm) => bm.printedPage !== page.printedPage);
      }
      const firstParagraph = page.blocks.find((b) => b.kind === 'paragraph');
      const excerpt =
        firstParagraph?.spans.map((s) => s.text).join('').slice(0, 110).trim() || page.sectionTitle;

      const created: BookmarkEntry = {
        id: `bm-${page.printedPage}-${Date.now()}`,
        printedPage: page.printedPage,
        pdfPage: page.pdfPage,
        chapterTitle: page.chapterTitle,
        sectionTitle: page.sectionTitle,
        excerpt: `${excerpt}…`,
        savedAt: formatNowRu(),
      };
      return [created, ...prev];
    });
  };

  const handleRemoveBookmark = (id: string) => {
    setBookmarks((prev) => prev.filter((bm) => bm.id !== id));
  };

  const handleRunScenarioSearch = () => {
    setSearchQuery('Кирхгоф');
    setSearchSourceFilter('all');
    setHighlightBbox(undefined);
    if (capabilities.hasPersistentSidebar) {
      setTabletSideTab('search');
      setTabletSidebarOpen(true);
      setActiveScreen('reader');
      setTabletScenarioPopoverOpen(false);
      return;
    }
    navigateToScreen('search');
  };

  const handleRunScenarioReconstruction = () => {
    const page14 = DEMO_BOOK.pages.find((p) => p.printedPage === 14);
    let recTarget: ReconstructionInfo | null = null;
    if (page14) {
      for (const blk of page14.blocks) {
        for (const sp of blk.spans) {
          if (sp.reconstruction?.id === 'rec-14-r2') {
            recTarget = sp.reconstruction;
          }
        }
      }
    }
    setPendingReconstruction(recTarget);
    setTabletScenarioPopoverOpen(false);
    openReaderPage(14, 'Сценарий G0-01');
  };

  const handleResetDemo = () => {
    const freshOpening = applyBookOpen(
      createInitialOpeningState(MATERIAL_SIGNATURE),
      MATERIAL_SIGNATURE
    );
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage error
    }
    setActiveScreen('card');
    setScreenHistory([]);
    setCurrentPrintedPage(14);
    setCurrentPdfPage(16);
    setHighlightBbox(undefined);
    setFontSizePx(16);
    setReaderTheme('light');
    setBookmarks(INITIAL_BOOKMARKS);
    setHistory(INITIAL_HISTORY);
    setLastPosition(DEFAULT_LAST_POSITION);
    setOpeningState(freshOpening);
    setLayoutOverride('auto');
    setCoverOrigin('ORIGINAL_COVER');
    setSimulatedMaterialUpdated(false);
    setTabletSideTab('toc');
    setTabletSidebarOpen(true);
    setNarrowTabletDrawerOpen(false);
    setTabletSplitPdf(false);
    setSearchQuery('');
    setSearchSourceFilter('all');
    setPendingReconstruction(null);
    setMobileScenarioDrawerOpen(false);
    setTabletScenarioPopoverOpen(false);
    setIntermediateDrawerOpen(false);
  };

  const navItems: Array<{
    id: ScreenId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'card', label: 'Книга', icon: Home },
    { id: 'reader', label: 'Чтение', icon: BookOpen },
    { id: 'toc', label: 'Оглавл.', icon: ListTree },
    { id: 'search', label: 'Поиск', icon: Search },
    { id: 'bookmarks', label: 'Закладки', icon: BookMarked },
  ];

  const renderSharedSidePanelContent = (activeTab: TabletSideTab) => {
    if (activeTab === 'toc') {
      return (
        <Screen3Toc
          toc={DEMO_BOOK.toc}
          currentPrintedPage={currentPageObj.printedPage}
          onOpenPage={openReaderPage}
          onNavigate={navigateToScreen}
        />
      );
    }
    if (activeTab === 'search') {
      return (
        <Screen4Search
          book={DEMO_BOOK}
          query={searchQuery}
          sourceFilter={searchSourceFilter}
          onQueryChange={setSearchQuery}
          onFilterChange={setSearchSourceFilter}
          onOpenReaderPage={openReaderPage}
          onOpenPdfPage={openPdfPage}
          onOpenCard={() => navigateToScreen('card')}
          onNavigate={navigateToScreen}
        />
      );
    }
    return (
      <Screen6Bookmarks
        lastPosition={lastPosition}
        bookmarks={bookmarks}
        history={history}
        onOpenPage={openReaderPage}
        onRemoveBookmark={handleRemoveBookmark}
      />
    );
  };

  const renderActiveScreen = () => {
    if (activeScreen === 'card') {
      return (
        <Screen1BookCard
          book={activeBook}
          lastPrintedPage={lastPosition.printedPage}
          layoutMode={layoutMode}
          bookOpenCount={openingState.bookOpenCount}
          isWarningExpanded={isWarningExpanded}
          coverOrigin={coverOrigin}
          onChangeCoverOrigin={setCoverOrigin}
          onToggleWarningExpanded={handleToggleWarningExpanded}
          onContinueReading={() => openReaderPage(lastPosition.printedPage, 'Карточка книги')}
          onNavigate={navigateToScreen}
        />
      );
    }

    if (activeScreen === 'reader') {
      if (capabilities.supportsSplitPdf && tabletSplitPdf) {
        return (
          <div className="grid h-full grid-cols-1 divide-y divide-slate-200 xl:grid-cols-2 xl:divide-x xl:divide-y-0">
            <div className="h-full overflow-y-auto">
              <Screen2Reader
                pages={DEMO_BOOK.pages}
                currentPage={currentPageObj}
                totalExpectedPages={DEMO_BOOK.passport.pagesTotal}
                fontSizePx={fontSizePx}
                readerTheme={readerTheme}
                isBookmarked={isCurrentPageBookmarked}
                onChangeFontSize={setFontSizePx}
                onChangeTheme={setReaderTheme}
                onSelectPage={openReaderPage}
                onToggleBookmark={handleToggleBookmark}
                onOpenPdf={openPdfPage}
                onNavigate={navigateToScreen}
                initialActiveReconstruction={pendingReconstruction}
                onClearInitialReconstruction={() => setPendingReconstruction(null)}
                isSplitPane={true}
              />
            </div>
            <div className="h-full overflow-y-auto bg-stone-100/50">
              <Screen5PdfViewer
                pages={DEMO_BOOK.pages}
                pdfPage={currentPdfPage}
                highlightBbox={highlightBbox}
                sourcePdfName={DEMO_BOOK.passport.sourcePdfName}
                onSelectPdfPage={(nextPdf) => {
                  setHighlightBbox(undefined);
                  setCurrentPdfPage(nextPdf);
                }}
                onReturnToDigital={(printedPage) => openReaderPage(printedPage, 'Сверка с PDF')}
                isSplitPane={true}
                onCloseSplitPane={() => setTabletSplitPdf(false)}
              />
            </div>
          </div>
        );
      }

      return (
        <Screen2Reader
          pages={DEMO_BOOK.pages}
          currentPage={currentPageObj}
          totalExpectedPages={DEMO_BOOK.passport.pagesTotal}
          fontSizePx={fontSizePx}
          readerTheme={readerTheme}
          isBookmarked={isCurrentPageBookmarked}
          onChangeFontSize={setFontSizePx}
          onChangeTheme={setReaderTheme}
          onSelectPage={openReaderPage}
          onToggleBookmark={handleToggleBookmark}
          onOpenPdf={openPdfPage}
          onNavigate={navigateToScreen}
          initialActiveReconstruction={pendingReconstruction}
          onClearInitialReconstruction={() => setPendingReconstruction(null)}
        />
      );
    }

    if (activeScreen === 'toc') {
      return (
        <Screen3Toc
          toc={DEMO_BOOK.toc}
          currentPrintedPage={currentPageObj.printedPage}
          onOpenPage={openReaderPage}
          onNavigate={navigateToScreen}
        />
      );
    }

    if (activeScreen === 'search') {
      return (
        <Screen4Search
          book={DEMO_BOOK}
          query={searchQuery}
          sourceFilter={searchSourceFilter}
          onQueryChange={setSearchQuery}
          onFilterChange={setSearchSourceFilter}
          onOpenReaderPage={openReaderPage}
          onOpenPdfPage={openPdfPage}
          onOpenCard={() => navigateToScreen('card')}
          onNavigate={navigateToScreen}
        />
      );
    }

    if (activeScreen === 'pdf') {
      return (
        <Screen5PdfViewer
          pages={DEMO_BOOK.pages}
          pdfPage={currentPdfPage}
          highlightBbox={highlightBbox}
          sourcePdfName={DEMO_BOOK.passport.sourcePdfName}
          onSelectPdfPage={(nextPdf) => {
            setHighlightBbox(undefined);
            setCurrentPdfPage(nextPdf);
          }}
          onReturnToDigital={(printedPage) => openReaderPage(printedPage, 'Сверка с PDF')}
        />
      );
    }

    if (activeScreen === 'bookmarks') {
      return (
        <Screen6Bookmarks
          lastPosition={lastPosition}
          bookmarks={bookmarks}
          history={history}
          onOpenPage={openReaderPage}
          onRemoveBookmark={handleRemoveBookmark}
        />
      );
    }

    return (
      <div className={layoutMode !== 'smartphone' ? 'mx-auto max-w-4xl' : ''}>
        <Screen7BookStatus
          quality={activeQuality}
          onOpenReaderPage={openReaderPage}
          onOpenPdfPage={(pdf) => openPdfPage(pdf)}
        />
      </div>
    );
  };

  /* ============================================================================
   * TABLET ADAPTIVE LAYOUT (>= 1024px in Auto, OR forced Tablet Override)
   * Adapts cleanly even in narrow windows (< 820px) without overflow or squeezing.
   * ============================================================================ */
  if (layoutMode === 'tablet') {
    const sidebarActive = isNarrowTablet ? narrowTabletDrawerOpen : tabletSidebarOpen;

    return (
      <div
        className={
          isNarrowTablet
            ? 'min-h-screen bg-[#E9ECE6] text-slate-900'
            : 'min-h-screen bg-[#E9ECE6] p-2 text-slate-900 sm:p-4 lg:p-5'
        }
      >
        <section
          aria-label="Планшетный интерфейс книги ABB Adaptive Reader"
          data-layout-mode="tablet"
          data-narrow-tablet={isNarrowTablet ? 'true' : 'false'}
          className={
            isNarrowTablet
              ? 'relative mx-auto flex h-[100dvh] w-full flex-col overflow-hidden bg-[#F8FAFC]'
              : 'relative mx-auto flex h-[calc(100vh-1rem)] min-h-[640px] max-w-[1380px] flex-col overflow-hidden rounded-[24px] border border-slate-300 bg-[#F8FAFC] shadow-xl sm:h-[calc(100vh-2.5rem)]'
          }
        >
          {/* Tablet Workspace Top Bar (wraps gracefully on narrow windows with zero horizontal clipping) */}
          <header className="flex min-h-[54px] shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-2.5 py-1.5 sm:px-3.5">
            <div className="flex min-w-0 flex-wrap items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => {
                  if (isNarrowTablet) {
                    setNarrowTabletDrawerOpen((o) => !o);
                  } else {
                    setTabletSidebarOpen((o) => !o);
                  }
                }}
                aria-pressed={sidebarActive}
                aria-label={sidebarActive ? 'Скрыть боковую панель' : 'Показать боковую панель'}
                className={`flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-lg border px-2 text-xs font-medium transition-colors sm:px-2.5 ${
                  sidebarActive
                    ? 'border-teal-700/30 bg-teal-50 text-teal-900'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <PanelLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className={isNarrowTablet ? 'inline' : 'hidden xl:inline'}>Навигатор</span>
              </button>

              <button
                type="button"
                onClick={() => navigateToScreen('card')}
                className={`min-h-[36px] shrink-0 whitespace-nowrap rounded-lg px-2.5 text-xs font-semibold transition-colors ${
                  activeScreen === 'card'
                    ? 'bg-teal-800 text-white'
                    : 'text-slate-900 hover:bg-slate-100'
                }`}
              >
                Карточка книги
              </button>

              <button
                type="button"
                onClick={() => navigateToScreen('reader')}
                className={`flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-xs font-semibold transition-colors ${
                  activeScreen === 'reader'
                    ? 'bg-teal-800 text-white'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Чтение</span>
              </button>

              <button
                type="button"
                onClick={handleToggleSplitPdf}
                aria-pressed={tabletSplitPdf && activeScreen === 'reader'}
                className={`flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 text-xs font-medium transition-colors ${
                  tabletSplitPdf && activeScreen === 'reader'
                    ? 'border-teal-800 bg-teal-50 text-teal-950'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Columns2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isNarrowTablet ? 'Текст + PDF' : 'Текст + PDF рядом'}</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              {/* Opening Counter + Simulate +1 */}
              <div className="flex items-center overflow-hidden rounded-lg border border-amber-300/80 bg-amber-50/70 text-[11px]">
                <span className="px-2 py-1 font-medium text-amber-950 font-mono-num">
                  Откр. №{openingState.bookOpenCount}
                </span>
                <button
                  type="button"
                  onClick={handleSimulateNextBookOpen}
                  title="Смоделировать следующее открытие книги (+1)"
                  aria-label="Следующее открытие книги (+1)"
                  className="flex min-h-[32px] items-center gap-1 border-l border-amber-300/80 bg-white/80 px-2 font-semibold text-amber-950 hover:bg-amber-100/80"
                >
                  <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>+1 откр.</span>
                </button>
              </div>

              {/* Permanent Layout Mode Switcher */}
              <LayoutModeSwitcher
                layoutOverride={layoutOverride}
                resolvedLayoutMode={layoutMode}
                onChange={setLayoutOverride}
                compact={true}
              />

              {/* Book Status % */}
              <button
                type="button"
                onClick={() => navigateToScreen('status')}
                aria-label={`Состояние и полнота книги ${activeQuality.assessedCompletenessPct}%`}
                className={`flex min-h-[34px] items-center gap-1 rounded-lg px-2 text-xs font-semibold font-mono-num transition-colors ${
                  activeScreen === 'status'
                    ? 'bg-amber-700 text-white'
                    : 'bg-amber-100/80 text-amber-950 hover:bg-amber-200/80'
                }`}
              >
                <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{activeQuality.assessedCompletenessPct}%</span>
              </button>

              {/* Compact Scenarios & Reset Popover */}
              <button
                type="button"
                onClick={() => setTabletScenarioPopoverOpen((v) => !v)}
                aria-expanded={tabletScenarioPopoverOpen}
                aria-label="Сценарии проверки"
                className="flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Play className="h-3.5 w-3.5 text-teal-800" aria-hidden="true" />
                <span>Сценарии</span>
              </button>
            </div>
          </header>

          {/* Scenarios Popover in Tablet Mode */}
          {tabletScenarioPopoverOpen && (
            <div
              className="absolute right-3 top-[60px] z-40 w-[calc(100%-1.5rem)] max-w-80 space-y-2.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-xl"
              role="dialog"
              aria-label="Сценарии и сброс прототипа"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-900">Сценарии проверки</span>
                <button
                  type="button"
                  onClick={() => setTabletScenarioPopoverOpen(false)}
                  aria-label="Закрыть сценарии"
                  className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <button
                type="button"
                onClick={handleRunScenarioSearch}
                className="flex min-h-[40px] w-full items-center gap-2 rounded-xl border border-teal-700/30 bg-teal-50 px-3 py-2 text-left text-xs font-semibold text-teal-950 hover:bg-teal-100/70"
              >
                <Play className="h-3.5 w-3.5 shrink-0 text-teal-800" />
                <span>Сценарий 1: Поиск «Кирхгоф» → PDF</span>
              </button>
              <button
                type="button"
                onClick={handleRunScenarioReconstruction}
                className="flex min-h-[40px] w-full items-center gap-2 rounded-xl border border-lime-400 bg-[#F4FCE8] px-3 py-2 text-left text-xs font-semibold text-lime-950 hover:bg-[#EAF8D3]"
              >
                <Play className="h-3.5 w-3.5 shrink-0 text-lime-800" />
                <span>Сценарий 2: Восстановление G0-01</span>
              </button>
              <button
                type="button"
                onClick={handleToggleSimulatedMaterialUpdate}
                className="flex min-h-[40px] w-full items-center gap-2 rounded-xl border border-amber-300 bg-amber-50/70 px-3 py-2 text-left text-xs font-medium text-amber-950 hover:bg-amber-100/70"
              >
                <RefreshCw className="h-3.5 w-3.5 shrink-0 text-amber-800" />
                <span>
                  {simulatedMaterialUpdated
                    ? 'Вернуть материал 74%'
                    : 'Обновить материал (74% → 79%)'}
                </span>
              </button>
              <div className="flex items-center justify-between border-t border-slate-100 pt-2">
                <button
                  type="button"
                  onClick={() => openPdfPage(currentPageObj.pdfPage)}
                  className="text-xs font-medium text-teal-800 underline underline-offset-2"
                >
                  Открыть скан PDF
                </button>
                <button
                  type="button"
                  onClick={handleResetDemo}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Сбросить всё</span>
                </button>
              </div>
            </div>
          )}

          {/* Tablet Body: Persistent Left Sidebar on wide viewports, or non-crushing Drawer on narrow windows */}
          <div className="flex min-h-0 flex-1 overflow-hidden">
            {!isNarrowTablet && tabletSidebarOpen && (
              <aside
                aria-label="Боковая панель навигации по книге"
                className="flex w-[320px] shrink-0 flex-col border-r border-slate-200 bg-white lg:w-[350px]"
              >
                <div
                  className="grid grid-cols-3 gap-1 border-b border-slate-200 bg-slate-50 p-1.5"
                  role="tablist"
                  aria-label="Разделы боковой панели"
                >
                  {(
                    [
                      { id: 'toc', label: 'Оглавление' },
                      { id: 'search', label: 'Поиск' },
                      { id: 'bookmarks', label: 'Закладки' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={tabletSideTab === tab.id}
                      onClick={() => setTabletSideTab(tab.id)}
                      className={`min-h-[36px] rounded-lg px-2 text-xs font-medium transition-colors ${
                        tabletSideTab === tab.id
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className="flex-1 overflow-y-auto bg-[#F8FAFC]/60">
                  {renderSharedSidePanelContent(tabletSideTab)}
                </div>
              </aside>
            )}

            <main className="min-w-0 flex-1 overflow-y-auto">{renderActiveScreen()}</main>
          </div>

          {isNarrowTablet && narrowTabletDrawerOpen && (
            <div
              className="fixed inset-0 z-50 flex bg-slate-950/45"
              role="dialog"
              aria-modal="true"
              aria-label="Боковая панель навигации"
            >
              <div className="flex h-full w-80 max-w-[85vw] flex-col bg-white shadow-2xl">
                <div className="flex h-[52px] items-center justify-between border-b border-slate-200 px-3">
                  <span className="text-xs font-semibold text-slate-900">Навигатор планшета</span>
                  <button
                    type="button"
                    onClick={() => setNarrowTabletDrawerOpen(false)}
                    aria-label="Закрыть боковую панель"
                    className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-1 border-b border-slate-200 bg-slate-50 p-1.5">
                  {(
                    [
                      { id: 'toc', label: 'Оглавл.' },
                      { id: 'search', label: 'Поиск' },
                      { id: 'bookmarks', label: 'Закладки' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setTabletSideTab(tab.id)}
                      className={`min-h-[34px] rounded-lg px-2 text-xs font-medium ${
                        tabletSideTab === tab.id
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
                <div className="flex-1 overflow-y-auto">
                  {renderSharedSidePanelContent(tabletSideTab)}
                </div>
              </div>
              <button
                type="button"
                aria-label="Закрыть подложку"
                onClick={() => setNarrowTabletDrawerOpen(false)}
                className="flex-1"
              />
            </div>
          )}
        </section>
      </div>
    );
  }

  /* ============================================================================
   * SMARTPHONE & INTERMEDIATE ADAPTIVE LAYOUT
   * (Smartphone < 640px or forced override; Intermediate 640..1023px)
   * ============================================================================ */
  const isForcedPhoneOnDesktop =
    layoutOverride === 'smartphone' && viewportWidth >= 1024;
  const shellWidthClass =
    layoutMode === 'intermediate'
      ? 'h-[100dvh] w-full max-w-4xl mx-auto'
      : isForcedPhoneOnDesktop
      ? 'h-[820px] min-h-[820px] w-full max-w-[430px] rounded-[28px] border border-slate-300 shadow-lg'
      : 'h-[100dvh] w-full max-w-[520px] mx-auto';

  return (
    <div className="min-h-screen bg-[#F4F5F2] text-slate-900 lg:px-6 lg:py-6">
      <div
        className={
          isForcedPhoneOnDesktop
            ? 'mx-auto grid max-w-6xl grid-cols-1 items-start gap-7 lg:grid-cols-[430px_minmax(0,1fr)]'
            : 'mx-auto w-full'
        }
      >
        <section
          aria-label="Экран приложения книги ABB"
          data-layout-mode={layoutMode}
          className={`relative flex flex-col overflow-hidden bg-[#F8FAFC] ${shellWidthClass}`}
        >
          {/* Compact Top App Bar (52px — keeps combined sticky chrome <= 15% on mobile) */}
          <header className="flex h-[52px] shrink-0 items-center justify-between gap-2 border-b border-slate-200 bg-white px-2.5">
            <div className="flex min-w-0 items-center gap-1.5">
              {capabilities.hasDrawerSidebar && (
                <button
                  type="button"
                  onClick={() => setIntermediateDrawerOpen(true)}
                  aria-label="Открыть панель оглавления и поиска"
                  className="flex min-h-[40px] items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <PanelLeft className="h-4 w-4" aria-hidden="true" />
                  <span>Панель</span>
                </button>
              )}

              {activeScreen !== 'card' && (
                <button
                  type="button"
                  onClick={handleBack}
                  aria-label="Назад"
                  className="flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-full text-slate-700 hover:bg-slate-100"
                >
                  <ArrowLeft className="h-5 w-5" />
                </button>
              )}

              <div className="min-w-0 pl-1">
                <h1 className="truncate text-sm font-semibold text-slate-900">
                  {activeScreen === 'status'
                    ? `Состояние книги · ${activeQuality.assessedCompletenessPct}%`
                    : SCREEN_TITLES[activeScreen]}
                </h1>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={() => openPdfPage(currentPageObj.pdfPage)}
                aria-label="Открыть оригинал PDF"
                title="Оригинал PDF"
                className={`flex min-h-[38px] items-center gap-1 rounded-lg px-2 text-xs font-medium transition-colors ${
                  activeScreen === 'pdf'
                    ? 'bg-teal-800 text-white'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <FileText className="h-4 w-4" aria-hidden="true" />
                <span className="hidden text-[11px] sm:inline">PDF</span>
              </button>

              <button
                type="button"
                onClick={() => navigateToScreen('status')}
                aria-label={`Состояние и полнота книги ${activeQuality.assessedCompletenessPct}%`}
                title={`Состояние книги (G0-03: ${activeQuality.assessedCompletenessPct}%)`}
                className={`flex min-h-[38px] items-center gap-1 rounded-lg px-2 text-xs font-semibold font-mono-num transition-colors ${
                  activeScreen === 'status'
                    ? 'bg-amber-700 text-white'
                    : 'bg-amber-100/80 text-amber-950 hover:bg-amber-200/80'
                }`}
              >
                <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{activeQuality.assessedCompletenessPct}%</span>
              </button>

              {!isForcedPhoneOnDesktop && (
                <button
                  type="button"
                  onClick={() => setMobileScenarioDrawerOpen(true)}
                  aria-label="Сценарии и открытия"
                  className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-slate-200 text-teal-800 hover:bg-slate-50"
                >
                  <Play className="h-4 w-4" />
                </button>
              )}
            </div>
          </header>

          {/* Scrollable Active Screen Canvas with Permanent Layout Mode Switcher */}
          <main className="flex-1 overflow-y-auto">
            {!isForcedPhoneOnDesktop && (
              <div className="flex items-center justify-between gap-2 border-b border-slate-200/80 bg-white px-3 py-2">
                <LayoutModeSwitcher
                  layoutOverride={layoutOverride}
                  resolvedLayoutMode={layoutMode}
                  onChange={setLayoutOverride}
                  compact={true}
                />
                <span className="shrink-0 text-[11px] font-medium text-slate-500 font-mono-num">
                  Откр. №{openingState.bookOpenCount}
                </span>
              </div>
            )}
            {renderActiveScreen()}
          </main>

          {/* Material 3 Bottom Navigation Bar (60px, Thumb Zone) */}
          <nav
            aria-label="Основная навигация книги"
            className="grid h-[60px] shrink-0 grid-cols-5 border-t border-slate-200 bg-white px-1"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeScreen === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateToScreen(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[10px] font-medium transition-colors ${
                    isActive ? 'text-teal-900' : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  <span
                    className={`flex h-6 w-11 items-center justify-center rounded-full transition-colors ${
                      isActive ? 'bg-teal-100 text-teal-900' : ''
                    }`}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Intermediate Slide-Over Drawer Sidebar (640..1023px) */}
          {capabilities.hasDrawerSidebar && intermediateDrawerOpen && (
            <div
              className="fixed inset-0 z-50 flex bg-slate-950/45"
              role="dialog"
              aria-modal="true"
              aria-label="Боковая панель навигации"
            >
              <div className="flex h-full w-80 max-w-[85vw] flex-col bg-white shadow-2xl">
                <div className="flex h-[52px] items-center justify-between border-b border-slate-200 px-3">
                  <span className="text-xs font-semibold text-slate-900">Навигатор по книге</span>
                  <button
                    type="button"
                    onClick={() => setIntermediateDrawerOpen(false)}
                    aria-label="Закрыть боковую панель"
                    className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-1 border-b border-slate-200 bg-slate-50 p-1.5">
                  {(
                    [
                      { id: 'toc', label: 'Оглавл.' },
                      { id: 'search', label: 'Поиск' },
                      { id: 'bookmarks', label: 'Закладки' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setTabletSideTab(tab.id)}
                      className={`min-h-[34px] rounded-lg px-2 text-xs font-medium ${
                        tabletSideTab === tab.id
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
                <div className="flex-1 overflow-y-auto">
                  {renderSharedSidePanelContent(tabletSideTab)}
                </div>
              </div>
              <button
                type="button"
                aria-label="Закрыть подложку"
                onClick={() => setIntermediateDrawerOpen(false)}
                className="flex-1"
              />
            </div>
          )}

          {/* Mobile / Intermediate Scenarios, Openings & Layout Preview Sheet */}
          {mobileScenarioDrawerOpen && (
            <div
              className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50"
              role="dialog"
              aria-modal="true"
              aria-label="Сценарии, открытия и макет"
            >
              <div className="w-full max-w-md space-y-3 rounded-t-3xl bg-white p-5 shadow-xl">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-slate-900">
                    Проверка ABB Reader 2.0
                  </h2>
                  <button
                    type="button"
                    onClick={() => setMobileScenarioDrawerOpen(false)}
                    aria-label="Закрыть меню сценариев"
                    className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {/* Book Open Counter & Material Update Tester */}
                <div className="space-y-1.5 rounded-xl border border-amber-200 bg-amber-50/70 p-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-amber-950 font-mono-num">
                      Открытие № {openingState.bookOpenCount}
                    </span>
                    <button
                      type="button"
                      onClick={handleSimulateNextBookOpen}
                      className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-amber-300 bg-white px-2.5 text-xs font-semibold text-amber-950"
                    >
                      <PlusCircle className="h-3.5 w-3.5" />
                      <span>+1 открытие</span>
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={handleToggleSimulatedMaterialUpdate}
                    className="inline-flex min-h-[34px] w-full items-center justify-center gap-1.5 rounded-lg border border-teal-700/30 bg-white px-2.5 text-[11px] font-medium text-teal-900"
                  >
                    <RefreshCw className="h-3 w-3" />
                    <span>
                      {simulatedMaterialUpdated
                        ? 'Вернуть материал 74%'
                        : 'Обновить материал (74% → 79%)'}
                    </span>
                  </button>
                </div>

                {/* Layout Switcher */}
                <LayoutModeSwitcher
                  layoutOverride={layoutOverride}
                  resolvedLayoutMode={layoutMode}
                  onChange={(next) => {
                    setLayoutOverride(next);
                    setMobileScenarioDrawerOpen(false);
                  }}
                />

                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={handleRunScenarioSearch}
                    className="flex min-h-[44px] w-full items-center gap-2.5 rounded-xl border border-teal-700/30 bg-teal-50 px-3 py-2 text-left text-xs font-semibold text-teal-950"
                  >
                    <Play className="h-4 w-4 shrink-0 text-teal-800" />
                    <span>Сценарий 1: Поиск «Кирхгоф» → PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleRunScenarioReconstruction}
                    className="flex min-h-[44px] w-full items-center gap-2.5 rounded-xl border border-lime-400 bg-[#F4FCE8] px-3 py-2 text-left text-xs font-semibold text-lime-950"
                  >
                    <Play className="h-4 w-4 shrink-0 text-lime-800" />
                    <span>Сценарий 2: Восстановление G0-01 на стр. 14</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-1.5 pt-1">
                  {(
                    [
                      ['card', '1. Карточка'],
                      ['reader', '2. Чтение'],
                      ['toc', '3. Оглавление'],
                      ['search', '4. Поиск v1'],
                      ['pdf', '5. Оригинал PDF'],
                      ['bookmarks', '6. Закладки'],
                      ['status', '7. Статус 74%'],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => navigateToScreen(id)}
                      className={`min-h-[38px] rounded-lg border px-2.5 text-left text-xs font-medium ${
                        activeScreen === id
                          ? 'border-teal-800 bg-teal-800 text-white'
                          : 'border-slate-200 text-slate-800'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={handleResetDemo}
                    className="flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-2.5 text-xs font-medium text-slate-700"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Сброс</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Desktop Companion Panel shown cleanly alongside forced Smartphone preview */}
        {isForcedPhoneOnDesktop && (
          <div className="hidden lg:block">
            <DemoCompanionPanel
              activeScreen={activeScreen}
              bookOpenCount={openingState.bookOpenCount}
              isWarningExpanded={isWarningExpanded}
              simulatedMaterialUpdated={simulatedMaterialUpdated}
              layoutOverride={layoutOverride}
              resolvedLayoutMode={layoutMode}
              onChangeLayoutOverride={setLayoutOverride}
              onSimulateNextBookOpen={handleSimulateNextBookOpen}
              onToggleSimulatedMaterialUpdate={handleToggleSimulatedMaterialUpdate}
              onSelectScreen={navigateToScreen}
              onRunScenarioSearch={handleRunScenarioSearch}
              onRunScenarioReconstruction={handleRunScenarioReconstruction}
              onResetDemo={handleResetDemo}
            />
          </div>
        )}
      </div>
    </div>
  );
}
