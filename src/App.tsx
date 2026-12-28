import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookMarked,
  BookOpen,
  FileText,
  Home,
  ListTree,
  Play,
  RotateCcw,
  Search,
  ShieldAlert,
  X,
} from 'lucide-react';
import { DEMO_BOOK, INITIAL_BOOKMARKS, INITIAL_HISTORY } from './prototype/bookData';
import {
  BboxRect,
  BookmarkEntry,
  BookPage,
  ReaderTheme,
  ReadingHistoryEntry,
  ReconstructionInfo,
  ScreenId,
  SearchMatchSource,
} from './prototype/types';
import { Screen1BookCard } from './components/Screen1BookCard';
import { Screen2Reader } from './components/Screen2Reader';
import { Screen3Toc } from './components/Screen3Toc';
import { Screen4Search } from './components/Screen4Search';
import { Screen5PdfViewer } from './components/Screen5PdfViewer';
import { Screen6Bookmarks } from './components/Screen6Bookmarks';
import { Screen7BookStatus } from './components/Screen7BookStatus';
import { DemoCompanionPanel } from './components/DemoCompanionPanel';

const STORAGE_KEY = 'abb-reader-concept-v1';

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

function loadInitialState(): PersistedReaderState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      throw new Error('empty');
    }
    const parsed = JSON.parse(raw) as Partial<PersistedReaderState>;
    return {
      activeScreen: parsed.activeScreen ?? 'card',
      currentPrintedPage: parsed.currentPrintedPage ?? 14,
      currentPdfPage: parsed.currentPdfPage ?? 16,
      fontSizePx: parsed.fontSizePx ?? 16,
      readerTheme: parsed.readerTheme ?? 'light',
      bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : INITIAL_BOOKMARKS,
      history: Array.isArray(parsed.history) ? parsed.history : INITIAL_HISTORY,
      lastPosition: parsed.lastPosition ?? DEFAULT_LAST_POSITION,
    };
  } catch {
    return {
      activeScreen: 'card',
      currentPrintedPage: 14,
      currentPdfPage: 16,
      fontSizePx: 16,
      readerTheme: 'light',
      bookmarks: INITIAL_BOOKMARKS,
      history: INITIAL_HISTORY,
      lastPosition: DEFAULT_LAST_POSITION,
    };
  }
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
  const initial = useMemo(() => loadInitialState(), []);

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

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searchSourceFilter, setSearchSourceFilter] = useState<SearchMatchSource | 'all'>('all');
  const [pendingReconstruction, setPendingReconstruction] = useState<ReconstructionInfo | null>(
    null
  );
  const [mobileScenarioDrawerOpen, setMobileScenarioDrawerOpen] = useState(false);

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
      };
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
  ]);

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
    setActiveScreen((prev) => {
      if (prev !== next) {
        setScreenHistory((stack) => [...stack.slice(-9), prev]);
      }
      return next;
    });
    setMobileScenarioDrawerOpen(false);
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
    navigateToScreen('reader');
  };

  const openPdfPage = (pdfPage: number, bbox?: BboxRect) => {
    setCurrentPdfPage(pdfPage);
    setHighlightBbox(bbox);
    navigateToScreen('pdf');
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
    openReaderPage(14, 'Сценарий G0-01');
  };

  const handleResetDemo = () => {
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
    setSearchQuery('');
    setSearchSourceFilter('all');
    setPendingReconstruction(null);
    setMobileScenarioDrawerOpen(false);
  };

  const navItems: Array<{ id: ScreenId; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'card', label: 'Книга', icon: Home },
    { id: 'reader', label: 'Чтение', icon: BookOpen },
    { id: 'toc', label: 'Оглавл.', icon: ListTree },
    { id: 'search', label: 'Поиск', icon: Search },
    { id: 'bookmarks', label: 'Закладки', icon: BookMarked },
  ];

  return (
    <div className="min-h-screen bg-[#F4F5F2] text-slate-900 lg:px-6 lg:py-6">
      <div className="mx-auto grid max-w-6xl grid-cols-1 items-start gap-7 lg:grid-cols-[430px_minmax(0,1fr)]">
        {/* Primary Android Material 3 Viewport */}
        <section
          aria-label="Экран мобильного приложения книги ABB"
          className="relative mx-auto flex h-[100dvh] w-full max-w-[460px] flex-col overflow-hidden bg-[#F8FAFC] lg:h-[820px] lg:min-h-[820px] lg:rounded-[28px] lg:border lg:border-slate-300 lg:shadow-lg"
        >
          {/* Material 3 Top App Bar (52px) */}
          <header className="flex h-[52px] shrink-0 items-center justify-between gap-2 border-b border-slate-200 bg-white px-2.5">
            <div className="flex min-w-0 items-center gap-1.5">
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
                  {SCREEN_TITLES[activeScreen]}
                </h1>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              {/* Quick Access to Screen 5: Original PDF */}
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

              {/* Quick Access to Screen 7: Book Status & Consent (G0-03 74%) */}
              <button
                type="button"
                onClick={() => navigateToScreen('status')}
                aria-label="Состояние и полнота книги 74%"
                title="Состояние книги (G0-03: 74%)"
                className={`flex min-h-[38px] items-center gap-1 rounded-lg px-2 text-xs font-semibold font-mono-num transition-colors ${
                  activeScreen === 'status'
                    ? 'bg-amber-700 text-white'
                    : 'bg-amber-100/80 text-amber-950 hover:bg-amber-200/80'
                }`}
              >
                <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>74%</span>
              </button>

              {/* Mobile-only Scenarios Drawer Trigger */}
              <button
                type="button"
                onClick={() => setMobileScenarioDrawerOpen(true)}
                aria-label="Сценарии демонстрации"
                className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-slate-200 text-teal-800 hover:bg-slate-50 lg:hidden"
              >
                <Play className="h-4 w-4" />
              </button>
            </div>
          </header>

          {/* Scrollable Active Screen Canvas */}
          <main className="flex-1 overflow-y-auto">
            {activeScreen === 'card' && (
              <Screen1BookCard
                book={DEMO_BOOK}
                lastPrintedPage={lastPosition.printedPage}
                onContinueReading={() => openReaderPage(lastPosition.printedPage, 'Карточка книги')}
                onNavigate={navigateToScreen}
              />
            )}

            {activeScreen === 'reader' && (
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
            )}

            {activeScreen === 'toc' && (
              <Screen3Toc
                toc={DEMO_BOOK.toc}
                currentPrintedPage={currentPageObj.printedPage}
                onOpenPage={openReaderPage}
                onNavigate={navigateToScreen}
              />
            )}

            {activeScreen === 'search' && (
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
            )}

            {activeScreen === 'pdf' && (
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
            )}

            {activeScreen === 'bookmarks' && (
              <Screen6Bookmarks
                lastPosition={lastPosition}
                bookmarks={bookmarks}
                history={history}
                onOpenPage={openReaderPage}
                onRemoveBookmark={handleRemoveBookmark}
              />
            )}

            {activeScreen === 'status' && (
              <Screen7BookStatus
                quality={DEMO_BOOK.quality}
                onOpenReaderPage={openReaderPage}
                onOpenPdfPage={(pdf) => openPdfPage(pdf)}
              />
            )}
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

          {/* Mobile Scenario & All-Screens Sheet (<1024px) */}
          {mobileScenarioDrawerOpen && (
            <div
              className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 lg:hidden"
              role="dialog"
              aria-modal="true"
              aria-label="Сценарии и экраны концепта"
            >
              <div className="w-full max-w-md space-y-3 rounded-t-3xl bg-white p-5 shadow-xl">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-slate-900">
                    Сценарии и экраны ABB Reader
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

                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={handleRunScenarioSearch}
                    className="flex min-h-[44px] w-full items-center gap-2.5 rounded-xl border border-teal-700/30 bg-teal-50 px-3 py-2 text-left text-xs font-semibold text-teal-950"
                  >
                    <Play className="h-4 w-4 shrink-0 text-teal-800" />
                    <span>Сценарий 1: Поиск «Кирхгоф» → Текст → PDF</span>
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

        {/* Desktop Companion Context & Scenario Switcher */}
        <div className="hidden lg:block">
          <DemoCompanionPanel
            activeScreen={activeScreen}
            onSelectScreen={navigateToScreen}
            onRunScenarioSearch={handleRunScenarioSearch}
            onRunScenarioReconstruction={handleRunScenarioReconstruction}
            onResetDemo={handleResetDemo}
          />
        </div>
      </div>
    </div>
  );
}
